import express from "express";
import * as controller from "../controllers/auth.js";

/**
 * Express router to manage user authentication.
 * @module routes/auth
 */
const router = express.Router();

/**
 * Route for user login.
 * @name post/login
 * @function
 * @inner
 * @param {string} path - Express path
 * @param {callback} controller.login - Handles credential verification and JWT issuance.
 */
router.post("/login", controller.login);

/**
 * Route for new user registration.
 * @name post/register
 * @function
 * @inner
 * @param {string} path - Express path
 * @param {callback} controller.register - Handles user creation and initial password hashing.
 */
router.post("/register", controller.register);

export default router;
