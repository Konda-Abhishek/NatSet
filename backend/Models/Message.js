const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  projectId: { type: String, required: true },
  // Ties the thread to one freelancer, so a later one cannot read it.
  freelancerId: { type: String, required: true },
  senderId: { type: String, required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  // Only set in demos, which the database deletes when they expire.
  expiresAt: { type: Date, expires: 0 },
});

messageSchema.index({ projectId: 1, freelancerId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
