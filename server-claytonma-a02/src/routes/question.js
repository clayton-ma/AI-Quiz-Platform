import express from "express";
import * as controller from "../controllers/question.js";
import validateMongoId from "../middleware/validateMongoId.js";

const router = express.Router();

/**
 * @module routes/question
 * @description Routes for managing quiz questions and their options
 */
router.route("/").get(controller.getQuestions).post(controller.createQuestion);

router
  .route("/:id")
  .all(validateMongoId("id"))
  .get(controller.getQuestion)
  .put(controller.updateQuestion)
  .delete(controller.deleteQuestion);

/**
 * @route POST /api/questions/:id/options
 * @desc Add a new option to a specific question
 */
router.post(
  "/:id/options",
  validateMongoId("id"),
  controller.addOptionToQuestion,
);

export default router;
