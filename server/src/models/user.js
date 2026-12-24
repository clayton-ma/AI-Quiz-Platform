import mongoose from "mongoose";
import bcrypt from "bcrypt";

/**
 * @typedef {Object} User
 * @property {string} email - Unique primary email for login.
 * @property {string} password - Hashed password string.
 * @property {string} firstname - User's given name.
 * @property {string} lastname - User's family name.
 * @property {string} status - Account status (pending, active, inactive).
 * @property {string} role - "user" or "admin". Admins review past-paper templates.
 */

/** @type {Schema} */
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  firstname: {
    type: String,
    required: true,
  },
  lastname: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "active", "inactive"],
    required: true,
    default: "pending",
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
});

/** Query helper to find user by email */
userSchema.query.byEmail = function (email) {
  return this.where({ email });
};

/**
 * Pre-save middleware to hash the password.
 * Checks if the password was modified before running the hashing algorithm.
 */
userSchema.pre("save", { document: true, query: false }, async function () {
  if (!this.isModified("password")) return;
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  } catch (err) {
    throw new Error(err);
  }
});

/**
 * Compares a plain text password with the stored hashed password.
 * @param {string} candidatePassword - The plain text password to check.
 * @returns {Promise<boolean>} True if passwords match, false otherwise.
 */
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;
