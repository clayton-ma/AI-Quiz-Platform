import Attempt from "../models/attempt.js";
import Quiz from "../models/quiz.js";
import asyncHandler from "express-async-handler";
import Option from "../models/option.js";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";
import { body, query, validationResult } from "express-validator";
import { generateQuizQuestions } from "../services/ai.js";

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

export const generateQuestions = [
  topicValidator,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const generatedQuestions = await generateQuizQuestions(
      req.body.topic,
      req.body.question_count,
    );

    res.status(200).json(generatedQuestions);
  }),
];
