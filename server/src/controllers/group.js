import asyncHandler from "express-async-handler";
import Group from "../models/group.js";
import { body, query, validationResult } from "express-validator";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";

// Helper to handle "either array or none" logic
const toArray = (val) => (Array.isArray(val) ? val : []);

const groupValidator = () => {
  return [
    body("name").notEmpty().withMessage("Group name is required"),
    body("adminIds").notEmpty().withMessage("Admin IDs are required"),
    body("memberIds").optional(),
    body("quizIds").notEmpty().withMessage("Quiz IDs are required"),
  ];
};

/**
 * @desc List all groups user is involved in
 * @access Authenticated
 */
export const listGroups = [
  query("search").optional().trim(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const search = req.query.search || "";
    const userId = req.user.user_id;

    let filter = {
      $or: [{ members: userId }, { admins: userId }],
      name: new RegExp(search, "i"),
    };

    const groupPage = await Group.find(filter)
      .select("name admins members")
      .sort({ name: 1 })
      .paginate({ ...req.paginate });

    const data = groupPage.docs.map((group) => ({
      _id: group._id,
      name: group.name,
      isAdmin: group.admins.some((id) => id.toString() === userId.toString()),
      memberCount: group.members.length,
    }));

    res
      .status(200)
      .links(
        generatePaginationLinks(
          req.originalUrl,
          req.paginate.page,
          groupPage.totalPages,
          req.paginate.limit,
        ),
      )
      .json(data);
  }),
];

/**
 * @desc Get Group Details
 * @route GET /api/group/:groupId
 * @access admin | Member
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const getGroup = asyncHandler(async (req, res) => {
  const isAdmin = req.group.groupRight === "admin";
  const isMember = req.group.groupRight === "member";
  // Check if the user has at least member access (set by authoriseGroupAccess middleware)
  if (!isAdmin && !isMember) {
    return res.status(403).json({ error: "Access Denied" });
  }

  let group;

  // admins can see both admin and member lists
  if (isAdmin) {
    group = await Group.findById(req.params.id)
      .select("-quizzes")
      .populate("admins", "firstname lastname email")
      .populate("members", "firstname lastname email");
  }

  // Members can only see the admin list (privacy: members cannot see other members)
  if (isMember) {
    group = await Group.findById(req.params.id)
      .select("-quizzes")
      .populate("admins", "firstname lastname");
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
  const group = await Group.findById(req.params.id);

  if (!group) return res.status(404).json({ error: "Group not found" });

  if (name) group.name = name;

  const notFoundEmails = [];

  if (admins && Array.isArray(admins)) {
    for (const email of admins) {
      try {
        await group.addAdminByEmail(email);
      } catch (e) {
        notFoundEmails.push(email);
      }
    }
  }

  if (members && Array.isArray(members)) {
    for (const email of members) {
      try {
        console.log(email);
        await group.addMemberByEmail(email);
      } catch (e) {
        notFoundEmails.push(email);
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

  const group = await Group.findByIdAndDelete(req.params.id);
  if (!group) return res.status(404).json({ error: "Group not found" });

  res.json({ message: "Group deleted successfully" });
});

// /**
//  * @desc Add a specific member
//  * @access admin
//  */
// export const addMemberToGroup = asyncHandler(async (req, res) => {
//   if (req.group.groupRight !== "admin") {
//     return res.status(403).json({ error: "admin rights required" });
//   }

//   const { userId } = req.body;
//   const group = await Group.findById(req.params.id);

//   if (group.members.includes(userId))
//     return res.status(400).json({ error: "User already a member" });
//   if (group.admins.includes(userId))
//     return res.status(400).json({ error: "User is an admin" });

//   await group.addMember(userId);
//   res.json({ message: "Member added successfully" });
// });

// /**
//  * @desc Remove a specific member
//  * @access admin
//  */
// export const removeMemberFromGroup = asyncHandler(async (req, res) => {
//   if (req.group.groupRight !== "admin") {
//     return res.status(403).json({ error: "Admin rights required" });
//   }

//   const { id, userId } = req.params;
//   const group = await Group.findById(id);
//   if (!group.members.includes(userId)) {
//     return res.status(400).json({ error: "User is not a member" });
//   }

//   await group.removeMember(userId);
//   res.json({ message: "Member removed successfully" });
// });

// /**
//  * @desc Promote a user to admin
//  * @access admin
//  */
// export const addAdminToGroup = asyncHandler(async (req, res) => {
//   if (req.group.groupRight !== "admin") {
//     return res.status(403).json({ error: "Admin rights required" });
//   }

//   const { userId } = req.body;
//   const group = await Group.findById(req.params.id);

//   if (group.admins.includes(userId))
//     return res.status(400).json({ error: "User already an admin" });

//   if (group.members.includes(userId)) await group.removeMember(userId);

//   await group.addAdmin(userId);
//   res.json({ message: "Admin promoted successfully" });
// });

// /**
//  * @desc Demote/Remove an admin
//  * @access admin
//  */
// export const removeAdminFromGroup = asyncHandler(async (req, res) => {
//   if (req.group.groupRight !== "admin") {
//     return res.status(403).json({ error: "Admin rights required" });
//   }

//   const { userId } = req.params;
//   const group = await Group.findById(req.params.id);

//   if (!group.admins.includes(userId)) {
//     return res.status(400).json({ error: "User is not an admin" });
//   }

//   // Prevent removing the last admin (soft-lock prevention)
//   if (group.admins.length <= 1 && group.admins.includes(userId)) {
//     return res.status(400).json({ error: "Cannot remove the last admin" });
//   }

//   await group.removeAdmin(userId);
//   res.json({ message: "Admin removed successfully" });
// });
