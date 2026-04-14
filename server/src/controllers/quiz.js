import Quiz from "../models/quiz.js";
import Group from "../models/group.js";
import asyncHandler from "express-async-handler";

/**
 * @desc Get all quizzes available to the user (via group membership or admin)
 * @route GET /api/quiz
 * @query {string} groupId - Optional filter by specific group
 * @access Authenticated
 */
export const listQuizzes = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;
  const { groupId } = req.query;

  let groupQuery = {
    $or: [{ members: userId }, { admins: userId }],
  };

  if (groupId) {
    groupQuery._id = groupId;
  }

  const groups = await Group.find(groupQuery).select("quizzes");
  const quizIds = [...new Set(groups.flatMap((g) => g.quizzes))];

  const quizzes = await Quiz.find({ _id: { $in: quizIds } });
  res.json(quizzes);
});

/**
 * @desc Get a single quiz by ID
 * @route GET /api/quiz/:id
 * @access Authenticated
 */
export const getQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate("questions");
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
export const createQuiz = asyncHandler(async (req, res) => {
  const { title, description, status, instant_result } = req.body;

  const quiz = new Quiz({
    title,
    description,
    status,
    instant_result,
  });

  await quiz.save();
  res.status(201).json(quiz);
});

/**
 * @desc Update an existing quiz
 * @route PUT /api/quiz/:id
 * @access Authenticated (Teacher/Admin)
 */
export const updateQuiz = asyncHandler(async (req, res) => {
  const { title, description, status, instant_result } = req.body;

  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    return res.status(404).json({ error: "Quiz not found" });
  }

  if (title !== undefined) quiz.title = title;
  if (description !== undefined) quiz.description = description;
  if (status !== undefined) quiz.status = status;
  if (instant_result !== undefined) quiz.instant_result = instant_result;

  quiz.updated_at = Date.now();

  await quiz.save();
  res.json(quiz);
});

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

export const getQuizForEdit = asyncHandler(async (req, res) => {});
export const publishQuiz = asyncHandler(async (req, res) => {});
export const submitQuiz = asyncHandler(async (req, res) => {});
export const getResults = asyncHandler(async (req, res) => {});
