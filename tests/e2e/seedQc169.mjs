/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169 — one query per stage and per edge case, each with its own agent, for qc169.measure.ts.
 * ⚠️ Emulator only (fsTarget), and SELF-CLEANING: every document carries the `q169-` prefix; `--clean` removes them.
 *
 *   node tests/e2e/seedQc169.mjs              # write them
 *   node tests/e2e/seedQc169.mjs --clean      # remove them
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
if (dev.VITE_FIREBASE_PROJECT_ID !== TARGET_PROJECT) throw new Error("emulator only");
const EMAIL = process.env.SA_E2E_EMAIL ?? "harness@scriptally.test";
const PASSWORD = process.env.SA_E2E_PASSWORD ?? local.SA_E2E_PASSWORD;
if (!PASSWORD) throw new Error("No SA_E2E_PASSWORD in .env.local");

const app = initializeApp({ apiKey: dev.VITE_FIREBASE_API_KEY, authDomain: dev.VITE_FIREBASE_AUTH_DOMAIN, projectId: dev.VITE_FIREBASE_PROJECT_ID, appId: dev.VITE_FIREBASE_APP_ID });
const db = getFirestore(app);
const { user } = await signInWithEmailAndPassword(getAuth(app), EMAIL, PASSWORD);
const uid = user.uid;
const PREFIX = "q169-";
const NOW = Date.now();
/* at local noon, so a day is never split by the clock */
const at = (ago) => { const d = new Date(NOW); d.setDate(d.getDate() - ago); /* calendar days: hours cross the clock change after 23:00 */ d.setHours(12, 0, 0, 0); return ago < 0 ? d.getTime() : Math.min(d.getTime(), NOW); };
const iso = (ago) => new Date(at(ago)).toISOString();

async function wipe() {
  let gone = 0;
  for (const d of (await getDocs(collection(db, "users", uid, "queries"))).docs) {
    if (!d.id.startsWith(PREFIX)) continue;
    for (const a of (await getDocs(collection(db, "users", uid, "queries", d.id, "activity"))).docs) { await deleteDoc(a.ref); gone++; }
  }
  for (const coll of ["queries", "agents", "taskFlags", "activities", "tasks", "journalEntries"]) {
    for (const d of (await getDocs(collection(db, "users", uid, coll))).docs) {
      const x = d.data();
      if (d.id.startsWith(PREFIX) || String(x.queryId ?? "").startsWith(PREFIX) || String(x.agentId ?? "").startsWith(PREFIX)) { await deleteDoc(d.ref); gone++; }
    }
  }
  return gone;
}
if (process.argv.includes("--clean")) { console.log(`q169: removed ${await wipe()}`); process.exit(0); }
await wipe();

