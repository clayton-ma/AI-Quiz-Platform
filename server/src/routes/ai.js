import express from "express";
import * as controller from "../controllers/ai.js";

const router = express.Router();

// @route   POST /api/ai - Generate quiz questions using AI
router.route("/").post(controller.generateQuestions);

export default router;
