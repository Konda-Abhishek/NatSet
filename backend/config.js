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
  ollamaUrl: env.OLLAMA_URL || "http://localhost:11434",
  ollamaModel: env.OLLAMA_MODEL || "llama2",
  ollamaTimeoutMs: Number(env.OLLAMA_TIMEOUT_MS) || 180000,
  defaultTasks: Number(env.DEFAULT_TASKS) || 5,
  maxTasks: Number(env.MAX_TASKS) || 10,
  loginMaxAttempts: Number(env.LOGIN_MAX_ATTEMPTS) || 10,
  loginWindowMinutes: Number(env.LOGIN_WINDOW_MINUTES) || 15,
  trustProxy: Number(env.TRUST_PROXY) || 0,
  pageSize: Number(env.PAGE_SIZE) || 12,
};
