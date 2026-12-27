const joi = require("joi");
const Task = require("../Models/Tasks.js");
const { reviewsFor, saveReview } = require("../reviews");

const reviewSchema = joi.object({
  rating: joi.number().integer().min(1).max(5).required(),
  text: joi.string().trim().max(1000).allow("").default(""),
});

// Loads the project for one of its two people, or sends the error itself.
const findProject = async (req, res) => {
  const project = await Task.findById(req.params.id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
  } else if (![project.clientId, project.freelancerId].includes(req.user._id)) {
    res.status(403).json({ error: "This is not your project" });
  } else {
    return project;
  }
};

const getReviews = async (req, res) => {
  try {
    const project = await findProject(req, res);
    if (project) res.json(reviewsFor(project, req.user.role));
  } catch (err) {
    res.status(500).json({ error: "Could not load the reviews" });
  }
};

const reviewProject = async (req, res) => {
  const { error, value } = reviewSchema.validate(req.body ?? {});
  if (error) return res.status(400).json({ error: error.message });
  try {
    const project = await findProject(req, res);
    if (!project) return;
    if (project.projectStatus !== "completed") {
      return res.status(409).json({ error: "Finish the project before reviewing" });
    }
    const saved = await saveReview(project, req.user.role, value);
    if (!saved) {
      return res.status(409).json({ error: "Reviews for this project can't be changed any more" });
    }
    res.json(reviewsFor(saved, req.user.role));
  } catch (err) {
    console.error("Saving a review failed:", err.message);
    res.status(500).json({ error: "Could not save your review" });
  }
};

module.exports = { getReviews, reviewProject };
