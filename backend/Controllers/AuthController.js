const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const UserModel = require("../Models/User"); 
const Task = require("../Models/Tasks");
const { jwtSecret, jwtExpiresIn } = require("../config");


// Compared against when the email is unknown, so both cases take as long.
const UNKNOWN_USER_HASH = bcrypt.hashSync("no such user", 10);

const signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const user = await UserModel.findOne({ email });
    if (user) {
      return res.status(409).json({
        message: "User exists already, please login!",
        success: false,
      });
    }

    const userModel = new UserModel({ name, email, role });
    userModel.password = await bcrypt.hash(password, 10);

    await userModel.save();

    res.status(201).json({
      message: "Signup successful",
      success: true,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Internal server error",
      success: false,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findOne({ email });

    const isMatch = await bcrypt.compare(
      password,
      user?.password || UNKNOWN_USER_HASH,
    );
    if (!user || !isMatch) {
      return res.status(401).json({
        message: "Wrong email or password",
        success: false,
      });
    }

    
    const jwtToken = jwt.sign(
      { email: user.email, _id: user._id, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpiresIn },
    );

    res.status(200).json({
      message: "Login successful",
      success: true,
      jwtToken,
      email,
      name: user.name,
      role: user.role,
      _id: user._id,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Internal server error",
      success: false,
    });
  }
};
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await UserModel.findById(id);
    if (!user) return res.status(404).json({ error: "User not found" });
    const [ratings] = await Task.aggregate([
      { $match: { freelancerId: id, rating: { $exists: true } } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    res.json({
      name: user.name,
      role: user.role,
      rating: ratings ? Math.round(ratings.average * 10) / 10 : null,
      ratingCount: ratings?.count || 0,
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

module.exports = {
  signup,
  login,
  getUserById,
};
