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
  saveProject,
  unsaveProject,
} = require("../Controllers/TaskController.js");
const { startPayment, confirmPayment, refundPayment, extendReview } = require("../Controllers/PaymentController.js");
const { checkSubmission } = require("../Controllers/CheckController.js");
const { getReviews, reviewProject } = require("../Controllers/ReviewController.js");
const {
  getStats,
  getReceipt,
  deleteProject,
  releaseProject,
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
router.put("/:id/save", requireRole("freelancer"), saveProject);
router.delete("/:id/save", requireRole("freelancer"), unsaveProject);
router.get("/:id/tasks/:taskId/receipt", getReceipt);
router.patch("/:id/assign", requireRole("freelancer"), assignProject);
router.patch("/:id", updateTaskStatus);
router.post("/:id/tasks/:taskId/check", requireRole("client"), checkSubmission);
router.post("/:id/tasks/:taskId/payment", requireRole("client"), startPayment);
router.post("/:id/tasks/:taskId/payment/confirm", requireRole("client"), confirmPayment);
router.post("/:id/tasks/:taskId/refund", requireRole("client"), refundPayment);
router.post("/:id/tasks/:taskId/extend", requireRole("client"), extendReview);
router.patch("/:id/release", releaseProject);
router.get("/:id/reviews", getReviews);
router.put("/:id/reviews", reviewProject);
router.delete("/:id", requireRole("client"), deleteProject);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);


module.exports = router;
