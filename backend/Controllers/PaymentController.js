const joi = require("joi");
const config = require("../config");
const Task = require("../Models/Tasks.js");
const Payout = require("../Models/Payout.js");
const razorpay = require("../razorpay");
const { withPayouts, completeIfDone } = require("./TaskController.js");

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

// Records a payment Razorpay has confirmed. Safe to run more than once.
const settle = async ({ projectId, taskId }, { title, price }, payment) => {
  await Payout.updateOne(
    { projectId, taskId, status: "pending" },
    { status: "paid", paidAt: new Date(), paymentId: payment.id },
  );
  const project = await Task.findOneAndUpdate(
    { _id: projectId, tasks: { $elemMatch: { id: taskId, status: { $ne: "approved" } } } },
    {
      $set: { "tasks.$.status": "approved" },
      $push: { history: { event: "approved", task: title, amount: price } },
    },
    { returnDocument: "after" },
  );
  return withPayouts(await completeIfDone(project || (await Task.findById(projectId))));
};

// Answers with an order for the browser to pay, or with the finished project
// when an earlier payment went through but was never confirmed to us.
const startPayment = async (req, res) => {
  try {
    const found = await findPayable(req, res);
    if (!found) return;
    const { project, task, key } = found;
    if (task.status !== "submitted") {
      return res.status(409).json({ error: "Only submitted work can be paid for" });
    }
    if (!razorpay.needsPayment(task.price)) {
      return res.status(409).json({ error: "This task needs no payment" });
    }

    let payout = await Payout.findOneAndUpdate(
      key,
      { freelancerId: project.freelancerId, $setOnInsert: { amount: task.price, expiresAt: project.expiresAt } },
      { upsert: true, returnDocument: "after" },
    );
    if (payout.orderId) {
      const payment = await razorpay.findPayment(payout.orderId);
      if (payment) return res.json({ project: await settle(key, task, payment) });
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
    res.json({ project: await settle(found.key, found.task, payment) });
  } catch (err) {
    console.error("Confirming a payment failed:", err.message);
    res.status(502).json({
      error: "The payment could not be confirmed. Try again in a minute; you won't be charged twice.",
    });
  }
};

module.exports = { startPayment, confirmPayment };
