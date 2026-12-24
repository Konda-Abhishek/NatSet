const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const env = process.env;

const missing = ["MONGO_CONN", "JWT_SECRET"].filter((name) => !env[name]);
if (missing.length > 0) {
  throw new Error(`Set ${missing.join(" and ")} in backend/.env`);
}

module.exports = {
  mongoUrl: env.MONGO_CONN,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN || "24h",
  port: Number(env.PORT) || 3001,
  clientUrl: env.CLIENT_URL || "http://localhost:5173",
  // Any service with an OpenAI-style API works. The default is local Ollama.
  aiBaseUrl: (env.AI_BASE_URL || "http://localhost:11434/v1").replace(/\/+$/, ""),
  aiApiKey: env.AI_API_KEY || "",
  aiModel: env.AI_MODEL || "llama2",
  aiTimeoutMs: Number(env.AI_TIMEOUT_MS) || 180000,
  aiPlansPerUser: Number(env.AI_PLANS_PER_USER) || 5,
  aiPlansPerDay: Number(env.AI_PLANS_PER_DAY) || 50,
  defaultTasks: Number(env.DEFAULT_TASKS) || 5,
  maxTasks: Number(env.MAX_TASKS) || 10,
  loginMaxAttempts: Number(env.LOGIN_MAX_ATTEMPTS) || 10,
  loginWindowMinutes: Number(env.LOGIN_WINDOW_MINUTES) || 15,
  trustProxy: Number(env.TRUST_PROXY) || 0,
  pageSize: Number(env.PAGE_SIZE) || 12,
};
