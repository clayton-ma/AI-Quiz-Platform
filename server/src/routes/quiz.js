import express from "express";
import * as controller from "../controllers/quiz.js";
import validateMongoId from "../middleware/validateMongoId.js";

const router = express.Router();

/**
 * @module routes/quiz
 * @description Routes for managing quizzes
 */

router.route("/").get(controller.listQuizzes).post(controller.createQuiz);

router
  .route("/:id")
  .all(validateMongoId("id"))
  .get(controller.getQuiz)
  .put(controller.updateQuiz)
  .delete(controller.deleteQuiz);

export default router;
