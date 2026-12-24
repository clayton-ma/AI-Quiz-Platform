/**
 * @file engine/instantiate.js
 * @description Turns a question template (see server/src/data/templateSpec.md) into a
 * concrete question: samples variables with a seeded RNG, enforces constraints, fills
 * placeholders, orders MC choices and resolves the figure to numbers.
 */
import { evaluate } from "./math.js";
import { applyFilter, display, toNumber } from "./format.js";

export const ORIGINAL = "original";
const MAX_TRIES = 500;

/* ---------------- RNG ---------------- */

function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** Deterministic PRNG (mulberry32) so a seed always reproduces the same numbers. */
export function makeRng(seed) {
  let a = hashSeed(String(seed));
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomSeed = () => Math.random().toString(36).slice(2, 8);

/* ---------------- Names ---------------- */

/**
 * Pools for `{"name": ...}` variables. Each kind keeps its gender so the question's
 * pronouns (he / she) stay right; a random version never repeats a name within the
 * question and never uses the name printed on the paper.
 */
export const NAMES = {
  female: ["Amy", "Bonnie", "Carmen", "Cindy", "Doris", "Emily", "Fiona", "Grace", "Hazel", "Iris",
    "Joyce", "Karen", "Lily", "Mandy", "Nancy", "Olivia", "Queenie", "Rachel", "Sandy", "Tiffany",
    "Vivian", "Winnie", "Yvonne", "Zoe"],
  male: ["Alan", "Ben", "Calvin", "Daniel", "Eric", "Felix", "Gary", "Henry", "Ivan", "Jason",
    "Kelvin", "Leo", "Marco", "Nelson", "Oscar", "Patrick", "Ryan", "Simon", "Terry", "Victor",
    "Wilson", "Kenneth"],
  surname: ["Chan", "Cheung", "Chow", "Fung", "Ho", "Kwok", "Lam", "Lau", "Lee", "Leung", "Mak",
    "Ng", "Tang", "Tsang", "Wong", "Yip"],
};

function sampleName(spec, used, rng) {
  const kind = spec.name === true ? "any" : spec.name;
  const pool = kind === "any" ? [...NAMES.female, ...NAMES.male] : NAMES[kind];
  if (!pool) throw new Error(`unknown name kind "${kind}" (female, male, any, surname)`);
  const free = pool.filter((n) => !used.has(n));
  if (!free.length) throw new Error(`ran out of ${kind} names`);
  const v = free[Math.floor(rng() * free.length)];
  used.add(v);
  return v;
}

/* ---------------- Variables ---------------- */

const roundStep = (x) => Number(x.toFixed(10));

function sampleVar(spec, scope, rng) {
  if (spec.choice) {
    const list = spec.choice;
    return list[Math.floor(rng() * list.length)];
  }
  if (spec.int || spec.real) {
    const [lo, hi] = (spec.int || spec.real).map((e) => toNumber(evaluate(e, scope)));
    const step = toNumber(evaluate(spec.step ?? (spec.int ? 1 : 0.1), scope));
    const n = Math.floor(roundStep((hi - lo) / step));
    if (!(n >= 0)) throw new Error(`empty range [${lo}, ${hi}]`);
    const not = (spec.not || []).map((e) => toNumber(evaluate(e, scope)));
    for (let i = 0; i < 50; i++) {
      const v = roundStep(lo + Math.floor(rng() * (n + 1)) * step);
      if (!not.some((x) => Math.abs(x - v) < 1e-9)) return v;
    }
    throw new Error("could not avoid excluded values");
  }
  if (spec.list) {
    const [lo, hi] = spec.list.map((e) => toNumber(evaluate(e, scope)));
    const len = toNumber(evaluate(spec.length ?? 5, scope));
    const out = [];
    for (let guard = 0; out.length < len && guard < 1000; guard++) {
      const v = lo + Math.floor(rng() * (hi - lo + 1));
      if (spec.distinct && out.includes(v)) continue;
      out.push(v);
    }
    return spec.sorted ? out.sort((a, b) => a - b) : out;
  }
  throw new Error(`unknown variable spec ${JSON.stringify(spec)}`);
}

function computeScope(template, rng, original, nameRng) {
  const scope = {};
  const missingOriginal = [];
  // names never repeat, and a random version avoids the paper's own names
  const usedNames = new Set(
    Object.entries(template.vars || {})
      .filter(([n, spec]) => spec.name && template.original?.[n] !== undefined)
      .map(([n]) => template.original[n]),
  );
  for (const [name, spec] of Object.entries(template.vars || {})) {
    if (spec.expr !== undefined) {
      scope[name] = evaluate(spec.expr, scope);
    } else if (original && template.original && name in template.original) {
      scope[name] = template.original[name];
    } else {
      if (original) missingOriginal.push(name);
      // names use their own stream so adding them does not change a seed's numbers
      scope[name] = spec.name ? sampleName(spec, usedNames, nameRng) : sampleVar(spec, scope, rng);
    }
  }
  return { scope, missingOriginal };
}

function failedConstraints(template, scope) {
  return (template.constraints || []).filter((c) => {
    try {
      return !evaluate(c, scope);
    } catch {
      return true;
    }
  });
}

/* ---------------- Placeholders ---------------- */

const PLACEHOLDER = /\{\{([\s\S]+?)\}\}/g;
const FILTER_SPLIT = /\|(?=\s*\w+\s*(?:\(\s*-?\d+\s*\))?\s*$)/;

/** Replaces every {{ expr | filter }} in text with its formatted value. */
export function fill(text, scope) {
  if (text === undefined || text === null) return text;
  if (typeof text !== "string") return display(text);
  return text.replace(PLACEHOLDER, (_, inner) => {
    const [expr, filter] = inner.split(FILTER_SPLIT);
    const value = evaluate(expr.trim(), scope);
    return filter ? applyFilter(value, filter) : display(value);
  });
}

/* ---------------- Choices ---------------- */

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildChoices(template, scope, rng, original, variation) {
  if (!Array.isArray(template.choices)) return { choices: null, correctIndex: null };
  const raw = template.choices.map((c, i) => {
    const obj = typeof c === "string" ? { text: c } : c;
    return {
      text: fill(obj.text ?? "", scope),
      figure: obj.figure ? resolveFigure({ width: 200, ...obj.figure }, scope, variation) : undefined,
      value: obj.value !== undefined ? toNumber(evaluate(obj.value, scope)) : undefined,
      paperIndex: i,
    };
  });
  const correctPaper = toNumber(evaluate(template.correct ?? 0, scope));
  raw.forEach((c) => (c.correct = c.paperIndex === correctPaper));

  let ordered = raw;
  const order = template.order || "shuffle";
  if (!original) {
    if (order === "sort" && raw.every((c) => typeof c.value === "number"))
      ordered = [...raw].sort((a, b) => a.value - b.value);
    else if (order !== "fixed") ordered = shuffle(raw, rng);
  }
  return {
    choices: ordered.map(({ text, figure, paperIndex }) => ({ text, paperIndex, ...(figure && { figure }) })),
    correctIndex: ordered.findIndex((c) => c.correct),
  };
}

/* ---------------- Figure ---------------- */

/** Wording that a mirror image would contradict (bearings, left / right, turning sense). */
const ORIENTED =
  /\b(north|south|east|west|bearings?|left|right(?![- ]?(angled?|circular|triangular|prisms?|pyramids?|cones?|cylinders?|triangles?)\b)|leftwards|rightwards|clockwise|anticlockwise|counter-?clockwise|magnetic|magnet|fleming|(into|out of) the (paper|page))\b|\b[NS] ?\d+(\.\d+)?° ?[EW]\b/i;

/**
 * Per-question layout variation, so a random version is not drawn the paper's way.
 * Chosen from its own stream of the seed (same seed, same picture). The paper's own
 * numbers (ORIGINAL) keep the paper's layout.
 */
function pickVariation(template, seed, original) {
  if (original) return null;
  const rng = makeRng(`${seed}#figure`);
  const choiceText = Array.isArray(template.choices) ? template.choices.map((c) => (typeof c === "string" ? c : c?.text)) : [];
  const text = JSON.stringify([template.stem, template.parts?.map((p) => p.text), choiceText]);
  return { mirror: rng() < 0.5, r: rng(), allowMirror: !ORIENTED.test(text) };
}

/**
 * The transform for one figure: random mirror (left-right) unless the wording depends on
 * orientation; rotation only when the figure opts in. Graphs on axes never change.
 * Figure option `vary`: false (never) or { mirror: bool, rotate: true | [degrees...] }.
 */
function figureTransform(fig, base) {
  const v = fig.vary;
  if (!base || v === false || fig.axes) return null;
  if ((fig.items || []).some((it) => it.type === "function" || it.type === "bars")) return null;
  const mirror = base.mirror && (v?.mirror ?? base.allowMirror);
  let rot = 0;
  if (v?.rotate && fig.equal !== false) {
    const list = v.rotate === true ? [0, 90, 180, 270] : v.rotate;
    rot = list[Math.floor(base.r * list.length)] || 0;
  }
  return mirror || rot ? { mirror, rot } : null;
}

const COMPASS = { n: [0, 1], ne: [1, 1], e: [1, 0], se: [1, -1], s: [0, -1], sw: [-1, -1], w: [-1, 0], nw: [-1, 1] };

function transformFigure(f, { mirror, rot }) {
  const c = Math.cos((rot * Math.PI) / 180);
  const s = Math.sin((rot * Math.PI) / 180);
  const T = ([x, y]) => {
    const mx = mirror ? -x : x;
    return [mx * c - y * s, mx * s + y * c].map((v) => Number(v.toFixed(10)));
  };
  const angle = (a) => (mirror ? 180 - a : a) + rot;
  const isPt = (p) => Array.isArray(p) && p.length === 2 && typeof p[0] === "number";
  const turnPos = (pos) => {
    if (!COMPASS[pos]) return pos;
    const [x, y] = T(COMPASS[pos]);
    const deg = (Math.round(((Math.atan2(y, x) * 180) / Math.PI) / 45) * 45 + 360) % 360;
    return ["e", "ne", "n", "nw", "w", "sw", "s", "se"][deg / 45];
  };
  const points = Object.fromEntries(Object.entries(f.points).map(([k, p]) => [k, T(p)]));
  const items = f.items.map((it) => {
    const out = { ...it };
    for (const key of ["at", "from", "to", "center", "through"]) {
      if (isPt(it[key])) out[key] = T(it[key]);
      else if (key === "through" && Array.isArray(it[key]) && it[key].every(isPt)) out[key] = it[key].map(T);
    }
    if (it.points) out.points = it.points.map(T);
    if (it.type === "arc" || it.type === "sector") {
      // a mirror reverses the sense of the arc, so the ends swap
      [out.from, out.to] = mirror ? [angle(it.to), angle(it.from)] : [angle(it.from), angle(it.to)];
    }
    if (it.pos) out.pos = turnPos(it.pos);
    if (mirror && it.type === "component") {
      if (it.kind === "mirror") out.side = it.side === -1 ? 1 : -1;
      out.labelSide = it.labelSide === -1 ? 1 : -1;
    }
    return out;
  });
  let view = f.view;
  if (view) {
    const corners = [[view[0], view[2]], [view[1], view[2]], [view[0], view[3]], [view[1], view[3]]].map(T);
    const xs = corners.map((p) => p[0]);
    const ys = corners.map((p) => p[1]);
    view = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  }
  return { ...f, points, items, view };
}

/* ---------------- 3D figures ---------------- */

const vsub = (a, b) => a.map((v, i) => v - b[i]);
const vavg = (ps) => [0, 1, 2].map((i) => ps.reduce((t, p) => t + p[i], 0) / ps.length);

/**
 * Projects a figure whose points are [x, y, z] (z up) for `view3d: {turn, tilt}`: the
 * solid is turned `turn` degrees about the vertical and seen obliquely from the front,
 * depth rising `tilt` (default 0.45) on the page. `solid` items list the faces of a convex
 * solid and become its edges, dashed where no visible face meets them; a segment with
 * `face` (a list of point names) is dashed when that face is hidden. Visibility is worked
 * out for each version, so it stays right when the numbers change the shape.
 */
function project3d(fig, points3) {
  const turn = (((fig.view3d.turn ?? 0) * Math.PI) / 180);
  const tilt = fig.view3d.tilt ?? 0.45;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const turned = {};
  for (const [k, p] of Object.entries(points3)) {
    const [x, y, z = 0] = p;
    turned[k] = [c * x - s * y, s * x + c * y, z];
  }
  const eye = [0, -1, tilt]; // towards the viewer
  const solids = (fig.items || []).filter((it) => it.type === "solid");
  const faceVisible = (face) => {
    const solid = solids.find((so) => so.faces.some((f) => f.length === face.length && f.every((q) => face.includes(q))));
    const verts = [...new Set((solid ? solid.faces : [face]).flat())].map((q) => turned[q]);
    const [a, b, d] = face.map((q) => turned[q]);
    const u = vsub(b, a);
    const w = vsub(d, a);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const out = vsub(vavg(face.map((q) => turned[q])), vavg(verts));
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((v) => -v);
    return n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] > 1e-9;
  };
  const items = [];
  for (const it of fig.items || []) {
    if (it.type === "solid") {
      const vis = it.faces.map(faceVisible);
      const edges = new Map();
      it.faces.forEach((f, fi) => f.forEach((q, i) => {
        const r = f[(i + 1) % f.length];
        const key = [q, r].sort().join("|");
        const e = edges.get(key) || { from: q, to: r, seen: false };
        e.seen ||= vis[fi];
        edges.set(key, e);
      }));
      for (const e of edges.values())
        items.push({ type: "segment", from: e.from, to: e.to, ...(!e.seen && { dashed: true }) });
    } else if (it.type === "segment" && it.face) {
      const { face, ...rest } = it;
      items.push({ ...rest, ...(!faceVisible(face) && { dashed: true }) });
    } else items.push(it);
  }
  const points = Object.fromEntries(Object.entries(turned).map(([k, [x, y, z]]) => [k, [x, z + tilt * y]]));
  return { points, items };
}

