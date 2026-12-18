/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reply first screen v1 — THE FIXTURES for replyFirstScreen.measure.ts, each with its own agent (prefix `rfs1-`).
 * ⚠️ Emulator only (fsTarget refuses anything else), and SELF-CLEANING: `--clean` removes them, and every run rewrites
 *    them from scratch, so a check that saves can be re-seeded before the next size. Each e2e:emu run imports a fresh
 *    snapshot and exports nothing.
 *
 *   ask    Rhea Reid    queried 45 days ago; an open, unsent partial asked 20 days ago (30 pages, synopsis)  (a, c, d)
 *   way    Wes Way      the same shape                                                                  (e: the way out)
 *   wait   Wren Wait    queried 10 days ago, waiting on the agent, no request                          (f)
 *
 *   node tests/e2e/seedRfs1.mjs              # write them
 *   node tests/e2e/seedRfs1.mjs --clean      # remove them
 *   node tests/e2e/seedRfs1.mjs --read <id>  # print a query's steps as stored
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
const PREFIX = "rfs1-";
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
  console.log(`RFS1READ ${JSON.stringify({ q: q ? { status: q.status } : null, steps })}`);
  process.exit(0);
}
if (process.argv.includes("--clean")) { console.log(`rfs1: removed ${await wipe()}`); process.exit(0); }
await wipe();

const pg = (n) => ({ kind: "sample", unit: "pages", n });
/* the days ago of each step, read by the measurement */
export const DAYS = { q: 45, preq: 20, wait: 10 };
const ASK_STEPS = [["q", "Queried", DAYS.q, {}], ["preq", "Partial Requested", DAYS.preq, { materials: [pg(30), { kind: "synopsis" }] }]];
const ASK_FIELDS = { status: "Partial Requested", partialRequestedDate: iso(DAYS.preq), lastStatusChange: iso(DAYS.preq), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(DAYS.preq) };
const CASES = {
  ask: ["Rhea Reid", ASK_STEPS, ASK_FIELDS],
  way: ["Wes Way", ASK_STEPS, ASK_FIELDS],
  wait: ["Wren Wait", [["q", "Queried", DAYS.wait, {}]], { status: "Queried", lastStatusChange: iso(DAYS.wait), hasAgentResponded: false }],
};
/* one batch per query (the rules' 1,000-expression cap) */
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
    personalisationNotes: "RFS1 fixture", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"], ...fields });
  for (const [sk, type, ago, x] of steps) {
    const act = `${Q}-${sk}`;
    b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
      activityType: type === "Queried" ? "Query Sent" : "Status Changed",
      description: `${type} · ${name}`, date: iso(ago), details: "", resultingStatus: type, ...(x.materials ? { materials: x.materials } : {}) });
    b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, resultingStatus: type, createdAt: new Date(at(ago)), note: `${type} (seed)`, ...x });
  }
  await b.commit().catch((e) => { console.error(`rfs1: ${k} refused: ${e.code}`); throw e; });
}
console.log(`rfs1: seeded (${Object.keys(CASES).length} queries; partial asked ${day(DAYS.preq)})`);
process.exit(0);
