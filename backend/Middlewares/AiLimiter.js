const { countUse } = require("../ai");
const config = require("../config");

const LIMIT_MESSAGES = {
  user: "You have used today's AI help. Please come back tomorrow.",
  site: "The site has used today's AI help. Please come back tomorrow.",
};

// Each kind of use has its own count, with the same limits.
const aiLimiter = (kind = "") => async (req, res, next) => {
  try {
    const limit = await countUse(kind, req.user, config.aiPlansPerUser, config.aiPlansPerDay);
    if (limit) return res.status(429).json({ error: LIMIT_MESSAGES[limit] });
    next();
  } catch (err) {
    console.error("AI limit check failed:", err.message);
    res.status(503).json({ error: "The AI is unavailable right now." });
  }
};

module.exports = aiLimiter;
