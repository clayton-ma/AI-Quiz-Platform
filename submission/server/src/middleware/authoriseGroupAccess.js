import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

/**
 * Middleware to authorize user access to a specific Group. Attach the group id and right to the request.
 * @function authoriseGroupAccess
 * @param {import('express').Request} req - Express request object. Expected to have `req.params.id` and `req.user.user_id` from auth middleware.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next middleware function.
 * @returns {Promise<void | import('express').Response>}
 * Returns 404 if Group is not found, or 403 if the user is not a member.
 */
const authoriseGroupAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  // 1. Verify that the group exists in the database
  const group = await Group.findById(id);
  if (!group) return res.status(404).json({ message: "Group not found" });

  let right = "forbidden";

  // 2. Search the members array for the current authenticated user
  const member = group.members.find(
    (m) => m.user && m.user.toString() === req.user.user_id,
  );

  // 3. Rejects the request with a 403 Forbidden status if user is not a member of the group
  if (!member) {
    return res.status(403).json({ message: "Forbidden" });
  }

  // 4. Extract assigned role ('admin' or 'member')
  right = member.role;

  // Attach group id and right to the request object for downstream controllers.
  req.group = { id, right };

  next();
});

export default authoriseGroupAccess;
