import express from "express";
import * as controller from "../controllers/auth.js";

const router = express.Router();

// @route   POST /api/auth/login - User login
router.post("/login", controller.login);

// @route   POST /api/auth/register - User registration
router.post("/register", controller.register);

export default router;