const L = [{ kind: "letter" }, { kind: "synopsis" }, { kind: "sample", unit: "chapters", n: 3 }];
const P = [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }];
const F = [{ kind: "full" }];
const NUDGE = "Nudge sent", TOLD = "Told other agents";
const q = (ago, m = L) => ["q", "Queried", ago, { materials: m }];
const preq = (ago) => ["preq", "Partial Requested", ago, { materials: P }];
const psent = (ago) => ["psent", "Partial Sent", ago, { materials: P }];
const freq = (ago) => ["freq", "Full Requested", ago, { materials: F }];
const fsent = (ago) => ["fsent", "Full Sent", ago, { materials: F }];
/* key → [agent, status, steps (kind, type, days ago or null for undated, extra), query extras] */
const CASES = {
  queried: ["Greg Panetta", "Queried", [q(28)], {}],
  partial: ["Greg Panetta", "Partial Requested", [q(158), preq(155)], {}],
  psent: ["Greg Panetta", "Partial Sent", [q(158), preq(155), psent(47)], {}],
  full: ["Greg Panetta", "Full Requested", [q(158), preq(155), psent(47), freq(9)], {}],
  fsent: ["Greg Panetta", "Full Sent", [q(158), preq(155), psent(47), freq(9), fsent(8)], {}],
  offer: ["Greg Panetta", "Offer", [q(158), preq(155), psent(47), freq(9), fsent(8), ["offer", "Offer", 4, {}]], { offerResponseDeadline: iso(-10) }],
  closed: ["Greg Panetta", "Rejected", [q(158), ["rej", "Rejected", 139, {}]], { closedDate: iso(139) }],
  rr: ["Rhea Vane", "Revise & Resubmit", [q(120), freq(80), fsent(78), ["rr", "Revise & Resubmit", 20, { replyNote: "I love the voice. The middle third sags; I’d read it again if you tightened it." }]], {}],
  resub: ["Rhea Vane", "Resubmitted", [q(120), freq(80), fsent(78), ["rr", "Revise & Resubmit", 30, {}], ["rs", "Resubmitted", 6, { materials: F }]], {}],
  signed: ["Sam Ode", "Signed", [q(150), freq(60), fsent(58), ["offer", "Offer", 12, {}], ["sign", "Signed", 5, {}]], {}],
  nudges: ["Nia Holt", "Queried", [q(110), ["n1", NUDGE, 50, {}], ["n2", NUDGE, 20, {}]], { lastNudgeSentDate: iso(20), nudgeDate: iso(20) }],
  withdrew: ["Wanda Pike", "Withdrawn", [q(70), preq(40), ["wd", "Withdrawn", 10, {}]], { closingNotes: "An offer elsewhere" }],
  told: ["Tom Ellery", "Offer", [q(90), ["offer", "Offer", 10, { replyNote: "I’d love to represent this book." }], ["told", TOLD, 9, { toldCount: 3, toldDeadline: iso(-8), eventKey: "offer_told" }]], { offerResponseDeadline: iso(-5) }],
  undated: ["Uma Reed", "Full Requested", [["q", "Queried", null, { materials: L }], ["preq", "Partial Requested", null, {}], ["freq", "Full Requested", null, {}]], {}],
  long: ["Seth Marlowe-Featherstonehaugh", "Full Sent", [q(300), ["n1", NUDGE, 270, {}], preq(250), psent(248), ["n2", NUDGE, 210, {}], ["n3", NUDGE, 190, {}], freq(150), fsent(149), ["n4", NUDGE, 60, {}]], {}],
  nomats: ["Noor Bell", "Partial Requested", [["q", "Queried", 40, {}], ["preq", "Partial Requested", 5, {}]], {}],
  nudge1: ["Greg Panetta", "Queried", [q(89), ["n1", NUDGE, 22, {}]], { lastNudgeSentDate: iso(22), nudgeDate: iso(22) }],
  nudgerep: ["Greg Panetta", "Partial Requested", [q(89), ["n1", NUDGE, 30, {}], preq(4)], {}],
  nudgebare: ["Greg Panetta", "Queried", [["q", "Queried", 89, {}], ["n1", NUDGE, 22, {}]], { lastNudgeSentDate: iso(22), nudgeDate: iso(22) }],
  quiet1: ["Greg Panetta", "Queried", [q(120), ["n1", NUDGE, 60, {}]], { lastNudgeSentDate: iso(60), nudgeDate: iso(60) }],
  quiet2: ["Greg Panetta", "Queried", [q(200), ["n1", NUDGE, 110, {}], ["n2", NUDGE, 60, {}]], { lastNudgeSentDate: iso(60), nudgeDate: iso(60) }],
  quietnr: ["Greg Panetta", "Queried", [q(120)], {}],
  quietp: ["Greg Panetta", "Partial Sent", [q(300), preq(280), psent(278)], {}],
  quiet: ["Quentin Ash", "Queried", [q(200)], {}],
  /* Query card thread v1 — a send that differs from its request: 30 pages where 10 were asked; the full without the
     synopsis that was asked with it (psent and fsent above are the sends that match) */
  pdiff: ["Greg Panetta", "Partial Sent", [q(158), preq(155), ["psent", "Partial Sent", 47, { materials: [{ kind: "sample", unit: "pages", n: 30 }, { kind: "synopsis" }] }]], {}],
  fdiff: ["Greg Panetta", "Full Sent", [q(158), preq(155), psent(47), ["freq", "Full Requested", 9, { materials: [{ kind: "full" }, { kind: "synopsis" }] }], fsent(8)], {}],
  /* Query card thread v1.1 (C2) — two steps on one day: the query and the request both on day 60, then your send; and
     (the ref's screen 6) a request the same day as the query, with nothing recorded, as the newest step */
  same: ["Greg Panetta", "Partial Sent", [q(60), ["preq", "Partial Requested", 60, { materials: P, h: 4 }], psent(20)], {}],
  sameask: ["Greg Panetta", "Full Requested", [q(30), ["freq", "Full Requested", 30, { h: 4 }]], {}],
};
const NOTES = [
  ["queried", "n1", 21, "Met Greg at the Bath festival. Greg remembered the pitch."],
  ["partial", "n1", 154, "Greg wants ten pages, not the usual fifty. Check the synopsis is the one-page version before it goes."],
  ["partial", "n2", 8, "Met Greg at the Bath festival. Greg remembered the pitch."],
  ...Array.from({ length: 9 }, (_, i) => ["rr", `n${i}`, 60 - i * 5, `Note ${i + 1}: the middle third, again. Keep the chapter the agent liked and cut the two before it.`]),
  ["full", "n1", 154, "Greg wants ten pages, not the usual fifty. Check the synopsis is the one-page version before it goes."],
  ["full", "n2", 8, "Met Greg at the Bath festival. Greg remembered the pitch."],
  ["offer", "n1", 154, "Greg wants ten pages, not the usual fifty. Check the synopsis is the one-page version before it goes."],
  ["offer", "n2", 9, "Met Greg at the Bath festival. Greg remembered the pitch."],
  ["offer", "n3", 2, "Ask Greg about the second book before answering."],
  ["closed", "n1", 157, "Sent the one-page synopsis with the query. Worth trying Greg again with the next book."],
  ["closed", "n2", 8, "Met Greg at the Bath festival. Greg remembered the pitch."],
];
const b = writeBatch(db);
for (const [k, [name, status, steps, extra]] of Object.entries(CASES)) {
  const Q = `${PREFIX}${k}`, A = `${PREFIX}ag-${k}`;
  const first = steps.find((s) => s[2] != null)?.[2] ?? null, last = [...steps].reverse().find((s) => s[2] != null)?.[2] ?? 0;
  b.set(doc(db, "users", uid, "agents", A), {
    id: A, userId: uid, name, agency: k === "rr" ? "Vane & Vane Literary" : "", email: `${A}@example.test`, website: "", genres: [], notes: "", agentNotes: "", mswlNotes: "",
    twitter: "", bluesky: "", instagram: "", socials: [], city: "London", country: "GB", submissionStatus: "Open", submissionMethod: "Email", responseTimeWeeks: 8,
    noResponseMeansNo: k === "quietnr" || !/^quiet|^nudge/.test(k), starRating: 3, setAside: false, importedNeedsReview: false, dateAdded: iso(300), lastCheckedDate: iso(5),
    materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
  });
  b.set(doc(db, "users", uid, "queries", Q), { id: Q, userId: uid, agentId: A, manuscriptId: "seed-ms-1", dateSent: first != null ? iso(first) : "", status, sendMethod: "Email",
    personalisationNotes: "QC169 fixture", packageId: "", materialsWanted: k === "nomats" || k === "nudgebare" ? [] : ["Query letter", "Synopsis", "First 3 chapters"], lastStatusChange: iso(last), ...extra });
  for (const [sk, type, ago, x0] of steps) {
    /* thread v1.1: `h` puts a step later on its day (two steps on one day keep their real order, not their ids') */
    const { h = 0, ...x } = x0 ?? {};
    const atH = (a) => at(a) + h * 3600e3, isoH = (a) => new Date(atH(a)).toISOString();
    const act = `${Q}-${sk}`, res = type === NUDGE || type === TOLD ? null : type;
    if (ago != null) b.set(doc(db, "users", uid, "activities", act), { id: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1", activityType: type === "Queried" ? "Query Sent" : type === NUDGE ? "Nudge Sent" : "Status Changed",
      description: `${type} · ${name}`, date: isoH(ago), details: "", ...(res ? { resultingStatus: res } : {}) });
    b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, ...(res ? { resultingStatus: res } : {}), createdAt: ago != null ? new Date(atH(ago)) : "", note: `${type} · ${name}`, queryId: Q, agentName: name, manuscriptTitle: "seed", ...x });
  }
}
for (const [k, n, ago, text] of NOTES) b.set(doc(db, "users", uid, "journalEntries", `${PREFIX}${k}-${n}`), { id: `${PREFIX}${k}-${n}`, userId: uid, queryId: `${PREFIX}${k}`, entryText: text, createdAt: iso(ago) });
await b.commit().catch((e) => { console.error(`q169: refused: ${e.code}`); throw e; });
console.log("q169: seeded");
process.exit(0);
