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
const updateGroupValidator = [
  body("name").notEmpty().withMessage("Group name is required"),
  body("membersToMerge")
    .optional()
    .isArray()
    .withMessage("Members must be an array"),
  body("memberdToMerge.*.email")
    .notEmpty()
    .withMessage("Member email is required"),
  body("membersToMerge.*.role")
    .notEmpty()
    .withMessage("Member role is required")
    .isIn(["admin", "member"])
    .withMessage("Role must be either admin or member"),
  body("membersToDelete")
    .optional()
    .isArray()
    .withMessage("memberToDelete must be an array"),
  body("membersToDelete.*")
    .isEmail()
    .withMessage("Each member to delete must be a valid email"),
];

/**
 * Lists all groups associated with the authenticated user.
 * Filters by search term and specific role (admin/member).
 * @param {import('express').Request} req - Includes query params `search` and `role`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Paginated group list).
 */
export const listGroups = [
  // 1. Input Validation
  query("search").optional().trim(),
  query("role").optional().isIn(["admin", "member"]),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const search = req.query.search || "";
    const role = req.query.role;
    const sort = req.query.sort;
    const userId = req.user.user_id;

    // 2. Build Filter Logic
    // Scopes groups to only those where the user is a member
    let filter = {
      members: {
        $elemMatch: {
          user: userId,
          ...(role && { role }), // Conditionally include role filter
        },
      },
      name: new RegExp(search, "i"),
    };

    // 3. Database Query
    const groupPage = await Group.find(filter)
      .select("name members")
      .paginate({
        ...req.paginate,
        sort: sort || "name",
      });

    // 4. Transform Data
    // Prepare a UI-friendly object with the user's specific context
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

    // 5. Send Response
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
      .json({ message: "Groups found", data: data });
  }),
];

/**
 * Retrieves full group details.
 * Privacy Logic: Admins see all members (email and name); Members only see the Admin list.
 * @param {import('express').Request} req - Includes `req.group` from middleware.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 200 (Group object) or 404 (Not Found).
 */
export const getGroup = asyncHandler(async (req, res) => {
  const { id, right } = req.group;
  const isAdmin = right === "admin";

  // 1. Define Selection and Population based on Role
  // Admins see 'status', standard members do not.
  const userFields = isAdmin
    ? "firstname lastname email status"
    : "firstname lastname email";

  const group = await Group.findById(id).populate("members.user", userFields);

  if (!group) return res.status(404).json({ message: "Group not found" });

  // 2. Apply Privacy Filter for standard Members
  // Members are restricted from seeing the full roster; they only see the admins.
  if (!isAdmin) {
    const groupObj = group.toObject();
    groupObj.members = groupObj.members.filter((m) => m.role === "admin");
    return res.status(200).json({ message: "Group found", data: groupObj });
  }

  res.status(200).json({ message: "Group found", data: group });
});

/**
 * Creates a new group and invites members.
 * If an invited email doesn't exist in user model, a "pending" placeholder user is created.
 * @param {import('express').Request} req - Includes `body.name` and `body.members`.
 * @param {import('express').Response} res
 * @returns {Promise<void>} 201 (Group created).
 */
export const createGroup = [
  // Validate incoming request
  groupValidator,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    const { name, members } = req.body;
    const creatorId = req.user.user_id;

    const memberList = [];
    // 1. Process Member Emails
    // If email not exists in the database, a user will be created with pending status and random password
    for (const m of toArray(members)) {
      let user = await User.findOne({ email: m.email.toLowerCase() });
      if (!user) {
        // Create placeholder user to allow group invites for unregistered emails
        user = await User.create({
          email: m.email.toLowerCase(),
          firstname: "Pending",
          lastname: "User",
          password: Math.random().toString(36).slice(-10),
          status: "pending",
        });
      }
      memberList.push({ user: user._id, role: m.role });
    }

    // 2. Enforce Creator Admin Rights
    // Find if creator was already in the input list; otherwise, add them.
    const creatorIndex = memberList.findIndex(
      (m) => m.user.toString() === creatorId,
    );

    if (creatorIndex === -1) {
      memberList.push({ user: creatorId, role: "admin" });
    } else {
      memberList[creatorIndex].role = "admin";
    }

    // 3. Save Group
    const group = new Group({
      name,
      members: memberList,
    });

    await group.save();
    res
      .status(201)
      .json({ message: "Group created successfully", data: group._id });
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
  // Validate incoming request
  updateGroupValidator,
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ message: "Validation error", errors: errors.array() });
    }

    // Reject with 403 status code for not having group admin right
    const { id, right } = req.group;
    if (right !== "admin") {
      return res.status(403).json({ message: "Admin rights required" });
    }

    // Reject with 404 status code for group not dound.
    const group = await Group.findById(id);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const { name, membersToMerge, membersToDelete } = req.body;
    group.name = name;

    // Merge logic: Add new members or update roles of existing ones
    // If email not exists in the database, a user will be created with pending status and random password
    if (membersToMerge && Array.isArray(membersToMerge)) {
      for (const m of membersToMerge) {
        let user = await User.findOne({ email: m.email.toLowerCase() });
        if (!user) {
          user = await User.create({
            email: m.email.toLowerCase(),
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

    // Delete member logic: Remove members by email list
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
    res
      .status(200)
      .json({ message: "Group updated successfully", data: group });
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
  // 1. Authorization Check
  // Editing is restricted to users with explicit 'admin' privileges.
  if (req.group.right !== "admin") {
    return res.status(403).json({ message: "admin rights required" });
  }

  // 2. Fetch Full Document Tree
  const group = await Group.findByIdAndDelete(req.params.id);

  // 3. Handle Not Found
  if (!group) return res.status(404).json({ message: "Group not found" });

  // 4. Return Full Data
  res.status(200).json({ message: "Group deleted successfully" });
});
