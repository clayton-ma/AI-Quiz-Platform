import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { isEmailFormat } from "../utils/dataValidation.js";

/**
 * @typedef {Object} User
 * @property {string} email - Unique primary email for login.
 * @property {string} password - Hashed password string.
 * @property {string} first_name - User's given name.
 * @property {string} last_name - User's family name.
 * @property {boolean} is_admin - Flag for administrative privileges.
 */

/**
 * Mongoose schema definition for the User model.
 * @type {mongoose.Schema<User>}
 */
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
});

/** query helper to find user by email, verify email before looking up */
userSchema.query.byEmail = function (email) {
  if (!isEmailFormat(email)) {
    throw new Error("Invalid email format");
  }
  return this.where({ email });
};

/**
 * Pre-save middleware to hash the password.
 * Checks if the password was modified before running the hashing algorithm.
 * * @param {Function} next - Mongoose next middleware function.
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
 * * @param {string} candidatePassword - The plain text password to check.
 * @returns {Promise<boolean>} True if passwords match, false otherwise.
 */
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * User Model
 * @module User
 */
const User = mongoose.model("User", userSchema);
export default User;
