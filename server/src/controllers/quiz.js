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

  let groupQuery = {
    $or: [{ members: userId }, { admins: userId }],
  };

  const groups = await Group.find(groupQuery).select(
    "name quizzes admins members",
  );

  const quizMap = [];

  for (const group of groups) {
    const role = group.admins.some((id) => id.toString() === userId.toString())
      ? "admin"
      : "member";

    const quizFilter = { _id: { $in: group.quizzes } };
    if (role === "member") {
      quizFilter.status = "published";
    }
    const quizzes = await Quiz.find(quizFilter).select(
      "name updated_at status",
    );

    quizzes.forEach((quiz) => {
      quizMap.push({
        ...quiz.toObject(),
        groupName: group.name,
        groupId: group._id,
        role: role,
      });
    });
  }

  res.json(quizMap);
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
  const { name, description, status, instant_result, groupId } = req.body;

  const quiz = new Quiz({
    name,
    description,
    status,
    instant_result,
    created_at: Date.now(),
    updated_at: Date.now(),
  });

  const group = await Group.findById(groupId);
  if (!group) {
    return res.status(404).json({ error: "Group not found" });
  }

  await group.assignQuiz(quiz._id);
  await quiz.save();

  res.status(201).json(quiz);
});

/**
 * @desc Update an existing quiz
 * @route PUT /api/quiz/:id
 * @access Authenticated (Teacher/Admin)
 */
export const updateQuiz = asyncHandler(async (req, res) => {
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
