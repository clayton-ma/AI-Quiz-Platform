import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

const authoriseGroupAccess = asyncHandler(async (req, res, next) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  let groupRight = "forbidden";

  if (group.isAdmin(req.user.user_id)) {
    groupRight = "admin";
  } else if (group.isMember(req.user.user_id)) {
    groupRight = "member";
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }
  req.group = { groupRight };

  next();
});

export default authoriseGroupAccess;
