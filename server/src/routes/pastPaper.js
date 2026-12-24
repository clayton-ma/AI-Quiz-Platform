import express from "express";
import rateLimit from "express-rate-limit";
import * as controller from "../controllers/pastPaper.js";
import { optionalAuth, requireAdmin } from "../middleware/pastPaperAuth.js";

const router = express.Router();

// Public (anonymous allowed). Admins identified by token get extra fields.
router.use(optionalAuth);

// @route GET /api/pastpaper/meta - topics, papers, counts
router.get("/meta", controller.getMeta);
// @route GET /api/pastpaper/questions - filtered list (by year / topic / type)
router.get("/questions", controller.listQuestions);
// @route GET /api/pastpaper/practice - random set of practice-ready questions
router.get("/practice", controller.getPractice);
// @route GET /api/pastpaper/questions/:id - one question (template if approved)
router.get("/questions/:id", controller.getQuestion);

// Admin only
router.get("/questions/:id/image", requireAdmin, controller.getImage);
router.put(
  "/questions/:id/image",
  requireAdmin,
  express.raw({ type: ["image/png", "image/jpeg", "image/webp"], limit: "10mb" }),
  controller.putImage,
);
router.put("/questions/:id", requireAdmin, controller.updateQuestion);
router.post(
  "/questions/:id/draft",
  requireAdmin,
  rateLimit({ windowMs: 60_000, limit: 20 }),
  controller.draftQuestion,
);

export default router;
