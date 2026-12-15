/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Asked again v1 — THE FIVE REFERENCE CASES, each with its own agent, for askedAgain.measure.ts.
 * ⚠️ Emulator only (fsTarget refuses anything else), and SELF-CLEANING: every document carries the `aa1-` prefix; `--clean`
 *    removes them. Each e2e:emu run imports a fresh snapshot and exports nothing.
 *
 *   more     10 pages sent, then the next 50 asked                       ("Send Mara more", pages 11 to 60)
 *   again    the partial sent again, 5 days ago (first sent 60 days ago) ("Sent again. First sent …")
 *   changed  a request changed while open, on its first day              ("Changed …")
 *   twice    the full asked, recorded twice the same day                 ("Tidy Theo's history")
 *   greg     Greg's 18 Nov shape: a request after a send naming only text, June's old fields on the query
 *
 *   node tests/e2e/seedAa1.mjs              # write them
 *   node tests/e2e/seedAa1.mjs --clean      # remove them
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
const PREFIX = "aa1-";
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
if (process.argv.includes("--clean")) { console.log(`aa1: removed ${await wipe()}`); process.exit(0); }
await wipe();

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dmy = (ago) => { const d = new Date(at(ago)); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const pg = (n) => ({ kind: "sample", unit: "pages", n });
/* key → [agent, steps (key, type, days ago, hour offset, extra), the query's derived fields (what the single writer stores)] */
export const DAYS = { more: { q: 120, ask1: 110, sent: 100, ask2: 20 }, again: { q: 90, ask: 80, first: 60, again: 5 }, changed: { q: 60, ask: 30, change: 25 }, twice: { q: 70, ask: 12 }, greg: { q: 172, ask1: 169, sent: 61, ask2: 26 } };
const M = DAYS.more, A2 = DAYS.again, C = DAYS.changed, T = DAYS.twice, G = DAYS.greg;
const CASES = {
  /* 1 asks for more: 10 pages sent, then "the next 50 pages" */
  more: ["Mara Quill", [
    ["q", "Queried", M.q, 0, {}], ["ask1", "Partial Requested", M.ask1, 0, { materials: [pg(10)] }],
    ["sent", "Partial Sent", M.sent, 0, { materials: [pg(10)] }], ["ask2", "Partial Requested", M.ask2, 0, { materials: [pg(50)] }],
  ], { status: "Partial Requested", partialRequestedDate: iso(M.ask2), partialSentDate: iso(M.sent), lastStatusChange: iso(M.ask2), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(M.ask1) }],
  /* 2 sent it again: the send corrected to 5 days ago, first sent 60 days ago */
  again: ["Sid Agnew", [
    ["q", "Queried", A2.q, 0, {}], ["ask", "Partial Requested", A2.ask, 0, { materials: [pg(50)] }],
    ["sent", "Partial Sent", A2.again, 0, { materials: [pg(50)], note: `Sent again. First sent ${dmy(A2.first)}. Partial manuscript sent to Sid Agnew` }],
  ], { status: "Partial Sent", partialRequestedDate: iso(A2.ask), partialSentDate: iso(A2.again), lastStatusChange: iso(A2.again), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(A2.ask) }],
  /* 3 asks while one is open: the request changed in place, kept on its first day */
  changed: ["Cora Vance", [
    ["q", "Queried", C.q, 0, {}], ["ask", "Partial Requested", C.ask, 0, { materials: [{ kind: "sample", unit: "chapters", n: 3 }, { kind: "synopsis" }], note: `Changed ${dmy(C.change)}.` }],
  ], { status: "Partial Requested", partialRequestedDate: iso(C.ask), lastStatusChange: iso(C.ask), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(C.ask) }],
  /* 4 recorded twice: the full asked, logged twice the same day */
  twice: ["Theo Twine", [
    ["q", "Queried", T.q, 0, {}], ["ask1", "Full Requested", T.ask, -3, { materials: [{ kind: "full" }] }], ["ask2", "Full Requested", T.ask, 3, {}],
  ], { status: "Full Requested", fullRequestedDate: iso(T.ask, -3), lastStatusChange: iso(T.ask, 3), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(T.ask, -3) }],
  /* 5 Greg's 18 Nov shape: after a send, a request that typed only text; June's old fields still on the query */
  greg: ["Greg Pardew", [
    ["q", "Queried", G.q, 0, {}], ["ask1", "Partial Requested", G.ask1, 0, { materials: [pg(10), { kind: "synopsis" }] }],
    ["sent", "Partial Sent", G.sent, 0, { materials: [pg(15)] }],
    ["ask2", "Partial Requested", G.ask2, 0, { askedFor: "test", materialsType: "Other", materialsQuantity: "test", replyNote: "testing" }],
  ], { status: "Partial Requested", partialRequestedDate: iso(G.ask2), partialSentDate: iso(G.sent), lastStatusChange: iso(G.ask2), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(G.ask1),
    materialsRequestedType: "other", materialsRequestedQuantity: "test" }],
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
    personalisationNotes: "AA1 fixture", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"], ...fields });
  for (const [sk, type, ago, h, x] of steps) {
    const act = `${Q}-${sk}`;
    b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
      activityType: type === "Queried" ? "Query Sent" : /Sent$/.test(type) ? "Materials Sent" : "Status Changed",
      description: `${type} · ${name}`, date: iso(ago, h), details: "", resultingStatus: type, ...(x.materials ? { materials: x.materials } : {}) });
    b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, resultingStatus: type, createdAt: new Date(at(ago, h)), note: x.note ?? `${type} (seed)`, ...x });
  }
}
await b.commit().catch((e) => { console.error(`aa1: refused: ${e.code}`); throw e; });
console.log("aa1: seeded");
process.exit(0);
