import express from "express";
import usersRouter from "./user.js";
import authRouter from "./auth.js";
import groupRouter from "./group.js";
import quizRouter from "./quiz.js";
import attemptRouter from "./attempt.js";
import aiRouter from "./ai.js";
import authenticateWithJwt from "../middleware/authenticateWithJwt.js";

/**
 * @module routes/index
 * @description Main router entry point that aggregates all sub-routers
 */
const router = express.Router();

router.use("/auth", authRouter);
router.use(authenticateWithJwt);
router.use("/user", usersRouter);
router.use("/group", groupRouter);
router.use("/quiz", quizRouter);
router.use("/attempt", attemptRouter);
router.use("/ai", aiRouter);

export default router;
