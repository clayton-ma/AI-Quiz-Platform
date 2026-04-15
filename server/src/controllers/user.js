import User from "../models/user.js";
import asyncHandler from "express-async-handler";
import { body, validationResult } from "express-validator";

const userValidator = () => {
  return [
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
};

/**
 * Retrieves a specific user by ID.
 * Restricted to Admins or the account owner.
 * * @param {import('express').Request} req - Express request object containing `params.id`.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} 200 (User object), 403 (Forbidden), or 404 (Not Found).
 */
export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.user_id).select("-password");
  if (!user) {
    return res.status(404).json({ errors: "User not found" });
  }
  if (user.status !== "active") {
    return res.status(403).json({ errors: "Forbidden" });
  }

  res.json(user);
});

/**
 * Updates an existing user's details.
 * Users can update themselves; only admins can promote/demote status.
 * * @param {import('express').Request} req - Express request object containing `params.id` and `body`.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>} 200 (Updated user), 403 (Forbidden), or 404 (Not Found).
 */
export const updateUser = [
  userValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.user.user_id);
    if (user == null) {
      return res.status(404).json({ errors: "User not found" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      { _id: req.user.user_id },
      {
        $set: {
          lastname: req.body.lastname,
          firstname: req.body.firstname,
        },
      },
      { new: true, runValidators: true },
    );

    res.status(200).json(updatedUser);
  }),
];

// /**
//  * Deletes a user from the database.
//  * Restricted to Admins or the account owner.
//  * * @param {import('express').Request} req - Express request object containing `params.id`.
//  * @param {import('express').Response} res - Express response object.
//  * @returns {Promise<void>} 204 (No Content), 403 (Forbidden), or 404 (Not Found).
//  */
// export const deleteUser = asyncHandler(async (req, res) => {
//   // if (!req.user.is_admin && req.params.id !== req.user.user_id) {
//   //   return res.status(403).json({ errors: "Forbidden" });
//   // }

//   const user = await User.findByIdAndDelete(req.user.user_id);
//   if (!user) {
//     return res.status(404).json({ errors: "User not found" });
//   }

//   res.status(204).send();
// });

// // MAY NOT NEED
// /**
//  * Retrieves a list of users.
//  * If the requester is an admin, returns all users.
//  * If the requester is a standard user, returns only their own profile.
//  * * @param {import('express').Request} req - Express request object.
//  * @param {import('express').Response} res - Express response object.
//  * @returns {Promise<void>} Returns a JSON array of users or a single user object.
//  */
// export async function listUsers(req, res) {
//   try {
//     if (req.user.is_admin) {
//       const users = await User.find().select("-password");
//       return res.json(users);
//     }

//     const user = await User.findById(req.user.user_id).select("-password");
//     res.json(user);
//   } catch (err) {
//     res.status(500).json({ errors: err.message });
//   }
// }

// /**
//  * Creates a new user in the database.
//  * * @access Admin Only
//  * @param {import('express').Request} req - Express request object containing `body` (username, password, is_admin).
//  * @param {import('express').Response} res - Express response object.
//  * @returns {Promise<void>} 201 (Created user), 400 (Duplicate username), or 403 (Unauthorized).
//  */
// export async function createUser(req, res) {
//   try {
//     if (!req.user.is_admin) {
//       return res.status(403).json({ errors: "Admin only" });
//     }

//     const { username, password, is_admin } = req.body;

//     const existing = await User.findOne({ username });
//     if (existing) {
//       return res.status(400).json({ errors: "Username already exists" });
//     }

//     const user = new User({ username, password, is_admin });
//     await user.save();

//     res.status(201).json({
//       _id: user._id,
//       username: user.username,
//       is_admin: user.is_admin,
//       uploaded_bytes: user.uploaded_bytes,
//     });
//   } catch (err) {
//     res.status(500).json({ errors: err.message });
//   }
// }
