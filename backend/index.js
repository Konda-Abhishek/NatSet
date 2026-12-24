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
const { generateTasks } = require("./taskGenerator");

const app = express();

// Behind a proxy, req.ip is only the real visitor when this is set.
app.set("trust proxy", config.trustProxy);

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

app.post("/chat", ensureAuthenticated, requireRole("client"), async (req, res) => {
  const { error, value } = chatSchema.validate(req.body ?? {});
  if (error) return res.status(400).json({ error: error.message });
  const { goal, budget, taskCount } = value;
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
      error: "Task generation is unavailable. Check that Ollama is running.",
    });
  }
});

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
    });
    res.json({ success: true, id: savedTask._id });
  } catch (err) {
    console.error("Save error:", err.message);
    res.status(500).json({ error: "Failed to save" });
  }
});

if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`Backend running on port ${config.port}`);
    console.log(`Using Ollama model ${config.ollamaModel} at ${config.ollamaUrl}`);
  });
}

module.exports = app;
