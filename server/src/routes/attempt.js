import express from "express";
import * as controller from "../controllers/attempt.js";
import validateMongoId from "../middleware/validateMongoId.js";
import authoriseAttemptAccess from "../middleware/authoriseAttemptAccess.js";
import authoriseQuizAccess from "../middleware/authoriseQuizAccess.js";
import validatePaginateQueryParams from "../middleware/validatePaginateQueryParams.js";

const router = express.Router();

/**
 * @module routes/quiz
 * @description Routes for managing quizzes
 */

router
  .route("/quiz/:id")
  //  id is quizId
  .all(validateMongoId("id"), authoriseQuizAccess)
  .get(validatePaginateQueryParams, controller.listAttempts)
  .post(controller.createAttempt);

router
  .route("/:attemptId")
  .all(validateMongoId("attemptId"), authoriseAttemptAccess)
  .get(controller.getAttempt)
  .put(controller.updateAttempt)
  .delete(controller.deleteAttempt);

// router.get(
//   "/:id/save",
//   validateMongoId("id"),
//   authoriseAttemptAccess,
//   controller.saveAttempt,
// );

// router.post(
//   "/:id/submit",
//   validateMongoId("id"),
//   authoriseAttemptAccess,
//   attemptController.submitAttempt,
// );
// router.get(
//   "/:id/results",
//   validateMongoId("id"),
//   authoriseAttemptAccess,
//   attemptController.getAttemptResults,
// );

export default router;
