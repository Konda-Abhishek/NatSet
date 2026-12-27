const mongoose = require("mongoose");

// No real money moves: payments use Razorpay test keys, or are only recorded
// here when no keys are set. Rows only go from pending to paid.
const payoutSchema = new mongoose.Schema({
  projectId: { type: String, required: true },
  taskId: { type: Number, required: true },
  freelancerId: { type: String, required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ["pending", "paid"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
  paidAt: Date,
  orderId: String,
  paymentId: String,
  // Only set in demos, which the database deletes when they expire.
  expiresAt: { type: Date, expires: 0 },
});

payoutSchema.index({ projectId: 1, taskId: 1 }, { unique: true });

module.exports = mongoose.model("Payout", payoutSchema);
