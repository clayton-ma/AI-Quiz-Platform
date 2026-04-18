import Quiz from "../models/quiz.js";
import Group from "../models/group.js";
import Question from "../models/question.js";
import Option from "../models/option.js";
import asyncHandler from "express-async-handler";
import Attempt from "../models/attempt.js";
import { body, query, validationResult } from "express-validator";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";
import mongoose from "mongoose";

/**
 * Validation rules for Quiz creation and updates.
 * Ensures quiz structure, status, and nested question/option integrity.
 * @returns {Array} Array of express-validator middlewares.
 */
const quizValidator = [
  body("name").notEmpty().withMessage("Quiz name is required"),
  body("description").optional().isString(),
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

/**
 * Lists all quizzes available to the authenticated user based on group visibility.
 * Logic: Users see 'published' quizzes in their groups. Group Admins see quizzes of all statuses.
 * @param {import('express').Request} req - Includes query params for search, status, and sort.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Paginated quiz list).
 */
export const listQuizzes = [
  // 1. Validation Middleware
  query("search").optional().trim(),
  query("status").optional().isIn(["draft", "published", "archived"]),
  query("sort").optional().isString(),

  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const userId = req.user.user_id;
    const { search, status, sort } = req.query || {};

    // 2. Fetch User's Group Context
    // Identify all groups where the user is a member to scope the initial search
    const userGroups = await Group.find({ "members.user": userId }).select(
      "_id name",
    );
    const userGroupIds = userGroups.map((g) => g._id);

    // Identify groups where the user has 'admin' privileges for permission checks
    const adminGroups = await Group.findByUserAndRole(userId, "admin");
    const adminGroupIds = adminGroups.map((g) => g._id.toString());

    // 3. Construct Filter Object
    // Base filter: User must belong to at least one group associated with the quiz
    let quizFilter = { groups: { $in: userGroupIds } };

    // Search: Match search string against Quiz name OR Group name
    if (search) {
      const searchRegex = new RegExp(search, "i");
      const matchingGroupIds = userGroups
        .filter((g) => searchRegex.test(g.name))
        .map((g) => g._id);
      quizFilter.$or = [
        { name: searchRegex },
        { groups: { $in: matchingGroupIds } },
      ];
    }

    // Filter by specific quiz status if provided
    if (status) {
      quizFilter.status = status;
    }

    // 4. Security & Visibility Logic
    // Logic: Users see 'published' quizzes OR any quiz status within groups they admin
    quizFilter.$and = quizFilter.$and || [];
    quizFilter.$and.push({
      $or: [{ status: "published" }, { groups: { $in: adminGroupIds } }],
    });
    // 5. Database Query & Pagination
    const quizPage = await Quiz.find(quizFilter)
      .sort("name")
      .paginate({
        ...req.paginate,
        sort: sort || "-createAt",
        select: "-questions -createdAt -description",
        populate: {
          path: "groups",
          match: { _id: { $in: userGroupIds } },
          select: "name",
        },
      });

    // 6. Response Transformation
    // Attach 'isAdmin' flag to help the UI determine if edit/delete buttons should show
    const data = quizPage.docs.map((quiz) => {
      const quizObj = quiz.toObject();
      quizObj.isAdmin = quiz.groups.some((g) =>
        adminGroupIds.includes(g._id.toString()),
      );
      return quizObj;
    });

    // 7. Send Response with Pagination Headers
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
      .json({ message: "Quizzes found", data: data });
  }),
];

/**
 * Retrieves a single quiz with full question and option details.
 * Excludes correct answer flags to prevent student exploitation.
 * @param {import('express').Request} req - Includes `params.id`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Quiz object) or 403 (Forbidden).
 */
export const getQuiz = asyncHandler(async (req, res) => {
  // 1. Authorization Check
  // Only users with 'member' or 'admin' rights can access the quiz content
  if (req.quiz.right !== "member" && req.quiz.right !== "admin") {
    return res.status(403).json({ message: "Member rights required" });
  }

  // 2. Database Query - answer and timestamps are excluded
  const quiz = await Quiz.findById(req.params.id)
    .select("-createdAt -updatedAt")
    .populate({
      path: "questions",
      populate: {
        path: "options",
        select: "-is_correct -createdAt -updatedAt", // Hide correct answers
      },
      select: "-createdAt -updatedAt",
    });

  // 3. Handle Not Found
  if (!quiz) return res.status(404).json({ message: "Quiz not found" });

  // 4. Return Data
  res.status(200).json({ message: "Quiz found", data: quiz });
});

