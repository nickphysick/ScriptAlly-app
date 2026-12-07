/**
 * Query letters v9 — the QL9 locks' emulator fixture. EMULATOR ONLY (demo-scriptally; refused anywhere else).
 *
 *   node tests/e2e/ql9Emu.mjs seed     write every ql9- document on the harness account (wipes ql9- first)
 *   node tests/e2e/ql9Emu.mjs facts    what the page should show, worked out HERE from the raw figures (JSON)
 *
 * Three books (names and figures invented; each query records its letter in `sentVersions`):
 *   · ql9-four  four live letters and one retired. Character-first IN USE 15 sent (3 full, 2 partial, 6 waiting,
 *               4 closed: 5 of 15) and Short and sharp 12 (2/2/5/3: 4 of 12) tie on share, so the one with more sent
 *               goes first; Setting-led 5 sent; Personal opening not sent; Question opener RETIRED with 7 sent.
 *   · ql9-nine  nine live letters: three at 10 or more sent, four with 1 to 9, two not sent.
 *   · ql9-one   one live letter and one retired: the card is not shown.
 *
 * ⚠️ EVERY e2e:emu RUN IMPORTS THE COMMITTED SNAPSHOT AND EXPORTS NOTHING, so a seed lasts as long as this run's
 *    emulators and cannot leave residue for the next one.
 * ⚠️ FACTS ARE THIS FILE'S OWN ARITHMETIC (its own order rule and sentences), never lib/queryLettersV9's, so a page
 *    that agrees with them agrees with something it did not compute.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { assertTarget, EMULATOR_HOSTS, EMULATOR_PROJECT, ROOT } from "./fsTarget.mjs";

assertTarget(EMULATOR_PROJECT);
process.env.FIRESTORE_EMULATOR_HOST = EMULATOR_HOSTS.firestore;
const require = createRequire(resolve(ROOT, "functions/package.json"));
const admin = require("firebase-admin");
const db = admin.initializeApp({ projectId: EMULATOR_PROJECT }, "ql9-emu").firestore();
const { uid } = JSON.parse(readFileSync(resolve(ROOT, "tests/emulator-seed/harness.json"), "utf8"));
const U = (p) => db.doc(`users/${uid}/${p}`);
const noon = (day) => `${day}T12:00:00.000Z`;

export const FOUR = "ql9-four", NINE = "ql9-nine", ONE = "ql9-one";
const COMPS = [
  { id: "cmp_ql9_salt", title: "The Salt Path", author: "R. Winn", media: "book" },
  { id: "cmp_ql9_broad", title: "Broadchurch", media: "tv" },
  { id: "cmp_ql9_keep", title: "The Lighthouse Keepers", author: "E. Stonex", media: "book" },
];
/* a letter: [name, created day, [full, partial, waiting, closed], includes, comp ids, flags] */
const BOOKS = {
  [FOUR]: {
    title: "The Glass Orchard",
    letters: [
      ["Question opener", "2026-05-01", [1, 1, 3, 2], ["Opens with a question", "Pitch", "Comps"], [], { retired: true }],
      ["Short and sharp", "2026-06-01", [2, 2, 5, 3], ["Three-line pitch", "Comps in one line", "No bio"], ["cmp_ql9_salt"], {}],
      ["Character-first", "2026-07-01", [3, 2, 6, 4], ["Opens on the protagonist", "Pitch", "Comps", "Bio"], ["cmp_ql9_salt", "cmp_ql9_broad"], { use: true }],
      ["Setting-led", "2026-08-01", [0, 1, 3, 1], ["Opens on the place", "Pitch", "Bio"], [], {}],
      ["Personal opening", "2026-10-01", [0, 0, 0, 0], [], ["cmp_ql9_keep"], {}],
    ],
  },
  [NINE]: {
    title: "The Glass Harbour",
    letters: [
      ["Opening on the storm", "2026-04-01", [4, 3, 8, 5], ["Opens in the storm", "Pitch", "Comps", "Bio"], ["cmp_ql9_salt", "cmp_ql9_keep"], {}],
      ["Hook first", "2026-04-15", [1, 1, 5, 3], ["Hook", "Pitch", "Bio"], ["cmp_ql9_broad"], { use: true }],
      ["Short and sharp", "2026-05-01", [2, 2, 5, 3], ["Three-line pitch", "No bio"], [], {}],
      ["Character-first", "2026-05-15", [1, 0, 5, 2], ["Opens on the protagonist", "Pitch"], ["cmp_ql9_salt"], {}],
      ["Setting-led", "2026-06-01", [0, 1, 3, 1], [], [], {}],
      ["Question opener", "2026-06-15", [0, 1, 1, 1], ["Opens with a question"], ["cmp_ql9_broad"], {}],
      ["Bio last", "2026-07-01", [0, 0, 1, 0], ["Pitch", "Comps", "Bio"], [], {}],
      ["Personal opening", "2026-08-01", [0, 0, 0, 0], ["Why this agent"], [], {}],
      ["Comps up top", "2026-09-01", [0, 0, 0, 0], [], ["cmp_ql9_salt", "cmp_ql9_broad", "cmp_ql9_keep"], {}],
    ],
  },
  [ONE]: {
    title: "The Glass Lantern",
    letters: [
      ["Plain pitch", "2026-06-01", [1, 0, 2, 1], ["Pitch"], [], { use: true }],
      ["Old opening", "2026-05-01", [0, 0, 1, 1], [], [], { retired: true }],
    ],
  },
};
const STATUS = ["Full Requested", "Partial Requested", "Queried", "Rejected"];
const DATE_FIELD = ["fullRequestedDate", "partialRequestedDate", null, "rejectedDate"];
const AGENTS = 12;
const lid = (book, i) => `${book}-l${i}`;
const day = (base, k) => new Date(Date.parse(`${base}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);

async function wipe() {
  let n = 0;
  for (const c of ["agents", "manuscripts", "queries", "versions"]) {
    const s = await db.collection(`users/${uid}/${c}`).get();
    for (const d of s.docs) if (d.id.startsWith("ql9-")) { await d.ref.delete(); n++; }
  }
  return n;
}

async function seed() {
  const wiped = await wipe();
  let batch = db.batch(), inBatch = 0, written = 0;
  const put = async (path, doc) => {
    batch.set(U(path), doc); inBatch++; written++;
    if (inBatch >= 400) { await batch.commit(); batch = db.batch(); inBatch = 0; }
  };
  for (let i = 0; i < AGENTS; i++) {
    await put(`agents/ql9-ag-${i}`, { id: `ql9-ag-${i}`, userId: uid, name: `Agent Ql${i}`, agency: `Agency ${i}`, email: "", website: "", genres: ["Literary"], mswlNotes: "",
      submissionStatus: "Open", responseTimeWeeks: 8, submissionMethod: "Email", materialsRequired: [], createdDate: noon("2026-01-02") });
  }
  let qn = 0;
  for (const [book, b] of Object.entries(BOOKS)) {
    const use = b.letters.findIndex((l) => l[5].use);
    await put(`manuscripts/${book}`, { id: book, userId: uid, title: b.title, genre: "Literary", ageCategory: "Adult", wordCount: 88000, logline: "An orchard, a harbour, a lantern.",
      comps: COMPS, status: "Querying", statusChangedDate: noon("2026-04-01"), inUseLetterId: lid(book, use) });
    for (const [i, [name, created, g, includes, compIds, f]] of b.letters.entries()) {
      await put(`versions/${lid(book, i)}`, { id: lid(book, i), userId: uid, manuscriptId: book, componentType: "Query Letter", versionName: name, createdDate: noon(created),
        status: f.retired ? "Retired" : "Active", contentType: "ref", fileAttached: false, ...(includes.length ? { includes } : {}), ...(compIds.length ? { compIds } : {}) });
      let k = 0;
      for (const [gi, count] of g.entries()) {
        for (let c = 0; c < count; c++, k++) {
          const id = `ql9-q-${qn++}`;
          const sent = day(created, 3 + k);
          const doc = { id, userId: uid, manuscriptId: book, agentId: `ql9-ag-${qn % AGENTS}`, packageId: "", status: STATUS[gi], dateSent: noon(sent),
            sendMethod: "Email", personalisationNotes: "", sentVersions: [lid(book, i)] };
          if (DATE_FIELD[gi]) { doc[DATE_FIELD[gi]] = noon(day(sent, 20)); doc.lastStatusChange = noon(day(sent, 20)); doc.hasAgentResponded = true; }
          await put(`queries/${id}`, doc);
        }
      }
    }
  }
  if (inBatch) await batch.commit();
  return { wiped, written };
}

/* ── the facts, by this file's own rules (see the header) ── */
function facts() {
  const out = {};
  for (const [book, b] of Object.entries(BOOKS)) {
    const use = b.letters.findIndex((l) => l[5].use);
    const rows = b.letters.map(([name, created, g, includes, compIds, f], i) => ({
      id: lid(book, i), name, created, retired: !!f.retired, inUse: i === use,
      sent: g[0] + g[1] + g[2] + g[3], more: g[0] + g[1], groups: { full: g[0], partial: g[1], waiting: g[2], closed: g[3] },
      includes, comps: compIds.map((c) => COMPS.find((x) => x.id === c).title),
    }));
    const live = rows.filter((r) => !r.retired);
    /* the list's own order: in use first, then newest saved */
    const list = [...live].sort((a, b) => (a.inUse ? -1 : b.inUse ? 1 : b.created.localeCompare(a.created)));
    const at = new Map(list.map((r, i) => [r.id, i]));
    const tier = (r) => (r.sent >= 10 ? 0 : r.sent > 0 ? 1 : 2);
    const order = [...live].sort((a, b) => tier(a) - tier(b)
      || (tier(a) === 0 ? b.more / b.sent - a.more / a.sent : 0)
      || b.sent - a.sent || at.get(a.id) - at.get(b.id));
    const judged = order.filter((r) => tier(r) === 0);
    const lead = !live.some((r) => r.sent) ? "None of your letters has gone out yet. Once they have, this is where you’ll see them side by side."
      : !judged.length ? "It’s too soon to compare. A letter needs 10 queries sent before its numbers mean much."
        : judged.length === 1 ? `${judged[0].name} is the only letter with enough sent to judge: ${judged[0].more} of ${judged[0].sent} asked for more. The others need 10 queries sent each.`
          : `${judged[0].name} is getting the most requests so far.`;
    out[book] = { title: b.title, rows, live: live.length, order: order.map((r) => r.id), lead, retired: rows.filter((r) => r.retired).map((r) => r.id), shown: live.length >= 2 };
  }
  return out;
}

const cmd = process.argv[2];
if (cmd === "seed") { const r = await seed(); console.log(JSON.stringify(r)); process.exit(0); }
else if (cmd === "facts") { console.log(JSON.stringify(facts())); process.exit(0); }
else if (cmd) { console.error(`unknown command ${cmd}`); process.exit(2); }
