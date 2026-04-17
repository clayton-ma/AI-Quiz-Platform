import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";
const { Schema } = mongoose;

/**
 * @typedef {Object} GroupMember
 * @property {role} user - Reference to the User document (Many-to-Many).
 * @property {'admin'|'member'} role - The user's permission level within the group.
 */

/**
 * @typedef {Object} Group
 * @property {string} name - Name of the group or cohort.
 * @property {GroupMember[]} members - List of members belonging to this group.
 */

/** @type {Schema} */
const GroupSchema = new Schema({
  name: { type: String, required: true },
  members: [
    {
      user: { type: Schema.Types.ObjectId, ref: "User" },
      role: { type: String, enum: ["admin", "member"], default: "member" },
    },
  ],
});

/**
 * Checks if a user is already a member of the group.
 * If the user exists, their role is updated; otherwise, they are added as a new member.
 * @function upsertMember
 * @memberof GroupSchema
 * @param {import('mongoose').Types.ObjectId | string} userId - The unique ID of the user to add or update.
 * @param {'admin' | 'member'} role - The role to assign to the user.
 * @returns {void}
 */
GroupSchema.methods.upsertMember = function (userId, role) {
  const existing = this.members.find(
    (m) => m.user.toString() === userId.toString(),
  );

  if (existing) {
    // role update
    existing.role = role;
  } else {
    // new member
    this.members.push({ user: userId, role });
  }
};

/**
 * Retrieves all groups where a specific user holds a specific role.
 * @static
 * @memberof GroupSchema
 * @param {import('mongoose').Types.ObjectId | string} userId - The unique ID of the user to search for.
 * @param {'admin' | 'member'} role - The specific role to filter by.
 * @returns {import('mongoose').Query<Array<Group>, Group>} A Mongoose Query that resolves to an array of matching Group documents.
 */
GroupSchema.statics.findByUserAndRole = function (userId, role) {
  return this.find({
    members: {
      $elemMatch: {
        user: userId,
        role: role,
      },
    },
  });
};

// Add pagination plugin to the Group schema
GroupSchema.plugin(paginate);

const Group = mongoose.model("Group", GroupSchema);
export default Group;
