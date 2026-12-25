import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * @typedef {Object} PastQuestion
 * One question of an HKDSE / HKCEE Mathematics or HKDSE Physics past paper.
 *
 * The original scan (`image`) is HKEAA copyright and is only ever served to admins.
 * Public users practise from `template`: a re-typed, parameterised version of the
 * question whose numbers (and figures) are regenerated on every attempt.
 * See client/webapp/src/features/pastpaper/engine/README.md for the template format.
 *
 * @property {"MATH"|"PHY"|"M1"} subject
 * @property {"DSE"|"CE"} exam
 * @property {string} paper - Paper label, e.g. "2019", "2012 SP", "2012 PP".
 * @property {number} year
 * @property {string} variant - "SP" (sample), "PP" (practice) or "" (live exam).
 * @property {number} paperNo - Maths: 1 (conventional questions) or 2 (multiple choice).
 *   Physics: 1 (Section A multiple choice, Section B structured) or 2 (electives).
 * @property {string} [section] - Physics: "A" / "B" in Paper 1; the elective "A"–"D" in Paper 2.
 * @property {number} qno - Question number on the paper (Physics Paper 2 MC: 1.1 … 4.8).
 * @property {"MC"|"SQ"|"LQ"} type - Multiple choice, short question (Section A) or long question (Section B).
 *   Physics: LQ = Paper 1 Section B structured question, SQ = Paper 2 structured question.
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
    subject: { type: String, enum: ["MATH", "PHY", "M1"], default: "MATH", required: true },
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
  { subject: 1, exam: 1, paper: 1, paperNo: 1, section: 1, qno: 1 },
  { unique: true },
);
PastQuestionSchema.index({ subject: 1, topics: 1, type: 1, templateStatus: 1 });

const PastQuestion = mongoose.model("PastQuestion", PastQuestionSchema);
export default PastQuestion;
