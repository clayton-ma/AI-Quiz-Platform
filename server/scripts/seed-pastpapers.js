/**
 * Loads data/pastpapers/catalog.json (Maths, built by scripts/build_catalog.py) and
 * data/pastpapers/catalog-phy.json (Physics, built by scripts/build_catalog_phy.py) and
 * data/pastpapers/catalog-m1.json (M1, built by scripts/build_catalog_m1.py) into MongoDB.
 *
 *   node scripts/seed-pastpapers.js [--overwrite-topics] [--approve] [--force-templates] [--dry-run]
 *
 * Upserts by (subject, exam, paper, paperNo, [section,] qno). Topics are only written for new
 * questions unless --overwrite-topics is given (admins may have edited them).
 *
 * Templates: every data/pastpapers/templates/<key>.json ({ template, topics? }; key from
 * src/data/paperKey.js) is loaded into questions that do not have a template yet, as
 * "draft" (or "approved" with --approve). Templates already in the database (possibly
 * edited on the review screen) are kept unless --force-templates is given. A file's `topics`
 * are applied to questions that have none (or always, with --overwrite-topics).
 * Run `node scripts/check-templates.mjs` in client/webapp first.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import PastQuestion from "../src/models/pastQuestion.js";
import { paperKey, identity } from "../src/data/paperKey.js";
import { TOPIC_CODES_BY_SUBJECT } from "../src/data/topics.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));
const DATA = path.join(__dirname, "../data/pastpapers");
const catalog = ["catalog.json", "catalog-phy.json", "catalog-m1.json"]
  .filter((f) => fs.existsSync(path.join(DATA, f)))
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")))
  .map((q) => ({ subject: "MATH", ...q }));

const META = ["subject", "year", "variant", "type", "section", "sortKey", "oldTopic", "marks", "parts", "answer", "accuracy", "difficulty"];

const ops = catalog.map((q) => {
  const set = Object.fromEntries(META.filter((k) => q[k] !== undefined).map((k) => [k, q[k]]));
  if (q.image) set.image = q.image;
  const onInsert = { templateStatus: "none" };
  if (args.has("--overwrite-topics")) set.topics = q.topics;
  else onInsert.topics = q.topics;
  return {
    updateOne: {
      filter: identity(q),
      update: { $set: set, $setOnInsert: onInsert },
      upsert: true,
    },
  };
});

if (args.has("--dry-run")) {
  console.log(`${ops.length} questions would be upserted`);
  process.exit(0);
}

await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/a02");
// Questions loaded before subjects existed are Maths (needed before the new unique index).
const migrated = await PastQuestion.updateMany(
  { subject: { $exists: false } }, { $set: { subject: "MATH" } }, { timestamps: false },
);
if (migrated.modifiedCount) console.log(`marked ${migrated.modifiedCount} existing question(s) as Maths`);
await PastQuestion.syncIndexes();
const res = await PastQuestion.bulkWrite(ops, { ordered: false, timestamps: false });
console.log(`inserted ${res.upsertedCount}, updated ${res.modifiedCount}, unchanged ${ops.length - res.upsertedCount - res.modifiedCount}`);

// Drop references to scans that no longer exist on disk (e.g. a source file was found to be misnamed
// and the catalog was rebuilt). Uploaded scans live in the same folder, so they are kept.
const STORAGE = path.join(__dirname, "../storage/pastpapers");
const withImage = await PastQuestion.find({ image: { $exists: true, $ne: null } }).select("+image").lean();
const stale = withImage.filter((q) => !fs.existsSync(path.join(STORAGE, q.image))).map((q) => q._id);
if (stale.length) {
  await PastQuestion.updateMany({ _id: { $in: stale } }, { $unset: { image: 1 } }, { timestamps: false });
  console.log(`removed ${stale.length} reference(s) to missing scans`);
}

// ---------------- templates ----------------
const TEMPLATE_DIR = path.join(__dirname, "../data/pastpapers/templates");
// Templates are named after the question's scan, or its paperKey when it has none.
const byImage = new Map([
  ...catalog.map((q) => [paperKey(q), q]),
  ...catalog.filter((q) => q.image).map((q) => [q.image.replace(/\.\w+$/, ""), q]),
]);
const files = [];
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name.endsWith(".json")) files.push(p);
  }
})(TEMPLATE_DIR);

const status = args.has("--approve") ? "approved" : "draft";
let loaded = 0;
let kept = 0;
for (const file of files) {
  const key = path.relative(TEMPLATE_DIR, file).replace(/\\/g, "/").replace(/\.json$/, "");
  const q = byImage.get(key);
  if (!q) {
    console.warn(`skip ${key}: no matching question`);
    continue;
  }
  const { template, topics } = JSON.parse(fs.readFileSync(file, "utf8"));
  if (Array.isArray(topics) && topics.length) {
    const bad = topics.filter((t) => !TOPIC_CODES_BY_SUBJECT[q.subject].includes(t));
    if (bad.length) console.warn(`${key}: unknown topic code(s) ${bad.join(", ")}`);
    else
      await PastQuestion.updateOne(
        { ...identity(q), ...(!args.has("--overwrite-topics") && { topics: { $size: 0 } }) },
        { $set: { topics } },
      );
  }
  const filter = identity(q);
  if (!args.has("--force-templates")) filter.templateStatus = "none";
  const r = await PastQuestion.updateOne(filter, {
    $set: { template, templateStatus: status, templateSource: "claude" },
  });
  if (r.modifiedCount) loaded++;
  else kept++;
}
if (files.length)
  console.log(`templates: ${loaded} loaded as ${status}, ${kept} kept (already had a template)`);
await mongoose.disconnect();
