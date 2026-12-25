# Past-paper question template format (version 1)

A template is a JSON object that re-types one past-paper question so its numbers
(and its figure) can be regenerated. The client engine
(`client/webapp/src/features/pastpaper/engine`) samples the variables, checks the
constraints, then fills every `{{ ... }}` placeholder.

```json
{
  "version": 1,
  "vars": {
    "a": { "int": [2, 9] },
    "b": { "int": [-9, 9], "not": [0, 1, -1] },
    "c": { "int": [1, "a-1"] },
    "p": { "choice": [2, 3, 5, 7] },
    "r": { "real": [1, 5], "step": 0.5 },
    "t": { "int": [20, 70], "step": 5 },
    "L": { "list": [1, 9], "length": 6, "sorted": true },
    "k": { "expr": "a * b" }
  },
  "original": { "a": 3, "b": 6, "c": 2, "p": 5, "r": 2.5, "t": 40, "L": [1, 2, 4, 4, 7, 9] },
  "constraints": ["a != c", "isInteger(ans)", "ans > 0"],
  "stem": "Text with $\\LaTeX$ and {{expr}} placeholders.",
  "table": { "header": ["$x$", "1", "2"], "rows": [["$y$", "{{a}}", "{{b}}"]] },
  "figure": { "...": "see Figures" },
  "choices": ["${{ans}}$", "${{ans * 2}}$", "${{-ans}}$", "${{ans + 1}}$"],
  "correct": 2,
  "order": "sort",
  "parts": [
    { "label": "a", "text": "Factorize ${{poly('p', a, -b)}}$.", "marks": 1,
      "answer": "$...$", "steps": ["...", "..."] }
  ],
  "answer": "final answer (for a question without parts)",
  "steps": ["worked solution step 1", "step 2"]
}
```

## Variables (`vars`)
Evaluated in the order written. Bounds may be expressions using earlier variables.

| kind | meaning |
|---|---|
| `{"int": [min, max], "step": s, "not": [..]}` | random integer (multiple of `step` from `min`), excluding `not` |
| `{"real": [min, max], "step": s}` | random multiple of `step` (default 0.1) |
| `{"choice": [v1, v2, ...]}` | one of the listed values (numbers or strings) |
| `{"list": [min, max], "length": n, "sorted": bool, "distinct": bool}` | list of random integers (statistics data) |
| `{"expr": "..."}` | derived value, recomputed from the others (not random) |
| `{"name": "female"}` | a person's name: `female`, `male`, `any` or `surname` (for Mr / Mrs / Ms) |

People in a question get `name` variables, with the paper's name in `original`
(`"original": {"p": "Mary"}`), and every mention of the person, steps included, is
`{{p}}`. Pick the kind that matches the pronouns the text uses (she / her → `female`).
A random version never repeats a name in one question and never uses the paper's names.

`original` gives the value of every **random** variable as printed on the real paper
(derived `expr` variables are computed). Rendering with `original` must reproduce the
real question, and for MC the choice at index `correct` must be the official answer.

`constraints` are boolean expressions; values are resampled (up to 500 times) until all
hold. Use them to keep answers "nice" (`isInteger(x)`), positive, distinct, or to keep a
figure sensible (an acute angle, a triangle that exists, ...).

