import express from "express";
import * as controller from "../controllers/attempt.js";
import validateMongoId from "../middleware/validateMongoId.js";
import authoriseAttemptAccess from "../middleware/authoriseAttemptAccess.js";
import authoriseQuizAccess from "../middleware/authoriseQuizAccess.js";
import validatePaginateQueryParams from "../middleware/validatePaginateQueryParams.js";

const router = express.Router();

// @route   GET /api/attempt/quiz/:id - List attempts for a specific quiz with pagination
// @route   POST /api/attempt/quiz/:id - Create a new attempt for a specific quiz
router
  .route("/quiz/:id")
  .all(validateMongoId("id"), authoriseQuizAccess)
  .get(validatePaginateQueryParams, controller.listAttempts)
  .post(controller.createAttempt);

// @route   GET /api/attempt/:attemptId - Get a specific attempt
// @route   PUT /api/attempt/:attemptId - Update a specific attempt
// @route   DELETE /api/attempt/:attemptId - Delete a specific attempt
router
  .route("/:attemptId")
  .all(validateMongoId("attemptId"), authoriseAttemptAccess)
  .get(controller.getAttempt)
  .put(controller.updateAttempt)
  .delete(controller.deleteAttempt);

export default router;
