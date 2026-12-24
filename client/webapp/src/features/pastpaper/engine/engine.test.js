/**
 * Tests for the template engine.  Run: npm run test:engine
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { instantiate, checkTemplate, fill, NAMES } from "./instantiate.js";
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
      vary: false,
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

test("physics number filters: sci and sfz", () => {
  assert.equal(applyFilter(299792458, "sci(3)"), "3.00 \\times 10^{8}");
  assert.equal(applyFilter(1.6e-19, "sci(2)"), "1.6 \\times 10^{-19}");
  assert.equal(applyFilter(-0.00042, "sci(2)"), "-4.2 \\times 10^{-4}");
  assert.equal(applyFilter(4.5, "sci(2)"), "4.5");
  assert.equal(applyFilter(2.5, "sfz(3)"), "2.50");
  assert.equal(applyFilter(1234.5, "sfz(3)"), "1.23 \\times 10^{3}");
  assert.equal(applyFilter(1234.5, "sfz(4)"), "1235");
  assert.equal(applyFilter(0.0123, "sfz(2)"), "0.012");
  assert.equal(applyFilter(6.02e23, "sfz(3)"), "6.02 \\times 10^{23}");
  assert.equal(applyFilter(0, "sfz(2)"), "0.0");
  assert.equal(fill("$v = {{ 3e8 / 1.5 | sci(2) }}$ m s$^{-1}$", {}), "$v = 2.0 \\times 10^{8}$ m s$^{-1}$");
});

test("choices and parts may carry figures (graph options)", () => {
  const graph = (k) => ({ equal: false, axes: { x: "θ", y: "p" }, items: [{ type: "function", y: `${k}*(x+3)`, domain: [0, 5] }] });
  const t = {
    version: 1,
    vars: { k: { int: [1, 3] } },
    original: { k: 2 },
    stem: "Which graph?",
    choices: [{ text: "", figure: graph("k") }, { text: "", figure: graph("k/2") }, { text: "", figure: graph("2*k") }],
    correct: 1,
    parts: [{ label: "a", text: "Sketch", figure: graph("k") }],
  };
  const r = instantiate(t, "original");
  assert.equal(r.choices.length, 3);
  assert.equal(r.choices[1].figure.width, 200);
  assert.equal(r.choices[1].figure.items[0].fn(1), 4);
  assert.equal(r.parts[0].figure.items[0].fn(0), 6);
  // identical drawings count as identical choices
  const same = { ...t, choices: [{ text: "", figure: graph("k") }, { text: "", figure: graph("k") }] };
  assert.deepEqual(instantiate(same, "original").warnings, ["two choices are identical"]);
});

test("name variables: paper name for original, distinct pool names otherwise", () => {
  const t = {
    vars: { p: { name: "female" }, q: { name: "male" }, r: { name: "female" }, s: { name: "surname" }, n: { int: [2, 9] } },
    original: { p: "Mary", q: "John", r: "Susan", s: "Chan", n: 4 },
    stem: "{{p}} gives {{n}} apples to {{q}}; {{r}} pays Mr {{s}}.",
    answer: "{{n}}",
  };
  assert.equal(instantiate(t, "original").stem, "Mary gives 4 apples to John; Susan pays Mr Chan.");
  for (const seed of ["a", "b", "c", "d", "e", "f"]) {
    const v = instantiate(t, seed).values;
    assert.ok(NAMES.female.includes(v.p) && NAMES.female.includes(v.r) && v.p !== v.r);
    assert.ok(NAMES.male.includes(v.q) && NAMES.surname.includes(v.s));
    assert.ok(![v.p, v.q, v.r, v.s].some((x) => ["Mary", "John", "Susan", "Chan"].includes(x)));
    assert.deepEqual(instantiate(t, seed).values, v);
  }
  // adding names does not change which numbers a seed gives
  const plain = { vars: { n: { int: [2, 9] } }, original: { n: 4 }, stem: "{{n}}" };
  for (const seed of ["a", "b", "c"]) assert.equal(instantiate(t, seed).values.n, instantiate(plain, seed).values.n);
});

test("figure variation: mirrored by seed, paper layout kept for original", () => {
  const fig = {
    points: { A: [0, 0], B: [4, 0], C: [1, 3] },
    items: [
      { type: "polygon", points: ["A", "B", "C"] },
      { type: "arc", center: "A", r: 1, from: 0, to: 60 },
      { type: "point", at: "C", label: "C", pos: "ne" },
    ],
  };
  const t = { vars: { k: { int: [1, 9] } }, original: { k: 1 }, stem: "Find the area.", figure: fig };
  assert.deepEqual(instantiate(t, "original").figure.points.B, [4, 0]);
  const figs = ["a", "b", "c", "d", "e", "f", "g", "h"].map((s) => instantiate(t, s).figure);
  const mirrored = figs.filter((f) => f.points.B[0] === -4);
  assert.ok(mirrored.length > 0 && mirrored.length < figs.length, "some versions mirrored, some not");
  const m = mirrored[0];
  assert.deepEqual(m.points.C, [-1, 3]);
  assert.deepEqual([m.items[1].from, m.items[1].to], [120, 180]);
  assert.equal(m.items[2].pos, "nw");
  // orientation words, axes and `vary: false` keep the drawing as written
  for (const tt of [
    { ...t, stem: "The bearing of C from A is N30°E." },
    { ...t, figure: { ...fig, vary: false } },
    { ...t, figure: { ...fig, axes: true } },
  ]) for (const s of ["a", "b", "c", "d", "e", "f", "g", "h"]) assert.deepEqual(instantiate(tt, s).figure.points.B, [4, 0]);
  // "right-angled" is not an orientation word
  const ra = { ...t, stem: "ABC is a right-angled triangle." };
  assert.ok(["a", "b", "c", "d", "e", "f", "g", "h"].some((s) => instantiate(ra, s).figure.points.B[0] === -4));
  // opt-in rotation
  const rot = { ...t, figure: { ...fig, vary: { mirror: false, rotate: [90] } } };
  assert.deepEqual(instantiate(rot, "a").figure.points.B, [0, 4]);
});
