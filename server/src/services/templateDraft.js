/**
 * @file src/services/templateDraft.js
 * @description Uses Gemini (vision) to draft a randomisable template from the scan of a
 * past-paper question. Drafts are never published automatically: an admin reviews them.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { TOPIC_GROUPS_BY_SUBJECT } from "../data/topics.js";
import { questionCode } from "../data/paperKey.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPEC = fs.readFileSync(path.join(__dirname, "../data/templateSpec.md"), "utf8");
const MODEL = process.env.GEMINI_TEMPLATE_MODEL || "gemini-3-flash-preview";

let client;
const ai = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const topicList = (subject) => TOPIC_GROUPS_BY_SUBJECT[subject || "MATH"].flatMap((g) => g.topics)
  .map((t) => `${t.code}: ${t.name}`)
  .join("\n");

function describe(q) {
  const lines = [
    q.subject === "M1"
      ? `Exam: HKDSE Mathematics Extended Part Module 1 (Calculus and Statistics) ${q.paper}, Section ${q.section}, Question ${q.qno}`
      : q.subject === "PHY"
      ? `Exam: HKDSE Physics ${q.paper}, question ${questionCode(q)} (Paper ${q.paperNo}, Section ${q.section})`
      : `Exam: ${q.exam === "DSE" ? "HKDSE" : "HKCEE"} Mathematics ${q.paper}, Paper ${q.paperNo}, Question ${q.qno}`,
    `Type: ${{ MC: "multiple choice", SQ: "short question (Section A)", LQ: "long question (Section B)" }[q.type]}`,
  ];
  if (q.answer) lines.push(`Official answer key: ${q.answer} (so "correct" must be ${q.answer.charCodeAt(0) - 65} with the original numbers)`);
  if (q.marks) lines.push(`Total marks: ${q.marks}`);
  if (q.parts?.length)
    lines.push(`Parts: ${q.parts.map((p) => `${p.label}${p.marks ? ` (${p.marks} marks)` : ""}`).join(", ")}`);
  if (q.topics?.length) lines.push(`Topic codes: ${q.topics.join(", ")}`);
  return lines.join("\n");
}

/**
 * Drafts a template for a question.
 * @param {Object} question - PastQuestion document (with `image` selected).
 * @param {string} imagePath - absolute path of the scan.
 * @param {Object} [opts]
 * @param {string} [opts.instructions] - reviewer feedback for a re-draft.
 * @param {Object} [opts.current] - the current template to improve.
 * @returns {Promise<{template: Object, topics: string[], notes: string, model: string}>}
 */
export async function draftTemplate(question, imagePath, opts = {}) {
  const mimeType = MIME[path.extname(imagePath).toLowerCase()];
  if (!mimeType) throw new Error("Unsupported image type");
  const image = fs.readFileSync(imagePath).toString("base64");

  const prompt = `You convert Hong Kong secondary-school ${{ PHY: "physics", M1: "Mathematics Module 1 (calculus and statistics)" }[question.subject] || "mathematics"} exam questions into
randomisable JSON templates for a practice website. Students get the same question with
new numbers (and a redrawn figure) every time, plus a worked solution for their numbers.

${describe(question)}

TASK
1. Read the question in the image exactly (all text, numbers, options, and any figure/table).
2. Write a template in the format below that reproduces it with "original" values and
   regenerates it with other sensible values.
3. Choose variable ranges and constraints so every version is solvable at HKDSE level
   with "nice" answers similar in style to the original (integers, simple fractions,
   or answers to the precision the paper asks for). Keep relationships the question
   depends on (e.g. a triangle must exist, a discriminant must be positive, a sector
   angle < 360, probabilities between 0 and 1).
4. MC: list choices in the paper's order; make distractors follow the same mistakes the
   original distractors encode; set "correct" to the official answer's index.
   Use order "sort" for numeric choices, "fixed" for statement-type (I/II/III) options.
5. SQ/LQ: one entry in "parts" per part as labelled on the paper, with marks, the final
   answer, and concise worked-solution steps (LaTeX) that use the variables.
6. If the question has a figure or graph, recreate it in "figure" with coordinates
   computed from the variables. If a figure cannot be expressed in the figure format,
   describe it in words in the stem and say so in "notes".
7. Text: English, LaTeX between $...$, use \\\\dfrac for fractions in display. Escape
   backslashes for JSON. Put a space between a LaTeX brace and a placeholder:
   "\\\\frac{ {{a}} }{2}", never "\\\\frac{{{a}}}{2}".
8. If part of the question cannot be randomised meaningfully, keep it fixed (no
   variable) and explain in "notes".
9. People in the question get name variables, {"name": "female"} or {"name": "male"}
   matching the pronouns used (surnames after Mr / Mrs / Ms: {"name": "surname"}), with
   the paper's name in "original"; write {{var}} wherever the name appears, including
   the steps.

Return ONLY a JSON object:
{
  "template": { ...template version 1... },
  "topics": [topic codes that apply, from the list below],
  "notes": "short notes for the human reviewer: anything uncertain, unreadable or simplified"
}

TOPIC CODES
${topicList(question.subject)}

TEMPLATE FORMAT
${SPEC}
${
  opts.current
    ? `\nCURRENT TEMPLATE (improve this one rather than starting over):\n${JSON.stringify(opts.current, null, 1)}\n`
    : ""
}${opts.instructions ? `\nREVIEWER INSTRUCTIONS (follow these):\n${opts.instructions}\n` : ""}`;

  const response = await ai().models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [{ inlineData: { mimeType, data: image } }, { text: prompt }],
      },
    ],
    config: { responseMimeType: "application/json", temperature: 0.2 },
  });

  let data;
  try {
    data = JSON.parse(response.text);
  } catch {
    throw new Error("AI returned invalid JSON");
  }
  if (!data?.template || typeof data.template !== "object")
    throw new Error("AI response has no template");
  data.template.version ??= 1;
  return {
    template: data.template,
    topics: Array.isArray(data.topics) ? data.topics : [],
    notes: typeof data.notes === "string" ? data.notes : "",
    model: MODEL,
  };
}
