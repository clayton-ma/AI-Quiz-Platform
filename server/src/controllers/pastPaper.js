/**
 * @file src/controllers/pastPaper.js
 * @description HKDSE / HKCEE past-paper bank (Maths and Physics): browse by year or topic, practise
 * randomised questions, and (admins) review AI-drafted templates.
 *
 * Copyright: the original scans are only ever sent to admins. Public users see
 * question metadata and approved, re-typed templates.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import asyncHandler from "express-async-handler";
import PastQuestion from "../models/pastQuestion.js";
import { SUBJECTS, TOPIC_GROUPS_BY_SUBJECT, TOPIC_CODES, TOPIC_CODES_BY_SUBJECT } from "../data/topics.js";
import { paperKey } from "../data/paperKey.js";
import { draftTemplate } from "../services/templateDraft.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STORAGE_DIR = path.resolve(
  process.env.PASTPAPER_STORAGE || path.join(__dirname, "../../storage/pastpapers"),
);

const LIST_FIELDS =
  "subject exam paper year variant paperNo qno type section sortKey topics marks accuracy difficulty templateStatus";

const csv = (v) =>
  typeof v === "string" && v.trim() ? v.split(",").map((s) => s.trim()).filter(Boolean) : null;

/** `?subject=` (default Maths, so links made before Physics existed keep working). */
const subjectOf = (req) => (SUBJECTS.includes(req.query.subject) ? req.query.subject : "MATH");
/** Mongo condition for a subject; questions loaded before subjects existed are Maths. */
const subjectMatch = (subject) => (subject === "MATH" ? { $in: ["MATH", null] } : subject);

/** Builds a Mongo filter from query params shared by list and practice. */
function buildFilter(req) {
  const filter = { subject: subjectMatch(subjectOf(req)) };
  const exams = csv(req.query.exam);
  if (exams) filter.exam = { $in: exams.filter((e) => ["DSE", "CE"].includes(e)) };
  const papers = csv(req.query.paper);
  if (papers) filter.paper = { $in: papers };
  const types = csv(req.query.type);
  if (types) filter.type = { $in: types.filter((t) => ["MC", "SQ", "LQ"].includes(t)) };
  const topics = csv(req.query.topic);
  if (topics) filter.topics = { $in: topics.filter((t) => TOPIC_CODES.includes(t)) };
  const yFrom = parseInt(req.query.yearFrom, 10);
  const yTo = parseInt(req.query.yearTo, 10);
  if (yFrom || yTo) filter.year = { ...(yFrom && { $gte: yFrom }), ...(yTo && { $lte: yTo }) };

  if (req.isAdmin) {
    const status = csv(req.query.status);
    if (status) filter.templateStatus = { $in: status };
  }
  if (req.query.ready === "1") filter.templateStatus = "approved";
  return filter;
}

function findById(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return PastQuestion.findById(id);
}

/**
 * Hides unapproved templates from non-admins and adds `ready`.
 * @param {Object} q - lean PastQuestion
 * @param {boolean} isAdmin
 */
function present(q, isAdmin) {
  const out = { ...q, ready: q.templateStatus === "approved" };
  if (!isAdmin) {
    if (!out.ready) out.template = null;
    delete out.image;
    delete out.reviewNotes;
    delete out.reviewedBy;
    delete out.templateSource;
  } else {
    out.hasImage = !!q.image;
    delete out.image;
  }
  return out;
}

/**
 * @route GET /api/pastpaper/meta?subject=MATH|PHY|M1
 * Topics, papers and counts (total / practice-ready) for the browse page.
 */