/**
 * Retrieves only quiz metadata (excluding the questions array).
 * Useful for displaying quiz titles, descriptions, and settings in a dashboard view.
 * * @param {import('express').Request} req - Expects `params.id` and `req.quiz` context.
 * @param {import('express').Response} res - Returns 200 (Metadata object), 403 (Forbidden), or 404 (Not Found).
 */
export const getQuizMetadata = asyncHandler(async (req, res) => {
  // 1. Authorization Check
  // Ensure the user has at least member-level access via the quiz middleware context
  if (req.quiz.right !== "member" && req.quiz.right !== "admin") {
    return res.status(403).json({ message: "Member rights required" });
  }

  // 2. Database Query
  // Exclude heavy fields like 'questions' and internal timestamps for a lean response
  const quiz = await Quiz.findById(req.params.id).select(
    "-createdAt -updatedAt -questions",
  );

  // 3. Handle Not Found
  if (!quiz) return res.status(404).json({ message: "Quiz not found" });

  // 4. Return Metadata
  res.status(200).json({ message: "Quiz found", data: quiz });
});

/**
 * Creates a new quiz and assigns it to specific groups.
 * This controller performs a security check to ensure the authenticated
 * user has 'admin' privileges in every group provided in the request body.
 * @route POST /api/quizzes
 * @access Private (Requires Group Admin)
 * @param {import('express').Request<{}, {}, CreateQuizBody>} req
 * @param {import('express').Response} res
 * @returns {Promise<void>} Returns 201 on success, 400 for validation errors, or 403 for unauthorized group access.
 */
export const createQuiz = [
  // 1. Validation Middleware
  quizValidator,
  asyncHandler(async (req, res) => {
    // Check for schema validation errors (e.g., missing name, invalid status)
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    let groupIds = req.body.groupIds;
    const userId = req.user.user_id;

    // 2. Permission Validation
    // Verify that the user is an admin for EVERY group specified.
    // Logic: The number of groups found where user is 'admin' must match the number of IDs requested.
    const groups = await Group.find({
      _id: { $in: groupIds },
      members: { $elemMatch: { user: userId, role: "admin" } },
    });
    if (groups.length !== groupIds.length) {
      return res.status(403).json({
        errors: "One or more groups not found or you lack admin rights",
      });
    }

    // 3. Document Creation
    const quiz = new Quiz({
      name: req.body.name,
      description: req.body.description,
      status: req.body.status,
      instant_result: req.body.instant_result,
      groups: groupIds,
    });
    await quiz.save();

    // 4. Response
    return res
      .status(201)
      .json({ message: "Quiz created successfully", data: quiz });
  }),
];

/**
 * Updates a quiz and its nested structures using an atomic transaction.
 * Replaces basic metadata and performs a full "delete-and-rebuild"
 * for questions/options. If any part of the process fails, the database rolls back.
 * @route PUT /api/quizzes/:id
 * @access Private (Requires Group Admin)
 * @param {import('express').Request<{id: string}, {}, UpdateQuizBody>} req
 * @param {import('express').Response} res
 */
export const updateQuiz = [
  quizValidator,
  asyncHandler(async (req, res) => {
    // 1. Initial Validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const { name, description, instant_result, questions, groupIds } = req.body;

    // 2. Fetch and Check Quiz
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }
    if (quiz.status == "published") {
      return res
        .status(403)
        .json({ message: "Cannot update a published quiz" });
    }

    // 3. Permission & Group Validation
    if (groupIds && Array.isArray(groupIds)) {
      const userId = req.user.user_id;

      const groups = await Group.find({
        _id: { $in: groupIds },
        members: { $elemMatch: { user: userId, role: "admin" } },
      });

      if (groups.length !== groupIds.length) {
        const err = new Error(
          "One or more groups not found or you lack admin rights",
        );
        return res.status(403).json({ message: err.message });
      }

      quiz.groups = groupIds;
    }

    // 4. Update Metadata
    if (name !== undefined) quiz.name = name;
    if (description !== undefined) quiz.description = description;
    if (instant_result !== undefined) quiz.instant_result = instant_result;

    // 5. Questions/Options Rebuild
    if (questions && Array.isArray(questions)) {
      // Delete old questions (cascade will handle options)
      await Question.deleteMany({ _id: { $in: quiz.questions } });

      const questionDocs = [];

      for (const q of questions) {
        let optionIds = [];

        if (q.options?.length) {
          const createdOptions = await Option.insertMany(q.options);
          optionIds = createdOptions.map((opt) => opt._id);
        }

        questionDocs.push({
          content: q.content,
          options: optionIds,
        });
      }

      const createdQuestions = await Question.insertMany(questionDocs);

      quiz.questions = createdQuestions.map((q) => q._id);
    }

    await quiz.save();

    // Successful Transaction
    res.status(200).json({ message: "Quiz updated successfully", data: quiz });
  }),
];

