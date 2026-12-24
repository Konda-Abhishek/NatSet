const mongoose = require("mongoose");

// One counter per user per day, plus one for the whole site.
const aiUsageSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, expires: 0 },
});

module.exports = mongoose.model("AiUsage", aiUsageSchema);
