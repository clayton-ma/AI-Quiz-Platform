/**
 * @file engine/math.js
 * @description math.js instance used to evaluate template expressions, extended with
 * the helpers documented in server/src/data/templateSpec.md.
 */
import { create, all } from "mathjs";
import { latexFraction, latexPoly, latexLinear, toNumber } from "./format.js";

export const math = create(all, { number: "number", precision: 14 });

const DEG = Math.PI / 180;
const arr = (L) => (Array.isArray(L) ? L : L?.toArray ? L.toArray() : [L]).map(toNumber);

math.import(
  {
    sind: (x) => Math.sin(toNumber(x) * DEG),
    cosd: (x) => Math.cos(toNumber(x) * DEG),
    tand: (x) => Math.tan(toNumber(x) * DEG),
    asind: (x) => Math.asin(toNumber(x)) / DEG,
    acosd: (x) => Math.acos(toNumber(x)) / DEG,
    atand: (x) => Math.atan(toNumber(x)) / DEG,
    sigfig: (x, n) => Number(toNumber(x).toPrecision(toNumber(n))),
    quantile: (L, p) => {
      // inclusive (HKDSE convention: position p(n+1) is not used; use linear interpolation of sorted data)
      const s = arr(L).sort((a, b) => a - b);
      const pos = (s.length - 1) * toNumber(p);
      const lo = Math.floor(pos);
      return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (pos - lo);
    },
    count: (L, v) => arr(L).filter((x) => x === toNumber(v)).length,
    range: (L) => Math.max(...arr(L)) - Math.min(...arr(L)),
    poly: (v, ...cs) => latexPoly(String(v), cs.map(toNumber)),
    linexp: (...args) => {
      const n = args.length / 2;
      return latexLinear(args.slice(0, n).map(String), args.slice(n).map(toNumber));
    },
    texfrac: (n, d) => latexFraction(toNumber(n), toNumber(d)),
  },
  { override: true },
);

/** Compile cache: templates re-evaluate the same expressions for every sample. */
const cache = new Map();

/**
 * Evaluates an expression (or passes through numbers / arrays) in a scope.
 * @param {string|number|Array} expr
 * @param {Object} scope
 */
export function evaluate(expr, scope) {
  if (typeof expr === "number" || typeof expr === "boolean") return expr;
  if (Array.isArray(expr)) return expr.map((e) => evaluate(e, scope));
  if (expr === null || expr === undefined || expr === "") return expr;
  const src = String(expr);
  let compiled = cache.get(src);
  if (!compiled) {
    compiled = math.compile(src);
    if (cache.size > 5000) cache.clear();
    cache.set(src, compiled);
  }
  const value = compiled.evaluate({ ...scope });
  return value?.toArray ? value.toArray() : value;
}
