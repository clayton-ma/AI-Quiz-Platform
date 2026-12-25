/**
 * Runs the review-screen checks on every template file in
 * server/data/pastpapers/templates (same engine as the website).
 *
 *   node scripts/check-templates.mjs [filter]      e.g.  DSE/2025   or   PHY/DSE/2012
 *
 * Exits 1 if any template has errors.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { checkTemplate } from "../src/features/pastpaper/engine/instantiate.js";
import { paperKey } from "../../../server/src/data/paperKey.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../server/data/pastpapers");
const catalog = ["catalog.json", "catalog-phy.json", "catalog-m1.json"]
  .filter((f) => fs.existsSync(path.join(root, f)))
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8")))
  .map((q) => ({ subject: "MATH", ...q }));
// Templates are named after the question's scan, or its paperKey when it has none.
const byImage = new Map([
  ...catalog.map((q) => [paperKey(q), q]),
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
  if (filter && !key.startsWith(filter)) continue;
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
