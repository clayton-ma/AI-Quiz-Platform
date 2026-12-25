/**
 * Topic codes used to tag past-paper questions, per subject.
 * Keep in sync with client/webapp/src/features/pastpaper/topics.js.
 *
 * Maths: taken from "HKDSE Maths Topic Map 2012-2025.xlsx" (compiler's own classification,
 * a teaching aid rather than an HKEAA classification). Grouped by strand for display.
 * Physics: the HKDSE Physics curriculum (compulsory parts I–V and the four electives).
 * M1: the Extended Part Module 1 curriculum's learning units.
 */
export const MATH_TOPIC_GROUPS = [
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

export const PHY_TOPIC_GROUPS = [
  {
    strand: "Heat and Gases",
    topics: [
      { code: "HG1", name: "Temperature, heat & internal energy" },
      { code: "HG2", name: "Transfer processes" },
      { code: "HG3", name: "Change of state & latent heat" },
      { code: "HG4", name: "Gases (gas laws, kinetic theory)" },
    ],
  },
  {
    strand: "Force and Motion",
    topics: [
      { code: "FM1", name: "Position & movement (kinematics, graphs)" },
      { code: "FM2", name: "Force & Newton's laws (incl. friction, inclined planes)" },
      { code: "FM3", name: "Moment of force & equilibrium" },
      { code: "FM4", name: "Work, energy & power" },
      { code: "FM5", name: "Momentum & collisions" },
      { code: "FM6", name: "Projectile motion" },
      { code: "FM7", name: "Circular motion" },
      { code: "FM8", name: "Gravitation" },
    ],
  },
  {
    strand: "Wave Motion",
    topics: [
      { code: "WM1", name: "Nature & properties of waves" },
      { code: "WM2", name: "Light: reflection, refraction & lenses" },
      { code: "WM3", name: "Wave nature of light & EM spectrum" },
      { code: "WM4", name: "Sound" },
    ],
  },
  {
    strand: "Electricity and Magnetism",
    topics: [
      { code: "EM1", name: "Electrostatics (charges, fields, potential)" },
      { code: "EM2", name: "Circuits & domestic electricity" },
      { code: "EM3", name: "Electromagnetism (fields, forces, induction)" },
      { code: "EM4", name: "Alternating current & transformers" },
    ],
  },
  {
    strand: "Radioactivity and Nuclear Energy",
    topics: [
      { code: "RN1", name: "Radiation & radioactivity (decay, half-life)" },
      { code: "RN2", name: "Atomic model & nuclear reactions" },
      { code: "RN3", name: "Nuclear energy (mass-energy, fission, fusion)" },
    ],
  },
  {
    strand: "Electives (Paper 2)",
    topics: [
      { code: "AST", name: "Astronomy & space science" },
      { code: "ATW", name: "Atomic world" },
      { code: "ENE", name: "Energy & use of energy" },
      { code: "MED", name: "Medical physics" },
    ],
  },
];

/**
 * HKDSE Mathematics Extended Part Module 1 (Calculus and Statistics): the curriculum's
 * learning units, grouped by area. Codes are prefixed M1 so they never clash with Maths.
 */
export const M1_TOPIC_GROUPS = [
  {
    strand: "Foundation Knowledge",
    topics: [
      { code: "M1BIN", name: "Binomial expansion" },
      { code: "M1EXP", name: "Exponential & logarithmic functions" },
    ],
  },
  {
    strand: "Calculus",
    topics: [
      { code: "M1DIF", name: "Derivatives & differentiation" },
      { code: "M1APD", name: "Applications of differentiation" },
      { code: "M1IND", name: "Indefinite integrals" },
      { code: "M1DEF", name: "Definite integrals & applications" },
    ],
  },
  {
    strand: "Statistics",
    topics: [
      { code: "M1PRB", name: "Further probability (conditional, Bayes)" },
      { code: "M1DRV", name: "Discrete random variables" },
      { code: "M1BGP", name: "Binomial, geometric & Poisson distributions" },
      { code: "M1NOR", name: "Normal distribution" },
      { code: "M1EST", name: "Point & interval estimation" },
    ],
  },
];

export const SUBJECTS = ["MATH", "PHY", "M1"];
export const TOPIC_GROUPS_BY_SUBJECT = { MATH: MATH_TOPIC_GROUPS, PHY: PHY_TOPIC_GROUPS, M1: M1_TOPIC_GROUPS };

/** Maths groups, kept under the old name for existing imports. */
export const TOPIC_GROUPS = MATH_TOPIC_GROUPS;

const codes = (groups) => groups.flatMap((g) => g.topics.map((t) => t.code));
export const TOPIC_CODES_BY_SUBJECT = Object.fromEntries(
  Object.entries(TOPIC_GROUPS_BY_SUBJECT).map(([subject, groups]) => [subject, codes(groups)]),
);
/** Every code of every subject (codes never clash between subjects). */
export const TOPIC_CODES = Object.values(TOPIC_CODES_BY_SUBJECT).flat();
