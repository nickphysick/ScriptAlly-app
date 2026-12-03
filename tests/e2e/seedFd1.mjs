/**
 * Dashboard first days v1 — the measurement's accounts, made in the EMULATOR only (auth + Firestore through firebase-admin).
 *
 *   node tests/e2e/seedFd1.mjs            make every account below (idempotent: each is deleted and made again)
 *
 * One account per state the prompt names, each its own login (`fd1-<key>@scriptally.test`, the harness password from
 * .env.local, never printed) and its own user document, shaped as the harness user's own (tests/emulator-seed/harness.json)
 * with its Getting started state set by records, never by a flag:
 *   day1-ready · day1-querying · day1-writing   a manuscript only, on each sign-up answer
 *   ready-agent                                  + one agent
 *   ready-query                                  + one query to that agent
 *   ready-week                                   six agents, six queries, the query letter saved
 *   imported                                     already querying: 14 agents, 14 queries (some past their reply time), the
 *                                                agents' records incomplete, so housekeeping gives it real tasks
 * Every other account's agents are complete (reply time, materials, wishlist, genre), so it has no real task.
 *   all-done                                     agent, query, letter and synopsis, three comparable titles
 *   first-today                                  one agent, one query sent TODAY (the chart's first point)
 *   all-closed                                   six agents, six queries, every one closed (Between rounds)
 *   first-ten                                    one agent, one query sent TEN DAYS ago and still open (first point v1.1)
 *   two-sent                                     two agents, two open queries (the ordinary chart)
 *   one-closed                                   one agent, one query, closed (Between rounds, "Your query is closed.")
 *   three-closed                                 three agents, three queries, every one closed (Between rounds, plural)
 * The e2e run imports a snapshot and exports nothing, so what this writes is gone when the run ends.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { targetEnv, harnessPassword, assertTarget, EMULATOR_PROJECT, ROOT } from "./fsTarget.mjs";

if (process.env.ALLOW_LIVE_FIRESTORE === "1") throw new Error("seedFd1.mjs only ever writes to the emulator; unset ALLOW_LIVE_FIRESTORE.");
targetEnv();
assertTarget(EMULATOR_PROJECT);
const password = harnessPassword();
if (!password) throw new Error("No SA_E2E_PASSWORD in the environment or .env.local");
const admin = createRequire(resolve(ROOT, "functions/package.json"))("firebase-admin");
const app = admin.initializeApp({ projectId: EMULATOR_PROJECT }, "seed-fd1");
const auth = admin.auth(app);
const db = admin.firestore(app);

const harness = JSON.parse(readFileSync(resolve(ROOT, "tests/emulator-seed/harness.json"), "utf8"));
const base = harness.docs[`users/${harness.uid}`];

const DAY = 86_400_000;
const now = Date.now();
const iso = (daysAgo) => new Date(now - daysAgo * DAY).toISOString();
const ymd = (daysAgo) => iso(daysAgo).slice(0, 10);

const NAMES = [
  ["Rosalind Achebe", "Achebe & Lowe"], ["Imogen Hartley", "Hartley Literary"], ["Tom Okafor", "Okafor & Finch"],
  ["Priya Nair", "Nair & Wells"], ["Daniel O'Rourke", "Hale & Finch"], ["Nadia Hussain", "Hussain Literary"],
  ["Greg Lindqvist", "Lindqvist Associates"], ["Ellen Marsh", "Marsh Agency"], ["Sam Adeyemi", "Adeyemi Books"],
  ["Ruth Kemp", "Kemp & Co"], ["Owen Price", "Price Literary"], ["Hana Sato", "Sato Words"], ["Lucy Grant", "Grant Agency"],
  ["Felix Dunn", "Dunn Literary"],
];

const STATES = {
  "day1-ready": { stage: "starting", status: "Ready to Query", agents: 0, queries: 0 },
  "day1-querying": { stage: "early", status: "Ready to Query", agents: 0, queries: 0 },
  "day1-writing": { stage: "starting", status: "Drafting", agents: 0, queries: 0 },
  "ready-agent": { stage: "starting", status: "Ready to Query", agents: 1, queries: 0 },
  "ready-query": { stage: "starting", status: "Ready to Query", agents: 1, queries: 1 },
  "ready-week": { stage: "starting", status: "Ready to Query", agents: 6, queries: 6, letter: true },
  "imported": { stage: "early", status: "Querying", agents: 14, queries: 14, old: true, gaps: true },
  "all-done": { stage: "starting", status: "Querying", agents: 1, queries: 1, letter: true, synopsis: true, comps: 3 },
  /* Dashboard chart: first point v1 — the chart's two empty treatments (lib/dashFirstVisit `chartEmpty`). v1 made
     "first" need under two days on the record, so this account's one query is sent TODAY (v1.1 dropped that rule). */
  "first-today": { stage: "starting", status: "Ready to Query", agents: 1, queries: 1, today: true },
  /* every query closed: Between rounds */
  "all-closed": { stage: "early", status: "Querying", agents: 6, queries: 6, closed: true, letter: true },
  /* Dashboard chart: first point v1.1 — "first" is now one query sent and still open, however long ago */
  "first-ten": { stage: "starting", status: "Querying", agents: 1, queries: 1, sentDays: 10 },
  "two-sent": { stage: "starting", status: "Querying", agents: 2, queries: 2 },
  "one-closed": { stage: "early", status: "Querying", agents: 1, queries: 1, closed: true },
  "three-closed": { stage: "early", status: "Querying", agents: 3, queries: 3, closed: true },
};

