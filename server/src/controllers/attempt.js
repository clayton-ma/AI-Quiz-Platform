import Attempt from "../models/attempt.js";
import Quiz from "../models/quiz.js";
import asyncHandler from "express-async-handler";
import Option from "../models/option.js";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";
import { body, query, validationResult } from "express-validator";

/**
 * Validation rules for creating or updating a quiz attempt.
 * Validates the action type and the structure of the answers array.
 */
const attemptValidator = [
  body("action")
    .notEmpty()
    .withMessage("Actions are required")
    .isIn(["save", "submit"])
    .withMessage("Action must be either 'save' or 'submit'"),
  body("answers").isArray().withMessage("Answers must be an array"),
  body("answers.*").isObject().withMessage("Each answer must be an object"),
  body("answers.*.question_id").isMongoId().withMessage("Invalid question ID"),
  body("answers.*.selected_option_id")
    .optional()
    .isMongoId()
    .withMessage("Invalid selected option ID"),
];

/**
 * Lists all attempts for a specific quiz belonging to the authenticated user.
 * Supports pagination and sorting. Hides scores/answers if instant results are disabled.
 * @param {import('express').Request} req - Includes `quiz.id`, `user.user_id`, and `query` params.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (List of attempts), 400 (Validation/Status error), or 404 (Not Found).
 */
export const listAttempts = [
  // Validate the incoming query
  query("sort").optional().isString(),
  query("status")
    .optional()
    .isIn(["saved", "submitted"] || ""),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const quizId = req.quiz.id;
    const quiz = await Quiz.findById(quizId);

    // Ensure the quiz exists and is live before showing attempts
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }
    if (quiz.status !== "published") {
      return res
        .status(400)
        .json({ message: "Cannot view attempts for an unpublished quiz" });
    }

    const isShowInstantResult = quiz.instant_result;
    const userId = req.user.user_id;
    const { sort } = req.query || "-updatedAt";
    const { status } = req.query || "";

    const filter = {
      quiz_id: quizId,
      user_id: userId,
    };

    // conditionally filter by status
    if (status) {
      filter.status = status;
    }

    // Fetch paginated results; conditionally exclude sensitive fields
    const attemptPage = await Attempt.find(filter).paginate({
      ...req.paginate,
      sort: sort || "-createdAt",
      select: isShowInstantResult ? "-answers" : "-answers -score",
    });

    // return
    res
      .status(200)
      .links(
        generatePaginationLinks(
          req.originalUrl,
          req.paginate.page,
          attemptPage.totalPages,
          req.paginate.limit,
        ),
      )
      .json({ message: "Attempts found", data: attemptPage.docs });
  }),
];

/**
 * Initializes a new attempt for a specific quiz.
 * @param {import('express').Request} req - Includes `quiz.id` and `user.user_id`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 201 (Created attempt), 400 (Status error), or 404 (Not Found).
 */
export const createAttempt = asyncHandler(async (req, res) => {
  const quizId = req.quiz.id;
  const quiz = await Quiz.findById(quizId);

  // 1. Fetch Quiz and Validate Status
  if (!quiz) {
    return res.status(404).json({ message: "Quiz not found" });
  }
  if (quiz.status !== "published") {
    return res
      .status(400)
      .json({ message: "Cannot start an attempt for an unpublished quiz" });
  }

  const userId = req.user.user_id;

  // 2. Initialize New Attempt
  const attempt = new Attempt({
    user_id: userId,
    quiz_id: quizId,
    status: "saved",
  });

  await attempt.save();

  // 3. Return Created Attempt
  res
    .status(201)
    .json({ message: "Attempt created successfully", data: attempt });
});

/**
 * Retrieves a single attempt by ID.
 * Hides score and answers if the quiz is set to hide instant results or if the attempt is still in progress.
 * @param {import('express').Request} req - Includes `params.attemptId`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Attempt object) or 404 (Not Found).
 */
