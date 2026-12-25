/**
 * @file engine/math.js
 * @description math.js instance used to evaluate template expressions, extended with
 * the helpers documented in server/src/data/templateSpec.md.
 */
import { create, all } from "mathjs";
import { latexFraction, latexFracPoly, latexPoly, latexLinear, toNumber } from "./format.js";

export const math = create(all, { number: "number", precision: 14 });

const DEG = Math.PI / 180;

/** Standard normal cumulative distribution Φ(z) (Abramowitz–Stegun 7.1.26 erf, |error| < 1.5e-7). */
function phi(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/** Inverse of Φ (Acklam's rational approximation refined by one Newton step). */
function invPhi(p) {
  if (p <= 0 || p >= 1) return NaN;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  let x;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - lo) {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  return x - (phi(x) - p) / (Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI));
}

const choose = (n, k) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};
const binomPdf = (n, p, k) => choose(n, k) * p ** k * (1 - p) ** (n - k);
const poissonPdf = (lam, k) => {
  if (k < 0) return 0;
  let r = Math.exp(-lam);
  for (let i = 1; i <= k; i++) r *= lam / i;
  return r;
};
const sumTo = (f, k) => {
  let s = 0;
  for (let i = 0; i <= k; i++) s += f(i);
  return s;
};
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
    fpoly: (v, ...cs) => latexFracPoly(String(v), cs.map(toNumber)),
    linexp: (...args) => {
      const n = args.length / 2;
      return latexLinear(args.slice(0, n).map(String), args.slice(n).map(toNumber));
    },
    texfrac: (n, d) => latexFraction(toNumber(n), toNumber(d)),
    // statistics (M1)
    normcdf: (z) => phi(toNumber(z)),
    // HKEAA table: area under the standard normal curve between 0 and z (z to 2 d.p., area to 4 d.p.)
    ztable: (z) => Number((phi(Math.abs(Math.round(toNumber(z) * 100) / 100)) - 0.5).toFixed(4)),
    invnorm: (p) => invPhi(toNumber(p)),
    binompdf: (n, p, k) => binomPdf(toNumber(n), toNumber(p), toNumber(k)),
    binomcdf: (n, p, k) => sumTo((i) => binomPdf(toNumber(n), toNumber(p), i), Math.min(toNumber(k), toNumber(n))),
    poissonpdf: (lam, k) => poissonPdf(toNumber(lam), toNumber(k)),
    poissoncdf: (lam, k) => sumTo((i) => poissonPdf(toNumber(lam), i), toNumber(k)),
    geompdf: (p, k) => (1 - toNumber(p)) ** (toNumber(k) - 1) * toNumber(p),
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
