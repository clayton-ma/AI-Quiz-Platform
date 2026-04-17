import Attempt from "../models/attempt.js";
import Quiz from "../models/quiz.js";
import asyncHandler from "express-async-handler";
import Option from "../models/option.js";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";
import { body, query, validationResult } from "express-validator";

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

export const listAttempts = [
  query("sort").optional().isString(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const quizId = req.quiz.id;
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ errors: "Quiz not found" });
    }
    if (quiz.status !== "published") {
      return res
        .status(400)
        .json({ errors: "Cannot view attempts for an unpublished quiz" });
    }
    const isShowInstantResult = quiz.instant_result;

    const userId = req.user.user_id;
    const { sort } = req.query || { updatedAt: "desc" };

    const attemptPage = await Attempt.find({
      quiz_id: quizId,
      user_id: userId,
    })
      .sort({
        [sort]: 1,
      })
      .paginate({
        ...req.paginate,
        select: isShowInstantResult ? "-answers " : "-answers -score",
      });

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
      .json(attemptPage.docs);
  }),
];

export const createAttempt = asyncHandler(async (req, res) => {
  const quizId = req.quiz.id;
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }
  if (quiz.status !== "published") {
    return res
      .status(400)
      .json({ errors: "Cannot start an attempt for an unpublished quiz" });
  }
  const userId = req.user.user_id;

  const attempt = new Attempt({
    user_id: userId,
    quiz_id: quizId,
    status: "saved",
  });

  await attempt.save();
  res.status(201).json(attempt);
});

export const getAttempt = asyncHandler(async (req, res) => {
  const attemptId = req.params.attemptId;
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    return res.status(404).json({ errors: "Attempt not found" });
  }
  const quiz = await Quiz.findById(attempt.quiz_id);
  if (attempt.status === "saved" || !quiz.instant_result) {
    const attemptInfo = attempt.toObject();
    delete attemptInfo.score;
    delete attemptInfo.answers;
    return res.status(200).json(attemptInfo);
  }
  res.status(200).json(attempt);
});

export const updateAttempt = [
  attemptValidator,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { action, answers } = req.body;

    const attemptId = req.params.attemptId;
    const attempt = await Attempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ errors: "Attempt not found" });
    }
    if (attempt.status === "submitted") {
      return res
        .status(400)
        .json({ errors: "Cannot update a submitted attempt" });
    }
    if (action === "save") {
      if (answers) attempt.answers = answers;
      attempt.status = "saved";
      await attempt.save();

      const attemptObj = attempt.toObject();
      delete attemptObj.score;

      return res.json(attemptObj);
    }
    if (action === "submit") {
      let correctCount = 0;
      for (let answer of answers) {
        const option = await Option.findById(answer.selected_option_id);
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
      const isShowInstantResult = (await Quiz.findById(attempt.quiz_id))
        .instant_result;
      if (!isShowInstantResult) {
        return res.status(201).json({
          message:
            "Attempt submitted successfully, results will be available soon",
        });
      }
      return res.status(201).json(attempt);
    }
  }),
];

export const deleteAttempt = asyncHandler(async (req, res) => {
  const attemptId = req.params.attemptId;
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    return res.status(404).json({ errors: "Attempt not found" });
  }
  await attempt.deleteOne();
  res.status(204).send();
});
