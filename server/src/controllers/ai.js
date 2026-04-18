/**
 * @file src/controllers/ai.js
 * @description Controller for AI-powered quiz generation.
 */
import asyncHandler from "express-async-handler";
import { body, query, validationResult } from "express-validator";
import { generateQuizQuestions } from "../services/ai.js";

/**
 * Validation rules for the question generation endpoint.
 * Ensures the topic is present and the question count is a valid integer.
 * @type {Array<import('express-validator').ValidationChain>}
 */
const topicValidator = [
  body("topic")
    .notEmpty()
    .withMessage("Topic is required")
    .isString()
    .withMessage("Topic must be a string"),
  body("question_count")
    .optional()
    .isNumeric()
    .withMessage("Question count must be a number")
    .toInt(),
];

/**
 * Handles the generation of quiz questions via an external AI service.
 * @route POST /api/ai
 * @param {import('express').Request} req - Express request object.
 * @param {Object} req.body - The request body.
 * @param {string} req.body.topic - The subject matter for the quiz.
 * @param {number} [req.body.question_count=10] - Number of questions to generate.
 * @param {import('express').Response} res - Express response object.
 * @returns {Promise<void>}
 * Returns 200 with generated questions or 400 on validation error.
 */
export const generateQuestions = [
  // Validate request body parameters
  topicValidator,
  asyncHandler(async (req, res) => {
    // 1. Process validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    // 2. Interface with the AI service logic
    // The service handles the external API communication
    const generatedQuestions = await generateQuizQuestions(
      req.body.topic,
      req.body.question_count,
    );

    // 3. Return the AI-generated content to the client
    res
      .status(200)
      .json({ message: "Questions generated", data: generatedQuestions });
  }),
];
