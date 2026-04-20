import User from "../models/user.js";
import asyncHandler from "express-async-handler";
import { body, validationResult } from "express-validator";

/**
 * Validation rules for user-related inputs.
 * Ensures lastname and firstname fields are present and are of the string type.
 */
const userValidator = [
  body("lastname")
    .notEmpty()
    .withMessage("Last name is required")
    .isString()
    .withMessage("Last name must be a string"),
  body("firstname")
    .notEmpty()
    .withMessage("First name is required")
    .isString()
    .withMessage("First name must be a string"),
];

/**
 * Retrieves a specific user by ID.
 * Restricted to the account owner.
 * @param {import('express').Request} req - Express request object containing `params.id`.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} Retrun 200 (User object), 403 (Forbidden), or 404 (Not Found).
 */
export const getUser = asyncHandler(async (req, res) => {
  // Finds user by ID extracted from the jwt middleware, excluing password
  const user = await User.findById(req.user.user_id).select("-password");

  // Reject request with 404 status code if the account is not found
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // Reject request with 403 status code if the account is not active
  if (user.status !== "active") {
    return res.status(403).json({ message: "Forbidden" });
  }

  // Return the email, firstname and lastname of user
  res.status(200).json({ message: "User found", data: user });
});

/**
 * Updates an existing user's details.
 * Users can update their first name and last name
 * * @param {import('express').Request} req - Express request object containing `params.id` and `body`.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} Return 200 (Updated user), 403 (Forbidden), or 404 (Not Found).
 */
export const updateUser = [
  // Validate request body parameters
  userValidator,
  asyncHandler(async (req, res) => {
    // Check for validation errors from userValidator
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    // Verify the user exists in the database using the ID from the JWT middleware
    const user = await User.findById(req.user.user_id);
    if (user == null) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update user details and return the modified document
    const updatedUser = await User.findByIdAndUpdate(
      { _id: req.user.user_id },
      {
        $set: {
          lastname: req.body.lastname,
          firstname: req.body.firstname,
        },
      },
      // 'new: true' returns the updated document; 'runValidators: true' ensures schema compliance
      { new: true, runValidators: true },
    );

    // Return the updated user object with a 200 Success status
    res.status(200).json({ message: "User updated successfully", data: User });
  }),
];
