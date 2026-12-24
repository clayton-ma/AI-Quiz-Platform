/**
 * Tests for the template engine.  Run: npm run test:engine
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { instantiate, checkTemplate, fill } from "./instantiate.js";
import { latexFraction, latexPoly, latexSurd, applyFilter } from "./format.js";

// HKDSE 2025 Paper 2 Q12 (variation), written the way the AI drafted it.
const variation = {
  version: 1,
  vars: {
    a: { int: [2, 3] }, b: { int: [3, 5] }, c: { int: [2, 4] }, d: { int: [1, 3] },
    x1: { expr: "a" }, x2: { expr: "b" }, y1: { expr: "c * a" }, y2: { expr: "c * d" },
    z1: { expr: "a * d^2" }, ans: { expr: "b^3" }, d1: { expr: "b" }, d2: { expr: "b^2" }, d4: { expr: "a^b" },
  },
  original: { a: 3, b: 5, c: 2, d: 1 },
  constraints: ["a != b", "ans != d4", "d2 != d4", "d1 != d4"],
  stem: "When $x = {{x1}}$ and $y = {{y1}}$, $z = {{z1}}$. When $x = {{x2}}$ and $y = {{y2}}$, $z =$",
  choices: [
    { text: "${{d1}}$", value: "d1" }, { text: "${{d2}}$", value: "d2" },
    { text: "${{ans}}$", value: "ans" }, { text: "${{d4}}$", value: "d4" },
  ],
  correct: 2,
  order: "sort",
};

test("original seed reproduces the paper, in paper order", () => {
  const r = instantiate(variation, "original");
  assert.equal(r.stem, "When $x = 3$ and $y = 6$, $z = 3$. When $x = 5$ and $y = 2$, $z =$");
  assert.deepEqual(r.choices.map((c) => c.text), ["$5$", "$25$", "$125$", "$243$"]);
  assert.equal(r.correctIndex, 2);
});

test("seeds are deterministic and the correct choice tracks its value", () => {
  for (const seed of ["a", "b", "c", "d", "e"]) {
    const r1 = instantiate(variation, seed);
    const r2 = instantiate(variation, seed);
    assert.deepEqual(r1, r2);
    assert.equal(r1.choices[r1.correctIndex].text, `$${r1.values.ans}$`);
    const nums = r1.choices.map((c) => Number(c.text.slice(1, -1)));
    assert.deepEqual(nums, [...nums].sort((x, y) => x - y), "order: sort");
  }
});

test("checkTemplate compares the original answer with the official key", () => {
  assert.equal(checkTemplate(variation, { type: "MC", answer: "C" }).ok, true);
  const wrong = checkTemplate(variation, { type: "MC", answer: "B" });
  assert.equal(wrong.ok, false);
  assert.match(wrong.messages.map((m) => m.text).join(), /official key is B/);
});

test("constraints are enforced on random samples", () => {
  const t = { vars: { a: { int: [1, 20] }, b: { expr: "a / 4" } }, constraints: ["isInteger(b)"], stem: "{{b}}" };
  for (let i = 0; i < 30; i++) assert.ok(Number.isInteger(instantiate(t, `s${i}`).values.b));
});

test("impossible constraints fail with a clear error", () => {
  const t = { vars: { a: { int: [1, 3] } }, constraints: ["a > 5"], stem: "" };
  assert.throws(() => instantiate(t, "x"), /constraints/);
});

test("bounds can depend on earlier variables; `not` excludes values", () => {
  const t = { vars: { a: { int: [5, 9] }, c: { int: [1, "a-1"], not: [2] } }, stem: "" };
  for (let i = 0; i < 40; i++) {
    const { a, c } = instantiate(t, `k${i}`).values;
    assert.ok(c >= 1 && c < a && c !== 2);
  }
});

test("identical choices force a resample", () => {
  const t = { vars: { a: { int: [0, 3] } }, stem: "", choices: ["${{a}}$", "${{a^2}}$"], correct: 0 };
  for (let i = 0; i < 20; i++) assert.ok(instantiate(t, `z${i}`).values.a >= 2);
});

test("filters and LaTeX helpers", () => {
  const scope = { a: -1, b: 3, c: 0.75, n: 12 };
  assert.equal(fill("{{a|coef}}x^2 {{b|sc}}x {{a|signed}}", scope), "-x^2 +3x -1");
  assert.equal(fill("{{c|frac}}", scope), "\\frac{3}{4}");
  assert.equal(fill("{{n|surd}}", scope), "2\\sqrt{3}");
  assert.equal(fill("{{poly('x', 2, -3, 0, 1)}}", scope), "2x^{3}-3x^{2}+1");
  assert.equal(fill("{{ 10/3 | dp(2) }}", scope), "3.33");
  assert.equal(fill("{{ sind(30) }}", scope), "0.5");
  assert.equal(latexFraction(-6, 4), "-\\frac{3}{2}");
  assert.equal(latexPoly("p", [1, -1]), "p-1");
  assert.equal(latexSurd(49), "7");
  assert.equal(applyFilter([1, 2, 3], "join"), "1, 2, 3");
});

test("figures resolve point names and expressions to numbers", () => {
  const t = {
    vars: { a: { int: [3, 3] }, t: { int: [90, 90] } },
    stem: "",
    figure: {
      points: { A: [0, 0], B: ["a", 0], C: ["a*cosd(t)", "a*sind(t)"] },
      items: [{ type: "segment", from: "A", to: "C", label: "{{a}} cm" }],
    },
  };
  const f = instantiate(t, "x").figure;
  assert.deepEqual(f.points.B, [3, 0]);
  assert.ok(Math.abs(f.points.C[0]) < 1e-9 && Math.abs(f.points.C[1] - 3) < 1e-9);
  assert.deepEqual(f.items[0].from, [0, 0]);
  assert.equal(f.items[0].label, "3 cm");
});

test("statistics list variables", () => {
  const t = { vars: { L: { list: [1, 9], length: 7, sorted: true }, m: { expr: "median(L)" } }, stem: "{{L}}; median {{m}}" };
  const r = instantiate(t, "stats");
  assert.equal(r.values.L.length, 7);
  assert.equal(r.values.m, r.values.L[3]);
});
