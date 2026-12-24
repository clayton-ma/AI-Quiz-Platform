/**
 * Topic codes (mirror of server/src/data/topics.js; keep the two in sync).
 * Taken from "HKDSE Maths Topic Map 2012-2025.xlsx" (compiler's own classification,
 * a teaching aid rather than an HKEAA classification). Grouped by strand for display.
 */
export const TOPIC_GROUPS = [
  {
    strand: "Number and Algebra",
    topics: [
      { code: "IDX", name: "Indices & surds" },
      { code: "LOG", name: "Logarithms & exponential functions" },
      { code: "ALG", name: "Algebraic expressions, factorization, H.C.F./L.C.M." },
      { code: "SUB", name: "Change of subject" },
      { code: "PCT", name: "Percentages (profit/loss, interest, growth)" },
      { code: "EST", name: "Estimation, rounding & errors in measurement" },
      { code: "EQN", name: "Linear & simultaneous equations" },
      { code: "QUA", name: "Quadratic equations & quadratic functions" },
      { code: "POL", name: "Polynomials (remainder & factor theorems, identities)" },
      { code: "FUN", name: "Functions, notation & graph transformations" },
      { code: "INQ", name: "Inequalities" },
      { code: "LP", name: "Linear programming" },
      { code: "RAT", name: "Rate, ratio & speed" },
      { code: "VAR", name: "Variation" },
      { code: "SEQ", name: "Arithmetic & geometric sequences" },
      { code: "NUM", name: "Number systems (binary, hexadecimal)" },
      { code: "CPX", name: "Complex numbers" },
    ],
  },
  {
    strand: "Measures, Shape and Space",
    topics: [
      { code: "MEN", name: "Mensuration (arc, sector, area, volume, similar figures)" },
      { code: "PG", name: "Plane geometry (triangles, quadrilaterals, polygons)" },
      { code: "CIR", name: "Circle geometry (angles, chords, tangents)" },
      { code: "TRI", name: "Trigonometry (sine/cosine formulae, bearings, graphs)" },
      { code: "3D", name: "3-D problems" },
      { code: "COO", name: "Coordinates & transformations" },
      { code: "SL", name: "Equations of straight lines" },
      { code: "CE", name: "Equations of circles" },
      { code: "LOC", name: "Locus" },
      { code: "CEN", name: "Centres of a triangle" },
    ],
  },
  {
    strand: "Data Handling",
    topics: [
      { code: "PRB", name: "Probability (incl. expectation)" },
      { code: "PC", name: "Permutations & combinations" },
      { code: "STA", name: "Statistics" },
    ],
  },
];

export const TOPIC_NAMES = Object.fromEntries(
  TOPIC_GROUPS.flatMap((g) => g.topics.map((t) => [t.code, t.name])),
);

export const topicName = (code) => TOPIC_NAMES[code] || code;

export const TOPIC_CODES = TOPIC_GROUPS.flatMap((g) =>
  g.topics.map((t) => t.code),
);
