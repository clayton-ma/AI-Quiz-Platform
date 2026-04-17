import express from "express";
import * as controller from "../controllers/group.js";
import authoriseGroupAccess from "../middleware/authoriseGroupAccess.js";
import validateMongoId from "../middleware/validateMongoId.js";
import validatePaginateQueryParams from "../middleware/validatePaginateQueryParams.js";

const router = express.Router();

// @route   GET /api/group - List groups with pagination
router.get("/", validatePaginateQueryParams, controller.listGroups);

// @route   POST /api/group - Create a new group
router.post("/", controller.createGroup);

// @route   GET /api/group/:id - Get a specific group
// @route   PUT /api/group/:id - Update a specific group
// @route   DELETE /api/group/:id - Delete a specific group
router
  .route("/:id")
  .all(validateMongoId("id"), authoriseGroupAccess)
  .get(controller.getGroup)
  .put(controller.updateGroup)
  .delete(controller.deleteGroup);

export default router;
