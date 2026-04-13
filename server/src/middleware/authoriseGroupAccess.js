import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

const authoriseGroupAccess = asyncHandler(async (req, res, next) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  groupRight = "None";

  if (group.isAdmin(req.user.user_id)) {
    groupRight = "Admin";
  } else if (group.isMember(req.user.user_id)) {
    groupRight = "Member";
  } else {
    return res.status(403).json({ error: "Forbidden" });
  }
  req.group = { groupRight: groupRight };

  next();
});

export default authoriseGroupAccess;
