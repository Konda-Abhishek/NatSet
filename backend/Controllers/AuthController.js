const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const UserModel = require("../Models/User"); 
const Task = require("../Models/Tasks");
const { jwtSecret, jwtExpiresIn } = require("../config");


// Compared against when the email is unknown, so both cases take as long.
const UNKNOWN_USER_HASH = bcrypt.hashSync("no such user", 10);

// What the browser needs to stay signed in as this user.
const openSession = (user) => ({
  message: "Login successful",
  success: true,
  jwtToken: jwt.sign(
    { email: user.email, _id: user._id, role: user.role, ...(user.demo && { demo: user.demo }) },
    jwtSecret,
    // A demo login ends when its data is deleted.
    { expiresIn: user.demo ? Math.max(1, Math.floor((user.expiresAt - Date.now()) / 1000)) : jwtExpiresIn },
  ),
  email: user.email,
  name: user.name,
  role: user.role,
  _id: user._id,
  demo: Boolean(user.demo),
});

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

    res.status(200).json(openSession(user));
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

const getMe = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user._id, "name email role -_id");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }
};

const changeName = async (req, res) => {
  try {
    const { name } = req.body;
    await UserModel.updateOne({ _id: req.user._id }, { name });
    res.json({ name });
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await UserModel.findById(req.user._id);
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      // Not 401: the browser would take that as an expired login.
      return res.status(400).json({ message: "Your current password is wrong" });
    }
    await UserModel.updateOne(
      { _id: user._id },
      { password: await bcrypt.hash(newPassword, 10) },
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = {
  openSession,
  getMe,
  changeName,
  changePassword,
  signup,
  login,
  getUserById,
};
