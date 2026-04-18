import express from "express";
import * as controller from "../controllers/quiz.js";
import validateMongoId from "../middleware/validateMongoId.js";
import authoriseQuizAccess from "../middleware/authoriseQuizAccess.js";
import validatePaginateQueryParams from "../middleware/validatePaginateQueryParams.js";

const router = express.Router();

// @route   GET /api/quiz - List quizzes with pagination
// @route   POST /api/quiz - Create a new quiz
router
  .route("/")
  .get(validatePaginateQueryParams, controller.listQuizzes)
  .post(controller.createQuiz);

// @route   GET /api/quiz/:id - Get a specific quiz
// @route   PUT /api/quiz/:id - Update a specific quiz
// @route   DELETE /api/quiz/:id - Delete a specific quiz
router
  .route("/:id")
  .all(validateMongoId("id"), authoriseQuizAccess)
  .get(controller.getQuiz)
  .put(controller.updateQuiz)
  .delete(controller.deleteQuiz);

// @route   GET /api/quiz/metadata/:id - Get quiz metadata (without questions)
router.get(
  "/metadata/:id",
  validateMongoId("id"),
  authoriseQuizAccess,
  controller.getQuizMetadata,
);

// @route   GET /api/quiz/:id/edit - Get quiz data for editing (includes answer key, only for quiz owners)
router.get(
  "/:id/edit",
  validateMongoId("id"),
  authoriseQuizAccess,
  controller.getQuizForEdit,
);

router.post(
  "/:id/publish",
  validateMongoId("id"),
  authoriseQuizAccess,
  controller.publishQuiz,
);

router.post(
  "/:id/toggle-release-results",
  validateMongoId("id"),
  authoriseQuizAccess,
  controller.toggleInstantResult,
);

export default router;
