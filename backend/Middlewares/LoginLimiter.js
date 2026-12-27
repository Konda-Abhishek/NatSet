const { loginMaxAttempts, loginWindowMinutes } = require("../config");

const WINDOW_MS = loginWindowMinutes * 60 * 1000;
// One address may try several accounts (a shared office), but not endlessly.
const ATTEMPTS_PER_IP = loginMaxAttempts * 5;

// Kept in memory: counts reset on restart and are per server process.
const attempts = new Map();

const current = (key) => {
  const entry = attempts.get(key);
  if (entry && entry.resetAt > Date.now()) return entry;
  const fresh = { count: 0, resetAt: Date.now() + WINDOW_MS };
  attempts.set(key, fresh);
  return fresh;
};

// Counts one more use of a key and returns the total in this window.
const hit = (key) => (current(key).count += 1);

setInterval(() => {
  for (const [key, entry] of attempts) {
    if (entry.resetAt <= Date.now()) attempts.delete(key);
  }
}, WINDOW_MS).unref();

const loginLimiter = (req, res, next) => {
  // Changing a password also asks for the current one, so it counts too.
  const email = req.user?.email || req.body.email;
  const accountKey = `${req.ip}|${email.toLowerCase()}`;
  const account = current(accountKey);
  const address = current(req.ip);

  const blocked = [
    account.count >= loginMaxAttempts && account,
    address.count >= ATTEMPTS_PER_IP && address,
  ].filter(Boolean);
  if (blocked.length > 0) {
    const waitMs = Math.max(...blocked.map((b) => b.resetAt)) - Date.now();
    res.set("Retry-After", String(Math.ceil(waitMs / 1000)));
    return res.status(429).json({
      message: `Too many attempts. Try again in ${Math.ceil(waitMs / 60000)} minutes.`,
      success: false,
    });
  }

  // Counted before the password check so parallel guesses cannot slip by.
  account.count += 1;
  address.count += 1;
  res.on("finish", () => {
    if (res.statusCode !== 200) return;
    attempts.delete(accountKey);
    address.count = Math.max(0, address.count - 1);
  });
  next();
};

module.exports = loginLimiter;
module.exports.hit = hit;
