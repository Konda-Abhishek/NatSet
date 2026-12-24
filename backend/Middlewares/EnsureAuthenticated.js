const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config");

const ensureAuthenticated = (req, res, next) => {
  const auth = req.headers.authorization;

  if (!auth) {
    return res.status(401).json({
      success: false,
      message: "No token provided",
    });
  }

  const token = auth.split(" ")[1];

  try {
    const decoded = jwt.verify(token, jwtSecret);

    req.user = decoded;

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
};

module.exports = ensureAuthenticated;
