const joi = require("joi");
const config = require("../config");
const Task = require("../Models/Tasks.js");
const Payout = require("../Models/Payout.js");
const razorpay = require("../razorpay");
const { deadline, hold, refund, acceptOverdue } = require("../escrow");
const { withPayouts } = require("./TaskController.js");

// Loads the task being paid for, or sends the error itself.
const findPayable = async (req, res) => {
  const project = await Task.findById(req.params.id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  if (project.clientId !== req.user._id) {
    res.status(403).json({ error: "This is not your project" });
    return;
  }
  const task = project.tasks.find((t) => t.id === Number(req.params.taskId));
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  return { project, task, key: { projectId: project.id, taskId: task.id } };
};

// The project as it is now, after its money changed.
const latest = async (project) => withPayouts(await Task.findById(project.id));

// Answers with an order for the browser to pay, or with the project when the
// money is already held, even if that payment was never confirmed to us.
const startPayment = async (req, res) => {
  try {
    const found = await findPayable(req, res);
    if (!found) return;
    const { project, task, key } = found;
    if (task.status === "approved") {
      return res.status(409).json({ error: "This task is already approved" });
    }
    if (!razorpay.needsPayment(task.price)) {
      return res.status(409).json({ error: "This task needs no payment" });
    }

    // Money that was given back needs a new order.
    await Payout.updateOne(
      { ...key, status: "refunded" },
      { status: "pending", $unset: { orderId: "", paymentId: "" } },
    );
    let payout = await Payout.findOneAndUpdate(
      key,
      { $setOnInsert: { amount: task.price, expiresAt: project.expiresAt } },
      { upsert: true, returnDocument: "after" },
    );
    if (payout.status === "refunding") {
      return res.status(409).json({ error: "Finish the refund of this task first" });
    }
    if (payout.status !== "pending") return res.json({ project: await latest(project) });
    if (payout.orderId) {
      const payment = await razorpay.findPayment(payout.orderId);
      if (payment) {
        await hold(project, task, payment);
        return res.json({ project: await latest(project) });
      }
    } else {
      const order = await razorpay.createOrder(
        task.price,
        `${project.id}-${task.id}`,
      );
      // One order per task: Razorpay lets an order be paid only once.
      await Payout.updateOne(
        { ...key, orderId: { $exists: false } },
        { orderId: order.id },
      );
      payout = await Payout.findOne(key);
    }
    res.json({
      order: {
        key: config.razorpayKeyId,
        order_id: payout.orderId,
        amount: razorpay.toUnits(payout.amount),
        currency: config.paymentCurrency,
        description: task.title,
      },
    });
  } catch (err) {
    console.error("Starting a payment failed:", err.message);
    res.status(502).json({ error: `Payment could not start: ${err.message}` });
  }
};

const confirmSchema = joi.object({
  razorpay_order_id: joi.string().required(),
  razorpay_payment_id: joi.string().required(),
  razorpay_signature: joi.string().hex().required(),
});

const confirmPayment = async (req, res) => {
  const { error, value } = confirmSchema
    .required()
    .validate(req.body, { stripUnknown: true });
  if (error) return res.status(400).json({ error: error.message });
  try {
    const found = await findPayable(req, res);
    if (!found) return;
    const payout = await Payout.findOne(found.key);
    if (
      !config.razorpayKeyId ||
      !payout?.orderId ||
      payout.orderId !== value.razorpay_order_id ||
      !razorpay.isSignatureValid(
        payout.orderId,
        value.razorpay_payment_id,
        value.razorpay_signature,
      )
    ) {
      return res.status(400).json({ error: "This payment could not be verified" });
    }
    const payment = await razorpay.findPayment(payout.orderId);
    if (!payment) {
      return res.status(409).json({
        error: "Razorpay has not confirmed this payment yet. Try again in a minute; you won't be charged twice.",
      });
    }
    await hold(found.project, found.task, payment);
    res.json({ project: await latest(found.project) });
  } catch (err) {
    console.error("Confirming a payment failed:", err.message);
    res.status(502).json({
      error: "The payment could not be confirmed. Try again in a minute; you won't be charged twice.",
    });
  }
};

const refundPayment = async (req, res) => {
  try {
    const found = await findPayable(req, res);
    if (!found) return;
    if (!(await refund(found.project, found.task))) {
      return res.status(409).json({ error: "Only money for a task that hasn't started can be refunded" });
    }
    res.json(await latest(found.project));
  } catch (err) {
    console.error("A refund failed:", err.message);
    res.status(502).json({ error: `The refund didn't go through: ${err.message}. You can try again.` });
  }
};

// Gives the client more time to review, once per submission.
const extendReview = async (req, res) => {
  try {
    await acceptOverdue({ _id: req.params.id });
    const found = await findPayable(req, res);
    if (!found) return;
    const { project, task } = found;
    const reviewBy = task.submission?.reviewBy;
    const { modifiedCount } = reviewBy
      ? await Task.updateOne(
          {
            _id: project.id,
            tasks: {
              $elemMatch: {
                id: task.id,
                status: "submitted",
                "submission.reviewBy": reviewBy,
                "submission.extended": { $ne: true },
              },
            },
          },
          {
            $set: {
              "tasks.$.submission.reviewBy": deadline(reviewBy, config.reviewExtraDays),
              "tasks.$.submission.extended": true,
            },
            $push: { history: { event: "extended", task: task.title } },
          },
        )
      : { modifiedCount: 0 };
    if (modifiedCount === 0) {
      return res.status(409).json({ error: "The review time can't be extended" });
    }
    res.json(await latest(project));
  } catch (err) {
    console.error("Extending a review failed:", err.message);
    res.status(500).json({ error: "Could not extend the review time" });
  }
};

module.exports = { startPayment, confirmPayment, refundPayment, extendReview };
