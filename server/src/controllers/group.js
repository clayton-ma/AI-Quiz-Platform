import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

// Helper to handle "either array or none" logic
const toArray = (val) => (Array.isArray(val) ? val : []);

/**
 * @desc Get Group Details
 * @route GET /api/group/:groupId
 * @access Admin | Member
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const getGroup = asyncHandler(async (req, res) => {
  // Check if the user has at least member access (set by authoriseGroupAccess middleware)
  if (req.group.groupRight !== "admin" && req.group.groupRight !== "member") {
    return res.status(403).json({ error: "Access Denied" });
  }

  let group;

  // Admins can see both admin and member lists
  if (req.group.groupRight === "admin") {
    group = await Group.findById(req.params.groupId)
      .populate("admins", "firstname lastname email -_id")
      .populate("members", "firstname lastname email -_id");
  }

  // Members can only see the admin list (privacy: members cannot see other members)
  if (req.group.groupRight === "member") {
    group = await Group.findById(req.params.groupId).populate(
      "admins",
      "firstname lastname -_id",
    );
  }

  // Final check to ensure the group exists in the database
  if (!group) return res.status(404).json({ error: "Group not found" });

  res.json(group);
});

/**
 * @desc Create a new group
 * @access Authenticated
 */
export const createGroup = asyncHandler(async (req, res) => {
  const { name, adminIds, memberIds, quizIds } = req.body;
  const creatorId = req.user.user_id;

  let admins = toArray(adminIds);
  const members = toArray(memberIds);
  const quizzes = toArray(quizIds);

  // Add creator if not present
  if (!admins.some((id) => id.toString() === creatorId.toString())) {
    admins.push(creatorId);
  }

  const group = new Group({ name, admins, members, quizzes });
  await group.save();

  res.status(201).json({ message: "Group created", groupId: group._id });
});

/**
 * @desc Update group metadata/arrays
 * @access Admin
 */
export const updateGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "Admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const { name, adminIds, memberIds, quizIds } = req.body;
  const group = await Group.findById(req.params.groupId);

  if (!group) return res.status(404).json({ error: "Group not found" });

  if (name) group.name = name;
  if (adminIds) group.admins = toArray(adminIds);
  if (memberIds) group.members = toArray(memberIds);
  if (quizIds) group.quizzes = toArray(quizIds);

  await group.save();
  res.json({ message: "Group updated successfully", group });
});

/**
 * @desc Delete a group
 * @access Admin
 */
export const deleteGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "Admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const group = await Group.findByIdAndDelete(req.params.groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  res.json({ message: "Group deleted successfully" });
});

/**
 * @desc List all groups user is involved in
 * @access Authenticated
 */
export const listGroups = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  const groups = await Group.find({
    $or: [{ members: userId }, { admins: userId }],
  }).select("name admins members");

  res.json(groups);
});

/**
 * @desc Add a specific member
 * @access Admin
 */
export const addMemberToGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "Admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const { userId } = req.body;
  const group = await Group.findById(req.params.groupId);

  if (group.members.includes(userId))
    return res.status(400).json({ error: "User already a member" });
  if (group.admins.includes(userId))
    return res.status(400).json({ error: "User is an admin" });

  await group.addMember(userId);
  res.json({ message: "Member added successfully" });
});

/**
 * @desc Remove a specific member
 * @access Admin
 */
export const removeMemberFromGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "Admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const { groupId, userId } = req.params;
  const group = await Group.findById(groupId);
  if (!group.members.includes(userId)) {
    return res.status(400).json({ error: "User is not a member" });
  }

  await group.removeMember(userId);
  res.json({ message: "Member removed successfully" });
});

/**
 * @desc Promote a user to Admin
 * @access Admin
 */
export const addAdminToGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "Admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const { userId } = req.body;
  const group = await Group.findById(req.params.groupId);

  if (group.admins.includes(userId))
    return res.status(400).json({ error: "User already an admin" });

  if (group.members.includes(userId)) await group.removeMember(userId);

  await group.addAdmin(userId);
  res.json({ message: "Admin promoted successfully" });
});

/**
 * @desc Demote/Remove an Admin
 * @access Admin
 */
export const removeAdminFromGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "Admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const { userId } = req.params;
  const group = await Group.findById(req.params.groupId);

  if (!group.admins.includes(userId)) {
    return res.status(400).json({ error: "User is not an admin" });
  }

  // Prevent removing the last admin (soft-lock prevention)
  if (group.admins.length <= 1 && group.admins.includes(userId)) {
    return res.status(400).json({ error: "Cannot remove the last admin" });
  }

  await group.removeAdmin(userId);
  res.json({ message: "Admin removed successfully" });
});
