import asyncHandler from "express-async-handler";
import Attempt from "../models/attempt.js";

const authoriseAttemptAccess = asyncHandler(async (req, res, next) => {
  const { attemptId } = req.params;
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) return res.status(404).json({ errors: "Attempt not found" });

  const userId = req.user.user_id;
  if (attempt.user_id.toString() !== userId) {
    return res.status(403).json({ errors: "Forbidden" });
  }

  req.quiz = { id: attempt.quiz_id.toString() };

  next();
});

export default authoriseAttemptAccess;
