import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/user.js";
import { body, validationResult } from "express-validator";

dotenv.config();

/**
 * Validation rules for new user registration.
 * Ensures email format, password strength, and valid roles (student/teacher).
 * Password must be ≥ 8 chars with upper, lower, and numbers.
 * @returns {Array} Array of express-validator middlewares.
 */
const newuserValidator = [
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

/**
 * Registers a new user account.
 * Handles both fresh registrations and activating existing "pending" accounts.
 * @param {import('express').Request} req - Express request object containing registration details.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} 201 (Success) or 400 (Validation failure/Email taken).
 */
export const register = [
  newuserValidator,
  asyncHandler(async (req, res) => {
    // Check validation results from newuserValidator
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Verify uniqueness of the email address
    const existingUser = await User.findOne().byEmail(req.body.email);

    // If account exists and is already active/inactive (not pending), block registration
    if (existingUser && existingUser.status !== "pending") {
      return res.status(400).json({ errors: "Email is already taken" });
    }

    // If account is "pending", update details and activate it
    if (existingUser && existingUser.status === "pending") {
      existingUser.firstname = req.body.firstname;
      existingUser.lastname = req.body.lastname;
      existingUser.password = req.body.password;
      existingUser.status = "active";
      await existingUser.save();
    } else if (!existingUser) {
      // Create a brand new active user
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
 * Authenticates user credentials and issues a JWT.
 * Verifies that the account is "active" before granting access.
 * @param {import('express').Request} req - Express request object containing email and password.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} 200 (JWT Token), 400 (Validation error), or 401 (Unauthorized).
 */
export const login = [
  // Validate login input format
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

    // Locate user by email and explicitly include password for comparison
    const user = await User.findOne().byEmail(email).select("+password");

    // Check if user exists and password is valid
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ errors: "Invalid credentials" });
    }

    // Ensure the account has been activated
    if (user.status !== "active") {
      return res.status(401).json({ errors: "User is not active" });
    }

    // Generate JWT payload with identification and authorization (role)
    const token = jwt.sign(
      { user_id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "2h" },
    );

    // Return the bearer token
    res.status(200).json({ token });
  }),
];
