/**
 * @file engine/format.js
 * @description Number formatting and LaTeX helpers for template placeholders.
 */

/** Coerces math.js values (Fraction, BigNumber, 1-element arrays) to a JS number. */
export function toNumber(v) {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v && typeof v.valueOf === "function" && typeof v.valueOf() === "number")
    return v.valueOf();
  if (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v))) return Number(v);
  return v;
}

const EPS = 1e-9;
const isInt = (x) => Math.abs(x - Math.round(x)) < EPS;

/** Default number display: integers as-is, others to <= 4 d.p. with trailing zeros dropped. */
export function formatNumber(x) {
  if (typeof x !== "number") return String(x);
  if (!isFinite(x)) return "NaN";
  if (isInt(x)) return String(Math.round(x)).replace("-0", "0");
  return String(Number(x.toFixed(4)));
}

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** Best rational approximation with denominator <= maxDen (continued fractions). */
export function toFraction(x, maxDen = 10000) {
  if (isInt(x)) return [Math.round(x), 1];
  const sign = x < 0 ? -1 : 1;
  let v = Math.abs(x);
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(v);
    [h0, h1] = [h1, a * h1 + h0];
    [k0, k1] = [k1, a * k1 + k0];
    if (k1 > maxDen) {
      [h1, k1] = [h0, k0];
      break;
    }
    if (Math.abs(v - a) < EPS || Math.abs(h1 / k1 - Math.abs(x)) < EPS) break;
    v = 1 / (v - a);
  }
  return [sign * h1, k1];
}

export function latexFraction(n, d = 1) {
  if (d === 0) return "NaN";
  let [p, q] = d === 1 ? toFraction(n) : [n, d];
  if (!isInt(p) || !isInt(q)) [p, q] = toFraction(n / d);
  const g = gcd(p, q);
  p /= g;
  q /= g;
  if (q < 0) [p, q] = [-p, -q];
  if (q === 1) return String(p);
  return `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${q}}`;
}

/** Simplified surd for sqrt(n): 12 -> 2\sqrt{3}. Non-integers fall back to a number. */
export function latexSurd(n) {
  if (!isInt(n) || n < 0) return formatNumber(Math.sqrt(n));
  n = Math.round(n);
  let outside = 1;
  let inside = n;
  for (let f = 2; f * f <= inside; f++) {
    while (inside % (f * f) === 0) {
      outside *= f;
      inside /= f * f;
    }
  }
  if (inside === 1) return String(outside);
  return `${outside === 1 ? "" : outside}\\sqrt{${inside}}`;
}

function coefText(c, leading) {
  const s = formatNumber(Math.abs(c));
  const body = s === "1" ? "" : s;
  if (leading) return (c < 0 ? "-" : "") + body;
  return (c < 0 ? "-" : "+") + body;
}

/** poly("x", [2,-3,1]) -> 2x^{2}-3x+1 (coefficients from highest power). */
export function latexPoly(v, coeffs) {
  const deg = coeffs.length - 1;
  let out = "";
  coeffs.forEach((c, i) => {
    if (Math.abs(c) < EPS) return;
    const p = deg - i;
    const leading = out === "";
    if (p === 0) {
      out += (leading ? (c < 0 ? "-" : "") : c < 0 ? "-" : "+") + formatNumber(Math.abs(c));
    } else {
      out += coefText(c, leading) + v + (p === 1 ? "" : `^{${p}}`);
    }
  });
  return out || "0";
}

/** fpoly("x", [1, -9/2, 0, 3]) -> x^{3}-\frac{9}{2}x^{2}+3: like latexPoly, coefficients as exact fractions. */
export function latexFracPoly(v, coeffs) {
  const deg = coeffs.length - 1;
  let out = "";
  coeffs.forEach((c, i) => {
    if (Math.abs(c) < EPS) return;
    const p = deg - i;
    const sign = c < 0 ? "-" : out === "" ? "" : "+";
    const body = latexFraction(Math.abs(c));
    out += sign + (p > 0 && body === "1" ? "" : body) + (p === 0 ? "" : v + (p === 1 ? "" : `^{${p}}`));
  });
  return out || "0";
}

