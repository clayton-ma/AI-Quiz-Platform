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

// export const submitAttempt = asyncHandler(async (req, res) => {
//   const { answers } = req.body;
//   const userId = req.user.user_id;
//   const quizId = req.params.id;

//   const quiz = await Quiz.findById(quizId);
//   if (!quiz || quiz.status !== "published") {
//     return res
//       .status(400)
//       .json({ errors: "Cannot submit to a non-published or missing quiz" });
//   }

//   let correctCount = 0;
//   for (let answer of answers) {
//     const option = await Option.findById(answer.selected_option_id);
//     if (option && option.is_correct) {
//       answer.is_correct = true;
//       correctCount++;
//     } else {
//       answer.is_correct = false;
//     }
//   }

//   const attempt = new Attempt({
//     user_id: userId,
//     quiz_id: quizId,
//     answers: answers,
//     status: "submitted",
//     score: correctCount,
//     grade_percentage:
//       answers.length > 0 ? (correctCount / answers.length) * 100 : 0,
//   });

//   await attempt.save();

//   res.status(201).json({
//     message: "Quiz submitted successfully",
//     score: attempt.score,
//     grade_percentage: attempt.grade_percentage,
//     attemptId: attempt._id,
//   });
// });

// export const getAttemptResults = asyncHandler(async (req, res) => {
//   const userId = req.user.user_id;
//   const quizId = req.params.id;

//   const attempts = await Attempt.find({
//     user_id: userId,
//     quiz_id: quizId,
//     status: "submitted",
//   })
//     .sort({ completed_at: -1 })
//     .populate("quiz_id", "name")
//     .populate({
//       path: "answers.question_id",
//       model: "Question",
//       select: "content type",
//     })
//     .populate({
//       path: "answers.selected_option_id",
//       model: "Option",
//       select: "content is_correct",
//     });

//   res.json(attempts);
// });

// /**
//  * @desc Start a new quiz attempt
//  * @route POST /api/attempt
//  * @access Authenticated
//  */
// export const startAttempt = asyncHandler(async (req, res) => {
//   const { quiz_id } = req.body;
//   const userId = req.user.user_id;

//   const quiz = await Quiz.findById(quiz_id);
//   if (!quiz) {
//     return res.status(404).json({ errors: "Quiz not found" });
//   }

//   const attempt = new Attempt({
//     user_id: userId,
//     quiz_id: quiz_id,
//     status: "saved",
//   });

//   await attempt.save();
//   res.status(201).json(attempt);
// });

// /**
//  * @desc Save progress of a quiz attempt without submitting
//  * @route PUT /api/attempt/:id
//  * @access Authenticated
//  */
// export const saveAttempt = asyncHandler(async (req, res) => {
//   const { answers } = req.body;
//   const attempt = await Attempt.findById(req.params.id);

//   if (!attempt) {
//     return res.status(404).json({ errors: "Attempt not found" });
//   }

//   if (attempt.user_id.toString() !== req.user.user_id) {
//     return res.status(403).json({ errors: "Forbidden" });
//   }

//   if (attempt.status === "submitted") {
//     return res.status(400).json({ errors: "Cannot update a submitted attempt" });
//   }

//   if (answers) attempt.answers = answers;
//   await attempt.save();
//   res.json(attempt);
// });

// /**
//  * @desc Submit a quiz attempt and calculate score
//  * @route POST /api/attempt/:id/submit
//  * @access Authenticated
//  */
// export const submitAttempt = asyncHandler(async (req, res) => {
//   const { answers } = req.body;
//   const attempt = await Attempt.findById(req.params.id);

//   if (!attempt) {
//     return res.status(404).json({ errors: "Attempt not found" });
//   }

//   if (attempt.user_id.toString() !== req.user.user_id) {
//     return res.status(403).json({ errors: "Forbidden" });
//   }

//   if (answers) {
//     attempt.answers = answers;
//   }

//   await attempt.calculateAndSubmit();
//   res.json(attempt);
// });

// /**
//  * @desc Get a specific attempt by ID
//  * @route GET /api/attempt/:id
//  * @access Authenticated
//  */
// export const getAttempt = asyncHandler(async (req, res) => {
//   const attempt = await Attempt.findById(req.params.id)
//     .populate("quiz_id", "title")
//     .populate("answers.question_id", "content");

//   if (!attempt) {
//     return res.status(404).json({ errors: "Attempt not found" });
//   }

//   if (attempt.user_id.toString() !== req.user.user_id) {
//     return res.status(403).json({ errors: "Forbidden" });
//   }

//   res.json(attempt);
// });
