import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * @typedef {Object} PastQuestion
 * One question of an HKDSE / HKCEE Mathematics past paper.
 *
 * The original scan (`image`) is HKEAA copyright and is only ever served to admins.
 * Public users practise from `template`: a re-typed, parameterised version of the
 * question whose numbers (and figures) are regenerated on every attempt.
 * See client/webapp/src/features/pastpaper/engine/README.md for the template format.
 *
 * @property {"DSE"|"CE"} exam
 * @property {string} paper - Paper label, e.g. "2019", "2012 SP", "2012 PP".
 * @property {number} year
 * @property {string} variant - "SP" (sample), "PP" (practice) or "" (live exam).
 * @property {number} paperNo - 1 (conventional questions) or 2 (multiple choice).
 * @property {number} qno - Question number on the paper.
 * @property {"MC"|"SQ"|"LQ"} type - Multiple choice, short question (Section A) or long question (Section B).
 * @property {string[]} topics - Topic codes, see server/src/data/topics.js.
 * @property {string} [answer] - Official MC answer letter.
 * @property {number} [accuracy] - Fraction of candidates answering an MC question correctly (HKEAA).
 * @property {Object} [template] - Parameterised question; only public when templateStatus is "approved".
 * @property {"none"|"draft"|"approved"} templateStatus
 */
const PartSchema = new Schema(
  {
    label: String,
    marks: Number,
    markGroup: String,
    topics: [String],
  },
  { _id: false },
);

const PastQuestionSchema = new Schema(
  {
    exam: { type: String, enum: ["DSE", "CE"], required: true },
    paper: { type: String, required: true },
    year: { type: Number, required: true },
    variant: { type: String, default: "" },
    paperNo: { type: Number, enum: [1, 2], required: true },
    qno: { type: Number, required: true },
    type: { type: String, enum: ["MC", "SQ", "LQ"], required: true },
    section: String,
    sortKey: Number,

    topics: { type: [String], default: [] },
    oldTopic: String,
    marks: Number,
    parts: { type: [PartSchema], default: [] },

    answer: { type: String, enum: ["A", "B", "C", "D", "E", null] },
    accuracy: Number,
    difficulty: String,

    // Path of the original scan, relative to PASTPAPER_STORAGE. Admin-only.
    image: { type: String, select: false },

    template: { type: Schema.Types.Mixed, default: null },
    templateStatus: {
      type: String,
      enum: ["none", "draft", "approved"],
      default: "none",
    },
    templateSource: String, // e.g. "ai:gemini-3-flash-preview", "manual"
    reviewNotes: String,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
  },
  { timestamps: true },
);

PastQuestionSchema.index(
  { exam: 1, paper: 1, paperNo: 1, qno: 1 },
  { unique: true },
);
PastQuestionSchema.index({ topics: 1, type: 1, templateStatus: 1 });

const PastQuestion = mongoose.model("PastQuestion", PastQuestionSchema);
export default PastQuestion;
