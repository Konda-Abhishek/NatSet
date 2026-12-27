const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum : ["client" , "freelancer"],
    default : "client"
  },
  // Projects a freelancer saved for later.
  savedProjects: [String],
  // Only demo records have these. The database deletes them when they expire.
  demo: String,
  expiresAt: { type: Date, expires: 0 },
});

const UserModel = mongoose.model("users", UserSchema);
module.exports = UserModel;
