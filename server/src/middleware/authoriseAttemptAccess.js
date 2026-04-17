import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

const authoriseAttemptAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const group = await Group.findById(id);
  if (!group) return res.status(404).json({ errors: "Group not found" });

  let right = "forbidden";

  const member = group.members.find(
    (m) => m.user && m.user.toString() === req.user.user_id,
  );
  if (!member) {
    return res.status(403).json({ errors: "Forbidden" });
  }

  right = member.role;
  if (right === "forbidden")
    return res.status(403).json({ errors: "Forbidden" });

  req.group = { id, right };

  next();
});

export default authoriseGroupAccess;
