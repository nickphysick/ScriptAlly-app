/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Thread edit v1 — THE FIXTURES for threadEdit.measure.ts, each with its own agent (prefix `te1-`).
 * ⚠️ Emulator only (fsTarget refuses anything else), and SELF-CLEANING: `--clean` removes them, and every run rewrites
 *    them from scratch, so a check that saves can be re-seeded before the next size. Each e2e:emu run imports a fresh
 *    snapshot and exports nothing.
 *
 *   hist   Hana Hist    queried 90 days ago; a partial asked 60 (replaced by the full asked 40); a chase 37; a pass 33
 *                       (feedback, "Pacing", open to more): the replaced flag, a chase note, a pass, stamps at 30 and 20
 *                       days, none at 3 and 4
 *   open   Oona Open    queried 40; an open partial asked 10 (30 pages, synopsis); a chase 5     (read-only checks)
 *   samp   Sasha Samp   the open shape                                                          (f: add a sample)
 *   pen    Pip Pen      the open shape                                                          (g: by the pencil)
 *   jour   Jo Journey   the open shape                                                          (g: by the journey)
 *   date   Dot Date     the open shape                                                          (h: the date)
 *   del    Del Delete   the open shape                                                          (i: delete a step)
 *   chase  Cara Chase   the open shape                                                          (j: the chase's date)
 *
 *   node tests/e2e/seedTe1.mjs              # write them
 *   node tests/e2e/seedTe1.mjs --clean      # remove them
 *   node tests/e2e/seedTe1.mjs --read <id>  # print a query's steps as stored
 */
import { targetEnv, TARGET_PROJECT } from "./fsTarget.mjs";
import { readFileSync, existsSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, getDocs, deleteDoc, collection, writeBatch } from "firebase/firestore";

const env = (f) => Object.fromEntries(readFileSync(f, "utf8").split("\n").map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const dev = targetEnv();
const local = existsSync(".env.local") ? env(".env.local") : {};
if (dev.VITE_FIREBASE_PROJECT_ID !== TARGET_PROJECT || !/^demo-/.test(TARGET_PROJECT)) throw new Error("emulator only");
const EMAIL = process.env.SA_E2E_EMAIL ?? "harness@scriptally.test";
const PASSWORD = process.env.SA_E2E_PASSWORD ?? local.SA_E2E_PASSWORD;
if (!PASSWORD) throw new Error("No SA_E2E_PASSWORD in .env.local");

const app = initializeApp({ apiKey: dev.VITE_FIREBASE_API_KEY, authDomain: dev.VITE_FIREBASE_AUTH_DOMAIN, projectId: dev.VITE_FIREBASE_PROJECT_ID, appId: dev.VITE_FIREBASE_APP_ID });
const db = getFirestore(app);
const { user } = await signInWithEmailAndPassword(getAuth(app), EMAIL, PASSWORD);
const uid = user.uid;
const PREFIX = "te1-";
const NOW = Date.now();
/* at local noon (plus h hours), so a day is never split by the clock */
const at = (ago, h = 0) => { const d = new Date(NOW); d.setDate(d.getDate() - ago); d.setHours(12 + h, 0, 0, 0); return d.getTime(); };
const iso = (ago, h = 0) => new Date(at(ago, h)).toISOString();
const day = (ago) => { const d = new Date(at(ago)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

async function wipe() {
  let gone = 0;
  for (const d of (await getDocs(collection(db, "users", uid, "queries"))).docs) {
    if (!d.id.startsWith(PREFIX)) continue;
    for (const a of (await getDocs(collection(db, "users", uid, "queries", d.id, "activity"))).docs) { await deleteDoc(a.ref); gone++; }
  }
  for (const coll of ["queries", "agents", "taskFlags", "activities", "tasks"]) {
    for (const d of (await getDocs(collection(db, "users", uid, coll))).docs) {
      const x = d.data();
      if (d.id.startsWith(PREFIX) || String(x.queryId ?? "").startsWith(PREFIX) || String(x.agentId ?? "").startsWith(PREFIX)) { await deleteDoc(d.ref); gone++; }
    }
  }
  return gone;
}
/* `--read <id>`: the query and its steps as stored (the spec reads every save back from the store) */
if (process.argv.includes("--read")) {
  const Q = process.argv[process.argv.indexOf("--read") + 1];
  const steps = (await getDocs(collection(db, "users", uid, "queries", Q, "activity"))).docs.map((d) => {
    const x = d.data();
    return { id: d.id, ...x, createdAt: typeof x.createdAt?.toMillis === "function" ? new Date(x.createdAt.toMillis()).toISOString() : x.createdAt };
  });
  const q = (await getDocs(collection(db, "users", uid, "queries"))).docs.find((d) => d.id === Q)?.data() ?? null;
  console.log(`TE1READ ${JSON.stringify({ q: q ? { status: q.status } : null, steps })}`);
  process.exit(0);
}
if (process.argv.includes("--clean")) { console.log(`te1: removed ${await wipe()}`); process.exit(0); }
await wipe();

const pg = (n) => ({ kind: "sample", unit: "pages", n });
/* the days ago of each step, read by the measurement */
export const DAYS = { hist: { q: 90, preq: 60, freq: 40, chase: 37, pass: 33 }, open: { q: 40, preq: 10, chase: 5 } };
const H = DAYS.hist, O = DAYS.open;
/* [step key, stored type, days ago, extra fields]; "chase" is the agent-reply entry (lib/agentReply), never a stage */
const OPEN_STEPS = [["q", "Queried", O.q, {}], ["preq", "Partial Requested", O.preq, { materials: [pg(30), { kind: "synopsis" }] }],
  ["chase", "chase", O.chase, { words: "Just checking you saw my note about the pages?" }]];
const OPEN_FIELDS = { status: "Partial Requested", partialRequestedDate: iso(O.preq), lastStatusChange: iso(O.preq), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(O.preq) };
const CASES = {
  hist: ["Hana Hist", [["q", "Queried", H.q, {}], ["preq", "Partial Requested", H.preq, { materials: [pg(30), { kind: "synopsis" }] }],
    ["freq", "Full Requested", H.freq, { materials: [{ kind: "full" }] }], ["chase", "chase", H.chase, { words: "Just checking the full is on its way." }],
    ["pass", "Rejected", H.pass, { feedbackType: "detailed", passPoints: ["Pacing"], openToMore: true, replyNote: "I admired the premise but the pacing did not quite land for me." }]],
    { status: "Rejected", partialRequestedDate: iso(H.preq), fullRequestedDate: iso(H.freq), lastStatusChange: iso(H.pass), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(H.preq) }],
  open: ["Oona Open", OPEN_STEPS, OPEN_FIELDS],
  samp: ["Sasha Samp", OPEN_STEPS, OPEN_FIELDS],
  pen: ["Pip Pen", OPEN_STEPS, OPEN_FIELDS],
  jour: ["Jo Journey", OPEN_STEPS, OPEN_FIELDS],
  date: ["Dot Date", OPEN_STEPS, OPEN_FIELDS],
  del: ["Del Delete", OPEN_STEPS, OPEN_FIELDS],
  chase: ["Cara Chase", OPEN_STEPS, OPEN_FIELDS],
};
/* one batch per query: the rules evaluate a whole batch together, and eight queries at once pass their 1,000-expression cap */
for (const [k, [name, steps, fields]] of Object.entries(CASES)) {
  const b = writeBatch(db);
  const Q = `${PREFIX}${k}`, Ag = `${PREFIX}ag-${k}`;
  b.set(doc(db, "users", uid, "agents", Ag), {
    id: Ag, userId: uid, name, agency: "", email: `${Ag}@example.test`, website: "", genres: [], notes: "", agentNotes: "", mswlNotes: "",
    twitter: "", bluesky: "", instagram: "", socials: [], city: "London", country: "GB", submissionStatus: "Open", submissionMethod: "Email", responseTimeWeeks: 6,
    noResponseMeansNo: false, starRating: 3, setAside: false, importedNeedsReview: false, dateAdded: iso(300), lastCheckedDate: iso(5),
    materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
  });
  b.set(doc(db, "users", uid, "queries", Q), { id: Q, userId: uid, agentId: Ag, manuscriptId: "seed-ms-1", dateSent: iso(steps[0][2]), sendMethod: "Email",
    personalisationNotes: "TE1 fixture", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"], ...fields });
  for (const [sk, type, ago, x] of steps) {
    const act = `${Q}-${sk}`;
    if (type === "chase") {
      /* the agent-reply entry as buildAgentReplyWrites writes it: kind chaser, no date, no resultingStatus */
      b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
        activityType: "Agent Reply", description: `${name.split(" ")[0]} chased for your partial`, date: iso(ago), details: x.words, replyKind: "chaser" });
      b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type: "Agent reply", createdAt: iso(ago), note: "", queryId: Q, agentName: name,
        replyKind: "chaser", replyNote: x.words });
      continue;
    }
    b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
      activityType: type === "Queried" ? "Query Sent" : /Sent$/.test(type) ? "Materials Sent" : "Status Changed",
      description: `${type} · ${name}`, date: iso(ago), details: "", resultingStatus: type, ...(x.materials ? { materials: x.materials } : {}) });
    b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, resultingStatus: type, createdAt: new Date(at(ago)), note: `${type} (seed)`, ...x });
  }
  await b.commit().catch((e) => { console.error(`te1: ${k} refused: ${e.code}`); throw e; });
}
console.log(`te1: seeded (${Object.keys(CASES).length} queries; open chase on ${day(O.chase)})`);
process.exit(0);
