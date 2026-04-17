import express from "express";
import * as controller from "../controllers/quiz.js";
import * as attemptController from "../controllers/attempt.js";
import validateMongoId from "../middleware/validateMongoId.js";
import authoriseQuizAccess from "../middleware/authoriseQuizAccess.js";
import validatePaginateQueryParams from "../middleware/validatePaginateQueryParams.js";

const router = express.Router();

/**
 * @module routes/quiz
 * @description Routes for managing quizzes
 */

router
  .route("/")
  .get(validatePaginateQueryParams, controller.listQuizzes)
  .post(controller.createQuiz);

router
  .route("/:id")
  .all(validateMongoId("id"), authoriseQuizAccess)
  .get(controller.getQuiz)
  .put(controller.updateQuiz)
  .delete(controller.deleteQuiz);

router.get(
  "/metadata/:id",
  validateMongoId("id"),
  authoriseQuizAccess,
  controller.getQuizMetadata,
);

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
// router.post(
//   "/:id/submit",
//   validateMongoId("id"),
//   authoriseQuizAccess,
//   attemptController.submitAttempt,
// );
// router.get(
//   "/:id/results",
//   validateMongoId("id"),
//   authoriseQuizAccess,
//   attemptController.getAttemptResults,
// );

export default router;
