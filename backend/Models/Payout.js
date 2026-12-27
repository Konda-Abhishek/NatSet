const mongoose = require("mongoose");

// No real money moves: payments use Razorpay test keys, or are only recorded
// here when no keys are set. escrow.js moves them from one status to the next.
const payoutSchema = new mongoose.Schema({
  projectId: { type: String, required: true },
  taskId: { type: Number, required: true },
  // Set when the money is released: a client can pay before anyone claims.
  freelancerId: String,
  amount: { type: Number, required: true },
  status: { type: String, enum: ["pending", "held", "paid", "refunding", "refunded"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
  paidAt: Date,
  orderId: String,
  paymentId: String,
  // Only set in demos, which the database deletes when they expire.
  expiresAt: { type: Date, expires: 0 },
});

payoutSchema.index({ projectId: 1, taskId: 1 }, { unique: true });

module.exports = mongoose.model("Payout", payoutSchema);
