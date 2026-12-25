/**
 * @file src/data/paperKey.js
 * @description File names shared by scans (server/storage/pastpapers) and template files
 * (server/data/pastpapers/templates). Plain ESM with no imports, so client scripts can use it too.
 *
 * Maths    <exam>/<paper>/<MC|P1>-NN              e.g. DSE/2019/MC-07, DSE/2012-SP/P1-12
 * Physics  PHY/<exam>/<paper>/<code>              e.g. PHY/DSE/2019/1A-07   Paper 1 Section A (MC)
 *                                                      PHY/DSE/2019/1B-05   Paper 1 Section B
 *                                                      PHY/DSE/2019/2-1.3   Paper 2 elective MC 1.3
 *                                                      PHY/DSE/2019/2-Q1    Paper 2 structured question 1
 * M1       M1/<exam>/<paper>/Q-NN                 e.g. M1/DSE/2019/Q-07   (one paper, Q1 onwards
 *                                                      through Sections A and B)
 */

const pad = (n) => String(n).padStart(2, "0");
const slug = (paper) => String(paper).replace(/ /g, "-");

/** Question code inside its paper folder (without exam / paper). */
export function questionCode(q) {
  if (q.subject === "PHY") {
    if (q.paperNo === 2) return q.type === "MC" ? `2-${q.qno}` : `2-Q${q.qno}`;
    return `${q.section === "B" ? "1B" : "1A"}-${pad(q.qno)}`;
  }
  if (q.subject === "M1") return `Q-${pad(q.qno)}`;
  return `${q.paperNo === 2 ? "MC" : "P1"}-${pad(q.qno)}`;
}

/** Path (without extension) of a question's template file and default scan name. */
export function paperKey(q) {
  const base = `${q.exam}/${slug(q.paper)}/${questionCode(q)}`;
  return q.subject === "PHY" || q.subject === "M1" ? `${q.subject}/${base}` : base;
}

/**
 * Fields that identify one question. Physics needs the section (Paper 1 Section A and B both
 * start at Q1); Maths and M1 numbers are unique within a paper, so its section may change freely.
 */
export function identity(q) {
  const id = { subject: q.subject || "MATH", exam: q.exam, paper: q.paper, paperNo: q.paperNo, qno: q.qno };
  if (id.subject === "PHY") id.section = q.section ?? null;
  return id;
}
