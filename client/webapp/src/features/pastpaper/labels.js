/**
 * @file pastpaper/labels.js
 * @description Display helpers shared by the past-paper pages.
 */

export const TYPE_LABEL = { MC: "MC", SQ: "SQ", LQ: "LQ" };

/** Browsing category: short and long questions (both Paper 1) are shown together. */
export const CATEGORY_LABEL = { MC: "MC (Paper 2)", SQLQ: "SQ & LQ (Paper 1)" };
export const categoryOf = (type) => (type === "MC" ? "MC" : "SQLQ");
/** Category list <-> API `type` values. */
export const categoriesToTypes = (cats) => cats.flatMap((c) => (c === "MC" ? ["MC"] : ["SQ", "LQ"]));

/** e.g. "HKDSE 2019 · Paper 2 · Q12" */
export const paperLabel = (q) =>
  `${q.exam === "DSE" ? "HKDSE" : "HKCEE"} ${q.paper} · Paper ${q.paperNo === 2 ? "2" : "1"} · Q${q.qno}`;

/** e.g. "HKDSE 2012 Sample Paper" */
export const paperTitle = (exam, paper) => {
  const v = paper.match(/ (SP|PP)$/)?.[1];
  const year = paper.slice(0, 4);
  const name = exam === "DSE" ? "HKDSE" : "HKCEE";
  return v ? `${name} ${year} ${v === "SP" ? "Sample Paper" : "Practice Paper"}` : `${name} ${year}`;
};

/** sessionStorage key: ordered ids of the browse list, for Prev / Next on the review page. */
export const REVIEW_QUEUE_KEY = "pastpaper-review-queue";
