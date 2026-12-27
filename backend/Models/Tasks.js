const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  prompt: String,
  title: String,
  createdAt: String,
  aiResponse: String,
  tasks: [
    {
      id: Number,
      title: String,
      summary: String,
      scope: String,
      inputs: String,
      deliverable: String,
      price: Number,
      status: {
        type: String,
        enum: ["not_started", "in_progress", "submitted", "approved", "rejected"],
        default: "not_started",
      },
      submission: {
        text: String,
        link: String,
        submittedAt: String,
        // Accepted by itself after this, once the money is held.
        reviewBy: String,
        extended: Boolean,
        note: String,
        // What the AI made of it: advice for the client, never a decision.
        check: {
          type: { verdict: String, covered: String, missing: String, note: String },
          _id: false,
        },
      },
    },
  ],
  dueDate: String,
  // The client's rating and words, then the freelancer's. See reviews.js.
  rating: { type: Number, min: 1, max: 5 },
  clientReview: { text: String, at: Date },
  freelancerReview: { rating: { type: Number, min: 1, max: 5 }, text: String, at: Date },
  reviewsCloseAt: Date,
  freelancerId: String,
  clientId: String,
  projectStatus: {
    type: String,
    enum: ["open", "assigned", "completed"],
    default: "open",
  },
  // What happened and when. `task` is the title of the task it was about.
  history: [
    new mongoose.Schema(
      { event: String, task: String, amount: Number, at: { type: Date, default: Date.now } },
      { _id: false },
    ),
  ],
  // Only demo projects have these. Demos never mix with the real site.
  demo: String,
  expiresAt: { type: Date, expires: 0 },
});

module.exports = mongoose.model("Task", taskSchema);
