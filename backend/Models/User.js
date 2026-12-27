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

// Compares text without looking at capital letters.
const ANY_CASE = { locale: "en", strength: 2 };
UserSchema.index({ email: 1 }, { name: "email_any_case", collation: ANY_CASE });
UserSchema.statics.ANY_CASE = ANY_CASE;

const UserModel = mongoose.model("users", UserSchema);
module.exports = UserModel;
