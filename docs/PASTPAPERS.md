# HKDSE / HKCEE Maths, HKDSE Physics and HKDSE M1 past-paper bank

Public practice of every HKDSE (2012 SP – 2025) and HKCEE (1990 – 2011) Mathematics
question, by **topic** or by **year**, as **MC**, **short (SQ)** or **long (LQ)** questions,
of HKDSE Physics questions (see [Physics](#physics) below) and of HKDSE M1 questions
(see [M1](#m1-mathematics-extended-part-module-1)).
Each practice question is a re-typed *template*: its numbers and figure change on every
attempt, and the worked solution is generated for the student's numbers.

* `/pastpaper` — browse by topic / year, start practice (no login needed); `?subject=PHY` for Physics,
  `?subject=M1` for M1
* `/pastpaper/practice?topic=VAR&type=MC` — random practice set
* `/pastpaper/q/<id>?seed=abc` — one question; the seed reproduces the same numbers
  (share it with a class); `seed=original` shows the real paper's numbers
* `/pastpaper/review/<id>` — admin review screen

## Copyright

The original scans are HKEAA copyright. They are **never committed** (`server/storage/` is
git-ignored) and the API only serves them to admins (`GET /questions/:id/image`). The public
only sees question metadata (paper, number, topics, HKEAA accuracy) and approved re-typed
templates.

## Setup

```bash
# 1. Build the catalog and copy the scans (re-run whenever the topic map changes)
python -I server/scripts/build_catalog.py --source "<path to>/Teaching Resources/Mathematics/MATH"
#    -> server/data/pastpapers/catalog.json   (metadata, committed)
#    -> server/storage/pastpapers/...          (scans, NOT committed; copy to the server separately)

# 2. Load it into MongoDB (safe to re-run; never touches templates)
cd server && npm run seed:pastpapers          # add --overwrite-topics to re-apply spreadsheet topics

# 3. Make yourself an admin (register in the web app first)
npm run make-admin -- you@example.com
```

Environment (server `.env`): `GEMINI_API_KEY` (already used), optional
`GEMINI_TEMPLATE_MODEL` (default `gemini-3-flash-preview`; a Pro model drafts harder
questions better), optional `PASTPAPER_STORAGE` (scan folder; default `server/storage/pastpapers`).

Data sources: `HKDSE Maths Topic Map 2012-2025.xlsx` (topics, MC keys, accuracy, LQ parts)
and `MATHS pastpaper MC solution.xlsx` (HKCEE MC keys). Currently 2,211 questions,
971 with scans. Missing scans: 2024 MC (all 45), 2021 MC Q1–4 & Q19, 2025 P1 Q7–9 & Q16, and
all HKCEE questions (only whole-paper PDFs exist) — upload crops on the review screen.

## Review workflow (admin)

1. On `/pastpaper`, filter (e.g. topic, *Template status: No template*) and click a question.
   Prev / Next walk through that filtered list.
2. **Draft from scan** — Gemini reads the scan and writes a template (~1–3 min).
3. Check the automatic report: original numbers reproduce the paper, the original MC answer
   matches the official key, 40 random versions render, enough variety.
4. Press **New numbers** a few times in the preview; compare **Original** with the scan.
5. Fix the JSON directly, or type instructions and press **Improve current**.
6. **Approve** (only possible when the report has no errors) — it is live immediately.
   **Unpublish** takes it down again.

Template format: [`server/src/data/templateSpec.md`](../server/src/data/templateSpec.md)
(the same file is the AI's instructions, so improving it improves the drafts).

## Physics

Questions carry `subject: "PHY"` (Maths questions are `"MATH"`; questions stored before
subjects existed count as Maths, and the seed script marks them). Physics papers:

| part | stored as | code (scan / template name) |
|---|---|---|
| Paper 1 Section A, multiple choice | `paperNo 1, section "A", type MC` | `1A-NN` |
| Paper 1 Section B, structured | `paperNo 1, section "B", type LQ` | `1B-NN` |
| Paper 2 elective MC (A Astronomy, B Atomic World, C Energy, D Medical) | `paperNo 2, section A–D, qno 1.1 … 4.8, type MC` | `2-x.y` |
| Paper 2 elective structured question | `paperNo 2, section A–D, qno 1–4, type SQ` | `2-Qx` |

```bash
# Build catalog-phy.json and crop one image per question from the Physics panel's folder
python server/scripts/build_catalog_phy.py --source "<path to>/Physics Panel/4 Past Papers/Public Exam Past Paper/HKDSE Past Paper" [--papers 2012,2013]
#    -> server/data/pastpapers/catalog-phy.json   (metadata, committed)
#    -> server/storage/pastpapers/PHY/...          (question crops, NOT committed)
cd server && npm run seed:pastpapers          # loads catalog.json and catalog-phy.json
```

The builder reads the PDF text layer, OCRs scanned papers with Tesseract, and converts Word
papers to PDF with Microsoft Word. MC keys are typed from the marking schemes into
`server/data/pastpapers/phy-keys.json`. Physics topics are the curriculum's compulsory parts
and electives (`server/src/data/topics.js`); Paper 2 questions are tagged with their elective
automatically, others when their template is written. Source gaps: 2017 (marking schemes only),
2025 (no papers), and no HKCEE Physics.

## M1 (Mathematics Extended Part Module 1)

Questions carry `subject: "M1"`: one paper per year (2012 SP, 2012 PP, 2012 – 2026), numbered
on from Section A (type `SQ`) into Section B (type `LQ`); codes `Q-NN`, templates in
`templates/M1/DSE/<paper>/Q-NN.json`. Topics are the curriculum's eleven learning units
(`M1BIN` … `M1EST`).

```bash
# Build catalog-m1.json and copy the question crops from the M1 folder
python server/scripts/build_catalog_m1.py --source "<path to>/Teaching Resources/Mathematics/M1 pp"
#    -> server/data/pastpapers/catalog-m1.json   (metadata, committed)
#    -> server/storage/pastpapers/M1/...          (question crops, NOT committed)
cd server && npm run seed:pastpapers          # loads all three catalogs
```

Section, marks and topic come from the by-topic Word files (`DSE M1 by Topic (SP-2026) Word`),
which list every question once under its (latest) topic; binomial-expansion questions are also
tagged `M1BIN` from the note in Topic 1. Browse with `/pastpaper?subject=M1`.

## Tests

```bash
cd server && npm run test:pastpapers        # API (in-memory MongoDB)
cd client/webapp && npm run test:engine     # template engine
```