function resolveFigure(fig, scope, base) {
  if (!fig) return null;
  let points = {};
  for (const [name, xy] of Object.entries(fig.points || {})) {
    points[name] = xy.map((e) => toNumber(evaluate(e, scope)));
  }
  if (fig.view3d) {
    const projected = project3d(fig, points);
    points = projected.points;
    fig = { ...fig, items: projected.items };
  }
  const pt = (p) => {
    if (typeof p === "string") {
      if (!points[p]) throw new Error(`figure: unknown point "${p}"`);
      return points[p];
    }
    return p.map((e) => toNumber(evaluate(e, scope)));
  };
  const num = (e) => (e === undefined ? undefined : toNumber(evaluate(e, scope)));
  const items = (fig.items || []).map((it) => {
    const out = { ...it };
    for (const key of ["at", "from", "to", "center"]) {
      if (it[key] !== undefined && (typeof it[key] !== "number" || key === "at")) {
        // arc/sector use numeric from/to angles; points otherwise
        if ((it.type === "arc" || it.type === "sector") && (key === "from" || key === "to"))
          out[key] = num(it[key]);
        else out[key] = pt(it[key]);
      }
    }
    if (it.through) out.through = it.through.map ? (it.type === "line" ? it.through.map(pt) : pt(it.through)) : pt(it.through);
    if (it.points) out.points = it.points.map(pt);
    if (it.r !== undefined) out.r = num(it.r);
    if (it.domain) out.domain = it.domain.map(num);
    if (it.x && it.type === "bars") out.x = it.x.map(num);
    if (it.heights) out.heights = it.heights.map(num);
    if (it.width !== undefined && it.type === "bars") out.width = num(it.width);
    if (it.label !== undefined) out.label = fill(String(it.label), scope);
    if (it.labels) out.labels = it.labels.map((l) => fill(String(l), scope));
    if (it.text !== undefined) out.text = fill(String(it.text), scope);
    if (it.type === "function") {
      const expr = it.y;
      out.fn = (x) => toNumber(evaluate(expr, { ...scope, x }));
    }
    return out;
  });
  const resolved = {
    width: fig.width || 320,
    equal: fig.equal !== false,
    view: fig.view ? fig.view.map(num) : null,
    axes: fig.axes || null,
    grid: !!fig.grid,
    ...(fig.caption && { caption: fill(String(fig.caption), scope) }),
    points,
    labels: fig.labels || [],
    items,
  };
  const xf = figureTransform(fig, base);
  return xf ? transformFigure(resolved, xf) : resolved;
}

