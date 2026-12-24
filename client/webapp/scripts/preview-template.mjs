/**
 * Prints a template rendered with the original and with random numbers.
 *   node scripts/preview-template.mjs DSE/2025/MC-03 [seed]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { instantiate } from "../src/features/pastpaper/engine/instantiate.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../server/data/pastpapers/templates");
for (const key of process.argv.slice(2).filter((a) => a.includes("/"))) {
  const { template } = JSON.parse(fs.readFileSync(path.join(root, `${key}.json`), "utf8"));
  for (const seed of ["original", process.argv.find((a) => !a.includes("/") && !a.endsWith(".mjs") && a !== process.argv[0]) || "preview"]) {
    const q = instantiate(template, seed);
    console.log(`--- ${key} [${seed}]`);
    console.log(q.stem);
    if (q.table) console.log("  table:", JSON.stringify(q.table));
    if (q.choices) q.choices.forEach((c, i) => console.log(`  ${"ABCD"[i]}${i === q.correctIndex ? "*" : " "} ${c.text}`));
    q.parts.forEach((p) => console.log(`  (${p.label}) ${p.text}\n      => ${p.answer}`));
    if (seed !== "original") [...q.steps, ...q.parts.flatMap((p) => p.steps)].forEach((s) => console.log("    | " + s));
  }
}
