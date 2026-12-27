const joi = require("joi");
const mongoose = require("mongoose");
const Task = require("../Models/Tasks.js");
const Payout = require("../Models/Payout.js");
const User = require("../Models/User.js");
const razorpay = require("../razorpay");
const { deadline, isHeld, release, acceptOverdue } = require("../escrow");
const { REVIEW_FIELDS } = require("../reviews");
const { checkWork } = require("../workChecker");
const { pageSize, razorpayKeyId, aiChecksPerDay, reviewDays, reviewExtraDays } = require("../config");

// Who may move a task to each status, and from where.
const TRANSITIONS = {
  in_progress: { role: "freelancer", from: ["not_started", "rejected"] },
  submitted: { role: "freelancer", from: ["in_progress"] },
  approved: { role: "client", from: ["submitted"] },
  rejected: { role: "client", from: ["submitted"] },
};

const statusSchema = joi.object({
  taskId: joi.number().integer().required(),
  status: joi.string().valid(...Object.keys(TRANSITIONS)).required(),
  text: joi.string().trim().max(5000).allow(""),
  link: joi.string().trim().uri({ scheme: ["http", "https"] }).allow(""),
  note: joi.string().trim().max(5000).when("status", {
    is: "rejected",
    then: joi.required(),
  }),
});

const withoutReviews = (project) =>
  Object.fromEntries(
    Object.entries(project.toObject()).filter(([name]) => !REVIEW_FIELDS.includes(name)),
  );

const withPayouts = async (project) => ({
  ...withoutReviews(project),
  paysOnline: Boolean(razorpayKeyId),
  checksWork: aiChecksPerDay > 0,
  reviewExtraDays,
  payouts: await Payout.find(
    { projectId: project.id },
    "taskId amount status -_id",
  ),
});

// Demo users only ever meet projects from their own demo, and real users none.
const sameDemo = (user) => ({ demo: user.demo || null });

const isParticipant = (project, user) =>
  project.clientId === user._id || project.freelancerId === user._id;

const savedBy = async (user) =>
  (await User.findById(user._id, "savedProjects"))?.savedProjects || [];

const saveProject = async (req, res) => {
  const { id } = req.params;
  try {
    const canSave = await Task.exists({ _id: id, projectStatus: "open", ...sameDemo(req.user) });
    if (!canSave) return res.status(404).json({ error: "This project is no longer open" });
    await User.updateOne({ _id: req.user._id }, { $addToSet: { savedProjects: id } });
    res.json({ saved: true });
  } catch (err) {
    res.status(500).json({ error: "Could not save this project" });
  }
};

const unsaveProject = async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $pull: { savedProjects: req.params.id } });
    res.json({ saved: false });
  } catch (err) {
    res.status(500).json({ error: "Could not remove this project" });
  }
};

