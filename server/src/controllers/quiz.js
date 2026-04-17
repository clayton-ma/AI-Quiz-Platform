import Quiz from "../models/quiz.js";
import Group from "../models/group.js";
import Question from "../models/question.js";
import Option from "../models/option.js";
import asyncHandler from "express-async-handler";
import Attempt from "../models/attempt.js";
import { body, query, validationResult } from "express-validator";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";

const quizValidator = () => {
  return [
    body("name").notEmpty().withMessage("Quiz name is required"),
    body("description").optional().isString(),
    body("status")
      .notEmpty()
      .withMessage("Status is required")
      .isIn(["draft", "published", "archived"])
      .withMessage("Invalid status"),
    body("instant_result")
      .notEmpty()
      .withMessage("instant_result is required")
      .isBoolean()
      .withMessage("instant_result must be a boolean"),
    body("groupIds")
      .notEmpty()
      .withMessage("groupIds is required")
      .isArray()
      .withMessage("groupIds must be an array"),
    body("groupIds.*").isMongoId().withMessage("Invalid Group ID"),
    body("questions")
      .optional()
      .isArray()
      .withMessage("Questions must be an array"),
    body("questions.*.content")
      .notEmpty()
      .withMessage("Question content is required"),
    body("questions.*.options")
      .isArray({ min: 2 })
      .withMessage("Each question must have at least 2 options"),
    body("questions.*.options.*.content")
      .notEmpty()
      .withMessage("Option content is required"),
    body("questions.*.options.*.is_correct")
      .isBoolean()
      .withMessage("is_correct must be a boolean"),
  ];
};

/**
 * @desc Get all quizzes available to the user (via group membership or admin)
 * @route GET /api/quiz
 * @query {string} groupId - Optional filter by specific group ID
 * @query {string} name - Optional search by quiz name
 * @query {string} status - Optional filter by status
 * @query {string} sort - Optional sort field (e.g. name or -created_at)
 * @access Authenticated
 */
export const listQuizzes = [
  query("search").optional().trim(),
  query("status").optional().isIn(["draft", "published", "archived"]),
  query("sort").optional().isString(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.user.user_id;
    const { search, status, sort } = req.query || {};

    const userGroups = await Group.find({ "members.user": userId }).select(
      "_id name",
    );
    const userGroupIds = userGroups.map((g) => g._id);

    let quizFilter = { groups: { $in: userGroupIds } };

    if (search) {
      // Find groups that match the search term to include their quizzes
      const matchingGroupIds = userGroups
        .filter((g) => new RegExp(search, "i").test(g.name))
        .map((g) => g._id);

      quizFilter.$or = [
        { name: new RegExp(search, "i") },
        { groups: { $in: matchingGroupIds } },
      ];
    }

    if (status) quizFilter.status = status;

    const adminGroups = await Group.findByUserAndRole(userId, "admin");
    const adminGroupIds = adminGroups.map((g) => g._id.toString());

    // Restrict non-published quizzes unless the user is an admin in at least one group holding that quiz.
    quizFilter.$and = quizFilter.$and || [];
    quizFilter.$and.push({
      $or: [{ status: "published" }, { groups: { $in: adminGroupIds } }],
    });

    const quizPage = await Quiz.find(quizFilter)
      .sort(sort || "-created_at")
      .paginate({
        ...req.paginate,
        select: "-questions -createdAt -description -instant_result",
        populate: {
          path: "groups",
          match: { _id: { $in: userGroupIds } },
          select: "name",
        },
      });

    const data = quizPage.docs.map((quiz) => {
      const quizObj = quiz.toObject();
      quizObj.isAdmin = quiz.groups.some((g) =>
        adminGroupIds.includes(g._id.toString()),
      );
      return quizObj;
    });

    res
      .status(200)
      .links(
        generatePaginationLinks(
          req.originalUrl,
          req.paginate.page,
          quizPage.totalPages,
          req.paginate.limit,
        ),
      )
      .json(data);
  }),
];

/**
 * @desc Get a single quiz by ID
 * @route GET /api/quiz/:id
 * @access Authenticated
 */
export const getQuiz = asyncHandler(async (req, res) => {
  if (req.quiz.right !== "member" && req.quiz.right !== "admin") {
    return res.status(403).json({ errors: "Member rights required" });
  }

  const quiz = await Quiz.findById(req.params.id)
    .select("-createdAt -updatedAt")
    .populate({
      path: "questions",
      populate: {
        path: "options",
        select: "-is_correct -createdAt -updatedAt",
      },
      select: "-createdAt -updatedAt",
    });
  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }
  res.json(quiz);
});

/**
 * @desc Get a single quiz by ID
 * @route GET /api/quiz/:id
 * @access Authenticated
 */
