const config = require("./config");
const AiUsage = require("./Models/AiUsage");

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

const askAI = async (prompt) => {
  const response = await fetch(`${config.aiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(config.aiApiKey && { Authorization: `Bearer ${config.aiApiKey}` }),
    },
    body: JSON.stringify({
      model: config.aiModel,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(config.aiTimeoutMs),
  });
  if (!response.ok) throw new Error(`AI service returned ${response.status}`);
  return (await response.json())?.choices?.[0]?.message?.content || "";
};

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

// Counts one use and says whose daily limit it broke: "user", "site" or neither.
// Keeps a hosted AI service inside its free plan. Local Ollama has no limit.
const countUse = async (kind, user, perUser, perDay) => {
  if (!config.aiApiKey) return null;
  const day = `${new Date().toISOString().slice(0, 10)}${kind}`;
  if ((await addOne(`${day}|${user._id}`)) > perUser) return "user";
  // Anyone can open a demo, so together they get at most half the allowance.
  if (user.demo && (await addOne(`${day}|demo`)) > perDay / 2) return "site";
  if ((await addOne(day)) > perDay) return "site";
  return null;
};

module.exports = { askAI, countUse };
