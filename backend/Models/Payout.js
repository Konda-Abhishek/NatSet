const mongoose = require("mongoose");

// Simulated ledger: no money moves, rows only go from pending to paid.
const payoutSchema = new mongoose.Schema({
  projectId: { type: String, required: true },
  taskId: { type: Number, required: true },
  freelancerId: { type: String, required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ["pending", "paid"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
  paidAt: Date,
});

payoutSchema.index({ projectId: 1, taskId: 1 }, { unique: true });

module.exports = mongoose.model("Payout", payoutSchema);
