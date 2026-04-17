import express from "express";
import * as controller from "../controllers/ai.js";

const router = express.Router();

/**
 * @module routes/ai
 * @description Routes for AI-powered quiz generation
 */

/**
 * @route POST /api/ai
 * @description Generate quiz questions based on a topic or text content
 */
router.route("/").post(controller.generateQuestions);

export default router;
