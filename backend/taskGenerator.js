const config = require("./config");

const FIELDS = ["Summary", "Scope", "Inputs", "Deliverable", "Price"];

const buildPrompt = (goal, budget, count) => {
  const format = Array.from(
    { length: count },
    (_, i) => `${i + 1}. Task Title
Summary: One sentence describing the deliverable.
Scope: What exactly needs to be done.
Inputs: What the freelancer needs to start (designs, APIs, credentials, etc.).
Deliverable: The specific file, feature, or artifact they hand back.
Price: number only, no symbols`,
  ).join("\n\n");

  return `You are a project manager breaking down a client's goal into exactly ${count} freelancer-ready tasks.

Goal: "${goal}"

Each task must be written as a clear work order that a freelancer can pick up and execute independently, with no prior context assumed.

Requirements:
- Each task is self-contained with a defined scope, so a freelancer knows exactly what to build or deliver
- Include acceptance criteria (what "done" looks like) for each task
- Specify any inputs the freelancer will need (e.g. designs, APIs, credentials, assets)
- Tasks must be logically sequenced so output of one can feed into the next
- Every task, including the last, must produce a concrete deliverable. No vague tasks like "research", "set up", "review", "finalization", or "launch"
- Written in plain, professional language a non-technical client could also understand
- Total budget for this project is ${budget}. Allocate it across the tasks based on complexity. Higher complexity = higher price.

Output format strictly (follow this exactly, no deviations):
Project Title: A short 5-word max professional title for this project.

${format}

Only output the list. No intros, no explanations, no extra commentary.`;
};

const extractField = (block, name) => {
  const match = block.match(
    new RegExp(`${name}:\\s*([\\s\\S]*?)(?=\\n\\s*(?:${FIELDS.join("|")}):|$)`, "i"),
  );
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
};

// Scales prices so they add up to the budget exactly, to the cent.
const fitToBudget = (prices, budget) => {
  const total = prices.reduce((sum, p) => sum + p, 0);
  const cents = Math.round(budget * 100);
  let left = cents;
  return prices.map((price, i) => {
    if (i === prices.length - 1) return left / 100;
    const share = total > 0 ? price / total : 1 / prices.length;
    // Whole units where the budget allows, so prices stay readable.
    const step = budget >= prices.length * 10 ? 100 : 1;
    const amount = Math.floor((share * cents) / step) * step;
    left -= amount;
    return amount / 100;
  });
};

const readPrice = (value) =>
  Number(value.match(/\d[\d,]*(?:\.\d+)?/)?.[0].replace(/,/g, "")) || 0;

const parseAIResponse = (reply, goal, budget, count) => {
  // Many models add bold text and headings even when told not to.
  const text = reply.replace(/\*\*/g, "").replace(/^\s*#+\s*/gm, "");
  const title = text.match(/^\s*Project Title:\s*(.+)/im)?.[1].trim();
  const tasks = text
    .split(/(?=^\s*\d+\.\s)/m)
    .map((block) => {
      const heading = block.match(/^\s*\d+\.\s+(.+)/)?.[1];
      if (!heading) return null;
      return {
        title: heading.trim().replace(/^Task Title:\s*/i, ""),
        summary: extractField(block, "Summary"),
        scope: extractField(block, "Scope"),
        inputs: extractField(block, "Inputs"),
        deliverable: extractField(block, "Deliverable"),
        price: readPrice(extractField(block, "Price")),
      };
    })
    .filter(Boolean)
    .slice(0, count);

  const prices = fitToBudget(tasks.map((t) => t.price), budget);
  return {
    title: title || goal.slice(0, 60),
    tasks: tasks.map((task, i) => ({ ...task, id: i + 1, price: prices[i] })),
  };
};

const generateTasks = async (goal, budget, count) => {
  const response = await fetch(`${config.aiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(config.aiApiKey && { Authorization: `Bearer ${config.aiApiKey}` }),
    },
    body: JSON.stringify({
      model: config.aiModel,
      messages: [{ role: "user", content: buildPrompt(goal, budget, count) }],
    }),
    signal: AbortSignal.timeout(config.aiTimeoutMs),
  });
  if (!response.ok) throw new Error(`AI service returned ${response.status}`);
  const aiResponse =
    (await response.json())?.choices?.[0]?.message?.content || "";
  return { aiResponse, ...parseAIResponse(aiResponse, goal, budget, count) };
};

module.exports = { generateTasks, parseAIResponse };
