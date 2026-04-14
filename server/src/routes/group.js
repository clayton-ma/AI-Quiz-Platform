import express from "express";
import * as controller from "../controllers/group.js";
import authoriseGroupAccess from "../middleware/authoriseGroupAccess.js";
import validateMongoId from "../middleware/validateMongoId.js";
import validatePaginateQueryParams from "../middleware/validatePaginateQueryParams.js";

const router = express.Router();

// --- Public or General Routes ---
router.get("/", validatePaginateQueryParams, controller.listGroups);
router.post("/", controller.createGroup); // No authoriseGroupAccess here (group doesn't exist yet)

// --- Group-Specific Routes (Require Middleware) ---
// We apply the middleware to all routes below this line

router
  .route("/:id")
  .all(validateMongoId("id"), authoriseGroupAccess)
  .get(controller.getGroup)
  .put(controller.updateGroup)
  .delete(controller.deleteGroup);

// // --- Sub-resource Routes ---
// // POST /groups/123/members  (User ID in body)
// router.post("/:groupId/members", controller.addMemberToGroup);
// // DELETE /groups/123/members/456 (User ID in URL)
// router.delete("/:groupId/members/:userId", controller.removeMemberFromGroup);

// router.post("/:groupId/admins", controller.addAdminToGroup);
// router.delete("/:groupId/admins/:userId", controller.removeAdminFromGroup);

export default router;