/** Comparable summary of a resolved figure (functions are sampled). */
function figureKey(fig) {
  return JSON.stringify(fig, (k, v) => {
    if (typeof v === "function") return [0, 0.25, 0.5, 0.75, 1].map((x) => Number(v(x)).toFixed(4));
    if (typeof v === "number") return Number(v.toFixed(4));
    return v;
  });
}

/* ---------------- Main ---------------- */

/**
 * Instantiates a template.
 * @param {Object} template
 * @param {string} seed - any string; ORIGINAL ("original") reproduces the real paper.
 * @returns {Object} { values, stem, table, figure, choices, correctIndex, parts, answer, steps, tries, warnings }
 */
export function instantiate(template, seed = ORIGINAL) {
  if (!template || typeof template !== "object") throw new Error("No template");
  const original = seed === ORIGINAL;
  const rng = makeRng(seed);
  const nameRng = makeRng(`${seed}#names`);
  const variation = pickVariation(template, seed, original);
  const warnings = [];
  let lastError = null;

  for (let tries = 1; tries <= (original ? 1 : MAX_TRIES); tries++) {
    try {
      const { scope, missingOriginal } = computeScope(template, rng, original, nameRng);
      if (missingOriginal.length)
        warnings.push(`"original" is missing: ${missingOriginal.join(", ")}`);
      const failed = failedConstraints(template, scope);
      if (failed.length && !original) continue;
      if (failed.length) warnings.push(`original values break constraints: ${failed.join("; ")}`);

      const { choices, correctIndex } = buildChoices(template, scope, rng, original, variation);
      if (choices) {
        // a choice that is a graph is identified by its text and its drawing
        const texts = choices.map((c) => c.text.replace(/\s+/g, "") + (c.figure ? figureKey(c.figure) : ""));
        if (new Set(texts).size !== texts.length) {
          if (!original) continue;
          warnings.push("two choices are identical");
        }
        if (correctIndex < 0) throw new Error("`correct` does not point at a choice");
      }

      const table = template.table
        ? {
            header: template.table.header?.map((c) => fill(c, scope)),
            rows: (template.table.rows || []).map((r) => r.map((c) => fill(c, scope))),
          }
        : null;

      const result = {
        seed,
        values: scope,
        stem: fill(template.stem || "", scope),
        table,
        figure: resolveFigure(template.figure, scope, variation),
        choices,
        correctIndex,
        parts: (template.parts || []).map((p) => ({
          label: p.label,
          marks: p.marks,
          text: fill(p.text || "", scope),
          ...(p.figure && { figure: resolveFigure(p.figure, scope, variation) }),
          answer: fill(p.answer || "", scope),
          steps: (p.steps || []).map((s) => fill(s, scope)),
        })),
        answer: fill(template.answer || "", scope),
        steps: (template.steps || []).map((s) => fill(s, scope)),
        tries,
        warnings,
      };
      const flat = JSON.stringify([result.stem, result.choices, result.parts, result.answer, result.steps, result.table]);
      if (/NaN|Infinity|undefined/.test(flat)) {
        if (!original) continue;
        warnings.push("rendered text contains NaN / Infinity / undefined");
      }
      return result;
    } catch (err) {
      lastError = err;
      if (original) break;
    }
  }
  throw new Error(
    lastError
      ? `Template error: ${lastError.message}`
      : `No values satisfy the constraints after ${MAX_TRIES} tries`,
  );
}

