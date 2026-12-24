const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const ensureAuthenticated = require("../Middlewares/EnsureAuthenticated");
const requireRole = require("../Middlewares/RequireRole");

const {
  getAllTasks,
  getTaskById,
  updateTaskStatus,
  getAvailableTasks,
  assignProject,
  getMyProjects,
} = require("../Controllers/TaskController.js");
const {
  getStats,
  deleteProject,
  releaseProject,
  rateProject,
  getMessages,
  sendMessage,
} = require("../Controllers/ProjectController.js");

router.use(ensureAuthenticated);
router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ error: "Project not found" });
  }
  next();
});

router.get("/available", requireRole("freelancer"), getAvailableTasks);
router.get("/stats", getStats);
router.get("/mine", requireRole("freelancer"), getMyProjects);
router.get("/", requireRole("client"), getAllTasks);
router.get("/:id", getTaskById);
router.patch("/:id/assign", requireRole("freelancer"), assignProject);
router.patch("/:id", updateTaskStatus);
router.patch("/:id/release", releaseProject);
router.patch("/:id/rating", requireRole("client"), rateProject);
router.delete("/:id", requireRole("client"), deleteProject);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);


module.exports = router;
