const User = require("../Models/User");
const { createDemo } = require("../demo");
const { hit } = require("../Middlewares/LoginLimiter");
const { openSession } = require("./AuthController");

const PER_ADDRESS = 10;
// Keeps abandoned demos from filling the free database.
const MOST_ACCOUNTS = 400;

const startDemo = async (req, res) => {
  const role = req.body?.role === "freelancer" ? "freelancer" : "client";
  try {
    if (
      hit(`demo|${req.ip}`) > PER_ADDRESS ||
      (await User.countDocuments({ demo: { $exists: true } })) >= MOST_ACCOUNTS
    ) {
      return res.status(429).json({ error: "The demo is busy. Please try again later." });
    }
    res.status(201).json(openSession((await createDemo())[role]));
  } catch (err) {
    console.error("Starting a demo failed:", err.message);
    res.status(500).json({ error: "The demo could not start. Please try again." });
  }
};

// Shows the same demo from the other person's side.
const switchDemo = async (req, res) => {
  if (!req.user.demo) return res.status(403).json({ error: "This is not a demo" });
  try {
    const other = await User.findOne({ demo: req.user.demo, role: { $ne: req.user.role } });
    if (!other) return res.status(401).json({ error: "This demo has ended" });
    res.json(openSession(other));
  } catch (err) {
    console.error("Switching a demo failed:", err.message);
    res.status(500).json({ error: "Could not switch sides. Please try again." });
  }
};

module.exports = { startDemo, switchDemo };
