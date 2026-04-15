import mongoose from "mongoose";
import paginate from "mongoose-paginate-v2";
const { Schema } = mongoose;

/**
 * @typedef {Object} Group
 * @property {string} name - Name of the group or cohort.
 * @property {Array<mongoose.Types.ObjectId>} members - List of User IDs in this group (Many-to-Many).
 * @property {Array<mongoose.Types.ObjectId>} admins - List of Admin User IDs in this group (Many-to-Many).
 * @property {Array<mongoose.Types.ObjectId>} quizzes - List of Quiz IDs assigned to this group (Many-to-Many).
 */

const GroupSchema = new Schema({
  name: { type: String, required: true },
  members: [
    {
      user: { type: Schema.Types.ObjectId, ref: "User" },
      role: { type: String, enum: ["admin", "member"], default: "member" },
    },
  ],
  // quizzes: [{ type: Schema.Types.ObjectId, ref: "Quiz" }],
});

// GroupSchema.methods.addMember = async function (userId, role = "member") {
//   if (!this.members.some((m) => m.user.toString() === userId.toString())) {
//     this.members.push({ user: userId, role });
//     await this.save();
//   }
//   return this;
// };

// GroupSchema.methods.removeMember = async function (userId) {
//   this.members = this.members.filter(
//     (id) => id.toString() !== userId.toString(),
//   );

//   await this.save();
//   return this;
// };

// GroupSchema.methods.addAdmin = async function (userId) {
//   if (!this.admins.includes(userId)) {
//     this.admins.push(userId);
//     await this.save();
//   }
//   return this;
// };

// GroupSchema.methods.removeAdmin = async function (userId) {
//   this.admins = this.admins.filter((id) => id.toString() !== userId.toString());

//   await this.save();
//   return this;
// };

// GroupSchema.methods.assignQuiz = async function (quizId) {
//   if (!this.quizzes.includes(quizId)) {
//     this.quizzes.push(quizId);
//     await this.save();
//   }
//   return this;
// };

// GroupSchema.methods.unassignQuiz = async function (quizId) {
//   this.quizzes = this.quizzes.filter(
//     (id) => id.toString() !== quizId.toString(),
//   );

//   await this.save();
//   return this;
// };

// GroupSchema.methods.isMember = function (userId) {
//   return this.members.some(
//     (m) => m.user && m.user.toString() === userId.toString(),
//   );
// };

// GroupSchema.methods.isAdmin = function (userId) {
//   return this.members.some(
//     (m) =>
//       m.user && m.user.toString() === userId.toString() && m.role === "admin",
//   );
// };
GroupSchema.methods.upsertMember = function (userId, role) {
  const existing = this.members.find(
    (m) => m.user.toString() === userId.toString(),
  );

  if (existing) {
    // 🔁 role update
    existing.role = role;
  } else {
    // ➕ new member
    this.members.push({ user: userId, role });
  }
};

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

GroupSchema.pre("save", async function () {
  if (!this.isModified("name")) return;

  this.name = this.name.trim();
});

GroupSchema.plugin(paginate);

const Group = mongoose.model("Group", GroupSchema);
export default Group;
