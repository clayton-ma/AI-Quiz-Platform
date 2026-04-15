import asyncHandler from "express-async-handler";
import Group from "../models/group.js";
import User from "../models/user.js";
import { body, query, validationResult } from "express-validator";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";

// Helper to handle "either array or none" logic
const toArray = (val) => (Array.isArray(val) ? val : []);

const groupValidator = () => {
  return [
    body("name").notEmpty().withMessage("Group name is required"),
    body("members")
      .notEmpty()
      .isArray()
      .withMessage("Members must be an array"),
    body("members.*.email").notEmpty().withMessage("Member email is required"),
    body("members.*.role")
      .notEmpty()
      .withMessage("Member role is required")
      .isIn(["admin", "member"])
      .withMessage("Role must be either admin or member"),
  ];
};

const updateGroupValidator = () => {
  return [
    body("name").notEmpty().withMessage("Group name is required"),
    body("memberToMerge")
      .optional()
      .isArray()
      .withMessage("Members must be an array"),
    body("memberToMerge.*.email")
      .notEmpty()
      .withMessage("Member email is required"),
    body("memberToMerge.*.role")
      .notEmpty()
      .withMessage("Member role is required")
      .isIn(["admin", "member"])
      .withMessage("Role must be either admin or member"),
    body("memberToDelete")
      .optional()
      .isArray()
      .withMessage("Members must be an array"),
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
      "members.user": userId,
      name: new RegExp(search, "i"),
    };

    const groupPage = await Group.find(filter)
      .select("name admins members")
      .sort({ name: 1 })
      .paginate({ ...req.paginate });

    const data = groupPage.docs.map((group) => ({
      _id: group._id,
      name: group.name,
      isAdmin: group.members.some(
        (m) =>
          m.user &&
          m.user.toString() === userId.toString() &&
          m.role === "admin",
      ),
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
  const { id, groupRight } = req.group;

  const isAdmin = groupRight === "admin";
  const isMember = groupRight === "member";

  let group;

  // admins can see both admin and member lists
  if (isAdmin) {
    group = await Group.findById(id)
      .select("-quizzes")
      .populate("members.user", "firstname lastname email");
  }

  // Members can only see the admin list (privacy: members cannot see other members)
  if (isMember) {
    group = await Group.findById(id)
      .select("-quizzes")
      .populate("members.user", "firstname lastname email");

    // Filter to only show admins to regular members
    group.members = group.members.filter((m) => m.role === "admin");
  }

  // Final check to ensure the group exists in the database
  if (!group) return res.status(404).json({ error: "Group not found" });

  res.json(group);
});

/**
 * @desc Create a new group
 * @access Authenticated
 */
export const createGroup = [
  groupValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, members } = req.body;
    const creatorId = req.user.user_id;

    const memberList = [];
    for (const m of toArray(members)) {
      let user = await User.findOne({ email: m.email });
      if (!user) {
        // Create a placeholder user if they don't exist yet
        user = await User.create({
          email: m.email,
          firstname: "Pending",
          lastname: "User",
          password: Math.random().toString(36).slice(-10),
          status: "pending", // Random temp password
        });
      }
      memberList.push({ user: user._id, role: m.role });
    }

    // Ensure creator is an admin in the list
    const creatorIndex = memberList.findIndex(
      (m) => m.user.toString() === creatorId,
    );
    if (creatorIndex === -1) {
      memberList.push({ user: creatorId, role: "admin" });
    } else {
      memberList[creatorIndex].role = "admin";
    }

    const group = new Group({
      name,
      members: memberList,
    });

    await group.save();

    res.status(201).json({
      message: "Group created",
      groupId: group._id,
    });
  }),
];

/**
 * @desc Update group metadata/arrays
 * @access admin
 */
export const updateGroup = [
  updateGroupValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id, groupRight } = req.group;
    if (groupRight !== "admin") {
      return res.status(403).json({ error: "Admin rights required" });
    }

    const group = await Group.findById(id);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const { name, membersToMerge, membersToDelete } = req.body;
    group.name = name;

    if (membersToMerge && Array.isArray(membersToMerge)) {
      for (const m of membersToMerge) {
        let user = await User.findOne({ email: m.email });

        if (!user) {
          user = await User.create({
            email: m.email,
            firstname: "Pending",
            lastname: "User",
            password: Math.random().toString(36).slice(-10),
            status: "pending",
          });
        }

        await group.upsertMember(user._id, m.role);
      }
    }

    if (membersToDelete && Array.isArray(membersToDelete)) {
      const usersToDelete = await User.find({
        email: { $in: membersToDelete },
      }).select("_id");
      const idsToDelete = usersToDelete.map((u) => u._id.toString());
      group.members = group.members.filter(
        (m) => !idsToDelete.includes(m.user.toString()),
      );
    }
    await group.save();

    res.status(200).json({ message: "Group updated successfully", group });
  }),
];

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
