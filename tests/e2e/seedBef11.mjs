/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Queries: Birds-eye first v1.1 — FIXTURE A for birdsEyeFirst11.measure.ts: a young campaign on an EMULATOR ACCOUNT OF ITS
 * OWN (`bef11a@scriptally.test`, uid `bef11-a`, the harness's own local test password). Seven queries on one manuscript,
 * all sent in the last three weeks and all waiting on the agent, whose reply dates (sent + the agent's reply time) run out
 * to about eleven weeks ahead. Fixture B is the harness account itself.
 *
 * ⚠️ WHY AN ACCOUNT, NOT A MANUSCRIPT: the desktop Query Centre shows every manuscript (it offers no manuscript scope), so a
 *    second manuscript on the harness account would join fixture B's campaign rather than stand alone.
 * ⚠️ Emulator only (fsTarget's `assertTarget`), and SELF-CLEANING: `--clean` removes the account and its documents. Each
 *    e2e:emu run imports a fresh snapshot and exports nothing. firebase-admin, so no rule is exercised or needed.
 *
 *   node tests/e2e/seedBef11.mjs              # write it
 *   node tests/e2e/seedBef11.mjs --clean      # remove it
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { targetEnv, harnessPassword, assertTarget, EMULATOR_PROJECT, ROOT } from "./fsTarget.mjs";

if (process.env.ALLOW_LIVE_FIRESTORE === "1") throw new Error("seedBef11.mjs only ever writes to the emulator; unset ALLOW_LIVE_FIRESTORE.");
targetEnv(); // points firebase-admin at the emulator hosts
assertTarget(EMULATOR_PROJECT);

export const UID = "bef11-a", EMAIL = "bef11a@scriptally.test", MS = "bef11-ms";
const password = harnessPassword();
if (!password) throw new Error("No SA_E2E_PASSWORD in the environment or .env.local");

const admin = createRequire(resolve(ROOT, "functions/package.json"))("firebase-admin");
const app = admin.initializeApp({ projectId: EMULATOR_PROJECT }, "bef11");
const auth = app.auth(), db = app.firestore();
const me = db.collection("users").doc(UID);

async function wipe() {
  try { await auth.deleteUser(UID); } catch { /* not there */ }
  await db.recursiveDelete(me);
}
if (process.argv.includes("--clean")) { await wipe(); console.log("bef11: removed"); process.exit(0); }
await wipe();

const NOW = Date.now();
/* at local noon, so a day is never split by the clock */
const at = (ago) => { const d = new Date(NOW); d.setDate(d.getDate() - ago); d.setHours(12, 0, 0, 0); return d.getTime(); };
const iso = (ago) => new Date(at(ago)).toISOString();

/* the harness's own user document, as the app expects one, under this account's name */
const h = JSON.parse(readFileSync(resolve(ROOT, "tests/emulator-seed/harness.json"), "utf8"));
const userDoc = { ...h.docs[`users/${h.uid}`], email: EMAIL, onboardingComplete: true };
await auth.createUser({ uid: UID, email: EMAIL, password, emailVerified: true });

/* [name, agency, sent days ago, the agent's reply time in weeks]: the last reply date is 78 days ahead (6 + 12 × 7) */
export const CASES = [
  ["Aria Ashdown", "Ashdown Lit", 19, 4], ["Bram Colley", "Colley & Fane", 16, 6], ["Cass Duret", "Duret Agency", 13, 8],
  ["Dev Easton", "Easton Books", 11, 6], ["Esme Ford", "Ford Literary", 9, 10], ["Finn Galt", "Galt Wells", 6, 12], ["Gwen Hart", "Hart & Rowe", 3, 9],
];
const b = db.batch();
b.set(me, userDoc);
b.set(me.collection("manuscripts").doc(MS), { id: MS, userId: UID, title: "Fixture A", status: "Querying", ageCategory: "Adult", genre: "Fantasy",
  wordCount: 90000, logline: "", statusChangedDate: iso(30).slice(0, 10), shelved: false });
CASES.forEach(([name, agency, ago, weeks], i) => {
  const Q = `bef11-q${i}`, Ag = `bef11-ag${i}`, act = `${Q}-q`;
  b.set(me.collection("agents").doc(Ag), {
    id: Ag, userId: UID, name, agency, email: `${Ag}@example.test`, website: "", genres: [], notes: "", agentNotes: "", mswlNotes: "",
    twitter: "", bluesky: "", instagram: "", socials: [], city: "London", country: "GB", submissionStatus: "Open", submissionMethod: "Email", responseTimeWeeks: weeks,
    noResponseMeansNo: false, starRating: 3, setAside: false, importedNeedsReview: false, dateAdded: iso(60), lastCheckedDate: iso(5),
    materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"],
  });
  b.set(me.collection("queries").doc(Q), { id: Q, userId: UID, agentId: Ag, manuscriptId: MS, dateSent: iso(ago), sendMethod: "Email",
    personalisationNotes: "BEF11 fixture A", packageId: "", materialsWanted: ["Query letter", "Synopsis", "First 3 chapters"], status: "Queried", lastStatusChange: iso(ago) });
  b.set(me.collection("activities").doc(act), { id: act, logEntryId: act, userId: UID, queryId: Q, manuscriptId: MS, activityType: "Query Sent",
    description: `Queried · ${name}`, date: iso(ago), details: "", resultingStatus: "Queried" });
  b.set(me.collection("queries").doc(Q).collection("activity").doc(act), { type: "Queried", resultingStatus: "Queried", createdAt: new Date(at(ago)), note: "Queried (seed)" });
});
await b.commit();
console.log(`bef11: seeded ${EMAIL} (uid ${UID})`);
process.exit(0);
