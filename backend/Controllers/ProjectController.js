const joi = require("joi");
const Task = require("../Models/Tasks.js");
const Payout = require("../Models/Payout.js");
const Message = require("../Models/Message.js");
const User = require("../Models/User.js");
const { acceptOverdue, refundAll } = require("../escrow");

const CHART_MONTHS = 6;

// Totals for each of the last months, oldest first.
const byMonth = (payouts) => {
  const now = new Date();
  return Array.from({ length: CHART_MONTHS }, (_, i) => {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (CHART_MONTHS - 1 - i), 1),
    )
      .toISOString()
      .slice(0, 7);
    const amount = payouts
      .filter((p) => p.paidAt?.toISOString().startsWith(month))
      .reduce((sum, p) => sum + p.amount, 0);
    return { month, amount };
  });
};

const getStats = async (req, res) => {
  const isClient = req.user.role === "client";
  try {
    await acceptOverdue(isClient ? { clientId: req.user._id } : { freelancerId: req.user._id });
    const projects = await Task.find(
      isClient ? { clientId: req.user._id } : { freelancerId: req.user._id },
      "projectStatus tasks.status",
    );
    const payouts = await Payout.find({
      status: "paid",
      ...(isClient
        ? { projectId: { $in: projects.map((p) => p.id) } }
        : { freelancerId: req.user._id }),
    });
    const count = (status) =>
      projects.filter((p) => p.projectStatus === status).length;
    res.json({
      open: count("open"),
      active: count("assigned"),
      completed: count("completed"),
      awaitingReview: projects
        .flatMap((p) => p.tasks)
        .filter((t) => t.status === "submitted").length,
      paid: payouts.reduce((sum, p) => sum + p.amount, 0),
      months: byMonth(payouts),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load your stats" });
  }
};

// Works for a freelancer who has since left: the payout names who was paid.
const getReceipt = async (req, res) => {
  const { id, taskId } = req.params;
  try {
    const project = await Task.findById(id);
    const task = project?.tasks.find((t) => t.id === Number(taskId));
    const payout = task && (await Payout.findOne({ projectId: id, taskId: task.id, status: "paid" }));
    if (!payout || ![project.clientId, payout.freelancerId].includes(req.user._id)) {
      return res.status(404).json({ error: "There is no receipt here" });
    }
    const nameOf = async (userId) => (await User.findById(userId, "name"))?.name || "Unknown";
    res.json({
      number: payout.id.slice(-8).toUpperCase(),
      paidAt: payout.paidAt,
      amount: payout.amount,
      task: task.title,
      project: project.title,
      client: await nameOf(project.clientId),
      freelancer: await nameOf(payout.freelancerId),
      paymentId: payout.paymentId,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not load the receipt" });
  }
};

const deleteProject = async (req, res) => {
  const { id } = req.params;
  try {
    const deletable = {
      _id: id,
      clientId: req.user._id,
      projectStatus: "open",
      "tasks.status": { $ne: "approved" },
    };
    const found = await Task.findOne(deletable);
    try {
      if (found) await refundAll(found);
    } catch (err) {
      console.error("A refund failed:", err.message);
      return res.status(502).json({
        error: "The money held for this project couldn't be refunded, so it wasn't deleted. Please try again.",
      });
    }
    const project = found && (await Task.findOneAndDelete(deletable));
    if (project) {
      await Message.deleteMany({ projectId: id });
      return res.json({ success: true });
    }
    const existing = await Task.findById(id);
    if (!existing) return res.status(404).json({ error: "Project not found" });
    if (existing.clientId !== req.user._id) {
      return res.status(403).json({ error: "This is not your project" });
    }
    res.status(409).json({
      error: "Only unclaimed projects with no paid tasks can be deleted",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Puts a claimed project back on the market. Approved tasks stay approved.
const releaseProject = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await Task.findById(id);
    if (!existing) return res.status(404).json({ error: "Project not found" });
    const isClient = existing.clientId === req.user._id;
    if (!isClient && existing.freelancerId !== req.user._id) {
      return res.status(403).json({ error: "This is not your project" });
    }
    const project = await Task.findOneAndUpdate(
      {
        _id: id,
        projectStatus: "assigned",
        freelancerId: existing.freelancerId,
        // A client must review handed-in work before replacing its author.
        ...(isClient && { "tasks.status": { $ne: "submitted" } }),
      },
      {
        $set: { projectStatus: "open", "tasks.$[task].status": "not_started" },
        $unset: { freelancerId: "", "tasks.$[task].submission": "" },
        $push: { history: { event: isClient ? "removed" : "left" } },
      },
      {
        arrayFilters: [{ "task.status": { $ne: "approved" } }],
        returnDocument: "after",
      },
    );
    if (!project) {
      return res.status(409).json({
        error:
          existing.projectStatus === "assigned"
            ? "Review the submitted tasks first"
            : "This project is not in progress",
      });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const rateProject = async (req, res) => {
  const { error, value } = joi
    .object({ rating: joi.number().integer().min(1).max(5).required() })
    .validate(req.body ?? {});
  if (error) return res.status(400).json({ error: error.message });
  try {
    const project = await Task.findById(req.params.id);
    if (!project) return res.status(404).json({ error: "Project not found" });
    if (project.clientId !== req.user._id) {
      return res.status(403).json({ error: "This is not your project" });
    }
    if (project.projectStatus !== "completed") {
      return res.status(409).json({ error: "Finish the project before rating" });
    }
    await Task.updateOne(
      { _id: project._id },
      {
        rating: value.rating,
        // Changing a rating later is not a new step.
        ...(!project.rating && { $push: { history: { event: "rated" } } }),
      },
    );
    res.json({ rating: value.rating });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Loads the project for a message route, or sends the error itself.
const findThread = async (req, res) => {
  const project = await Task.findById(req.params.id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
  } else if (![project.clientId, project.freelancerId].includes(req.user._id)) {
    res.status(403).json({ error: "This is not your project" });
  } else if (!project.freelancerId) {
    res.status(409).json({ error: "No freelancer has claimed this project yet" });
  } else {
    return {
      projectId: project.id,
      freelancerId: project.freelancerId,
      expiresAt: project.expiresAt,
    };
  }
};

const getMessages = async (req, res) => {
  try {
    const thread = await findThread(req, res);
    if (!thread) return;
    const { projectId, freelancerId } = thread;
    res.json(await Message.find({ projectId, freelancerId }).sort("createdAt"));
  } catch (err) {
    res.status(500).json({ error: "Failed to load messages" });
  }
};

const sendMessage = async (req, res) => {
  const { error, value } = joi
    .object({ text: joi.string().trim().max(5000).required() })
    .validate(req.body ?? {});
  if (error) return res.status(400).json({ error: error.message });
  try {
    const thread = await findThread(req, res);
    if (!thread) return;
    const message = await Message.create({
      ...thread,
      senderId: req.user._id,
      text: value.text,
    });
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: "Failed to send the message" });
  }
};

module.exports = { getStats, getReceipt, deleteProject, releaseProject, rateProject, getMessages, sendMessage };
