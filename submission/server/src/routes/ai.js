import express from "express";
import * as controller from "../controllers/ai.js";
import {rateLimit} from "express-rate-limit";


const router = express.Router();

const authenticatedLimiter = rateLimit({
  validate: {
		xForwardedForHeader: false,
		default: true,
	},
  windowMs: 60 * 1000,
  max: 20,
  message: 'Too many requests, please try again later.',
});


// @route   POST /api/ai - Generate quiz questions using AI
router.route("/").post(authenticatedLimiter,controller.generateQuestions);

export default router;
