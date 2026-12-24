import express from "express";
import usersRouter from "./user.js";
import authRouter from "./auth.js";
import groupRouter from "./group.js";
import quizRouter from "./quiz.js";
import attemptRouter from "./attempt.js";
import aiRouter from "./ai.js";
import pastPaperRouter from "./pastPaper.js";
import authenticateWithJwt from "../middleware/authenticateWithJwt.js";

const router = express.Router();

router.use("/auth", authRouter);

// Past-paper bank: public browsing/practice; admin actions checked inside
router.use("/pastpaper", pastPaperRouter);

// All routes below require authentication
router.use(authenticateWithJwt);
router.use("/user", usersRouter);
router.use("/group", groupRouter);
router.use("/quiz", quizRouter);
router.use("/attempt", attemptRouter);
router.use("/ai", aiRouter);

export default router;
