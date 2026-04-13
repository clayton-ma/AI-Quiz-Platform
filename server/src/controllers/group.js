import asyncHandler from "express-async-handler";
import Group from "../models/group.js";

// Helper to handle "either array or none" logic
const toArray = (val) => (Array.isArray(val) ? val : []);

/**
 * @desc Get Group Details
 * @route GET /api/group/:groupId
 * @access admin | Member
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const getGroup = asyncHandler(async (req, res) => {
  // Check if the user has at least member access (set by authoriseGroupAccess middleware)
  if (req.group.groupRight !== "admin" && req.group.groupRight !== "member") {
    return res.status(403).json({ error: "Access Denied" });
  }

  let group;

  // admins can see both admin and member lists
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
 * @access admin
 */
export const updateGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "admin") {
    return res.status(403).json({ error: "Admin rights required" });
  }

  const { name, admins, members } = req.body;
  const group = await Group.findById(req.params.groupId);

  if (!group) return res.status(404).json({ error: "Group not found" });

  if (name) group.name = name;

  const notFoundEmails = [];

  if (admins && Array.isArray(admins)) {
    const User = Group.db.model("User");
    const currentAdmins = await User.find({ _id: { $in: group.admins } });
    const currentAdminEmails = currentAdmins.map((u) => u.email);

    // Add new admins
    for (const email of admins) {
      if (!currentAdminEmails.includes(email)) {
        try {
          await group.addAdminByEmail(email);
        } catch (e) {
          notFoundEmails.push(email);
        }
      }
    }
    // Remove admins not in the new list (preventing last admin removal)
    for (const email of currentAdminEmails) {
      if (!admins.includes(email) && group.admins.length > 1) {
        await group.removeAdminByEmail(email);
      }
    }
  }

  if (members && Array.isArray(members)) {
    const User = Group.db.model("User");
    const currentMembers = await User.find({ _id: { $in: group.members } });
    const currentMemberEmails = currentMembers.map((u) => u.email);

    // Add new members
    for (const email of members) {
      if (!currentMemberEmails.includes(email)) {
        try {
          await group.addMemberByEmail(email);
        } catch (e) {
          notFoundEmails.push(email);
        }
      }
    }
    // Remove members not in the new list
    for (const email of currentMemberEmails) {
      if (!members.includes(email)) {
        await group.removeMemberByEmail(email);
      }
    }
  }

  if (notFoundEmails.length > 0) {
    return res.status(400).json({
      message: "Group updated with some errors",
      error: `Users not found for emails: ${notFoundEmails.join(", ")}`,
    });
  }

  await group.save();

  res.status(200).json({ message: "Group updated successfully", group });
});

/**
 * @desc Delete a group
 * @access admin
 */
export const deleteGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "admin") {
    return res.status(403).json({ error: "admin rights required" });
  }

  const group = await Group.findByIdAndDelete(req.params.groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  res.json({ message: "Group deleted successfully" });
});

/**
 * @desc List all groups where the user is either a member or an admin
 * @route GET /api/group
 * @access Authenticated
 * @returns {Promise<void>} JSON array of group objects with user-specific roles
 */
export const listGroups = asyncHandler(async (req, res) => {
  const userId = req.user.user_id;

  // Find groups where user exists in either the members or admins array
  const groups = await Group.find({
    $or: [{ members: userId }, { admins: userId }],
  }).select("name admins members");

  // Transform the database documents into a simplified list for the UI
  const groupList = groups.map((group) => {
    // Determine the user's highest level of access in this specific group
    const isAdmin = group.admins.some(
      (id) => id.toString() === userId.toString(),
    );

    return {
      _id: group._id,
      name: group.name,
      role: isAdmin ? "admin" : "member",
      // Total count of all participants for display purposes
      memberCount: group.members.length,
    };
  });

  res.json(groupList);
});

/**
 * @desc Add a specific member
 * @access admin
 */
export const addMemberToGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "admin") {
    return res.status(403).json({ error: "admin rights required" });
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
 * @access admin
 */
export const removeMemberFromGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "admin") {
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
 * @desc Promote a user to admin
 * @access admin
 */
export const addAdminToGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "admin") {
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
 * @desc Demote/Remove an admin
 * @access admin
 */
export const removeAdminFromGroup = asyncHandler(async (req, res) => {
  if (req.group.groupRight !== "admin") {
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