export const getQuizMetadata = asyncHandler(async (req, res) => {
  if (req.quiz.right !== "member" && req.quiz.right !== "admin") {
    return res.status(403).json({ errors: "Member rights required" });
  }

  const quiz = await Quiz.findById(req.params.id).select(
    "-createdAt -updatedAt -questions",
  );
  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }
  res.json(quiz);
});

/**
 * @desc Create a new quiz
 * @route POST /api/quiz
 * @access Authenticated (Teacher/Admin)
 */
export const createQuiz = [
  quizValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // validate all groups first (fail fast)
    let groupIds = req.body.groupIds;
    const userId = req.user.user_id;

    const groups = await Group.find({
      _id: { $in: groupIds },
      members: { $elemMatch: { user: userId, role: "admin" } },
    });

    if (groups.length !== groupIds.length) {
      return res.status(403).json({
        errors: "One or more groups not found or you lack admin rights",
      });
    }

    const quiz = new Quiz({
      name: req.body.name,
      description: req.body.description,
      status: req.body.status,
      instant_result: req.body.instant_result,
      groups: groupIds,
    });
    await quiz.save();

    return res.status(201).json(quiz);
  }),
];

/**
 * @desc Update an existing quiz
 * @route PUT /api/quiz/:id
 * @access Authenticated (Teacher/Admin)
 */
export const updateQuiz = [
  quizValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, status, instant_result, questions, groupIds } =
      req.body;

    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ errors: "Quiz not found" });
    }

    if (groupIds && Array.isArray(groupIds)) {
      const userId = req.user.user_id;
      const groups = await Group.find({
        _id: { $in: groupIds },
        members: { $elemMatch: { user: userId, role: "admin" } },
      });

      if (groups.length !== groupIds.length) {
        return res.status(403).json({
          errors: "One or more groups not found or you lack admin rights",
        });
      }
      quiz.groups = groupIds;
    }

    if (name !== undefined) quiz.name = name;
    if (description !== undefined) quiz.description = description;
    if (status !== undefined) quiz.status = status;
    if (instant_result !== undefined) quiz.instant_result = instant_result;

    if (questions && Array.isArray(questions)) {
      // Clear out old questions
      for (const questionId of quiz.questions) {
        const question = await Question.findById(questionId);
        if (question) await question.deleteOne();
      }
      quiz.questions = [];

      // Create new questions and options
      for (const q of questions) {
        const question = new Question({
          content: q.content,
        });

        if (q.options && Array.isArray(q.options)) {
          const createdOptions = await Option.insertMany(q.options);
          question.options = createdOptions.map((opt) => opt._id);
        }

        await question.save();
        quiz.questions.push(question._id);
      }
    }

    quiz.updated_at = Date.now();

    await quiz.save();
    res.json(quiz);
  }),
];

/**
 * @desc Delete a quiz
 * @route DELETE /api/quiz/:id
 * @access Authenticated (Teacher/Admin)
 */
export const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }

  // Cascading deletion of questions
  // (Question's deleteOne hook will handle deleting the options)
  for (const questionId of quiz.questions) {
    const question = await Question.findById(questionId);
    if (question) {
      await question.deleteOne();
    }
  }

  await quiz.deleteOne();
  res.status(204).send();
});

export const getQuizForEdit = asyncHandler(async (req, res) => {
  if (req.quiz.right !== "admin") {
    return res.status(403).json({ errors: "Admin rights required to edit" });
  }

  const quiz = await Quiz.findById(req.params.id).populate({
    path: "questions",
    populate: { path: "options" },
  });

  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }

  res.json(quiz);
});

export const publishQuiz = asyncHandler(async (req, res) => {
  if (req.quiz.right !== "admin") {
    return res.status(403).json({ errors: "Admin rights required to publish" });
  }

  const quiz = await Quiz.findById(req.params.id).populate({
    path: "questions",
    populate: { path: "options" },
  });

  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }

  if (quiz.questions.length === 0) {
    return res
      .status(400)
      .json({ errors: "Cannot publish a quiz with no questions" });
  }

  for (const q of quiz.questions) {
    if (!q.options || q.options.length === 0) {
      return res
        .status(400)
        .json({ errors: "All questions must have options" });
    }
    const hasCorrect = q.options.some((o) => o.is_correct);
    if (!hasCorrect) {
      return res.status(400).json({
        errors: "All questions must have at least one correct option",
      });
    }
  }

  quiz.status = "published";
  await quiz.save();

  res.json({ message: "Quiz published successfully", quiz });
});

// export const submitQuiz = asyncHandler(async (req, res) => {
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
//     completed_at: Date.now(),
//   });

//   await attempt.save();

//   res.status(201).json({
//     message: "Quiz submitted successfully",
//     score: attempt.score,
//     grade_percentage: attempt.grade_percentage,
//     attemptId: attempt._id,
//   });
// });

// export const getResults = asyncHandler(async (req, res) => {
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
