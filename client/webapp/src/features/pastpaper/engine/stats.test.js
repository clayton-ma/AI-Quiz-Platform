/**
 * Statistics helpers used by the M1 templates (see server/src/data/templateSpec.md).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "./math.js";
import { applyFilter } from "./format.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("normal distribution: normcdf, HKEAA table area and inverse", () => {
  near(evaluate("normcdf(0)"), 0.5);
  near(evaluate("normcdf(1.96)"), 0.9750021);
  near(evaluate("normcdf(-1)"), 0.1586553);
  assert.equal(evaluate("ztable(1.25)"), 0.3944);
  assert.equal(evaluate("ztable(-0.5)"), 0.1915);
  assert.equal(evaluate("ztable(1.2549)"), 0.3944); // z is rounded to 2 d.p. as in the table
  near(evaluate("invnorm(0.975)"), 1.959964, 1e-5);
  near(evaluate("invnorm(0.05)"), -1.644854, 1e-5);
});

test("binomial, Poisson and geometric probabilities", () => {
  near(evaluate("binompdf(5, 0.3, 2)"), 0.3087);
  near(evaluate("binomcdf(5, 0.3, 1)"), 0.16807 + 0.36015);
  near(evaluate("binomcdf(5, 0.3, 5)"), 1);
  near(evaluate("poissonpdf(2, 3)"), (Math.exp(-2) * 8) / 6);
  near(evaluate("poissoncdf(2, 1)"), 3 * Math.exp(-2));
  near(evaluate("geompdf(0.2, 3)"), 0.128);
});

test("fraction polynomials and signed fractions", () => {
  assert.equal(evaluate('fpoly("x", 1, -9/2, 0, 3)'), "x^{3}-\\frac{9}{2}x^{2}+3");
  assert.equal(evaluate('fpoly("x", -1, 1/3)'), "-x+\\frac{1}{3}");
  assert.equal(applyFilter(-1.5, "sfrac"), "-\\frac{3}{2}");
  assert.equal(applyFilter(4, "sfrac"), "+4");
});
