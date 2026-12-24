const AiUsage = require("../Models/AiUsage");
const config = require("../config");

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

const addOne = async (key) => {
  const usage = await AiUsage.findOneAndUpdate(
    { _id: key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date(Date.now() + TWO_DAYS_MS) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return usage.count;
};

// Keeps a hosted AI service inside its free plan. Local Ollama has no limit.
const aiLimiter = async (req, res, next) => {
  if (!config.aiApiKey) return next();
  const day = new Date().toISOString().slice(0, 10);
  try {
    if ((await addOne(`${day}|${req.user._id}`)) > config.aiPlansPerUser) {
      return res.status(429).json({
        error: "You have used today's AI plans. Please come back tomorrow.",
      });
    }
    if ((await addOne(day)) > config.aiPlansPerDay) {
      return res.status(429).json({
        error: "The site has used today's AI plans. Please come back tomorrow.",
      });
    }
    next();
  } catch (err) {
    console.error("AI limit check failed:", err.message);
    res.status(503).json({ error: "Task generation is unavailable right now." });
  }
};

module.exports = aiLimiter;
