/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Asked again v1.2 — "HOW MUCH MORE", FIVE CASES AT TWO WIDTHS, for howMuchMore.measure.ts. Each query stands on one
 * send (the first 10 pages and a synopsis, 30 days ago; the partial asked 40 days ago), on The Smoke Test (92,000 words,
 * about 368 pages), each with its own agent, so the 1680 run never meets the request the 1288 run logged.
 * ⚠️ Emulator only (fsTarget refuses anything else), and SELF-CLEANING: every document carries the `hmm-` prefix; `--clean`
 *    removes them. Each e2e:emu run imports a fresh snapshot and exports nothing.
 *
 *   next   the next 50 pages                          blocked  up to page 8
 *   end    up to page 400 (past the estimate)         again    synopsis only ("I sent it again")
 *   plus   the next 20 pages and "Something else"
 *
 *   node tests/e2e/seedHmm.mjs              # write them
 *   node tests/e2e/seedHmm.mjs --clean      # remove them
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
const PREFIX = "hmm-";
const NOW = Date.now();
const at = (ago) => { const d = new Date(NOW); d.setDate(d.getDate() - ago); d.setHours(12, 0, 0, 0); return d.getTime(); };
const iso = (ago) => new Date(at(ago)).toISOString();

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
if (process.argv.includes("--clean")) { console.log(`hmm: removed ${await wipe()}`); process.exit(0); }
await wipe();

/* case → agent, per width */
export const AGENTS = {
  1288: { next: "Nell Arden", blocked: "Bea Lowe", end: "Cy Moss", again: "Dot Pryce", plus: "Eli Quint" },
  1680: { next: "Fay Rook", blocked: "Gus Hale", end: "Ida Penn", again: "Jo Marsh", plus: "Kit Vale" },
};
const b = writeBatch(db);
for (const [w, cases] of Object.entries(AGENTS)) {
  for (const [k, name] of Object.entries(cases)) {
    const Q = `${PREFIX}${k}-${w}`, Ag = `${PREFIX}ag-${k}-${w}`;
    b.set(doc(db, "users", uid, "agents", Ag), {
      id: Ag, userId: uid, name, agency: "", email: `${Ag}@example.test`, website: "", genres: [], notes: "", agentNotes: "", mswlNotes: "",
      twitter: "", bluesky: "", instagram: "", socials: [], city: "London", country: "GB", submissionStatus: "Open", submissionMethod: "Email", responseTimeWeeks: 6,
      noResponseMeansNo: false, starRating: 3, setAside: false, importedNeedsReview: false, dateAdded: iso(300), lastCheckedDate: iso(5),
      materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
    });
    b.set(doc(db, "users", uid, "queries", Q), { id: Q, userId: uid, agentId: Ag, manuscriptId: "seed-ms-1", dateSent: iso(60), sendMethod: "Email",
      personalisationNotes: "HMM fixture", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
      status: "Partial Sent", partialRequestedDate: iso(40), partialSentDate: iso(30), lastStatusChange: iso(30), hasAgentResponded: true, revisionRound: 1, responseReceivedAt: iso(40) });
    const steps = [["q", "Queried", 60, {}], ["ask", "Partial Requested", 40, { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] }],
      ["sent", "Partial Sent", 30, { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] }]];
    for (const [sk, type, ago, x] of steps) {
      const act = `${Q}-${sk}`;
      b.set(doc(db, "users", uid, "activities", act), { id: act, logEntryId: act, userId: uid, queryId: Q, manuscriptId: "seed-ms-1",
        activityType: type === "Queried" ? "Query Sent" : /Sent$/.test(type) ? "Materials Sent" : "Status Changed",
        description: `${type} · ${name}`, date: iso(ago), details: "", resultingStatus: type, ...(x.materials ? { materials: x.materials } : {}) });
      b.set(doc(db, "users", uid, "queries", Q, "activity", act), { type, resultingStatus: type, createdAt: new Date(at(ago)), note: `${type} (seed)`, ...x });
    }
  }
}
await b.commit().catch((e) => { console.error(`hmm: refused: ${e.code}`); throw e; });
console.log("hmm: seeded");
process.exit(0);
