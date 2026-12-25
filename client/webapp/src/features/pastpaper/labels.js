/**
 * @file pastpaper/labels.js
 * @description Display helpers shared by the past-paper pages.
 */

export const SUBJECT_LABEL = { MATH: "Maths", PHY: "Physics", M1: "M1" };

export const TYPE_LABEL = { MC: "MC", SQ: "SQ", LQ: "LQ" };
const PHY_TYPE_LABEL = { MC: "MC", SQ: "Structured", LQ: "Structured" };
/** Short type badge, e.g. "MC", "LQ" (Maths) or "Structured" (Physics). */
export const typeLabel = (q) => (q.subject === "PHY" ? PHY_TYPE_LABEL : TYPE_LABEL)[q.type];

/** Physics Paper 2 elective names, by section letter. */
export const ELECTIVES = {
  A: "Astronomy and Space Science",
  B: "Atomic World",
  C: "Energy and Use of Energy",
  D: "Medical Physics",
};

/** Browsing category: short and long questions are shown together. */
const CATEGORY = {
  MATH: { MC: "MC (Paper 2)", SQLQ: "SQ & LQ (Paper 1)" },
  PHY: { MC: "Multiple choice", SQLQ: "Structured questions" },
  M1: { MC: "Multiple choice", SQLQ: "Questions" },
};
export const CATEGORY_LABEL = CATEGORY.MATH;
export const categoryLabel = (subject, cat) => (CATEGORY[subject] || CATEGORY.MATH)[cat];
export const categoryOf = (type) => (type === "MC" ? "MC" : "SQLQ");
/** Category list <-> API `type` values. */
export const categoriesToTypes = (cats) => cats.flatMap((c) => (c === "MC" ? ["MC"] : ["SQ", "LQ"]));

/** Question number as printed, e.g. "12", "1.3" (Physics Paper 2 MC). */
export const qnoLabel = (q) => String(q.qno);

/** Physics paper part, e.g. "Paper 1A", "Paper 1B", "Paper 2 (Atomic World)". */
export function physicsPart(q) {
  if (q.paperNo === 2) return `Paper 2${ELECTIVES[q.section] ? ` (${ELECTIVES[q.section]})` : ""}`;
  return q.section === "B" ? "Paper 1B" : "Paper 1A";
}

/** e.g. "HKDSE 2019 · Paper 2 · Q12", "HKDSE 2019 Physics · Paper 1A · Q5", "HKDSE 2019 M1 · Section B · Q10" */
export const paperLabel = (q) =>
  q.subject === "PHY"
    ? `HKDSE ${q.paper} Physics · ${physicsPart(q)} · Q${qnoLabel(q)}`
    : q.subject === "M1"
    ? `HKDSE ${q.paper} M1 · Section ${q.section} · Q${q.qno}`
    : `${q.exam === "DSE" ? "HKDSE" : "HKCEE"} ${q.paper} · Paper ${q.paperNo === 2 ? "2" : "1"} · Q${q.qno}`;

/** e.g. "HKDSE 2012 Sample Paper" */
export const paperTitle = (exam, paper) => {
  const v = paper.match(/ (SP|PP)$/)?.[1];
  const year = paper.slice(0, 4);
  const name = exam === "DSE" ? "HKDSE" : "HKCEE";
  return v ? `${name} ${year} ${v === "SP" ? "Sample Paper" : "Practice Paper"}` : `${name} ${year}`;
};

/** Group heading inside one Physics paper in the year view. */
export const physicsGroup = (q) =>
  q.paperNo === 2
    ? `Paper 2 · ${ELECTIVES[q.section] || q.section}`
    : q.section === "B" ? "Paper 1B (structured)" : "Paper 1A (multiple choice)";

/** Group heading inside one M1 paper in the year view. */
export const m1Group = (q) => (q.section === "B" ? "Section B (long questions)" : "Section A (short questions)");

/** sessionStorage key: ordered ids of the browse list, for Prev / Next on the review page. */
export const REVIEW_QUEUE_KEY = "pastpaper-review-queue";
