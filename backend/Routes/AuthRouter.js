const {
  signupValidation,
  loginValidation,
  nameValidation,
  passwordValidation,
} = require("../Middlewares/AuthValidation");
const {
  signup,
  login,
  getUserById,
  getMe,
  changeName,
  changePassword,
} = require("../Controllers/AuthController");
const { startDemo, switchDemo } = require("../Controllers/DemoController");

const loginLimiter = require("../Middlewares/LoginLimiter");
const ensureAuthenticated = require("../Middlewares/EnsureAuthenticated");

const router = require("express").Router();
router.post("/signup", signupValidation, signup);
router.post("/login", loginValidation, loginLimiter, login);
router.get("/users/:id", ensureAuthenticated, getUserById);
router.get("/me", ensureAuthenticated, getMe);
router.patch("/me", ensureAuthenticated, nameValidation, changeName);
router.patch("/me/password", ensureAuthenticated, passwordValidation, loginLimiter, changePassword);
router.post("/demo", startDemo);
router.post("/demo/switch", ensureAuthenticated, switchDemo);
module.exports = router;