async function wipe(uid) {
  const ref = db.collection("users").doc(uid);
  await db.recursiveDelete(ref);
}

for (const [key, s] of Object.entries(STATES)) {
  const uid = `fd1-${key}`;
  const email = `fd1-${key}@scriptally.test`;
  try { await auth.deleteUser(uid); } catch { /* not there yet */ }
  await auth.createUser({ uid, email, password, emailVerified: true });
  await wipe(uid);
  const u = db.collection("users").doc(uid);
  const { todoPrefs: _t, scheduledDeletion: _d, ...rest } = base;
  /* ⚠️ the account's own id: the harness doc's `id` would make the rules refuse every update this user makes */
  await u.set({ ...rest, id: uid, email, name: "Anna Whitlock", queryingStage: s.stage, trialStartDate: iso(0), onboardingComplete: true, todoPrefs: {} });
  const msId = `fd1-ms-${key}`;
  const comps = (s.comps ?? 0) > 0
    ? [["The Glass Harbour", "M. Ellery", 2024], ["Salt and Iron", "J. Byrne", 2023], ["The Long Tide", "C. Moss", 2022]].slice(0, s.comps).map(([title, author, year], i) => ({ id: `cmp_fd1${i}`, title, author, year, source: "user" }))
    : [];
  await u.collection("manuscripts").doc(msId).set({
    id: msId, userId: uid, title: "The Lantern Keepers", status: s.status, statusChangedDate: ymd(0), createdDate: iso(0),
    genre: "Literary", ageCategory: "Adult", wordCount: 92000, logline: "", comps,
  });
  for (let i = 0; i < s.agents; i++) {
    const [name, agency] = NAMES[i];
    await u.collection("agents").doc(`fd1-ag-${i}`).set({
      id: `fd1-ag-${i}`, userId: uid, name, agency, genres: ["Literary"], mswlNotes: "", notes: "", submissionStatus: "Open",
      website: "", submissionMethod: "Email", lastCheckedDate: iso(i), dateAdded: iso(i + 1), email: "",
      /* complete records (no housekeeping gaps), so set-up is the only thing on the list — except on "imported", whose
         gaps are its real tasks */
      ...(s.gaps ? { materialsWanted: [] } : { materialsWanted: ["Query Letter", "Synopsis", "First 3 chapters"], responseTimeWeeks: 8, mswlNotes: "Quiet, character-led literary fiction." }),
    });
  }
  for (let i = 0; i < s.queries; i++) {
    const sent = s.today ? 0 : s.sentDays !== undefined ? s.sentDays + i : s.closed ? 40 + i * 4 : s.old ? 20 + i * 6 : i + 1;
    await u.collection("queries").doc(`fd1-q-${i}`).set({
      id: `fd1-q-${i}`, userId: uid, manuscriptId: msId, agentId: `fd1-ag-${i}`, status: s.closed ? "Rejected" : "Queried", sendMethod: "Email",
      dateSent: ymd(sent), personalisationNotes: "", packageId: "",
      ...(s.closed ? { lastStatusChange: iso(4 + i * 3), responseReceivedAt: iso(4 + i * 3) } : {}),
    });
  }
  const version = (id, componentType, name) => u.collection("versions").doc(id).set({
    id, userId: uid, manuscriptId: msId, componentType, versionName: name, createdDate: iso(1), contentDraft: "Dear agent,",
    contentType: "text", fileAttached: false, wordCount: 2,
  });
  if (s.letter) await version(`fd1-let-${key}`, "Query Letter", "Query letter v1");
  if (s.synopsis) await version(`fd1-syn-${key}`, "Synopsis", "Synopsis v1");
  console.log(`fd1 seed: ${key} (${s.agents} agents, ${s.queries} queries)`);
}
process.exit(0);
