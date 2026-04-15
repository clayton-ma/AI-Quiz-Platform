import Quiz from "../models/quiz.js";
import Group from "../models/group.js";
import User from "../models/user.js";
import Question from "../models/question.js";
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
      .withMessage("groupIds must be an array")
      .isMongoId()
      .withMessage("Invalid Group ID"),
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
  query("groupId").optional().isMongoId().withMessage("Invalid Group ID"),
  query("name").optional().trim(),
  query("status").optional().isIn(["draft", "published", "archived"]),
  query("sort").optional().isString(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.user.user_id;
    const { groupId, name, status, sort } = req.query;

    const userGroups = await Group.find({ "members.user": userId }).select(
      "_id",
    );
    const userGroupIds = userGroups.map((g) => g._id);

    let quizFilter = { groups: { $in: userGroupIds } };
    if (groupId) {
      quizFilter.groups = groupId;
    }
    if (name) quizFilter.name = new RegExp(name, "i");
    if (status) quizFilter.status = status;

    // If the user is not a global admin (or if we want to enforce group-level privacy),
    // ensure that members can only see "published" quizzes unless they are an admin of a group containing that quiz.
    const adminGroups = await Group.findByUserAndRole(userId, "admin");
    const adminGroupIds = adminGroups.map((g) => g._id.toString());

    const isFilteringForMember =
      !groupId || !adminGroupIds.includes(groupId.toString());

    if (isFilteringForMember) {
      // If not specifically an admin of the requested group, or listing all,
      // restrict non-published quizzes unless the user is an admin in at least one group holding that quiz.
      quizFilter.$or = [
        { status: "published" },
        { groups: { $in: adminGroupIds } },
      ];
    }

    const quizPage = await Quiz.find(quizFilter)
      .sort(sort || "-created_at")
      .paginate({ ...req.paginate });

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
      .json(quizPage.docs);
  }),
];

/**
 * @desc Get a single quiz by ID
 * @route GET /api/quiz/:id
 * @access Authenticated
 */
export const getQuiz = asyncHandler(async (req, res) => {
  if (req.quiz.right !== "member" && req.quiz.right !== "admin") {
    return res.status(403).json({ error: "Member rights required" });
  }

  const quiz = await Quiz.findById(req.params.id).populate({
    path: "questions",
    populate: { path: "options", select: "-is_correct" },
  });
  if (!quiz) {
    return res.status(404).json({ error: "Quiz not found" });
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
        error: "One or more groups not found or you lack admin rights",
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

    const { name, description, status, instant_result } = req.body;

    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ error: "Quiz not found" });
    }

    if (name !== undefined) quiz.name = name;
    if (description !== undefined) quiz.description = description;
    if (status !== undefined) quiz.status = status;
    if (instant_result !== undefined) quiz.instant_result = instant_result;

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
  const quiz = await Quiz.findByIdAndDelete(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: "Quiz not found" });
  }

  res.status(204).send();
});

export const getQuizForEdit = asyncHandler(async (req, res) => {
  if (req.quiz_access !== "admin") {
    return res.status(403).json({ error: "Admin rights required to edit" });
  }

  const quiz = await Quiz.findById(req.params.id).populate({
    path: "questions",
    populate: { path: "options" },
  });

  res.json(quiz);
});

export const publishQuiz = asyncHandler(async (req, res) => {
  if (req.quiz_access !== "admin") {
    return res.status(403).json({ error: "Admin rights required to publish" });
  }

  const quiz = await Quiz.findById(req.params.id);
  quiz.status = "published";
  await quiz.save();

  res.json({ message: "Quiz published successfully", quiz });
});

export const submitQuiz = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  const userId = req.user.user_id;
  const quizId = req.params.id;

  const quiz = await Quiz.findById(quizId);
  if (quiz.status !== "published") {
    return res
      .status(400)
      .json({ error: "Cannot submit to a non-published quiz" });
  }

  const attempt = new Attempt({
    user_id: userId,
    quiz_id: quizId,
    answers: answers,
    status: "saved",
  });

  await attempt.calculateAndSubmit();

  res.status(201).json({
    message: "Quiz submitted successfully",
    score: attempt.score,
    grade_percentage: attempt.grade_percentage,
    attemptId: attempt._id,
  });
});

export const getResults = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const quizId = req.params.id;

  const attempts = await Attempt.find({
    user_id: userId,
    quiz_id: quizId,
    status: "submitted",
  })
    .sort({ completed_at: -1 })
    .populate("quiz_id", "name");

  res.json(attempts);
});
