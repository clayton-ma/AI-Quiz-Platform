import asyncHandler from "express-async-handler";
import Group from "../models/group.js";
import User from "../models/user.js";
import { body, query, validationResult } from "express-validator";
import { generatePaginationLinks } from "../utils/generatePaginationLinks.js";

/**
 * Helper to ensure a value is treated as an array.
 * @param {any} val - The value to convert.
 * @returns {Array}
 */
const toArray = (val) => (Array.isArray(val) ? val : []);

/**
 * Validation rules for creating a group.
 */
const groupValidator = [
  body("name").notEmpty().withMessage("Group name is required"),
];

/**
 * Validation rules for updating a group.
 * Validates nested member objects (email and role).
 */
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
 * Lists all groups associated with the authenticated user.
 * Filters by search term and specific role (admin/member).
 * @param {import('express').Request} req - Includes query params `search` and `role`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Paginated group list).
 */
export const listGroups = [
  query("search").optional().trim(),
  query("role").optional().isIn(["admin", "member"]),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const search = req.query.search || "";
    const role = req.query.role;
    const userId = req.user.user_id;

    // Filter for groups where the user is a member, matching optional role and name
    let filter = {
      members: {
        $elemMatch: {
          user: userId,
          ...(role && { role }),
        },
      },
      name: new RegExp(search, "i"),
    };

    const groupPage = await Group.find(filter)
      .select("name members")
      .sort({ name: 1 })
      .paginate({ ...req.paginate });

    // Map response to include user-specific context (isAdmin) and group summary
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
 * Retrieves full group details.
 * Privacy Logic: Admins see all members; Members only see the Admin list.
 * @param {import('express').Request} req - Includes `req.group` from middleware.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Group object) or 404 (Not Found).
 */
export const getGroup = asyncHandler(async (req, res) => {
  const { id, right } = req.group;
  const isAdmin = right === "admin";
  const isMember = right === "member";

  let group;

  // Admins get full member visibility including account status
  if (isAdmin) {
    group = await Group.findById(id).populate(
      "members.user",
      "firstname lastname email status",
    );
  }

  // Members get restricted visibility (privacy: cannot see other non-admin members)
  if (isMember) {
    group = await Group.findById(id).populate(
      "members.user",
      "firstname lastname email",
    );
    group.members = group.members.filter((m) => m.role === "admin");
  }

  if (!group) return res.status(404).json({ errors: "Group not found" });

  res.status(200).json(group);
});

/**
 * Creates a new group and invites members.
 * If an invited email doesn't exist, a "pending" placeholder user is created.
 * @param {import('express').Request} req - Includes `body.name` and `body.members`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 201 (Group created).
 */
export const createGroup = [
  groupValidator,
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
        // Create placeholder user to allow group invites for unregistered emails
        user = await User.create({
          email: m.email,
          firstname: "Pending",
          lastname: "User",
          password: Math.random().toString(36).slice(-10),
          status: "pending",
        });
      }
      memberList.push({ user: user._id, role: m.role });
    }

    // Ensure the creator is always added to the group with Admin rights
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
    res.status(201).json({ groupId: group._id });
  }),
];

/**
 * Updates group name and manages membership (Add/Update/Delete).
 * Restricted to users with "admin" rights for the group.
 * @param {import('express').Request} req - Includes `body.membersToMerge` and `body.membersToDelete`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Success) or 403 (Forbidden).
 */
export const updateGroup = [
  updateGroupValidator,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id, right } = req.group;
    if (right !== "admin") {
      return res.status(403).json({ errors: "Admin rights required" });
    }

    const group = await Group.findById(id);
    if (!group) return res.status(404).json({ errors: "Group not found" });

    const { name, membersToMerge, membersToDelete } = req.body;
    group.name = name;

    // Merge logic: Add new members or update roles of existing ones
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

        // Custom schema method to handle member upserting
        await group.upsertMember(user._id, m.role);
      }
    }

    // Delete logic: Remove members by email list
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
 * Deletes a group permanently.
 * Restricted to group admins.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Deleted) or 403/404.
 */
export const deleteGroup = asyncHandler(async (req, res) => {
  if (req.group.right !== "admin") {
    return res.status(403).json({ errors: "admin rights required" });
  }

  const group = await Group.findByIdAndDelete(req.params.id);
  if (!group) return res.status(404).json({ errors: "Group not found" });

  res.status(200).json({ message: "Group deleted successfully" });
});
