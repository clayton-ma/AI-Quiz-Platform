/**
 * Runs the review-screen checks on every template file in
 * server/data/pastpapers/templates (same engine as the website).
 *
 *   node scripts/check-templates.mjs [filter]      e.g.  node scripts/check-templates.mjs DSE/2025
 *
 * Exits 1 if any template has errors.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { checkTemplate } from "../src/features/pastpaper/engine/instantiate.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../server/data/pastpapers");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8"));
// Templates are named after the question's scan, or <exam>/<paper>/<MC|P1>-<qno> when it has none.
const stdKey = (q) => `${q.exam}/${String(q.paper).replace(/ /g, "-")}/${q.paperNo === 2 ? "MC" : "P1"}-${String(q.qno).padStart(2, "0")}`;
const byImage = new Map([
  ...catalog.map((q) => [stdKey(q), q]),
  ...catalog.filter((q) => q.image).map((q) => [q.image.replace(/\.\w+$/, ""), q]),
]);
const filter = process.argv[2] || "";

const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name.endsWith(".json")) files.push(p);
  }
})(path.join(root, "templates"));

let bad = 0;
let warned = 0;
let checked = 0;
for (const file of files.sort()) {
  const key = path.relative(path.join(root, "templates"), file).replace(/\\/g, "/").replace(/\.json$/, "");
  if (filter && !key.includes(filter)) continue;
  checked++;
  const q = byImage.get(key);
  let report;
  try {
    const { template } = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!q) throw new Error("no catalog question for this file name");
    report = checkTemplate(template, q, 60);
  } catch (e) {
    report = { ok: false, messages: [{ level: "error", text: e.message }] };
  }
  const issues = report.messages.filter((m) => m.level !== "ok");
  if (!report.ok) bad++;
  else if (issues.length) warned++;
  if (issues.length) console.log(`${report.ok ? "WARN" : "FAIL"} ${key}\n  ${issues.map((m) => m.text).join("\n  ")}`);
}
console.log(`\n${checked} templates: ${checked - bad} pass (${warned} with warnings), ${bad} fail`);
process.exit(bad ? 1 : 0);
