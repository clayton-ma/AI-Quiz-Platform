import asyncHandler from "express-async-handler";
import Attempt from "../models/attempt.js";

/**
 * Middleware to authorize access to a specific Quiz Attempt.
 * Ensures the requesting user is the owner of the attempt (Ownership-based access control).
 * @function authoriseAttemptAccess
 * @param {import('express').Request} req - Express request object.
 * Expected to have `req.params.attemptId` and `req.user.user_id`.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void | import('express').Response>}
 * Returns 404 if Attempt missing, 403 if user is not the owner.
 */
const authoriseAttemptAccess = asyncHandler(async (req, res, next) => {
  const { attemptId } = req.params;

  // 1. Retrieve the attempt and verify existence
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) return res.status(404).json({ message: "Attempt not found" });

  // 2. Validate ownership: Only the user who created the attempt can access it
  const userId = req.user.user_id;
  if (attempt.user_id.toString() !== userId) {
    return res.status(403).json({ message: "Forbidden" });
  }

  req.attempt = { id: attemptId };

  next();
});

export default authoriseAttemptAccess;
