import * as controller from "../controllers/user.js";
import express from "express";

const router = express.Router();

// @route   GET /api/user - Get current user details
router.get("/", controller.getUser);

// @route   PUT /api/user - Update user details (firstname, lastname)
router.put("/", controller.updateUser);

export default router;
