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
  completeProject,
} = require("../Controllers/TaskController.js");

router.use(ensureAuthenticated);
router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ error: "Project not found" });
  }
  next();
});

router.get("/available", requireRole("freelancer"), getAvailableTasks);
router.get("/", requireRole("client"), getAllTasks);
router.get("/:id", getTaskById);
router.patch("/:id/assign", requireRole("freelancer"), assignProject);
router.patch("/:id", updateTaskStatus);
router.patch("/:id/complete", requireRole("client"), completeProject);


module.exports = router;
