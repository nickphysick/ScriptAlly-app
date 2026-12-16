/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card replies v1 — THE FIXTURES for cardReplies.measure.ts, each with its own agent (prefix `crv1-`).
 * ⚠️ Emulator only (fsTarget refuses anything else), and SELF-CLEANING: `--clean` removes them. Each e2e:emu run imports a
 *    fresh snapshot and exports nothing.
 *
 *   door    Dana Door   an open partial, nothing sent, no send-by date   (the door line; the first screen; a chase)
 *   samp    Sam Sample  an open partial, nothing sent                    (Changed what they want: a sample needs an amount)
 *   full    Fen Full    an open full, nothing sent                       (the first screen has no "full instead")
 *   sent    Pia Pass    the partial sent, waiting on the agent           (no door line; Record a response)
 *   pass    Pat Pass    the same shape, kept for the pass                (Passed asks how; the bubble)
 *   quiet   Quinn Quiet queried 120 days ago, reply time 6 weeks         (the To-do desk's "They did reply" door)
 *
 *   node tests/e2e/seedCrv1.mjs              # write them
 *   node tests/e2e/seedCrv1.mjs --clean      # remove them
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
const PREFIX = "crv1-";
const NOW = Date.now();
/* at local noon (plus h hours), so a day is never split by the clock */
const at = (ago, h = 0) => { const d = new Date(NOW); d.setDate(d.getDate() - ago); d.setHours(12 + h, 0, 0, 0); return d.getTime(); };
const iso = (ago, h = 0) => new Date(at(ago, h)).toISOString();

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
if (process.argv.includes("--clean")) { console.log(`crv1: removed ${await wipe()}`); process.exit(0); }
await wipe();

const pg = (n) => ({ kind: "sample", unit: "pages", n });
export const DAYS = { door: { q: 40, ask: 10 }, samp: { q: 45, ask: 12 }, full: { q: 50, ask: 8 }, sent: { q: 60, ask: 30, sent: 20 }, quiet: { q: 120 } };
const D = DAYS;
const CASES = {
  door: ["Dana Door", [["q", "Queried", D.door.q, 0, {}], ["ask", "Partial Requested", D.door.ask, 0, { materials: [pg(50), { kind: "synopsis" }] }]],
    { status: "Partial Requested", partialRequestedDate: iso(D.door.ask), lastStatusChange: iso(D.door.ask), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(D.door.ask) }],
  samp: ["Sam Sample", [["q", "Queried", D.samp.q, 0, {}], ["ask", "Partial Requested", D.samp.ask, 0, { materials: [pg(30)] }]],
    { status: "Partial Requested", partialRequestedDate: iso(D.samp.ask), lastStatusChange: iso(D.samp.ask), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(D.samp.ask) }],
  full: ["Fen Full", [["q", "Queried", D.full.q, 0, {}], ["ask", "Full Requested", D.full.ask, 0, { materials: [{ kind: "full" }] }]],
    { status: "Full Requested", fullRequestedDate: iso(D.full.ask), lastStatusChange: iso(D.full.ask), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(D.full.ask) }],
  sent: ["Pia Pass", [["q", "Queried", D.sent.q, 0, {}], ["ask", "Partial Requested", D.sent.ask, 0, { materials: [pg(50)] }], ["sent", "Partial Sent", D.sent.sent, 0, { materials: [pg(50)] }]],
    { status: "Partial Sent", partialRequestedDate: iso(D.sent.ask), partialSentDate: iso(D.sent.sent), lastStatusChange: iso(D.sent.sent), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(D.sent.ask) }],
  pass: ["Pat Pass", [["q", "Queried", D.sent.q, 0, {}], ["ask", "Partial Requested", D.sent.ask, 0, { materials: [pg(50)] }], ["sent", "Partial Sent", D.sent.sent, 0, { materials: [pg(50)] }]],
    { status: "Partial Sent", partialRequestedDate: iso(D.sent.ask), partialSentDate: iso(D.sent.sent), lastStatusChange: iso(D.sent.sent), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(D.sent.ask) }],
  quiet: ["Quinn Quiet", [["q", "Queried", D.quiet.q, 0, {}]], { status: "Queried", lastStatusChange: iso(D.quiet.q) }],
};
const b = writeBatch(db);
for (const [k, [name, steps, fields]] of Object.entries(CASES)) {
  const Q = `${PREFIX}${k}`, Ag = `${PREFIX}ag-${k}`;
  b.set(doc(db, "users", uid, "agents", Ag), {
    id: Ag, userId: uid, name, agency: "", email: `${Ag}@example.test`, website: "", genres: [], notes: "", agentNotes: "", mswlNotes: "",
    twitter: "", bluesky: "", instagram: "", socials: [], city: "London", country: "GB", submissionStatus: "Open", submissionMethod: "Email", responseTimeWeeks: 6,
    noResponseMeansNo: false, starRating: 3, setAside: false, importedNeedsReview: false, dateAdded: iso(300), lastCheckedDate: iso(5),
    materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
  });
  b.set(doc(db, "users", uid, "queries", Q), { id: Q, userId: uid, agentId: Ag, manuscriptId: "seed-ms-1", dateSent: iso(steps[0][2]), sendMethod: "Email",
    personalisationNotes: "CRV1 fixture", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"], ...fields });
  for (const [sk, type, ago, h, x] of steps) {
    const act = `${Q}-${sk}`;
    b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
      activityType: type === "Queried" ? "Query Sent" : /Sent$/.test(type) ? "Materials Sent" : "Status Changed",
      description: `${type} · ${name}`, date: iso(ago, h), details: "", resultingStatus: type, ...(x.materials ? { materials: x.materials } : {}) });
    b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, resultingStatus: type, createdAt: new Date(at(ago, h)), note: x.note ?? `${type} (seed)`, ...x });
  }
}
await b.commit().catch((e) => { console.error(`crv1: refused: ${e.code}`); throw e; });
console.log("crv1: seeded");
process.exit(0);