const getAllTasks = async (req, res) => {
  try {
    await acceptOverdue({ clientId: req.user._id });
    const data = await Task.find({
      clientId: req.user._id,
    }).sort({ _id: -1 });
    res.json(data.map(withoutReviews));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
};

const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    await acceptOverdue({ _id: id });
    const project = await Task.findById(id);
    if (!project) return res.status(404).json({ error: "Project not found" });
    // Freelancers can read an open project before deciding to claim it.
    const canBrowse =
      req.user.role === "freelancer" &&
      project.projectStatus === "open" &&
      project.demo === req.user.demo;
    if (!isParticipant(project, req.user) && !canBrowse) {
      return res.status(403).json({ error: "This is not your project" });
    }
    res.json({
      ...(await withPayouts(project)),
      ...(canBrowse && { saved: (await savedBy(req.user)).includes(id) }),
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

const updateTaskStatus = async (req, res) => {
  const { id } = req.params;
  const { error, value } = statusSchema.validate(req.body ?? {});
  if (error) return res.status(400).json({ error: error.message });
  const { taskId, status, text = "", link = "", note } = value;
  const { role, from } = TRANSITIONS[status];
  try {
    await acceptOverdue({ _id: id });
    const existing = await Task.findById(id);
    if (!existing) return res.status(404).json({ error: "Project not found" });
    if (!isParticipant(existing, req.user)) {
      return res.status(403).json({ error: "This is not your project" });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ error: `Only the ${role} can do this` });
    }
    const task = existing.tasks.find((t) => t.id === taskId);
    if (!task) return res.status(404).json({ error: "Task not found" });
    if (!from.includes(task.status)) {
      return res
        .status(409)
        .json({ error: `Task cannot go from ${task.status} to ${status}` });
    }
    if (status === "submitted" && !text && !link) {
      return res.status(400).json({ error: "Add a note or a link to your work" });
    }

    const key = { projectId: id, taskId };
    const needsMoney = razorpay.needsPayment(task.price);
    if (status === "approved") {
      if (needsMoney && !(await isHeld(key))) {
        return res.status(402).json({ error: "Pay for this task to approve it" });
      }
      const approved = await release(existing, task);
      if (!approved) return res.status(409).json({ error: "Task was already updated" });
      return res.json(await withPayouts(approved));
    }
    const notFunded = "The client hasn't set the money aside for this task yet";
    if (status === "in_progress" && needsMoney && !(await isHeld(key))) {
      return res.status(402).json({ error: notFunded });
    }

    const step = { event: status, task: task.title };
    const changes = { "tasks.$.status": status };
    if (status === "submitted") {
      changes["tasks.$.submission"] = {
        text,
        link,
        submittedAt: new Date().toISOString(),
        ...((await isHeld(key)) && { reviewBy: deadline(Date.now(), reviewDays) }),
      };
    }
    if (status === "rejected") changes["tasks.$.submission.note"] = note;

    // Matching on the old status again stops two requests both succeeding.
    const project = await Task.findOneAndUpdate(
      {
        _id: id,
        freelancerId: existing.freelancerId,
        tasks: { $elemMatch: { id: taskId, status: { $in: from } } },
      },
      { $set: changes, $push: { history: step } },
      { returnDocument: "after" },
    );
    if (!project) {
      return res.status(409).json({ error: "Task was already updated" });
    }
    if (status === "in_progress" && needsMoney && !(await isHeld(key))) {
      // The client took the money back at the same moment.
      await Task.updateOne(
        { _id: id, tasks: { $elemMatch: { id: taskId, status } } },
        { $set: { "tasks.$.status": task.status }, $pop: { history: 1 } },
      );
      return res.status(402).json({ error: notFunded });
    }
    res.json(await withPayouts(project));

    if (status === "submitted" && aiChecksPerDay > 0) {
      // Runs after the reply, so the freelancer never waits for the AI.
      checkWork(id, project.tasks.find((t) => t.id === taskId), req.user).catch(
        (err) => console.error("AI check failed:", err.message),
      );
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getMyProjects = async (req, res) => {
  try {
    await acceptOverdue({ freelancerId: req.user._id });
    const projects = await Task.find({ freelancerId: req.user._id }).sort({ _id: -1 });
    res.json(projects.map(withoutReviews));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch projects" });
  }
};

const SORTS = {
  newest: { _id: -1 },
  highest: { value: -1, _id: -1 },
  due: { hasNoDueDate: 1, dueDate: 1, _id: -1 },
};

const searchSchema = joi.object({
  q: joi.string().trim().max(100).allow("").default(""),
  min: joi.number().min(0).empty(""),
  max: joi.number().min(0).empty(""),
  sort: joi.string().valid(...Object.keys(SORTS)).default("newest"),
  page: joi.number().integer().min(1).max(100000).default(1),
  saved: joi.boolean().empty("").default(false),
});

const getAvailableTasks = async (req, res) => {
  const { error, value } = searchSchema.validate(req.query);
  if (error) return res.status(400).json({ error: error.message });
  const { q, min, max, sort, page, saved } = value;

  const match = { projectStatus: "open", ...sameDemo(req.user) };
  if (q) {
    const text = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    match.$or = [
      { title: text },
      { prompt: text },
      { "tasks.title": text },
      { "tasks.summary": text },
    ];
  }
  const range = {};
  if (min !== undefined) range.$gte = min;
  if (max !== undefined) range.$lte = max;

  try {
    const savedIds = await savedBy(req.user);
    if (saved) match._id = { $in: savedIds.map((id) => new mongoose.Types.ObjectId(id)) };
    const [result] = await Task.aggregate([
      { $match: match },
      {
        // A reopened project only pays for the tasks still to be done.
        $addFields: {
          openTasks: {
            $filter: {
              input: "$tasks",
              cond: { $ne: ["$$this.status", "approved"] },
            },
          },
          hasNoDueDate: { $eq: [{ $ifNull: ["$dueDate", ""] }, ""] },
        },
      },
      { $addFields: { value: { $sum: "$openTasks.price" } } },
      ...(Object.keys(range).length > 0 ? [{ $match: { value: range } }] : []),
      {
        $facet: {
          projects: [
            { $sort: SORTS[sort] },
            { $skip: (page - 1) * pageSize },
            { $limit: pageSize },
            { $project: { aiResponse: 0, history: 0, openTasks: 0, hasNoDueDate: 0 } },
          ],
          totals: [
            {
              $group: {
                _id: null,
                projects: { $sum: 1 },
                tasks: { $sum: { $size: "$openTasks" } },
              },
            },
          ],
        },
      },
    ]);
    const totals = result.totals[0] || { projects: 0, tasks: 0 };
    res.json({
      projects: result.projects.map((project) => ({
        ...project,
        saved: savedIds.includes(String(project._id)),
      })),
      total: totals.projects,
      totalTasks: totals.tasks,
      page,
      pages: Math.max(1, Math.ceil(totals.projects / pageSize)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const assignProject = async (req, res) => {
  const { id } = req.params;
  try {
    // The status filter makes the claim atomic: only one freelancer can win.
    const project = await Task.findOneAndUpdate(
      { _id: id, projectStatus: "open", ...sameDemo(req.user) },
      {
        projectStatus: "assigned",
        freelancerId: req.user._id,
        $push: { history: { event: "claimed" } },
      },
      { returnDocument: "after" },
    );
    if (!project) {
      if (!(await Task.exists({ _id: id, ...sameDemo(req.user) }))) {
        return res.status(404).json({ error: "Project not found" });
      }
      return res.status(409).json({ error: "Project is already taken" });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { withPayouts, getAllTasks, getTaskById, updateTaskStatus, assignProject, getAvailableTasks, getMyProjects, saveProject, unsaveProject };
