const config = require("./config");
const razorpay = require("./razorpay");
const { reviewsClose } = require("./reviews");
const Task = require("./Models/Tasks.js");
const Payout = require("./Models/Payout.js");

// Money for a task goes: pending (asked for) -> held (paid by the client) ->
// paid (released to the freelancer) or refunding -> refunded.
const DAY_MS = 24 * 60 * 60 * 1000;
const deadline = (from, days) => new Date(new Date(from).getTime() + days * DAY_MS).toISOString();

const isHeld = async (key) => Boolean(await Payout.exists({ ...key, status: "held" }));

const completeIfDone = async (project) =>
  (await Task.findOneAndUpdate(
    {
      _id: project.id,
      projectStatus: { $ne: "completed" },
      tasks: { $not: { $elemMatch: { status: { $ne: "approved" } } } },
    },
    {
      projectStatus: "completed",
      reviewsCloseAt: reviewsClose(),
      $push: { history: { event: "completed" } },
    },
    { returnDocument: "after" },
  )) || project;

// Records money Razorpay has confirmed. Safe to run more than once.
const hold = async (project, task, payment) => {
  const key = { projectId: project.id, taskId: task.id };
  const { modifiedCount } = await Payout.updateOne(
    { ...key, status: "pending" },
    { status: "held", paymentId: payment.id },
  );
  if (modifiedCount === 0) return;
  await Task.updateOne(
    { _id: project.id },
    { $push: { history: { event: "funded", task: task.title, amount: task.price } } },
  );
  // Work handed in while the client was paying still gets its deadline.
  await Task.updateOne(
    {
      _id: project.id,
      tasks: {
        $elemMatch: { id: task.id, status: "submitted", "submission.reviewBy": { $exists: false } },
      },
    },
    { $set: { "tasks.$.submission.reviewBy": deadline(Date.now(), config.reviewDays) } },
  );
};

// Approves submitted work and releases its money. Answers with nothing when
// the task was already dealt with. `overdueAt` is set when nobody reviewed it.
const release = async (project, task, overdueAt) => {
  const key = { projectId: project.id, taskId: task.id };
  // Written before the approval so an approved task always has its row.
  await Payout.updateOne(
    key,
    { $setOnInsert: { amount: task.price || 0, expiresAt: project.expiresAt } },
    { upsert: true },
  );
  const approved = await Task.findOneAndUpdate(
    {
      _id: project.id,
      freelancerId: project.freelancerId,
      tasks: {
        $elemMatch: {
          id: task.id,
          status: "submitted",
          ...(overdueAt && { "submission.reviewBy": { $lte: overdueAt } }),
        },
      },
    },
    {
      $set: { "tasks.$.status": "approved" },
      $push: {
        history: {
          event: overdueAt ? "auto_approved" : "approved",
          task: task.title,
          amount: task.price || 0,
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!approved) return;
  await Payout.updateOne(
    { ...key, status: { $in: ["pending", "held"] } },
    { status: "paid", paidAt: new Date(), freelancerId: project.freelancerId },
  );
  return completeIfDone(approved);
};

// Accepts work whose review time has run out. The free server sleeps, so this
// runs whenever either person opens something instead of on a timer.
const acceptOverdue = async (filter) => {
  const now = new Date().toISOString();
  const isOverdue = (task) => task.status === "submitted" && task.submission?.reviewBy <= now;
  const projects = await Task.find({
    ...filter,
    tasks: { $elemMatch: { status: "submitted", "submission.reviewBy": { $lte: now } } },
  });
  for (const project of projects) {
    for (const task of project.tasks.filter(isOverdue)) {
      if (await isHeld({ projectId: project.id, taskId: task.id })) {
        await release(project, task, now);
      }
    }
  }
};

// Gives held money back. Answers false when there is nothing to refund or the
// task has started. A refund that failed halfway can simply be tried again.
const refund = async (project, task) => {
  if (task.status !== "not_started") return false;
  const key = { projectId: project.id, taskId: task.id };
  // Marked first and checked second, while starting a task does the reverse,
  // so a refund and a start at the same moment can never both succeed.
  const payout = await Payout.findOneAndUpdate(
    { ...key, status: { $in: ["held", "refunding"] } },
    { status: "refunding" },
  );
  if (!payout) return false;
  const canRefund = await Task.exists({
    _id: project.id,
    tasks: { $elemMatch: { id: task.id, status: "not_started" } },
  });
  if (!canRefund) {
    await Payout.updateOne({ ...key, status: "refunding" }, { status: "held" });
    return false;
  }
  if (payout.paymentId) await razorpay.refund(payout.paymentId);
  const { modifiedCount } = await Payout.updateOne(
    { ...key, status: "refunding" },
    { status: "refunded" },
  );
  if (modifiedCount > 0) {
    await Task.updateOne(
      { _id: project.id },
      { $push: { history: { event: "refunded", task: task.title, amount: payout.amount } } },
    );
  }
  return true;
};

// Before a project is deleted, including payments we were never told about.
const refundAll = async (project) => {
  for (const task of project.tasks) {
    const payout = await Payout.findOne({ projectId: project.id, taskId: task.id });
    if (payout?.status === "pending" && payout.orderId && config.razorpayKeyId) {
      const payment = await razorpay.findPayment(payout.orderId);
      if (payment) await hold(project, task, payment);
    }
    await refund(project, task);
  }
};

module.exports = { deadline, isHeld, hold, release, acceptOverdue, refund, refundAll };
