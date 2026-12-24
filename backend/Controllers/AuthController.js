const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const UserModel = require("../Models/User"); 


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

    
    if (!user) {
      return res.status(404).json({
        message: "User doesn't exist! please signup!",
        success: false,
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials please try again!",
        success: false,
      });
    }

    
    const jwtToken = jwt.sign(
      { email: user.email, _id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "24h" },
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
    res.json({ name: user.name, role: user.role });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

module.exports = {
  signup,
  login,
  getUserById,
};
