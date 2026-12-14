/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Thread truth lock v1 · Part 5 — Greg's shape and the revision shape, each with its own agent, for threadTruth.measure.ts.
 * ⚠️ Emulator only (fsTarget refuses anything else), and SELF-CLEANING: every document carries the `ttl1-` prefix;
 *    `--clean` removes them. Each e2e:emu run imports a fresh snapshot and exports nothing.
 *
 *   greg  queried; asked for a partial (recorded twice that day); the partial sent; asked for a partial AGAIN
 *   rev   queried; asked for the full; the full sent; R&R; the full sent again (revision round 2)
 *   dan   Daniel O'Rourke's shape (q-4ihrd5ysh, 14 Dec): an import's query and partial request, both "date needed" (one
 *         millisecond apart, as stored), the request's letter and synopsis on the step only; no feed copy of either, no date
 *         on the query; the feed holds only a partial sent the thread never got
 *
 *   node tests/e2e/seedTtl1.mjs              # write them
 *   node tests/e2e/seedTtl1.mjs --clean      # remove them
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
const PREFIX = "ttl1-";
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
if (process.argv.includes("--clean")) { console.log(`ttl1: removed ${await wipe()}`); process.exit(0); }
await wipe();

const P = [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }];
const F = [{ kind: "full" }];
/* key → [agent, steps (key, type, days ago, hour offset, extra), the query's derived fields (what the single writer stores)] */
const DAYS = { greg: { q: 170, ask1: 167, sent: 61, ask2: 26 }, rev: { q: 200, ask: 150, sent1: 148, rr: 90, sent2: 30 }, dan: { imp: 172, fed: 149 } };
const G = DAYS.greg, R = DAYS.rev;
const CASES = {
  greg: ["Gareth Pell", [
    ["q", "Queried", G.q, 0, { materials: [{ kind: "letter" }] }],
    ["ask1a", "Partial Requested", G.ask1, -6, { materials: P }],
    ["ask1b", "Partial Requested", G.ask1, 5, {}],
    ["sent", "Partial Sent", G.sent, 0, { materials: P }],
    ["ask2", "Partial Requested", G.ask2, 0, {}],
  ], { status: "Partial Requested", partialRequestedDate: iso(G.ask2), partialSentDate: iso(G.sent), lastStatusChange: iso(G.ask2), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(G.ask1, -6) }],
  rev: ["Rowan Veil", [
    ["q", "Queried", R.q, 0, { materials: [{ kind: "letter" }] }],
    ["ask", "Full Requested", R.ask, 0, { materials: F }],
    ["sent1", "Full Sent", R.sent1, 0, { materials: F }],
    ["rr", "Revise & Resubmit", R.rr, 0, { replyNote: "Tighten the middle third and send it again." }],
    ["sent2", "Full Sent", R.sent2, 0, { materials: F }],
  ], { status: "Full Sent", fullRequestedDate: iso(R.ask), fullSentDate: iso(R.sent2), lastStatusChange: iso(R.sent2), hasAgentResponded: true, revisionRound: 2, responseReceivedAt: iso(R.ask) }],
  dan: ["Dorian Oakes", [
    ["q", "Queried", DAYS.dan.imp, 9, { provisional: true, feed: false, ms: 929 }],
    ["ask", "Partial Requested", DAYS.dan.imp, 9, { provisional: true, feed: false, ms: 930, materials: [{ kind: "letter", name: "Covering letter 4" }, { kind: "synopsis", name: "One-page" }] }],
    ["fed", "Partial Sent", DAYS.dan.fed, 0, { thread: false }],
  ], { status: "Partial Requested", hasAgentResponded: true, revisionRound: 1, dateSent: null }],
};
const b = writeBatch(db);
for (const [k, [name, steps, fields]] of Object.entries(CASES)) {
  const Q = `${PREFIX}${k}`, A = `${PREFIX}ag-${k}`;
  b.set(doc(db, "users", uid, "agents", A), {
    id: A, userId: uid, name, agency: "", email: `${A}@example.test`, website: "", genres: [], notes: "", agentNotes: "", mswlNotes: "",
    twitter: "", bluesky: "", instagram: "", socials: [], city: "London", country: "GB", submissionStatus: "Open", submissionMethod: "Email", responseTimeWeeks: 6,
    noResponseMeansNo: false, starRating: 3, setAside: false, importedNeedsReview: false, dateAdded: iso(300), lastCheckedDate: iso(5),
    materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
  });
  const qd = { id: Q, userId: uid, agentId: A, manuscriptId: "seed-ms-1", dateSent: iso(steps[0][2]), sendMethod: "Email",
    personalisationNotes: "TTL1 fixture", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"], ...fields };
  if (fields.dateSent === null) delete qd.dateSent; /* an import with no date anywhere on the query */
  b.set(doc(db, "users", uid, "queries", Q), qd);
  for (const [sk, type, ago, h, x] of steps) {
    const act = `${Q}-${sk}`;
    const { provisional: _p, feed: _f, thread: _t, ms: _m, ...rest } = x; /* the seed's own switches are not stored */
    if (x.feed !== false) b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
      activityType: type === "Queried" ? "Query Sent" : /Sent$/.test(type) ? "Materials Sent" : "Status Changed",
      description: `${type} · ${name}`, date: iso(ago, h), details: "", resultingStatus: type, ...(x.materials ? { materials: x.materials } : {}) });
    if (x.thread !== false) b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, resultingStatus: type, createdAt: new Date(at(ago, h) + (x.ms ?? 0)), ...(x.provisional ? { dateProvisional: true } : {}), ...(x.materials ? { materials: x.materials } : {}), note: `${type} · ${name}`, queryId: Q, agentName: name, manuscriptTitle: "seed", ...rest });
  }
}
await b.commit().catch((e) => { console.error(`ttl1: refused: ${e.code}`); throw e; });
console.log("ttl1: seeded");
process.exit(0);
