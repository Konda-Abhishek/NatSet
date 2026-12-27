const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const joi = require("joi");
const config = require("./config");
require("./Models/db.js");
const Task = require("./Models/Tasks.js");
const AuthRouter = require("./Routes/AuthRouter.js");
const TaskRouter = require("./Routes/TaskRouter.js");
const ensureAuthenticated = require("./Middlewares/EnsureAuthenticated");
const requireRole = require("./Middlewares/RequireRole");
const aiLimiter = require("./Middlewares/AiLimiter");
const { generateTasks } = require("./taskGenerator");
const { askAboutGoal } = require("./goalHelper");

const app = express();

// Behind a proxy, req.ip is only the real visitor when this is set.
app.set("trust proxy", config.trustProxy);

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  next();
});

app.use(cors({ origin: config.clientUrl }));
app.use(express.json());

app.get("/ping", (req, res) => res.send("pong"));

app.use("/auth", AuthRouter);
app.use("/projects", TaskRouter);

const chatSchema = joi.object({
  goal: joi.string().trim().max(2000).required(),
  budget: joi.number().positive().max(1e9).required(),
  taskCount: joi.number().integer().min(1).max(config.maxTasks).default(config.defaultTasks),
});

const validateChat = (req, res, next) => {
  const { error, value } = chatSchema.validate(req.body ?? {});
  if (error) return res.status(400).json({ error: error.message });
  req.body = value;
  next();
};

app.post("/chat", ensureAuthenticated, requireRole("client"), validateChat, aiLimiter(), async (req, res) => {
  const { goal, budget, taskCount } = req.body;
  try {
    const plan = await generateTasks(goal, budget, taskCount);
    if (plan.tasks.length === 0) {
      return res.status(502).json({
        error: "The AI reply had no usable tasks. Please try again.",
      });
    }
    res.json({ success: true, data: { prompt: goal, ...plan } });
  } catch (err) {
    console.error("Task generation failed:", err.message);
    res.status(503).json({
      error: config.aiApiKey
        ? "The AI service is busy or unavailable. Please try again later."
        : "Task generation is unavailable. Check that Ollama is running.",
    });
  }
});

app.post(
  "/chat/questions",
  ensureAuthenticated,
  requireRole("client"),
  (req, res, next) => {
    const { error, value } = chatSchema.extract("goal").validate(req.body?.goal);
    if (error) return res.status(400).json({ error: "Write your goal first" });
    req.body = { goal: value };
    next();
  },
  aiLimiter("questions"),
  async (req, res) => {
    try {
      res.json({ questions: await askAboutGoal(req.body.goal) });
    } catch (err) {
      console.error("Goal questions failed:", err.message);
      res.status(503).json({ error: "The AI has no questions right now. You can still create the plan." });
    }
  },
);

// Accepts only real calendar days written as YYYY-MM-DD.
const isoDay = (value, helpers) => {
  const date = new Date(`${value}T00:00:00Z`);
  const isReal = !isNaN(date) && date.toISOString().slice(0, 10) === value;
  return isReal ? value : helpers.error("any.invalid");
};

const text = joi.string().trim().max(5000).allow("");
const saveSchema = joi.object({
  prompt: text,
  title: joi.string().trim().max(200).required(),
  aiResponse: joi.string().allow(""),
  dueDate: joi.string().allow("").custom(isoDay, "date check"),
  tasks: joi
    .array()
    .min(1)
    .max(config.maxTasks)
    .required()
    .items(
      joi.object({
        title: joi.string().trim().max(200).required(),
        summary: text,
        scope: text,
        inputs: text,
        deliverable: text,
        price: joi.number().min(0).max(1e9).precision(2).required(),
      }),
    ),
});

app.post("/save", ensureAuthenticated, requireRole("client"), async (req, res) => {
  // Unknown fields are dropped: status and ownership are never the browser's.
  const { error, value } = saveSchema
    .required()
    .validate(req.body?.data, { stripUnknown: true });
  if (error) return res.status(400).json({ error: error.message });
  try {
    const savedTask = await Task.create({
      ...value,
      tasks: value.tasks.map((task, i) => ({ ...task, id: i + 1 })),
      createdAt: new Date().toISOString(),
      clientId: req.user._id,
      ...(req.user.demo && { demo: req.user.demo, expiresAt: new Date(req.user.exp * 1000) }),
    });
    res.json({ success: true, id: savedTask._id });
  } catch (err) {
    console.error("Save error:", err.message);
    res.status(500).json({ error: "Failed to save" });
  }
});

// When the frontend has been built, one server hosts the whole site.
const site = path.join(__dirname, "..", "frontend", "dist");
const sitePage = path.join(site, "index.html");
if (fs.existsSync(sitePage)) {
  app.use("/assets", express.static(path.join(site, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
  app.use(express.static(site));
  // Page addresses like /client/home are handled by the frontend's router.
  app.use((req, res, next) =>
    req.method === "GET" && req.accepts(["json", "html"]) === "html"
      ? res.sendFile(sitePage)
      : next(),
  );
}
app.use((req, res) => res.status(404).json({ error: "Not found" }));

if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`Backend running on port ${config.port}`);
    console.log(`Using AI model ${config.aiModel} at ${config.aiBaseUrl}`);
  });
}

module.exports = app;