/**
 * Automated review checks for a template, shown on the admin review screen.
 * @param {Object} template
 * @param {Object} question - the PastQuestion (uses `type` and `answer`)
 * @param {number} [samples=40]
 */
export function checkTemplate(template, question, samples = 40) {
  const report = { ok: true, messages: [] };
  const fail = (m) => {
    report.ok = false;
    report.messages.push({ level: "error", text: m });
  };
  const warn = (m) => report.messages.push({ level: "warning", text: m });
  const pass = (m) => report.messages.push({ level: "ok", text: m });

  if (!template?.vars) warn("Template has no variables: the numbers will never change.");
  let orig;
  try {
    orig = instantiate(template, ORIGINAL);
    orig.warnings.forEach(fail);
    if (!orig.warnings.length) pass("Original numbers render without problems.");
  } catch (e) {
    fail(e.message);
    return report;
  }

  if (question?.type === "MC") {
    if (!orig.choices) fail("MC question has no `choices`.");
    else if (question.answer) {
      const letter = String.fromCharCode(65 + orig.correctIndex);
      if (letter === question.answer) pass(`Original-numbers answer ${letter} matches the official key.`);
      else fail(`With the original numbers the template's answer is ${letter}, but the official key is ${question.answer}.`);
    }
  } else if (!orig.parts.length && !orig.answer) {
    warn("No parts and no answer given.");
  } else if (orig.parts.some((p) => !p.steps.length) || (!orig.parts.length && !orig.steps.length)) {
    warn("Some parts have no worked-solution steps.");
  }

  let errors = 0;
  let totalTries = 0;
  const distinct = new Set();
  for (let i = 0; i < samples; i++) {
    try {
      const r = instantiate(template, `check-${i}`);
      totalTries += r.tries;
      distinct.add(JSON.stringify(r.values));
    } catch {
      errors++;
    }
  }
  if (errors) fail(`${errors}/${samples} random samples failed (constraints too tight or an expression errors).`);
  else pass(`${samples}/${samples} random samples rendered.`);
  if (samples - errors > 0) {
    const avg = totalTries / (samples - errors);
    if (avg > 50) warn(`Constraints reject most samples (avg ${avg.toFixed(0)} tries): consider narrowing the ranges.`);
    if (distinct.size < Math.min(10, samples)) warn(`Only ${distinct.size} different versions were produced.`);
    else pass(`${distinct.size} different versions in ${samples} samples.`);
  }
  return report;
}
