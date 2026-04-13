import dotenv from "dotenv";
dotenv.config();

import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/user.js";
import { isEmailFormat } from "../utils/dataValidation.js";

/**
 * @desc    Register a new user account
 * @route   POST /api/users/register
 * @access  Public
 * @param   {Object} req - Express request object
 * @param   {Object} req.body - Registration data
 * @param   {string} req.body.email - User's unique email address
 * @param   {string} req.body.password - User's plain-text password
 * @param   {string} req.body.firstname - User's first name
 * @param   {string} req.body.lastname - User's last name
 * @param   {string} req.body.role - User's role
 * @returns {Object} 201 - Success message
 * @returns {Object} 400 - Error if email exists
 * @returns {Object} 400 - Error if invalid email format
 */
export const register = asyncHandler(async (req, res) => {
  const { email, password, firstname, lastname, role } = req.body;
  if (!email || !password || !firstname || !lastname || !role) {
    return res.status(400).json({ error: "All fields are required" });
  }
  if (!isEmailFormat(email)) {
    return res.status(400).json({ error: "Invalid email format" });
  }

  // Verify uniqueness of the email address
  const existingUser = await User.findOne().byEmail(email);
  if (existingUser) {
    return res.status(400).json({ error: "Email is already taken" });
  }

  const user = new User({ email, password, firstname, lastname, role });
  await user.save();
  res.status(201).json({ message: "User registered successfully" });
});

/**
 * @desc    Authenticate user and return JWT token
 * @route   POST /api/users/login
 * @access  Public
 * @param   {Object} req - Express request object
 * @param   {Object} req.body - Login credentials
 * @param   {string} req.body.email - Registered user email
 * @param   {string} req.body.password - User password
 * @returns {Object} 200 - Object containing the bearer token
 * @returns {Object} 401 - Error for invalid email or password
 * @returns {Object} 400 - Error for invalid email format
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!isEmailFormat(email)) {
    return res.status(400).json({ error: "Invalid email format" });
  }

  // Locate user by email
  const user = await User.findOne().byEmail(email);

  // Validate existence and password match
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  // Generate JWT with user ID and admin status
  const token = jwt.sign(
    { user_id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "2h" },
  );
  res.json({ token });
});
