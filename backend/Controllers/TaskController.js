const Task = require("../Models/Tasks.js");

const isParticipant = (project, user) =>
  project.clientId === user._id || project.freelancerId === user._id;

const getAllTasks = async (req, res) => {
  try {
    const data = await Task.find({
      clientId: req.user._id,
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
};

const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await Task.findById(id);
    if (!project) return res.status(404).json({ error: "Project not found" });
    // Freelancers can read an open project before deciding to claim it.
    const canBrowse =
      req.user.role === "freelancer" && project.projectStatus === "open";
    if (!isParticipant(project, req.user) && !canBrowse) {
      return res.status(403).json({ error: "This is not your project" });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

const updateTaskStatus = async (req, res) => {
  const { id } = req.params;
  const { taskId, status } = req.body;
  try {
    const existing = await Task.findById(id);
    if (!existing) return res.status(404).json({ error: "Project not found" });
    if (!isParticipant(existing, req.user)) {
      return res.status(403).json({ error: "This is not your project" });
    }
    const project = await Task.findByIdAndUpdate(
      id,
      { $set: { "tasks.$[task].status": status } },
      { arrayFilters: [{ "task.id": taskId }], new: true },
    );
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
const getAvailableTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      projectStatus: "open",
    });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
};
const assignProject = async (req, res) => {
  const { id } = req.params;
  try {
    // The status filter makes the claim atomic: only one freelancer can win.
    const project = await Task.findOneAndUpdate(
      { _id: id, projectStatus: "open" },
      { projectStatus: "assigned", freelancerId: req.user._id },
      { new: true },
    );
    if (!project) {
      if (!(await Task.exists({ _id: id }))) {
        return res.status(404).json({ error: "Project not found" });
      }
      return res.status(409).json({ error: "Project is already taken" });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const completeProject = async (req, res) => {
  const { id } = req.params;
  try {
    const project = await Task.findOneAndUpdate(
      { _id: id, clientId: req.user._id },
      { projectStatus: "completed" },
      { new: true },
    );
    if (!project) {
      return res.status(403).json({ error: "This is not your project" });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
module.exports = { getAllTasks, getTaskById, updateTaskStatus, assignProject , getAvailableTasks , completeProject};

