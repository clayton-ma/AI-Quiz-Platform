/**
 * Grants (or with --revoke removes) the admin role, which allows reviewing past-paper
 * templates and viewing the original scans.
 *
 *   node scripts/make-admin.js someone@example.com [--revoke]
 */
import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/user.js";

const email = process.argv[2];
const revoke = process.argv.includes("--revoke");
if (!email) {
  console.error("usage: node scripts/make-admin.js <email> [--revoke]");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/a02");
const user = await User.findOneAndUpdate(
  { email },
  { role: revoke ? "user" : "admin" },
  { returnDocument: "after" },
);
console.log(user ? `${user.email} is now ${user.role}` : `No user with email ${email}`);
await mongoose.disconnect();
