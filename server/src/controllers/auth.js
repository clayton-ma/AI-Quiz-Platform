import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/user.js";
import { body, validationResult } from "express-validator";

dotenv.config();

const newuserValidator = () => {
  return [
    body("email")
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Invalid email format"),
    body("password")
      .notEmpty()
      .withMessage("Password is required")
      .isStrongPassword({
        minLength: 8,
        minLowercase: 1,
        minUppercase: 1,
        minNumbers: 1,
        minSymbols: 0,
      })
      .withMessage(
        "Password must be at least 8 characters long and contain both upper and lower case letters and numbers",
      ),
    body("firstname")
      .notEmpty()
      .withMessage("First name is required")
      .isString()
      .withMessage("First name must be a string"),
    body("lastname")
      .notEmpty()
      .withMessage("Last name is required")
      .isString()
      .withMessage("Last name must be a string"),
    body("role")
      .notEmpty()
      .withMessage("Role is required")
      .isIn(["student", "teacher"])
      .withMessage("Role must be either student or teacher"),
  ];
};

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
export const register = [
  newuserValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Verify uniqueness of the email address
    const existingUser = await User.findOne().byEmail(req.body.email);
    if (existingUser && existingUser.status !== "pending") {
      return res.status(400).json({ errors: "Email is already taken" });
    }
    if (existingUser && existingUser.status === "pending") {
      existingUser.firstname = req.body.firstname;
      existingUser.lastname = req.body.lastname;
      existingUser.password = req.body.password;
      existingUser.status = "active";
      await existingUser.save();
    } else if (!existingUser) {
      const user = new User({
        email: req.body.email,
        password: req.body.password,
        firstname: req.body.firstname,
        lastname: req.body.lastname,
        status: "active",
      });
      await user.save();
    }

    res.status(201).json({ message: "User registered successfully" });
  }),
];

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
export const login = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Locate user by email
    const user = await User.findOne().byEmail(email).select("+password");

    // Validate existence and password match
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ errors: "Invalid credentials" });
    }
    if (user.status !== "active") {
      return res.status(401).json({ errors: "User is not active" });
    }

    // Generate JWT with user ID and admin status
    const token = jwt.sign(
      { user_id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "2h" },
    );
    res.json({ token });
  }),
];
