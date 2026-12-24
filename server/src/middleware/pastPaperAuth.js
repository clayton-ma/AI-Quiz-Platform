import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.js";

/**
 * Optional authentication for the public past-paper routes.
 * If a valid Bearer token is present, sets `req.user` and `req.isAdmin`;
 * otherwise the request continues anonymously (never rejects).
 */
export const optionalAuth = async (req, res, next) => {
  req.isAdmin = false;
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token || token === "null") return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!mongoose.isValidObjectId(payload.user_id)) return next();
    const user = await User.findById(payload.user_id).select("role status");
    if (user && user.status === "active") {
      req.user = payload;
      req.isAdmin = user.role === "admin";
    }
  } catch {
    // Invalid / expired token: treat as anonymous
  }
  next();
};

/** Rejects the request unless `optionalAuth` identified an admin. */
export const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Unauthorized" });
  if (!req.isAdmin) return res.status(403).json({ message: "Admins only" });
  next();
};