export const getMeta = asyncHandler(async (req, res) => {
  const subject = subjectOf(req);
  const [papers, topics] = await Promise.all([
    PastQuestion.aggregate([
      { $match: { subject: subjectMatch(subject) } },
      {
        $group: {
          _id: { exam: "$exam", paper: "$paper" },
          year: { $first: "$year" },
          variant: { $first: "$variant" },
          sortKey: { $first: "$sortKey" },
          total: { $sum: 1 },
          ready: { $sum: { $cond: [{ $eq: ["$templateStatus", "approved"] }, 1, 0] } },
          draft: { $sum: { $cond: [{ $eq: ["$templateStatus", "draft"] }, 1, 0] } },
          MC: { $sum: { $cond: [{ $eq: ["$type", "MC"] }, 1, 0] } },
          SQ: { $sum: { $cond: [{ $eq: ["$type", "SQ"] }, 1, 0] } },
          LQ: { $sum: { $cond: [{ $eq: ["$type", "LQ"] }, 1, 0] } },
        },
      },
      { $sort: { sortKey: -1 } },
    ]),
    PastQuestion.aggregate([
      { $match: { subject: subjectMatch(subject) } },
      { $unwind: "$topics" },
      {
        $group: {
          _id: "$topics",
          total: { $sum: 1 },
          ready: { $sum: { $cond: [{ $eq: ["$templateStatus", "approved"] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const topicCounts = Object.fromEntries(topics.map((t) => [t._id, { total: t.total, ready: t.ready }]));
  res.status(200).json({
    message: "Past-paper metadata",
    data: {
      subject,
      topicGroups: TOPIC_GROUPS_BY_SUBJECT[subject].map((g) => ({
        ...g,
        topics: g.topics.map((t) => ({ ...t, ...(topicCounts[t.code] || { total: 0, ready: 0 }) })),
      })),
      papers: papers.map(({ _id, ...p }) => ({ ...p, subject, exam: _id.exam, paper: _id.paper })),
    },
  });
});

/**
 * @route GET /api/pastpaper/questions?subject=&exam=&paper=&type=&topic=&yearFrom=&yearTo=&ready=1&status=
 * Compact list of matching questions (no templates), sorted by paper then question.
 */
export const listQuestions = asyncHandler(async (req, res) => {
  const filter = buildFilter(req);
  const items = await PastQuestion.find(filter)
    .select(LIST_FIELDS + (req.isAdmin ? " +image" : ""))
    .sort({ sortKey: -1, paperNo: 1, section: 1, qno: 1 })
    .limit(3000)
    .lean();
  res.status(200).json({
    message: "Questions",
    data: items.map((q) => present(q, req.isAdmin)),
  });
});

/**
 * @route GET /api/pastpaper/questions/:id
 */
export const getQuestion = asyncHandler(async (req, res) => {
  const query = findById(req.params.id);
  const q = query && (await query.select(req.isAdmin ? "+image" : "").lean());
  if (!q) return res.status(404).json({ message: "Question not found" });
  res.status(200).json({ message: "Question", data: present(q, req.isAdmin) });
});

/**
 * @route GET /api/pastpaper/practice?count=10&topic=&type=&exam=&paper=&drafts=1
 * A random set of practice-ready questions with templates.
 * Admins may pass drafts=1 to include draft templates (for testing).
 */
export const getPractice = asyncHandler(async (req, res) => {
  const filter = buildFilter(req);
  filter.templateStatus =
    req.isAdmin && req.query.drafts === "1" ? { $in: ["approved", "draft"] } : "approved";
  const count = Math.min(Math.max(parseInt(req.query.count, 10) || 10, 1), 30);
  const items = await PastQuestion.aggregate([{ $match: filter }, { $sample: { size: count } }]);
  res.status(200).json({
    message: "Practice set",
    data: items.map((q) => present(q, req.isAdmin)),
  });
});

/* ---------------- Admin ---------------- */

function scanPath(rel) {
  const abs = path.resolve(STORAGE_DIR, rel);
  if (!abs.startsWith(STORAGE_DIR + path.sep)) throw new Error("Invalid image path");
  return abs;
}

/**
 * @route GET /api/pastpaper/questions/:id/image   (admin)
 * Streams the original scan.
 */
export const getImage = asyncHandler(async (req, res) => {
  const query = findById(req.params.id);
  const q = query && (await query.select("+image").lean());
  if (!q?.image) return res.status(404).json({ message: "No scan for this question" });
  const abs = scanPath(q.image);
  if (!fs.existsSync(abs)) return res.status(404).json({ message: "Scan file missing on server" });
  res.set("Cache-Control", "private, max-age=3600");
  res.sendFile(abs);
});

const UPLOAD_EXT = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" };

/**
 * @route PUT /api/pastpaper/questions/:id/image   (admin, raw image body)
 * Uploads or replaces the scan (e.g. a crop from an HKCEE paper PDF).
 */
export const putImage = asyncHandler(async (req, res) => {
  const ext = UPLOAD_EXT[req.headers["content-type"]];
  if (!ext || !Buffer.isBuffer(req.body) || !req.body.length)
    return res.status(400).json({ message: "Send a PNG, JPEG or WebP image as the request body" });
  const query = findById(req.params.id);
  const q = query && (await query.select("+image"));
  if (!q) return res.status(404).json({ message: "Question not found" });

  const rel = `${paperKey(q)}${ext}`;
  const abs = scanPath(rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, req.body);
  q.image = rel;
  await q.save();
  res.status(200).json({ message: "Scan uploaded", data: { hasImage: true } });
});

/**
 * @route PUT /api/pastpaper/questions/:id   (admin)
 * Body: { template?, templateStatus?, topics?, reviewNotes?, templateSource? }
 */
export const updateQuestion = asyncHandler(async (req, res) => {
  const query = findById(req.params.id);
  const q = query && (await query);
  if (!q) return res.status(404).json({ message: "Question not found" });
  const { template, templateStatus, topics, reviewNotes, templateSource } = req.body;

  if (template !== undefined) {
    if (template !== null && (typeof template !== "object" || Array.isArray(template)))
      return res.status(400).json({ message: "template must be an object or null" });
    if (template && JSON.stringify(template).length > 200_000)
      return res.status(400).json({ message: "template is too large" });
    q.template = template;
    q.markModified("template");
    if (templateSource) q.templateSource = String(templateSource).slice(0, 100);
  }
  if (topics !== undefined) {
    const allowed = TOPIC_CODES_BY_SUBJECT[q.subject || "MATH"];
    if (!Array.isArray(topics) || topics.some((t) => !allowed.includes(t)))
      return res.status(400).json({ message: "Unknown topic code" });
    q.topics = topics;
  }
  if (reviewNotes !== undefined) q.reviewNotes = String(reviewNotes).slice(0, 5000);
  if (templateStatus !== undefined) {
    if (!["none", "draft", "approved"].includes(templateStatus))
      return res.status(400).json({ message: "Invalid templateStatus" });
    if (templateStatus !== "none" && !q.template)
      return res.status(400).json({ message: "Cannot set a status without a template" });
    q.templateStatus = templateStatus;
    if (templateStatus === "approved") {
      q.reviewedBy = req.user.user_id;
      q.reviewedAt = new Date();
    }
  } else if (template === null) q.templateStatus = "none";
  else if (template && q.templateStatus === "none") q.templateStatus = "draft";

  await q.save();
  res.status(200).json({ message: "Question updated", data: present(q.toObject(), true) });
});

/**
 * @route POST /api/pastpaper/questions/:id/draft   (admin)
 * Body: { instructions?, current? } — asks the AI to draft (or improve) a template from the scan.
 * Returns the draft without saving it; the review screen saves after the admin checks it.
 */
export const draftQuestion = asyncHandler(async (req, res) => {
  const query = findById(req.params.id);
  const q = query && (await query.select("+image").lean());
  if (!q) return res.status(404).json({ message: "Question not found" });
  if (!q.image) return res.status(400).json({ message: "Upload a scan of this question first" });
  const abs = scanPath(q.image);
  if (!fs.existsSync(abs)) return res.status(400).json({ message: "Scan file missing on server" });

  const instructions =
    typeof req.body?.instructions === "string" ? req.body.instructions.slice(0, 2000) : undefined;
  const current = req.body?.current && typeof req.body.current === "object" ? req.body.current : undefined;
  try {
    const draft = await draftTemplate(q, abs, { instructions, current });
    res.status(200).json({ message: "Draft generated", data: draft });
  } catch (err) {
    res.status(502).json({ message: `AI draft failed: ${err.message}` });
  }
});
