import Attempt from "../models/attempt.js";
import Quiz from "../models/quiz.js";
import asyncHandler from "express-async-handler";

/**
 * @desc Start a new quiz attempt
 * @route POST /api/attempt
 * @access Authenticated
 */
export const startAttempt = asyncHandler(async (req, res) => {
  const { quiz_id } = req.body;
  const userId = req.user.user_id;

  const quiz = await Quiz.findById(quiz_id);
  if (!quiz) {
    return res.status(404).json({ error: "Quiz not found" });
  }

  const attempt = new Attempt({
    user_id: userId,
    quiz_id: quiz_id,
    status: "saved",
  });

  await attempt.save();
  res.status(201).json(attempt);
});

/**
 * @desc Save progress of a quiz attempt without submitting
 * @route PUT /api/attempt/:id
 * @access Authenticated
 */
export const saveAttempt = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  const attempt = await Attempt.findById(req.params.id);

  if (!attempt) {
    return res.status(404).json({ error: "Attempt not found" });
  }

  if (attempt.user_id.toString() !== req.user.user_id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (attempt.status === "submitted") {
    return res.status(400).json({ error: "Cannot update a submitted attempt" });
  }

  if (answers) attempt.answers = answers;
  await attempt.save();
  res.json(attempt);
});

/**
 * @desc Submit a quiz attempt and calculate score
 * @route POST /api/attempt/:id/submit
 * @access Authenticated
 */
export const submitAttempt = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  const attempt = await Attempt.findById(req.params.id);

  if (!attempt) {
    return res.status(404).json({ error: "Attempt not found" });
  }

  if (attempt.user_id.toString() !== req.user.user_id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (answers) {
    attempt.answers = answers;
  }

  await attempt.calculateAndSubmit();
  res.json(attempt);
});

/**
 * @desc Get a specific attempt by ID
 * @route GET /api/attempt/:id
 * @access Authenticated
 */
export const getAttempt = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id)
    .populate("quiz_id", "title")
    .populate("answers.question_id", "content");

  if (!attempt) {
    return res.status(404).json({ error: "Attempt not found" });
  }

  if (attempt.user_id.toString() !== req.user.user_id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  res.json(attempt);
});
