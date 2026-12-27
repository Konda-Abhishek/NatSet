const Task = require("../Models/Tasks.js");
const config = require("../config");
const { checkWork } = require("../workChecker");
const { withPayouts } = require("./TaskController.js");

// Runs the AI check when the automatic one did not finish.
const checkSubmission = async (req, res) => {
  const { id, taskId } = req.params;
  try {
    const project = await Task.findById(id);
    if (!project) return res.status(404).json({ error: "Project not found" });
    if (project.clientId !== req.user._id) {
      return res.status(403).json({ error: "This is not your project" });
    }
    const task = project.tasks.find((t) => t.id === Number(taskId));
    if (!task) return res.status(404).json({ error: "Task not found" });
    if (task.status !== "submitted" || config.aiChecksPerDay === 0) {
      return res.status(409).json({ error: "There is nothing to check" });
    }
    if (!task.submission.check) {
      const limit = await checkWork(id, task, req.user._id);
      if (limit) {
        return res.status(429).json({
          error: "Today's AI checks are used up. You can still review the work yourself.",
        });
      }
    }
    res.json(await withPayouts(await Task.findById(id)));
  } catch (err) {
    console.error("AI check failed:", err.message);
    res.status(503).json({
      error: "The AI check is unavailable. You can still review the work yourself.",
    });
  }
};

module.exports = { checkSubmission };
