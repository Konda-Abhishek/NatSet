const joi = require("joi");

const signupValidation = (req, res, next) => {
  const schema = joi.object({
    name: joi.string().max(100).min(4).required(),
    email: joi.string().email().required(),
    // bcrypt ignores everything after 72 bytes.
    password: joi.string().min(8).max(72, "utf8").required(),
    role: joi.string().valid("client", "freelancer").required(),
  });
  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ message: error.message });
  }
  next();
};
const loginValidation = (req, res, next) => {
  const schema = joi.object({
    email: joi.string().email().required(),
    password: joi.string().max(100).required(),
  });
  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ message: error.message });
  }
  next();
};

module.exports = {
  signupValidation,
  loginValidation,
};
