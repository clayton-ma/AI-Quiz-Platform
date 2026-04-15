import Question from "../models/question.js";
import Option from "../models/option.js";
import Quiz from "../models/quiz.js";
import asyncHandler from "express-async-handler";

/**
 * @desc Get all questions (Optional: filter by quiz)
 * @route GET /api/question
 * @access Authenticated
 */
export const getQuestions = asyncHandler(async (req, res) => {
  const { quizId } = req.params.quizId;
  const filter = quizId ? { quiz_id: quizId } : {};

  const questions = await Question.find(filter).populate("options");
  res.json(questions);
});

/**
 * @desc Get a single question by ID
 * @route GET /api/question/:id
 * @access Authenticated
 */
export const getQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id).populate("options");
  if (!question) {
    return res.status(404).json({ errors: "Question not found" });
  }
  res.json(question);
});

/**
 * @desc Create a new question
 * @route POST /api/question
 * @access Authenticated (Teacher/Admin)
 */
export const createQuestion = asyncHandler(async (req, res) => {
  const { content, type, quiz_id, options } = req.body;

  const quiz = await Quiz.findById(quiz_id);
  if (!quiz) {
    return res.status(404).json({ errors: "Quiz not found" });
  }

  const question = new Question({
    content,
    type,
  });

  // If options are provided in the initial creation
  if (options && Array.isArray(options)) {
    const createdOptions = await Option.insertMany(options);
    question.options = createdOptions.map((opt) => opt._id);
  }

  await question.save();

  quiz.questions.push(question._id);
  await quiz.save();

  res.status(201).json(question);
});

/**
 * @desc Update an existing question
 * @route PUT /api/question/:id
 * @access Authenticated (Teacher/Admin)
 */
export const updateQuestion = asyncHandler(async (req, res) => {
  const { content, type } = req.body;

  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ errors: "Question not found" });
  }

  if (content !== undefined) question.content = content;
  if (type !== undefined) question.type = type;

  await question.save();
  res.json(question);
});

/**
 * @desc Delete a question (and its options via middleware)
 * @route DELETE /api/question/:id
 * @access Authenticated (Teacher/Admin)
 */
export const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ errors: "Question not found" });
  }

  // Remove the question reference from any Quiz that contains it
  await Quiz.updateMany(
    { questions: req.params.id },
    { $pull: { questions: req.params.id } },
  );

  await question.deleteOne(); // Triggers the pre('deleteOne') cleanup in model
  res.status(204).send();
});

/**
 * @desc Add a new option to a specific question
 * @route POST /api/question/:id/options
 * @access Authenticated (Teacher/Admin)
 */
export const addOptionToQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ errors: "Question not found" });
  }

  await question.addOption(req.body);
  res.status(201).json(question);
});
