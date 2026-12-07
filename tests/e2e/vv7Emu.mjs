/**
 * Versions v7 — the VV7 locks' emulator fixture (v6's vv6Emu.mjs, extended; v6's was deleted with its locks). EMULATOR ONLY (demo-scriptally; refused anywhere else).
 *
 *   node tests/e2e/vv7Emu.mjs seed        write every vv7- document on the harness account (wipes vv7- first)
 *   node tests/e2e/vv7Emu.mjs facts       what the page should show, worked out HERE from the raw documents
 *   node tests/e2e/vv7Emu.mjs ms [id]     one manuscript document, keys sorted (Undo's exact check)
 *   node tests/e2e/vv7Emu.mjs q <id>      one query's id and bookVersionId (VV7-17's Undo check)
 *   node tests/e2e/vv7Emu.mjs reset vv7-pre   vv7-pre's manuscript back as seeded (VV11-14 restores its first save)
 *   node tests/e2e/vv7Emu.mjs founding on|off   the harness account's founding flag (users/{uid}/private/entitlement),
 *                                         which the founding writer band reads; the server writes it in real life
 *
 * Three books, the ref's three states (design-refs/versions-v6, its `seed()`; names, dates and figures invented):
 *   · vv7-ms     "everyday": Original 14 sent (9 replied, 1 asked for more), Prologue cut 12 (8/3, 1 full),
 *                Fast-paced opening IN USE 9 (4/3, 1 full), World-building first 6 (5/0), Dual timeline unsent;
 *                plus 4 queries with no version recorded (the notice), and one Withdrawn query each on Original and
 *                Prologue cut (listed on the timeline, never counted).
 *   · vv7-early  "just started": Original 14 (9/1) and Prologue cut IN USE with 3 sent (1/1) — one ranked version.
 *   · vv7-early  "just started" (screen 10 only): Original 8 sent (5/1) and Prologue cut IN USE with 3 sent (1/1).
 *   · vv7-fresh  "day one": no versions, no queries.
 *   · vv7-pre    "first save" (screen 12 only): no versions, 6 queries already out.
 *   · vv7-gap    Versions v11's batches (VV11-10): queries 2, 5 and 12 days apart, and two exactly 7 days apart.
 *
 * ⚠️ EVERY e2e:emu RUN IMPORTS THE COMMITTED SNAPSHOT AND EXPORTS NOTHING, so a seed lasts as long as this run's
 *    emulators and cannot leave residue for the next one.
 * ⚠️ FACTS ARE THIS FILE'S OWN ARITHMETIC over the raw documents, never lib/versionsV2's, so a page that agrees with
 *    them agrees with something it did not compute.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { assertTarget, EMULATOR_HOSTS, EMULATOR_PROJECT, ROOT } from "./fsTarget.mjs";

assertTarget(EMULATOR_PROJECT);
process.env.FIRESTORE_EMULATOR_HOST = EMULATOR_HOSTS.firestore;
const require = createRequire(resolve(ROOT, "functions/package.json"));
const admin = require("firebase-admin");
const db = admin.initializeApp({ projectId: EMULATOR_PROJECT }, "vv7-emu").firestore();
const { Timestamp } = admin.firestore;
const { uid } = JSON.parse(readFileSync(resolve(ROOT, "tests/emulator-seed/harness.json"), "utf8"));
const U = (p) => db.doc(`users/${uid}/${p}`);
const noon = (day) => `${day}T12:00:00.000Z`;
const sortKeys = (o) => Array.isArray(o) ? o.map(sortKeys) : o && typeof o === "object" && !(o instanceof Timestamp) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sortKeys(o[k])])) : o;

export const MS = "vv7-ms", EARLY = "vv7-early", FRESH = "vv7-fresh", PRE = "vv7-pre", GAP = "vv7-gap";
const NAMES = [["Odile Fenn", "Fenn Literary"], ["Barnaby Cole", "Cole & Pike"], ["Ruth Amari", "Amari Agency"], ["Theo Lansing", "Lansing House"],
  ["Mina Sato", "Sato Literary"], ["Ewan Price", "Price & Holt"], ["Clara Voss", "Voss Books"], ["Idris Lake", "Lake Associates"],
  ["Frieda Moss", "Moss Literary"], ["Gil Hartley", "Hartley Agency"], ["Hana Ito", "Ito & Grey"], ["Joel Ferrer", "Ferrer Lit"]];

/* a version's queries: [sent, replied (incl. asked), asked for more, of those the full] — the ref's everyday figures */
const BOOKS = {
  [MS]: {
    title: "The Salt Ledger",
    versions: [
      { n: 0, name: "Original", parent: null, saved: "2026-05-12", q: [14, 9, 1, 0] },
      { n: 1, name: "Prologue cut", parent: 0, saved: "2026-07-03", q: [12, 8, 3, 1], changes: ["Cut the prologue", "Opened on chapter one"], words: 89500 },
      { n: 2, name: "Fast-paced opening", parent: 1, saved: "2026-10-02", q: [9, 4, 3, 1], changes: ["Moved the harbour scene to page 1", "Stated the premise on page 3", "Trimmed chapter two"], words: 89100, use: true },
      { n: 3, name: "World-building first", parent: 0, saved: "2026-07-20", q: [6, 5, 0, 0], changes: ["Added a passage of world-building before chapter one"], words: 93200 },
      { n: 4, name: "Dual timeline", parent: 2, saved: "2026-11-14", q: [0, 0, 0, 0], changes: ["Alternated the two timelines from chapter one"], words: 90400 },
      { n: 5, name: "Present tense", parent: 1, saved: "2026-07-25", q: [5, 3, 1, 0], changes: ["Rewrote chapter one in the present tense"], words: 89800, archived: "2026-09-30" },
    ],
    unrecorded: 4,
  },
  [EARLY]: {
    title: "The Salt Road",
    versions: [
      { n: 0, name: "Original", parent: null, saved: "2026-09-20", q: [8, 5, 1, 0] },
      { n: 1, name: "Prologue cut", parent: 0, saved: "2026-11-04", q: [3, 1, 1, 0], changes: ["Cut the prologue", "Opened on chapter one"], words: 89500, use: true },
    ],
    unrecorded: 0,
  },
  /* Versions v11 (VV11-10): batches by month. Original's four queries go out on 2, 4, 9 and 21 June, 2, 5 and 12 days
     apart (two batches, 3 and 1; the first asked for more once). Original is saved on 28 May (v11.1 ruling 4): its save
     month is earlier than its first batch's, so the columns open on the save month — vv7-ms is the other way round; Shorter opening's two go out exactly 7 days apart (two
     batches of 1 — a 7-day rule would make one). Every query is stamped (`days` given), none counted by date. */
  [GAP]: {
    title: "The Salt Marsh",
    versions: [
      { n: 0, name: "Original", parent: null, saved: "2026-05-28", q: [4, 2, 1, 0], days: ["2026-06-02", "2026-06-04", "2026-06-09", "2026-06-21"] },
      { n: 1, name: "Shorter opening", parent: 0, saved: "2026-08-01", q: [2, 1, 1, 0], days: ["2026-08-03", "2026-08-10"], changes: ["Cut the first scene"], words: 88000, use: true },
    ],
    unrecorded: 0,
  },
};

