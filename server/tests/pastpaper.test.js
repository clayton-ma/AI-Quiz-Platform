/**
 * Integration tests for /api/pastpaper against an in-memory MongoDB.
 *   npm run test:pastpapers
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod, request, app, mongoose, PastQuestion, User, jwt, storage;
let adminToken, userToken, ids;

before(async () => {
  mongod = await MongoMemoryServer.create();
  storage = fs.mkdtempSync(path.join(os.tmpdir(), "pp-"));
  process.env.MONGODB_URI = mongod.getUri();
  process.env.JWT_SECRET = "test-secret";
  process.env.PORT = "0";
  process.env.PASTPAPER_STORAGE = storage;

  ({ default: request } = await import("supertest"));
  ({ default: app } = await import("../server.js"));
  ({ default: mongoose } = await import("mongoose"));
  ({ default: PastQuestion } = await import("../src/models/pastQuestion.js"));
  ({ default: User } = await import("../src/models/user.js"));
  ({ default: jwt } = await import("jsonwebtoken"));
  await mongoose.connection.asPromise();

  const admin = await User.create({ email: "a@x.test", password: "pw123456", firstname: "A", lastname: "A", status: "active", role: "admin" });
  const user = await User.create({ email: "u@x.test", password: "pw123456", firstname: "U", lastname: "U", status: "active" });
  adminToken = jwt.sign({ user_id: admin._id }, "test-secret");
  userToken = jwt.sign({ user_id: user._id }, "test-secret");

  fs.mkdirSync(path.join(storage, "DSE/2025"), { recursive: true });
  fs.writeFileSync(path.join(storage, "DSE/2025/MC-12.png"), Buffer.from([137, 80, 78, 71]));
  const docs = await PastQuestion.insertMany([
    { exam: "DSE", paper: "2025", year: 2025, paperNo: 2, qno: 12, type: "MC", topics: ["VAR"], answer: "C", sortKey: 20252, image: "DSE/2025/MC-12.png",
      template: { version: 1, vars: { a: { int: [1, 3] } }, stem: "x" }, templateStatus: "approved" },
    { exam: "DSE", paper: "2025", year: 2025, paperNo: 1, qno: 5, type: "SQ", topics: ["ALG"], sortKey: 20252, image: "DSE/2025/P1-05.png",
      template: { version: 1, stem: "secret draft" }, templateStatus: "draft" },
    { exam: "CE", paper: "1990", year: 1990, paperNo: 2, qno: 1, type: "MC", answer: "A", sortKey: 19902 },
  ]);
  ids = docs.map((d) => d._id.toString());
  // Physics: Paper 1 Sections A and B both start at Q1; Paper 2 MC numbers are 1.1 … 4.8
  const phy = await PastQuestion.insertMany([
    { subject: "PHY", exam: "DSE", paper: "2012", year: 2012, paperNo: 1, section: "A", qno: 1, type: "MC", answer: "C", topics: ["HG1"], sortKey: 20122,
      template: { version: 1, stem: "heat" }, templateStatus: "approved" },
    { subject: "PHY", exam: "DSE", paper: "2012", year: 2012, paperNo: 1, section: "B", qno: 1, type: "LQ", topics: ["HG3"], sortKey: 20122 },
    { subject: "PHY", exam: "DSE", paper: "2012", year: 2012, paperNo: 2, section: "A", qno: 1.3, type: "MC", answer: "A", topics: ["AST"], sortKey: 20122 },
  ]);
  ids.push(...phy.map((d) => d._id.toString()));
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
  fs.rmSync(storage, { recursive: true, force: true });
  setTimeout(() => process.exit(0), 50); // server.js keeps a listener open
});

test("public list shows metadata but never scans or draft templates", async () => {
  const res = await request(app).get("/api/pastpaper/questions?exam=DSE");
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 2);
  for (const q of res.body.data) {
    assert.equal(q.image, undefined);
    assert.equal(q.hasImage, undefined);
  }
  const draft = await request(app).get(`/api/pastpaper/questions/${ids[1]}`);
  assert.equal(draft.body.data.template, null);
  assert.equal(draft.body.data.ready, false);
  const approved = await request(app).get(`/api/pastpaper/questions/${ids[0]}`);
  assert.equal(approved.body.data.ready, true);
  assert.equal(approved.body.data.template.stem, "x");
});

test("filters by topic, type and year", async () => {
  const byTopic = await request(app).get("/api/pastpaper/questions?topic=VAR");
  assert.deepEqual(byTopic.body.data.map((q) => q.qno), [12]);
  const byType = await request(app).get("/api/pastpaper/questions?type=SQ,LQ");
  assert.deepEqual(byType.body.data.map((q) => q.type), ["SQ"]);
  const byYear = await request(app).get("/api/pastpaper/questions?yearTo=2000");
  assert.deepEqual(byYear.body.data.map((q) => q.exam), ["CE"]);
});

test("meta counts total and ready questions", async () => {
  const res = await request(app).get("/api/pastpaper/meta");
  const p2025 = res.body.data.papers.find((p) => p.paper === "2025");
  assert.equal(p2025.total, 2);
  assert.equal(p2025.ready, 1);
  const VAR = res.body.data.topicGroups.flatMap((g) => g.topics).find((t) => t.code === "VAR");
  assert.deepEqual([VAR.total, VAR.ready], [1, 1]);
});

test("practice returns only approved templates (drafts only for admins)", async () => {
  const pub = await request(app).get("/api/pastpaper/practice?count=10&drafts=1");
  assert.deepEqual(pub.body.data.map((q) => q.qno), [12]);
  assert.equal(pub.body.data[0].image, undefined);
  const adm = await request(app).get("/api/pastpaper/practice?count=10&drafts=1").set("Authorization", `Bearer ${adminToken}`);
  assert.equal(adm.body.data.length, 2);
});

test("scans and edits are admin-only", async () => {
  assert.equal((await request(app).get(`/api/pastpaper/questions/${ids[0]}/image`)).status, 401);
  assert.equal(
    (await request(app).get(`/api/pastpaper/questions/${ids[0]}/image`).set("Authorization", `Bearer ${userToken}`)).status,
    403,
  );
  const img = await request(app).get(`/api/pastpaper/questions/${ids[0]}/image`).set("Authorization", `Bearer ${adminToken}`);
  assert.equal(img.status, 200);
  assert.equal(
    (await request(app).put(`/api/pastpaper/questions/${ids[1]}`).set("Authorization", `Bearer ${userToken}`).send({ templateStatus: "approved" })).status,
    403,
  );
});

test("admin can approve, retag, and upload a scan", async () => {
  const auth = { Authorization: `Bearer ${adminToken}` };
  const bad = await request(app).put(`/api/pastpaper/questions/${ids[1]}`).set(auth).send({ topics: ["NOPE"] });
  assert.equal(bad.status, 400);
  const ok = await request(app).put(`/api/pastpaper/questions/${ids[1]}`).set(auth).send({ templateStatus: "approved", topics: ["ALG", "POL"] });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.templateStatus, "approved");
  assert.deepEqual(ok.body.data.topics, ["ALG", "POL"]);

  const none = await request(app).put(`/api/pastpaper/questions/${ids[2]}`).set(auth).send({ templateStatus: "approved" });
  assert.equal(none.status, 400, "cannot approve without a template");

  const up = await request(app)
    .put(`/api/pastpaper/questions/${ids[2]}/image`)
    .set({ ...auth, "Content-Type": "image/png" })
    .send(Buffer.from([137, 80, 78, 71, 1, 2, 3]));
  assert.equal(up.status, 200);
  assert.ok(fs.existsSync(path.join(storage, "CE/1990/MC-01.png")));
  const list = await request(app).get("/api/pastpaper/questions?exam=CE").set(auth);
  assert.equal(list.body.data[0].hasImage, true);
});

test("subjects are kept apart; Maths is the default", async () => {
  const phy = await request(app).get("/api/pastpaper/questions?subject=PHY");
  assert.deepEqual(phy.body.data.map((q) => [q.paperNo, q.section, q.qno]), [[1, "A", 1], [1, "B", 1], [2, "A", 1.3]]);
  const math = await request(app).get("/api/pastpaper/questions");
  assert.ok(math.body.data.every((q) => q.subject === "MATH"));
  // a question stored before subjects existed counts as Maths
  await PastQuestion.collection.insertOne({ exam: "CE", paper: "1991", year: 1991, paperNo: 2, qno: 1, type: "MC", templateStatus: "none", topics: [] });
  const ce = await request(app).get("/api/pastpaper/questions?exam=CE");
  assert.deepEqual(ce.body.data.map((q) => q.paper).sort(), ["1990", "1991"]);

  const meta = await request(app).get("/api/pastpaper/meta?subject=PHY");
  assert.equal(meta.body.data.subject, "PHY");
  assert.deepEqual(meta.body.data.papers.map((p) => [p.paper, p.total, p.ready]), [["2012", 3, 1]]);
  const codes = meta.body.data.topicGroups.flatMap((g) => g.topics.map((t) => t.code));
  assert.ok(codes.includes("FM5") && !codes.includes("VAR"));
  const practice = await request(app).get("/api/pastpaper/practice?subject=PHY");
  assert.deepEqual(practice.body.data.map((q) => q.template.stem), ["heat"]);
});

test("physics topics are validated per subject and scans use the physics names", async () => {
  const auth = { Authorization: `Bearer ${adminToken}` };
  const wrong = await request(app).put(`/api/pastpaper/questions/${ids[4]}`).set(auth).send({ topics: ["ALG"] });
  assert.equal(wrong.status, 400, "a Maths topic on a Physics question");
  const ok = await request(app).put(`/api/pastpaper/questions/${ids[4]}`).set(auth).send({ topics: ["HG3", "HG1"] });
  assert.equal(ok.status, 200);
  for (const [i, file] of [[4, "PHY/DSE/2012/1B-01.png"], [5, "PHY/DSE/2012/2-1.3.png"]]) {
    const up = await request(app).put(`/api/pastpaper/questions/${ids[i]}/image`)
      .set({ ...auth, "Content-Type": "image/png" }).send(Buffer.from([137, 80, 78, 71, 9]));
    assert.equal(up.status, 200);
    assert.ok(fs.existsSync(path.join(storage, file)), file);
  }
});

test("M1 questions: own subject, topics and scan names", async () => {
  const auth = { Authorization: `Bearer ${adminToken}` };
  const [sa, lq] = await PastQuestion.insertMany([
    { subject: "M1", exam: "DSE", paper: "2012 SP", year: 2012, variant: "SP", paperNo: 1, section: "A", qno: 3, type: "SQ",
      topics: ["M1EST"], sortKey: 20120, template: { version: 1, stem: "estimate" }, templateStatus: "approved" },
    { subject: "M1", exam: "DSE", paper: "2012 SP", year: 2012, variant: "SP", paperNo: 1, section: "B", qno: 11, type: "LQ", topics: [], sortKey: 20120 },
  ]);
  const list = await request(app).get("/api/pastpaper/questions?subject=M1");
  assert.deepEqual(list.body.data.map((q) => [q.section, q.qno]), [["A", 3], ["B", 11]]);
  const meta = await request(app).get("/api/pastpaper/meta?subject=M1");
  const codes = meta.body.data.topicGroups.flatMap((g) => g.topics.map((t) => t.code));
  assert.ok(codes.includes("M1NOR") && !codes.includes("FM5") && !codes.includes("STA"));
  assert.deepEqual(meta.body.data.papers.map((p) => [p.paper, p.total, p.ready]), [["2012 SP", 2, 1]]);
  const practice = await request(app).get("/api/pastpaper/practice?subject=M1");
  assert.deepEqual(practice.body.data.map((q) => q.template.stem), ["estimate"]);
  const wrong = await request(app).put(`/api/pastpaper/questions/${lq._id}`).set(auth).send({ topics: ["STA"] });
  assert.equal(wrong.status, 400, "a Maths topic on an M1 question");
  const up = await request(app).put(`/api/pastpaper/questions/${sa._id}/image`)
    .set({ ...auth, "Content-Type": "image/png" }).send(Buffer.from([137, 80, 78, 71, 9]));
  assert.equal(up.status, 200);
  assert.ok(fs.existsSync(path.join(storage, "M1/DSE/2012-SP/Q-03.png")));
});

test("invalid ids return 404", async () => {
  assert.equal((await request(app).get("/api/pastpaper/questions/not-an-id")).status, 404);
});
