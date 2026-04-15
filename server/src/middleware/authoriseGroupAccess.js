import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

const authoriseGroupAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const group = await Group.findById(id);
  if (!group) return res.status(404).json({ error: "Group not found" });

  let groupRight = "forbidden";

  const member = group.members.find(
    (m) => m.user && m.user.toString() === req.user.user_id,
  );
  if (!member) {
    return res.status(403).json({ error: "Forbidden" });
  }

  groupRight = member.role;
  if (groupRight === "forbidden")
    return res.status(403).json({ error: "Forbidden" });

  req.group = { id, groupRight };

  next();
});

export default authoriseGroupAccess;
