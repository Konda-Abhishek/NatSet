const joi = require("joi");

const nameRule = joi.string().max(100).min(4).required();
// bcrypt ignores everything after 72 bytes.
const passwordRule = joi.string().min(8).max(72, "utf8").required();

const signupValidation = (req, res, next) => {
  const schema = joi.object({
    name: nameRule,
    email: joi.string().email().required(),
    password: passwordRule,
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

const check = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body ?? {});
  if (error) return res.status(400).json({ message: error.message });
  next();
};
const nameValidation = check(joi.object({ name: nameRule }));
const passwordValidation = check(
  joi.object({
    currentPassword: joi.string().max(100).required(),
    newPassword: passwordRule,
  }),
);

module.exports = {
  nameValidation,
  passwordValidation,
  signupValidation,
  loginValidation,
};
