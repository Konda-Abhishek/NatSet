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
      description: String,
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
        note: String,
      },
    },
  ],
  freelancerId: String,
  clientId: String,
  projectStatus: {
    type: String,
    enum: ["open", "assigned", "completed"],
    default: "open",
  },
});

module.exports = mongoose.model("Task", taskSchema);