export const getAttempt = asyncHandler(async (req, res) => {
  const attemptId = req.attempt.id;
  const attempt = await Attempt.findById(attemptId);

  if (!attempt) {
    return res.status(404).json({ message: "Attempt not found" });
  }

  const quiz = await Quiz.findById(attempt.quiz_id);

  // Privacy Logic: Hide results if attempt is only 'saved' or if the quiz forbids instant feedback
  if (attempt.status === "saved" || !quiz.instant_result) {
    const attemptInfo = attempt.toObject();
    delete attemptInfo.score;
    return res
      .status(200)
      .json({ message: "Attempt found", data: attemptInfo });
  }

  res.status(200).json({ message: "Attempt found", data: attempt });
});

/**
 * Updates an attempt (Save progress or Submit for grading).
 * Grading logic is executed only on 'submit'.
 * @param {import('express').Request} req - Includes `params.attemptId` and `body.action`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200/201 (Updated attempt), 400 (Validation/State error), or 404 (Not Found).
 */
export const updateAttempt = [
  attemptValidator,
  asyncHandler(async (req, res) => {
    // 1. Validation Check
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const { action, answers } = req.body;
    const attemptId = req.params.attemptId;
    const attempt = await Attempt.findById(attemptId);

    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    // 2. State Guard
    // Prevent modification of submitted work
    if (attempt.status === "submitted") {
      return res
        .status(400)
        .json({ message: "Cannot update a submitted attempt" });
    }

    const quiz = await Quiz.findById(attempt.quiz_id).populate("questions");
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    // Validate that all provided questions belong to the quiz
    for (const answer of answers) {
      if (
        !quiz.questions.some((q) => q._id.toString() === answer.question_id)
      ) {
        return res.status(400).json({
          message: `Question ${answer.question_id} does not belong to this quiz`,
        });
      }
    }

    // 3. Action: SAVE (Partial Progress)
    if (action === "save") {
      if (answers) attempt.answers = answers;
      attempt.status = "saved";
      await attempt.save();

      const attemptObj = attempt.toObject();
      delete attemptObj.score; // Score is irrelevant for saved state
      return res
        .status(200)
        .json({ message: "Attempt updated successfully", data: attemptObj });
    }

    // 4. Action: SUBMIT (Final Grading)
    if (action === "submit") {
      let correctCount = 0;

      // Grading logic: Validate each answer against the Option model
      for (let answer of answers) {
        const question = quiz.questions.find(
          (q) => q._id.toString() === answer.question_id,
        );
        const option = await Option.findById(answer.selected_option_id);

        if (
          option &&
          !question.options.some(
            (oId) => oId.toString() === option._id.toString(),
          )
        ) {
          return res.status(400).json({
            message: "Option does not belong to the specified question",
          });
        }

        if (option && option.is_correct) {
          answer.is_correct = true;
          correctCount++;
        } else {
          answer.is_correct = false;
        }
      }

      attempt.answers = answers;
      attempt.status = "submitted";
      attempt.score = correctCount;

      await attempt.save();

      // 5. Result Visibility Logic
      // Check quiz settings to determine what to return to the user
      if (!quiz.instant_result) {
        return res.status(201).json({
          message:
            "Attempt submitted successfully, results will be available soon",
        });
      }
      return res
        .status(201)
        .json({ message: "Attempt submitted successfully", data: attempt });
    }
  }),
];

/**
 * Deletes a specific quiz attempt.
 * @param {import('express').Request} req - Includes `params.attemptId`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 204 (No Content) or 404 (Not Found).
 */
export const deleteAttempt = asyncHandler(async (req, res) => {
  const attemptId = req.params.attemptId;
  const attempt = await Attempt.findById(attemptId);

  if (!attempt) {
    return res.status(404).json({ message: "Attempt not found" });
  }

  await attempt.deleteOne();
  res.status(204).json();
});
