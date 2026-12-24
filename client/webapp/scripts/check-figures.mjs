/**
 * Renders every figure of a template folder (original + 5 random seeds) and reports labels
 * that fall outside the drawing, NaN coordinates and instantiate errors.
 *   node scripts/check-figures.mjs PHY/DSE/2012
 * Run from client/webapp with an upper-case drive letter on Windows (one React copy).
 */
import fs from "fs"; import path from "path";
import { createServer } from "vite";
const vite = await createServer({ root: process.cwd(), server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { default: Figure } = await vite.ssrLoadModule("/src/features/pastpaper/components/Figure.jsx");
const { instantiate } = await vite.ssrLoadModule("/src/features/pastpaper/engine/instantiate.js");
import React from "react"; import { renderToStaticMarkup } from "react-dom/server";
const dir = path.resolve("../../server/data/pastpapers/templates/" + process.argv[2]);
const report = [];
for (const f of fs.readdirSync(dir).sort()) {
  const { template } = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const bad = new Set();
  for (const seed of ["original", "s1", "s2", "s3", "s4", "s5"]) {
    let q; try { q = instantiate(template, seed); } catch (e) { bad.add(seed + ":ERR " + e.message); continue; }
    const figs = [q.figure, ...(q.choices || []).map((c) => c.figure), ...(q.parts || []).map((p) => p.figure)].filter(Boolean);
    for (const fig of figs) {
      const svg = renderToStaticMarkup(React.createElement(Figure, { figure: fig }));
      const [, W, H] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
      for (const m of svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)) {
        const a = m[1]; const x = +(a.match(/ x="([-\d.]+)"/) || [])[1]; const y = +(a.match(/ y="([-\d.]+)"/) || [])[1];
        const fs_ = +(a.match(/font-size="([\d.]+)"/) || [0, 12])[1]; const w = m[2].length * fs_ * 0.55;
        const anchor = (a.match(/text-anchor="(\w+)"/) || [0, "start"])[1];
        const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
        if (x0 < -2 || x0 + w > W + 2 || y - fs_ * 0.6 < -2 || y + fs_ * 0.4 > H + 2) bad.add(seed + ":'" + m[2].slice(0, 18) + "'");
      }
      if (/NaN/.test(svg)) bad.add(seed + ":NaN");
    }
  }
  if (bad.size) report.push(f + "  " + [...bad].slice(0, 6).join(" "));
}
console.log(report.join("\n") || "all labels inside"); await vite.close();
