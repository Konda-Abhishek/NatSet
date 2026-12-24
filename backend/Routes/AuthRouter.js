const {
  signupValidation,
  loginValidation,
} = require("../Middlewares/AuthValidation");
const { signup, login, getUserById } = require("../Controllers/AuthController");

const loginLimiter = require("../Middlewares/LoginLimiter");
const ensureAuthenticated = require("../Middlewares/EnsureAuthenticated");

const router = require("express").Router();
router.post("/signup", signupValidation, signup);
router.post("/login", loginValidation, loginLimiter, login);
router.get("/users/:id", ensureAuthenticated, getUserById);
module.exports = router;