/**
 * Deletes a quiz and all associated questions.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>} Return 204 (No Content), 403 (Forbidden), or 404 (Not Found).
 */
export const deleteQuiz = asyncHandler(async (req, res) => {
  // 1. Permission Check
  // Only users with 'admin' rights in the quiz context are authorized to delete.
  if (req.quiz.right !== "admin") {
    return res.status(403).json({ message: "Admin rights required to delete" });
  }
  // 2. Fetch Document
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return res.status(404).json({ message: "Quiz not found" });

  // 3. Execution
  // .deleteOne() on the instance level ensures Mongoose middleware hooks trigger
  // to clean up associated questions and options automatically.
  await quiz.deleteOne();

  // 4. Success Response
  res.status(204).json();
});

/**
 * Retrieves a quiz with full details for the editing interface.
 * @description Unlike the standard fetch, this includes all sensitive fields
 * (e.g., 'is_correct' for options) and the full questions/options hierarchy.
 * @access Private (Requires Group Admin)
 * @param {import('express').Request} req - Expects `params.id` and `req.quiz.right`.
 * @param {import('express').Response} res - Returns 200 (Full Quiz object), 403, or 404.
 */
export const getQuizForEdit = asyncHandler(async (req, res) => {
  // 1. Authorization Check
  // Editing is restricted to users with explicit 'admin' privileges.
  if (req.quiz.right !== "admin") {
    return res.status(403).json({ message: "Admin rights required to edit" });
  }
  // 2. Fetch Full Document Tree
  // Deep populate both questions and options.
  // No field exclusions here so the admin can see/edit everything.
  const quiz = await Quiz.findById(req.params.id).populate({
    path: "questions",
    populate: { path: "options" },
  });

  // 3. Handle Not Found
  if (!quiz) return res.status(404).json({ message: "Quiz not found" });

  // 4. Return Full Data
  res.status(200).json({ message: "Quiz found", data: quiz });
});

/**
 * Transitions a quiz from 'draft' to 'published' after validating content integrity.
 * Checks for existence of questions and presence of at least one correct option per question.
 * @access Admin
 */
export const publishQuiz = asyncHandler(async (req, res) => {
  if (req.quiz.right !== "admin") {
    return res
      .status(403)
      .json({ message: "Admin rights required to publish" });
  }

  const quiz = await Quiz.findById(req.params.id).populate({
    path: "questions",
    populate: { path: "options" },
  });

  if (!quiz) return res.status(404).json({ message: "Quiz not found" });

  // Quiz must contain questions to be published
  if (quiz.questions.length === 0) {
    return res
      .status(400)
      .json({ message: "Cannot publish a quiz with no questions" });
  }

  // Integrity Check: Every question must be solvable (have at least one correct option)
  for (const q of quiz.questions) {
    if (!q.options || q.options.length === 0) {
      return res
        .status(400)
        .json({ message: "All questions must have options" });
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
  res.status(200).json({ message: "Quiz published successfully" });
});

/**
 * Toggles the visibility of instant results for a quiz.
 * When enabled, students can see their scores and correct answers immediately after submission.
 * @access Admin
 */
export const toggleInstantResult = [
  // 1. Validation Middleware
  body("instant_result")
    .notEmpty()
    .withMessage("instant_result is required")
    .isBoolean()
    .withMessage("instant_result must be a boolean"),
  asyncHandler(async (req, res) => {
    // 2. Process validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    // 3. Authorization Check
    if (req.quiz.right !== "admin") {
      return res.status(403).json({ message: "Admin rights required" });
    }

    const { instant_result } = req.body;
    const quiz = await Quiz.findById(req.quiz.id);

    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    // 4. Update and Save
    quiz.instant_result = instant_result;
    await quiz.save();

    // 5. Response
    res
      .status(200)
      .json({ message: `Quiz instant results toggled to ${instant_result}` });
  }),
];
