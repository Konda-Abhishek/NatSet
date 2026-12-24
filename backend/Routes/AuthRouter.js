const {
  signupValidation,
  loginValidation,
} = require("../Middlewares/AuthValidation");
const { signup, login, getUserById } = require("../Controllers/AuthController");

const ensureAuthenticated = require("../Middlewares/EnsureAuthenticated");

const router = require("express").Router();
router.post("/signup", signupValidation, signup);
router.post("/login", loginValidation, login);
router.get("/users/:id", ensureAuthenticated, getUserById);
module.exports = router;