/** linexp(["x","y"], [3,-2]) -> 3x-2y. Use "" as the variable for a constant term. */
export function latexLinear(vars, coeffs) {
  let out = "";
  vars.forEach((v, i) => {
    const c = coeffs[i];
    if (Math.abs(c) < EPS) return;
    const leading = out === "";
    if (v === "" || v === "1") {
      out += (leading ? (c < 0 ? "-" : "") : c < 0 ? "-" : "+") + formatNumber(Math.abs(c));
    } else out += coefText(c, leading) + v;
  });
  return out || "0";
}

const fixSign = (s) => (/^-0(\.0*)?$/.test(s) ? s.slice(1) : s);

/**
 * Scientific notation with n significant figures (trailing zeros kept), as LaTeX:
 * 299792458 -> "3.00 \times 10^{8}". Values with exponent 0 are written plainly.
 * @param {number} x
 * @param {number} n
 */
export function latexScientific(x, n = 3) {
  if (!isFinite(x)) return "NaN";
  if (x === 0) return fixSign((0).toPrecision(n));
  const [m, e] = x.toExponential(Math.max(n - 1, 0)).split("e");
  const exp = Number(e);
  return exp === 0 ? m : `${m} \\times 10^{${exp}}`;
}

/**
 * Applies a placeholder filter, e.g. "frac", "dp(2)", "sc".
 * @param {*} value
 * @param {string} filter
 */
export function applyFilter(value, filter) {
  const m = /^(\w+)\s*(?:\(\s*(-?\d+)\s*\))?$/.exec(filter.trim());
  if (!m) throw new Error(`Unknown filter "${filter}"`);
  const [, name, arg] = m;
  const n = arg === undefined ? undefined : Number(arg);
  if (name === "join")
    return (Array.isArray(value) ? value : [value]).map((x) => formatNumber(toNumber(x))).join(", ");
  const x = toNumber(value);
  switch (name) {
    case "frac":
      return latexFraction(x);
    case "sfrac":
      // signed fraction for a term: +\frac{3}{2}, -\frac{3}{2}, +4
      return (x < 0 ? "-" : "+") + latexFraction(Math.abs(x));
    case "dp":
      return x.toFixed(n ?? 2);
    case "sf":
      return formatNumber(Number(x.toPrecision(n ?? 3)));
    case "sci":
      return latexScientific(x, n ?? 3);
    case "sfz": {
      // n significant figures keeping trailing zeros (2.50); scientific outside 0.001 ≤ |x| < 10^5
      const a = Math.abs(x);
      if (x !== 0 && (a < 1e-3 || a >= 1e5)) return latexScientific(x, n ?? 3);
      const t = x.toPrecision(n ?? 3);
      // 1234.5 to 3 s.f. would print as 1.23e+3: write it as 1.23 × 10³ instead of an ambiguous 1230
      return t.includes("e") ? latexScientific(x, n ?? 3) : fixSign(t);
    }
    case "coef":
      return coefText(x, true);
    case "sc":
      return coefText(x, false);
    case "signed":
      return (x < 0 ? "-" : "+") + formatNumber(Math.abs(x));
    case "abs":
      return formatNumber(Math.abs(x));
    case "surd":
      return latexSurd(x);
    case "int":
      return String(Math.round(x));
    case "letter":
    case "upper":
      return String.fromCharCode(65 + Math.round(x));
    case "num":
      return formatNumber(x);
    case "sep": {
      // thousands separated by a thin space (HKEAA style): 46\,422 ; 1\,234.5
      const [i, d] = formatNumber(x).split(".");
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,") + (d ? `.${d}` : "");
    }
    default:
      throw new Error(`Unknown filter "${name}"`);
  }
}

/** Formats any evaluated placeholder value using the default rules. */
export function display(value) {
  if (Array.isArray(value)) return applyFilter(value, "join");
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  return formatNumber(toNumber(value));
}