## Expressions
Expressions use [math.js](https://mathjs.org/docs/expressions/syntax.html) syntax:
`+ - * / ^ mod`, `==, !=, <, and, or, not`, `cond ? x : y`, `sqrt abs round floor ceil
gcd lcm min max sum mean median mode std(L, "uncorrected") variance log10 log(x, b)
combinations(n,k) permutations(n,k) factorial isInteger`, plus helpers:

* degree trig: `sind cosd tand asind acosd atand`
* `round(x, n)` rounds to n decimal places; `sigfig(x, n)` to n significant figures
* `quantile(L, p)` (inclusive), `count(L, v)`, `range(L) = max - min`
* distributions (M1): `normcdf(z)` = Φ(z); `ztable(z)` = the HKEAA table's area between 0
  and z (z rounded to 2 d.p., area to 4 d.p.: use it so answers match what candidates read
  from the table); `invnorm(p)` = Φ⁻¹(p); `binompdf(n, p, k)`, `binomcdf(n, p, k)` (P(X ≤ k)),
  `poissonpdf(λ, k)`, `poissoncdf(λ, k)`, `geompdf(p, k)` = (1−p)^(k−1) p. Also math.js's
  `exp`, `log(x)` (natural log, written $\ln$), `erf`.

## Placeholders `{{ expr }}` and `{{ expr | filter }}`
Placeholders appear in `stem`, table cells, `choices`, part `text` / `answer` / `steps`,
and figure labels. Put them **inside** `$...$` when they are maths. Default formatting:
integers as integers, other numbers to at most 4 decimal places (trailing zeros dropped).

| filter | example (value) | output |
|---|---|---|
| `frac` | `{{ 6/4 \| frac }}` | `\frac{3}{2}` (exact fraction, negative sign in front) |
| `sfrac` | `x^2 {{ -3/2 \| sfrac }}` | `-\frac{3}{2}`, `+\frac{3}{2}`, `+4` — signed fraction for a term |
| `dp(n)` | `{{ x \| dp(2) }}` | `3.10` (fixed n decimal places) |
| `sf(n)` | `{{ x \| sf(3) }}` | 3 significant figures (trailing zeros dropped) |
| `sfz(n)` | `{{ 2.5 \| sfz(3) }}` | `2.50` — n s.f. keeping zeros; scientific below 0.001 or from 10⁵ (physics answers) |
| `sci(n)` | `{{ 3e8 \| sci(3) }}` | `3.00 \times 10^{8}` — scientific notation, n s.f. (put inside `$...$`) |
| `coef` | `{{ a \| coef }}x` | leading coefficient: `1`->``, `-1`->`-`, `3`->`3` |
| `sc` | `x^2 {{ b \| sc }}x` | signed coefficient: `1`->`+`, `-1`->`-`, `3`->`+3`, `-3`->`-3` |
| `signed` | `x {{ c \| signed }}` | signed constant: `+3`, `-3` (and `+0`; avoid 0 with constraints) |
| `abs` | `{{ b \| abs }}` | absolute value |
| `surd` | `{{ 12 \| surd }}` | `2\sqrt{3}` (simplified square root of the value) |
| `sep` | `\${{ P \| sep }}` | `46\,422` — thousands separated by a thin space (money: write `$\$46\,422$`) |
| `join` | `{{ L \| join }}` | list as `1, 2, 4, 4, 7, 9` |
| `upper` / `letter` | `{{ i \| letter }}` | 0->`A`, 1->`B`, ... |

Helper functions that return LaTeX (use without filters):
`poly("x", 2, -3, 1)` -> `2x^{2}-3x+1` (coefficients from highest power, zero terms
dropped), `fpoly("x", 1, -9/2, 0, 3)` -> `x^{3}-\frac{9}{2}x^{2}+3` (the same, coefficients as exact fractions),
`linexp("x", "y", 3, -2)` -> `3x-2y`, `texfrac(n, d)` -> simplified `\frac{n}{d}`.

## Multiple choice
* `choices`: options **in the order printed on the paper** (A, B, C, D).
* A choice that is a graph or diagram is `{"text": "", "figure": {...}}` (same format as
  `figure`, default width 200); such options are shown two per row.
* `correct`: index (0 = A) of the right option, or an expression (e.g. `"s1 and s2 ? 3 : 0"`)
  for statement-type questions ("I only / II only / ...") whose truth depends on the numbers.
* `order`: `"shuffle"` (default), `"sort"` (numeric ascending; give each choice a value
  by writing it as `{"text": "...", "value": "expr"}`), or `"fixed"` (keep paper order,
  e.g. for "I only, II only, I and II only, ..." where `correct` is an expression).
* Distractors should come from the typical mistakes the paper's options encode
  (wrong sign, forgot to square, used radius instead of diameter, ...). The engine
  resamples if two choices render identically.

## Conventional questions (SQ / LQ)
* `parts`: one entry per part, labelled as on the paper (`"a"`, `"b(i)"`, ...), with
  `marks`, the expected final `answer`, and worked-solution `steps` that use the same
  variables (so the solution matches the student's numbers).
* A part may have its own `figure` (drawn under the part's text).
* A question without parts uses top-level `answer` and `steps`.
* "Show that" parts: put the target in `text`; `answer` may be empty, `steps` must prove it.

## Figures (`figure`)
Coordinates are in maths units (y up). Any number may be an expression string.

```json
{
  "width": 320, "view": [-1, 10, -1, 8], "equal": true,
  "axes": { "x": "x", "y": "y", "origin": "O", "ticks": 0 },
  "points": { "A": [0, 0], "B": ["a", 0], "C": ["b*cosd(t)", "b*sind(t)"] },
  "labels": ["A", "B", "C"],
  "items": [
    { "type": "polygon", "points": ["A", "B", "C"] },
    { "type": "segment", "from": "A", "to": "C", "dashed": true, "label": "{{b}} cm" },
    { "type": "angle", "at": "A", "from": "B", "to": "C", "label": "{{t}}°" },
    { "type": "angle", "at": "B", "from": "A", "to": "C", "right": true },
    { "type": "function", "y": "a*(x-h)^2+k", "domain": [-2, 6], "label": "y = f(x)" }
  ]
}
```

* `view` `[xmin, xmax, ymin, ymax]` — omit to fit all points automatically.
* `equal` (default true) keeps one unit the same length on both axes (geometry);
  set false for graphs whose axes have different scales.
* `axes` omit/false for a pure geometry figure; `ticks` = tick spacing (0 = none).
* `labels`: named points to label automatically (placed away from the figure centre).
* Item types:
  `point {at, label, pos}` · `segment {from, to, dashed, label, arrow}` ·
  `line {through: [P, Q], dashed}` (extended to the view edge) · `ray {from, through}` ·
  `polyline {points}` · `polygon {points, fill}` · `circle {center, r, dashed}` ·
  `arc {center, r, from, to}` (degrees, anticlockwise from +x) ·
  `sector {center, r, from, to, fill, label}` · `angle {at, from, to, label, right, reflex}` ·
  `ticks {from, to, count}` (equal-length marks) · `function {y, domain, label, dashed}` ·
  `text {at, text}` · `bars {x: [..], heights: [..], width, labels: [..]}` (bar chart / histogram) ·
  `shade {points, fill}` (filled region, e.g. linear-programming feasible region) ·
  `segment` with `"arrow": true` for forces, velocities and field lines.
* `component {kind, from, to, label, labelSide}` — a symbol drawn along the segment
  from→to (wires join the ends to it). `kind`: `resistor`, `fuse`, `cell` (long plate = +
  at `from`), `battery`, `capacitor`, `bulb`, `meter` (`text`: "A", "V", "G", "mA"),
  `ac` (a.c. supply), `diode` / `led` (pointing from→to), `switch` (`open`: false = closed),
  `coil`; and spanning the whole segment: `spring` (`coils`), `lens` (`concave`: true),
  `mirror` (`side`: ±1 = hatching side). Build a circuit from components plus plain
  `segment` wires between named points.
* `pos` for labels: `n ne e se s sw w nw` (default: auto).
* Labels are plain text with `{{ }}` placeholders (no `$...$`); use `°`, `²`, `√` characters.
* Layout variation: in a random version a figure without axes is mirrored left–right
  for about half the seeds, so it is not drawn the paper's way (the original numbers keep
  the paper's layout). It is skipped automatically for graphs on axes and when the
  wording depends on orientation (bearings, left / right, clockwise, magnetic fields,
  into / out of the paper). Set `"vary": false` on a figure that must never change, or
  `"vary": {"rotate": true}` (or a list of degrees, e.g. `[0, 180]`) to also rotate a
  figure whose meaning does not depend on which way is up; `"vary": {"mirror": false}`
  turns off just the mirror.
* Figures are "not drawn to scale" in the real paper; draw them from the variables so the
  picture stays consistent with the regenerated numbers.

## Physics questions
Physics papers are re-typed the same way; a few conventions differ from Maths.

* **Realistic values.** Randomise only within ranges that make physical sense for the
  situation: masses of people 40–90 kg, of cars 800–2000 kg; everyday speeds below about
  40 m s⁻¹; specific heat capacities and latent heats are fixed material data, not random;
  refractive indices 1.3–1.8; half-lives, wavelengths and frequencies in the band the
  question is about (visible light 400–700 nm, audible sound 20 Hz–20 kHz); nothing faster
  than light. Use `g = 9.81 m s⁻²` and the constants from the paper's data list unless the
  question says otherwise. Use `constraints` so every version stays physically possible
  (an angle beyond the critical angle for total internal reflection, a friction force
  below the limiting value, a temperature above absolute zero, a positive tension, a
  final temperature between the two initial ones, ...).
* **Significant figures.** Give answers to the precision the marking scheme uses,
  usually 2–3 significant figures: `{{ v | sfz(3) }}`; very large or small values in
  scientific notation: `${{ E | sci(3) }}$ J`. Units are written as on the paper:
  `m s$^{-1}$`, `J kg$^{-1}$ °C$^{-1}$`.
* **Concept questions.** Many MC and structured parts are qualitative (explain, which
  graph, which statement). Keep the paper's wording; randomise the numbers or labels that
  do not change the reasoning, or leave them fixed when every change would. Statement
  questions ("(1) only", "(1) and (3) only", ...) use `order: "fixed"`.
* **Structured questions** (Paper 1 Section B and the Paper 2 elective questions) use
  `parts` like Maths long questions; `steps` cite the physics used (e.g. "energy
  conservation: $mgh = \frac{1}{2}mv^2$") instead of geometry reason tags.
* **Figures keep their orientation**: Physics figures set `"vary": false` (forces, motion
  directions and hand-drawn graph axes change meaning when mirrored).
* Template files live in `server/data/pastpapers/templates/PHY/DSE/<paper>/`, named by the
  question code: `1A-NN` (Paper 1 MC), `1B-NN` (Paper 1 Section B), `2-x.y` (Paper 2
  elective MC), `2-Qx` (Paper 2 structured). A file may also list `"topics"` (codes from
  `server/src/data/topics.js`), applied when the question has none.

## M1 questions (Mathematics Extended Part Module 1)
M1 papers (Calculus and Statistics) are re-typed the same way as Maths Paper 1.

* Every question is written: Section A as `SQ`, Section B as `LQ`, both with `parts`.
  Files live in `server/data/pastpapers/templates/M1/DSE/<paper>/Q-NN.json` (questions
  are numbered on through Section B), with `"topics"` from the M1 codes in
  `server/src/data/topics.js` (`M1BIN` … `M1EST`).
* **Exact answers stay exact.** Where the paper wants an exact value, build it from the
  variables with LaTeX: `\ln {{a}}`, `e^{ {{k}} }`, `{{ p/q | frac }}`, `{{ n | surd }}`. Where
  it asks for a decimal ("correct to 4 decimal places", "4 significant figures"), use
  `{{ x | dp(4) }}` / `{{ x | sf(4) }}`.
* **Calculus.** Choose coefficients so the working stays the same kind of work as on the
  paper (a substitution that still cancels, a stationary point inside the interval, a
  positive area, a model whose limit still exists). Use `constraints` for that. The
  `steps` follow the marking scheme's method (logarithmic differentiation, the given
  substitution, "hence" parts that use the previous result).
* **Statistics.** Keep probabilities between 0 and 1 and parameters realistic for the
  context. Normal-distribution steps standardise and quote the table value
  (`ztable`); interval estimates use the paper's z (1.645, 1.96, 2.575) or `invnorm`.
  Conditional-probability questions give every probability as a sum or product the
  student can follow.
* Contexts (bacteria, a factory, a flat's value) keep their wording; only numbers change.
