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

function computeScope(template, rng, original) {
  const scope = {};
  const missingOriginal = [];
  for (const [name, spec] of Object.entries(template.vars || {})) {
    if (spec.expr !== undefined) {
      scope[name] = evaluate(spec.expr, scope);
    } else if (original && template.original && name in template.original) {
      scope[name] = template.original[name];
    } else {
      if (original) missingOriginal.push(name);
      scope[name] = sampleVar(spec, scope, rng);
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

function buildChoices(template, scope, rng, original) {
  if (!Array.isArray(template.choices)) return { choices: null, correctIndex: null };
  const raw = template.choices.map((c, i) => {
    const obj = typeof c === "string" ? { text: c } : c;
    return {
      text: fill(obj.text, scope),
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
    choices: ordered.map(({ text, paperIndex }) => ({ text, paperIndex })),
    correctIndex: ordered.findIndex((c) => c.correct),
  };
}

/* ---------------- Figure ---------------- */

function resolveFigure(fig, scope) {
  if (!fig) return null;
  const points = {};
  for (const [name, xy] of Object.entries(fig.points || {})) {
    points[name] = xy.map((e) => toNumber(evaluate(e, scope)));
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
  return {
    width: fig.width || 320,
    equal: fig.equal !== false,
    view: fig.view ? fig.view.map(num) : null,
    axes: fig.axes || null,
    grid: !!fig.grid,
    points,
    labels: fig.labels || [],
    items,
  };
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
  const warnings = [];
  let lastError = null;

  for (let tries = 1; tries <= (original ? 1 : MAX_TRIES); tries++) {
    try {
      const { scope, missingOriginal } = computeScope(template, rng, original);
      if (missingOriginal.length)
        warnings.push(`"original" is missing: ${missingOriginal.join(", ")}`);
      const failed = failedConstraints(template, scope);
      if (failed.length && !original) continue;
      if (failed.length) warnings.push(`original values break constraints: ${failed.join("; ")}`);

      const { choices, correctIndex } = buildChoices(template, scope, rng, original);
      if (choices) {
        const texts = choices.map((c) => c.text.replace(/\s+/g, ""));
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
        figure: resolveFigure(template.figure, scope),
        choices,
        correctIndex,
        parts: (template.parts || []).map((p) => ({
          label: p.label,
          marks: p.marks,
          text: fill(p.text || "", scope),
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
