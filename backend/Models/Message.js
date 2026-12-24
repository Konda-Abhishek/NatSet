const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  projectId: { type: String, required: true },
  // Ties the thread to one freelancer, so a later one cannot read it.
  freelancerId: { type: String, required: true },
  senderId: { type: String, required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ projectId: 1, freelancerId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