async function wipe() {
  let n = 0;
  for (const c of ["activities", "agents", "manuscripts", "queries"]) {
    const s = await db.collection(`users/${uid}/${c}`).get();
    for (const d of s.docs) {
      if (!d.id.startsWith("vv7-")) continue;
      if (c === "queries") for (const a of (await d.ref.collection("activity").get()).docs) await a.ref.delete();
      await d.ref.delete(); n++;
    }
  }
  return n;
}

const day = (base, k) => new Date(Date.parse(`${base}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
let qn = 0;
/* Versions v8 (VV8-9): the sample each query went with — every query has one, alternating 10 pages / 3 chapters /
   5,000 words by query number, so a column's opening-sample counts sum to its sent */
const OPENING = [{ type: "pages", quantity: 10 }, { type: "chapters", quantity: 3 }, { type: "words", quantity: 5000 }];
async function query(book, stamp, sent, steps, status) {
  const id = `vv7-q-${qn++}`;
  const open = OPENING[qn % OPENING.length];
  const partialSent = steps.some((s) => s[0] === "Partial Sent");
  const ag = qn % NAMES.length;
  const at = (st) => steps.find((s) => s[0] === st)?.[1];
  await U(`queries/${id}`).set({
    id, userId: uid, manuscriptId: book, agentId: `vv7-ag-${ag}`, packageId: "", status, dateSent: noon(sent), personalisationNotes: "", sendMethod: "Email",
    ...(stamp ? { bookVersionId: stamp } : {}),
    /* Versions v8 follow-up: every seventh query has no sample recorded ("No sample recorded") */
    materialsWanted: qn % 7 === 0 ? [{ material: "Query Letter" }] : [{ material: "Query Letter" }, { material: "Sample Pages", ...open }],
    ...(partialSent ? { materialsRequestedType: "pages", materialsRequestedQuantity: 50 } : {}),
    ...(at("Partial Requested") ? { partialRequestedDate: noon(at("Partial Requested")) } : {}),
    ...(at("Full Requested") ? { fullRequestedDate: noon(at("Full Requested")) } : {}),
    ...(at("Rejected") ? { rejectedDate: noon(at("Rejected")) } : {}),
    ...(steps.length ? { lastStatusChange: noon(steps[steps.length - 1][1]), hasAgentResponded: true } : {}),
  });
  for (const [st, d] of [["Queried", sent], ...steps]) {
    const slug = st.toLowerCase().replace(/[^a-z]+/g, "-");
    await U(`queries/${id}/activity/act-status-${slug}-${id}`).set({ type: st, resultingStatus: st, createdAt: Timestamp.fromMillis(Date.parse(noon(d))), note: st, queryId: id, reconstructed: true });
    const fid = `vv7-act-${id}-${slug}`;
    await U(`activities/${fid}`).set({ id: fid, userId: uid, queryId: id, manuscriptId: book, activityType: st === "Queried" ? "Query Sent" : "Status Changed",
      description: st === "Queried" ? `Query sent to ${NAMES[ag][0]} at ${NAMES[ag][1]}` : `${st} — ${NAMES[ag][0]}`, date: noon(d), details: "", resultingStatus: st });
  }
}

/** vv7-pre's manuscript as seeded: no versions (also `reset`, after VV11-14's first save) */
const preDoc = () => U(`manuscripts/${PRE}`).set({ id: PRE, userId: uid, title: "The Salt Road (day one)", genre: "Thriller", ageCategory: "Adult", wordCount: 92000, logline: "A road, a ledger, a tide.",
  comps: [], status: "Querying", statusChangedDate: noon("2026-09-01") });

async function seed() {
  const wiped = await wipe();
  for (let i = 0; i < NAMES.length; i++) {
    await U(`agents/vv7-ag-${i}`).set({ id: `vv7-ag-${i}`, userId: uid, name: NAMES[i][0], agency: NAMES[i][1], email: "", website: "", genres: ["Thriller"], mswlNotes: "",
      submissionStatus: "Open", responseTimeWeeks: 8, submissionMethod: "Email", materialsRequired: [], createdDate: noon("2026-01-02") });
  }
  for (const [book, b] of Object.entries(BOOKS)) {
    const vid = (n) => `${book}-bv-${n}`;
    const use = b.versions.find((v) => v.use);
    await U(`manuscripts/${book}`).set({ id: book, userId: uid, title: b.title, genre: "Thriller", ageCategory: "Adult", wordCount: 92000, logline: "A harbour, a ledger, a tide.",
      comps: [], status: "Querying", statusChangedDate: noon("2026-05-01"),
      bookVersions: b.versions.map((v) => ({ id: vid(v.n), name: v.name, kind: v.n ? "revision" : "initial", createdDate: v.saved, num: v.n,
        ...(v.n ? { parentId: vid(v.parent), changes: v.changes, wordCount: v.words } : { original: true }),
        ...(v.archived ? { archived: true, archivedDate: v.archived } : {}) })),
      inUseBookVersionId: vid(use.n), bookVersionSeq: Math.max(...b.versions.map((v) => v.n)) });
    for (const v of b.versions) {
      const [sent, rep, more, full] = v.q;
      for (let k = 0; k < sent; k++) {
        /* Original's queries go out BEFORE it was saved and carry no stamp (counted by date); the rest are stamped */
        const s = v.days ? v.days[k] : v.n ? day(v.saved, k + 1) : day("2026-03-01", k * 3);
        const r = day(s, 12 + (k % 5) * 4);
        /* Versions v8 (VV8-9): the first one asked for more sends the partial (and, when the full was asked for, the
           full too), so "Samples sent" lists a partial and the full manuscript after a request */
        const sends = k === 0;
        const steps = k < full ? [["Partial Requested", r], ...(sends ? [["Partial Sent", day(r, 3)]] : []), ["Full Requested", day(r, 9)], ...(sends ? [["Full Sent", day(r, 12)]] : [])]
          : k < more ? [["Partial Requested", r], ...(sends ? [["Partial Sent", day(r, 3)]] : [])] : k < rep ? [["Rejected", r]] : [];
        const status = k < more || k < full ? steps[steps.length - 1][0] : k < rep ? "Rejected" : k % 2 ? "No Response" : "Queried";
        await query(book, v.n || v.days ? vid(v.n) : null, s, steps, status);
      }
    }
    for (let k = 0; k < b.unrecorded; k++) await query(book, null, day("2026-08-10", k * 6), [], "Queried");
  }
  await U(`manuscripts/${FRESH}`).set({ id: FRESH, userId: uid, title: "Dead Reckoning", genre: "Thriller", ageCategory: "Adult", wordCount: 70000, logline: "A navigator's last chart.",
    comps: [], status: "Querying", statusChangedDate: noon("2026-09-01") });
  await preDoc();
  for (let k = 0; k < 6; k++) await query(PRE, null, day("2026-09-21", k * 9), [], "Queried");
  /* Withdrawn (ruling 8, 3 Dec): one each on Original and Prologue cut, the two with more than six sent, so the open
     sheet's "Latest 6 of {n}" has one to leave out. Written LAST so every earlier query keeps its id and agent. */
  for (const [vn, d] of [[0, "2026-04-10"], [1, "2026-07-21"]]) await query(MS, `${MS}-bv-${vn}`, d, [["Withdrawn", day(d, 5)]], "Withdrawn");
  console.log(`seeded vv7 (${uid}) — wiped ${wiped}, wrote 5 books, ${NAMES.length} agents, ${qn} queries`);
}

/** Per book: each version's sent / replied / asked for more / asked for the full, from the raw documents. */
async function facts() {
  const out = {};
  const qsAll = (await db.collection(`users/${uid}/queries`).get()).docs.map((d) => d.data()).filter((q) => q.id.startsWith("vv7-"));
  const feed = (await db.collection(`users/${uid}/activities`).get()).docs.map((d) => d.data()).filter((a) => a.id.startsWith("vv7-"));
  const MORE = new Set(["Partial Requested", "Partial Sent", "Full Requested", "Full Sent", "Revise & Resubmit", "Resubmitted", "Offer", "Signed"]);
  const FULL = new Set(["Full Requested", "Full Sent", "Offer", "Signed"]);
  const hist = (q) => [q.status, ...feed.filter((a) => a.queryId === q.id).map((a) => a.resultingStatus)];
  for (const book of [MS, EARLY, FRESH, PRE, GAP]) {
    const ms = (await U(`manuscripts/${book}`).get()).data();
    const vs = ms.bookVersions ?? [];
    const orig = vs.find((v) => v.original);
    const of = (q) => vs.some((v) => v.id === q.bookVersionId) ? q.bookVersionId : orig && q.dateSent.slice(0, 10) <= orig.createdDate ? orig.id : null;
    const counted = qsAll.filter((q) => q.manuscriptId === book && q.status !== "Withdrawn");
    out[book] = {
      inUse: ms.inUseBookVersionId ?? null,
      unrecorded: counted.filter((q) => of(q) === null).length,
      versions: vs.map((v) => {
        const mine = counted.filter((q) => of(q) === v.id);
        const asked = mine.filter((q) => hist(q).some((s) => MORE.has(s)));
        return { id: v.id, num: v.num, name: v.name, original: !!v.original, archived: !!v.archived, parentId: v.parentId ?? null,
          saved: v.createdDate, changes: v.changes ?? [],
          sent: mine.length, replied: mine.filter((q) => hist(q).some((s) => s && s !== "Queried" && s !== "No Response" && s !== "Withdrawn")).length,
          more: asked.length, full: asked.filter((q) => hist(q).some((s) => FULL.has(s))).length,
          withdrawn: qsAll.filter((q) => q.manuscriptId === book && q.status === "Withdrawn" && of(q) === v.id).length,
          /* Versions v8: the opening samples by type:quantity, and the sends after a request, from the raw documents */
          opening: mine.reduce((o, q) => { const it = (q.materialsWanted ?? []).find((x) => x.material === "Sample Pages"); if (it) { const k = `${it.type}:${it.quantity}`; o[k] = (o[k] ?? 0) + 1; } return o; }, {}),
          noSample: mine.filter((q) => !(q.materialsWanted ?? []).some((x) => x.material === "Sample Pages")).length,
          partialSent: mine.filter((q) => hist(q).includes("Partial Sent")).length,
          fullSent: mine.filter((q) => hist(q).includes("Full Sent")).length };
      }),
    };
  }
  console.log(JSON.stringify(out));
}

const cmd = process.argv[2];
if (cmd === "seed") await seed();
else if (cmd === "facts") await facts();
else if (cmd === "reset" && process.argv[3] === PRE) { await preDoc(); console.log(`reset ${PRE}`); }
else if (cmd === "ms") console.log(JSON.stringify(sortKeys((await U(`manuscripts/${process.argv[3] ?? MS}`).get()).data() ?? null)));
else if (cmd === "q") { const d = (await U(`queries/${process.argv[3]}`).get()).data(); console.log(JSON.stringify(d ? { id: d.id, bookVersionId: d.bookVersionId ?? null } : null)); }
else if (cmd === "founding") { await U("private/entitlement").set({ founding: process.argv[3] !== "off" }, { merge: true }); console.log(`founding ${process.argv[3] !== "off"}`); }
else { console.error("usage: vv7Emu.mjs seed|facts|ms [id]|founding on|off"); process.exit(2); }
process.exit(0);
