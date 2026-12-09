/**
 * Comparable titles v46 — the harness fixture (L3–L10; design-refs/comps-v46/). Its own manuscript and ids (`cp46-…`)
 * on the emulator's harness account, built from v32's fixture's shape. The comps' matching details are
 * src/lib/compMatch.fixture.ts's, field for field (the unit locks L1 and L2 read the same six).
 *
 *   · the manuscript: literary fiction (also fits crime), Adult, 92,000 words, Contemporary, Ireland, Coastal
 *   · 6 comps, stored in this order (the writer's order):
 *       Last Crossing (film)  6 of 8   Recommended, alongside a book   in the current letter (draft)
 *       The Tidewater Line    9 of 10  Recommended                     RANKED: 11 queries, 4 asked (36%)
 *       Salt Road             7 of 10  A household name                RANKED: 5 queries, 1 asked (20%)
 *       Bright Water          5 of 10  Needs its genre                 in the current letter (draft)
 *       Kestrel Hour (2019)   5 of 10  Came out in 2019                not used
 *       Blank                 0 of 10  Needs a few details             not used
 *   · 5 query letters:
 *       v1 "Query letter v1"        SENT, nothing recorded, 3 queries      → the reminder (oldest first)
 *       op "Opening pages letter"   SENT, nothing recorded, 2 queries      → the next reminder
 *       v2 "Query letter v2"        SENT [Tidewater], 6 queries, 3 asked
 *       hf "Hook-first"             SENT [Tidewater, Salt Road], 5 queries, 1 asked
 *       v3 "Query letter v3"        NOT SENT [Last Crossing, Bright Water]  → IN USE (inUseLetterId)
 *
 *   node tests/e2e/seedComps46.mjs             # (re)write it — delete-before-write
 *   node tests/e2e/seedComps46.mjs --restore   # delete everything it wrote (and every cover file it can see)
 *   node tests/e2e/seedComps46.mjs --dump      # {"comps":[…],"letters":{…}} as stored
 *   node tests/e2e/seedComps46.mjs --empty     # also write `cp46-ms-empty` (no comps)
 *   node tests/e2e/seedComps46.mjs --many      # comps v61 P6: eight plain comps more on `cp46-ms` (14 in all, still 2 out)
 *   node tests/e2e/seedComps46.mjs --one       # comps v61 P6: also write `cp61-ms-one` ("The Single Comp", one comp)
 *   node tests/e2e/seedComps46.mjs --unsent    # comps v61 P6: also write `cp61-ms-unsent` ("The Unsent Three", 3 comps, no letters)
 *   node tests/e2e/seedComps46.mjs --nopub     # comps v78 check e: one book more on `cp46-ms` with a year and NO publisher
 *                                              # ("Harbour Song", not letter-ready), for Choose its comps' "Anything missing?"
 *
 * ⚠️ EMULATOR ONLY: `targetEnv()` is the demo project unless ALLOW_LIVE_FIRESTORE is set, and this pack never sets it.
 */
import { targetEnv, TARGET_PROJECT } from "./fsTarget.mjs";
import { readFileSync, existsSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc, deleteDoc, getDoc, getDocs, collection, query, where } from "firebase/firestore";

const env = (file) => Object.fromEntries(
  readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }),
);
const dev = targetEnv();
const local = existsSync(".env.local") ? env(".env.local") : {};
const PROJECT = dev.VITE_FIREBASE_PROJECT_ID;
if (PROJECT !== TARGET_PROJECT) throw new Error(`Refusing to seed "${PROJECT}".`);
const PASSWORD = process.env.SA_E2E_PASSWORD ?? local.SA_E2E_PASSWORD;
if (!PASSWORD) throw new Error("No SA_E2E_PASSWORD in .env.local");
const app = initializeApp({ apiKey: dev.VITE_FIREBASE_API_KEY, authDomain: dev.VITE_FIREBASE_AUTH_DOMAIN, projectId: PROJECT, appId: dev.VITE_FIREBASE_APP_ID });
const db = getFirestore(app);
const { user } = await signInWithEmailAndPassword(getAuth(app), process.env.SA_E2E_EMAIL ?? "harness@scriptally.test", PASSWORD);
const uid = user.uid;
const at = (...p) => doc(db, "users", uid, ...p);

export const MS = "cp46-ms";
export const MS_EMPTY = "cp46-ms-empty";
export const MS_ONE = "cp61-ms-one", MS_UNSENT = "cp61-ms-unsent";
/* comps v61 P6: plain comps (no details, no letters) for the slim row's count line */
const plain = (id, title) => ({ id, title, author: "A. Writer", year: 2022, source: "user" });
const MORE61 = Array.from({ length: 8 }, (_, i) => plain(`cmp_cp61m${i + 1}`, `Extra comp ${i + 1}`));
const L1 = "cp46-let-1", LO = "cp46-let-op", L2 = "cp46-let-2", LH = "cp46-let-hf", L3 = "cp46-let-3", SYN = "cp46-syn-1";
const day = (d) => `${d}T12:00:00.000Z`;
const IE = { period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal" };

const COMPS = [
  { id: "cmp_cp46last", title: "Last Crossing", author: "dir. Tom Arden", publisher: "Film4", year: 2023, media: "film", genre: "crime", ...IE, fame: "mid", shares: { premise: true, tone: true, themes: true }, note: "One crossing, real time.", source: "user" },
  { id: "cmp_cp46tide", title: "The Tidewater Line", author: "R. Okafor", publisher: "Harvill", year: 2021, genre: "literary-fiction", ageCategory: "Adult", wordCount: 88000, ...IE, fame: "mid", shares: { readership: true, premise: true, voice: true, themes: true }, note: "A whole novel on one day on the water.", source: "user" },
  { id: "cmp_cp46salt", title: "Salt Road", author: "Imogen Hale", publisher: "Faber", year: 2023, genre: "crime", ageCategory: "Adult", wordCount: 95000, ...IE, fame: "big", shares: { premise: true, tone: true }, source: "user" },
  { id: "cmp_cp46brit", title: "Bright Water", author: "Aoife Brennan", publisher: "Tinder Press", year: 2024, ageCategory: "Adult", ...IE, fame: "mid", shares: { tone: true, themes: true }, source: "user" },
  { id: "cmp_cp46kest", title: "Kestrel Hour", author: "D. Lindqvist", publisher: "Orion", year: 2019, genre: "literary-fiction", ageCategory: "Adult", wordCount: 101000, period: "Contemporary", settingCountry: "Sweden", settingKind: "Rural", fame: "mid", shares: { voice: true }, source: "user" },
  { id: "cmp_cp46blnk", title: "Blank", author: "A. Nother", publisher: "Picador", year: 2024, source: "user" },
];
const LETTERS = [
  { id: L1, versionName: "Query letter v1", createdDate: day("2026-03-01") },
  { id: LO, versionName: "Opening pages letter", createdDate: day("2026-04-15") },
  { id: L2, versionName: "Query letter v2", createdDate: day("2026-05-20"), compIds: ["cmp_cp46tide"] },
  { id: LH, versionName: "Hook-first", createdDate: day("2026-06-10"), compIds: ["cmp_cp46tide", "cmp_cp46salt"] },
  { id: L3, versionName: "Query letter v3", createdDate: day("2026-09-25"), compIds: ["cmp_cp46last", "cmp_cp46brit"] },
];
const PKGS = [
  { id: "cp46-pkg-1", packageName: "Original", letter: L1 },
  { id: "cp46-pkg-op", packageName: "Opening", letter: LO },
  { id: "cp46-pkg-2", packageName: "Standard", letter: L2 },
  { id: "cp46-pkg-hf", packageName: "Hook", letter: LH },
];
/* [n, name, agency, status, sent, package] — every query resolves through its package's letter */
const Q = [
  ["01", "Eleanor Whitfield", "Greenfield Literary", "Rejected", "2026-03-14", "cp46-pkg-1"],
  ["02", "William Tan", "Penrose & Lyle", "Queried", "2026-03-20", "cp46-pkg-1"],
  ["03", "Priya Raman", "Raman & Rowe", "Queried", "2026-03-21", "cp46-pkg-1"],
  ["04", "Daniel O’Rourke", "Inkwell & Stone", "Queried", "2026-04-20", "cp46-pkg-op"],
  ["05", "Sophie Dunn", "Ashgrove Literary", "Rejected", "2026-04-22", "cp46-pkg-op"],
  ["06", "Clara Beaumont", "Harbour Lane", "Partial Requested", "2026-06-02", "cp46-pkg-2"],
  ["07", "Marcus Reed", "Bloomsbury Quill", "Full Requested", "2026-06-10", "cp46-pkg-2"],
  ["08", "Tom Ellery", "Ellery & Finch", "Offer", "2026-06-22", "cp46-pkg-2"],
  ["09", "Jonathan Marsh", "The Marsh Agency", "Rejected", "2026-06-24", "cp46-pkg-2"],
  ["10", "Aisha Kapoor", "The Lantern Agency", "Queried", "2026-06-25", "cp46-pkg-2"],
  ["11", "Hester Quinn", "Quinn Literary", "Rejected", "2026-06-26", "cp46-pkg-2"],
  ["12", "Aidan Keane", "Keane Literary", "Partial Requested", "2026-07-14", "cp46-pkg-hf"],
  ["13", "Dev Ghosh", "Lantern House", "Queried", "2026-07-15", "cp46-pkg-hf"],
  ["14", "Hattie Bell", "Bell Rowan", "Rejected", "2026-07-16", "cp46-pkg-hf"],
  ["15", "Iona Craig", "Craig & Mull", "Rejected", "2026-07-17", "cp46-pkg-hf"],
  ["16", "Noel Tierney", "Tierney Associates", "Queried", "2026-07-18", "cp46-pkg-hf"],
];
const agentId = (n) => `cp46-agent-${n}`, queryId = (n) => `cp46-q-${n}`;

async function clean() {
  for (const [n] of Q) { await deleteDoc(at("queries", queryId(n))); await deleteDoc(at("agents", agentId(n))); }
  const mine = await getDocs(query(collection(db, "users", uid, "versions"), where("manuscriptId", "==", MS)));
  for (const d of mine.docs) await deleteDoc(d.ref);
  for (const p of PKGS) await deleteDoc(at("packages", p.id));
  for (const id of [MS, MS_EMPTY, MS_ONE, MS_UNSENT]) {
    const feed = await getDocs(query(collection(db, "users", uid, "activities"), where("manuscriptId", "==", id)));
    for (const d of feed.docs) await deleteDoc(d.ref);
    await deleteDoc(at("manuscripts", id));
  }
}
const ms = (id, comps, extra = {}) => ({
  id, userId: uid, title: "Murphy’s Day Out", genre: "literary-fiction", subGenres: ["crime"], ageCategory: "Adult", wordCount: 92000, logline: "",
  status: "Querying", statusChangedDate: "2026-03-01", comps, shelved: false, ...IE, ...extra,
});

if (process.argv.includes("--dump")) {
  const m = await getDoc(at("manuscripts", MS));
  const letters = {};
  const vs = await getDocs(query(collection(db, "users", uid, "versions"), where("manuscriptId", "==", MS)));
  for (const d of vs.docs) if (d.data().componentType === "Query Letter") letters[d.id] = { name: d.data().versionName, compIds: d.data().compIds ?? null };
  console.log(JSON.stringify({ uid, comps: m.exists() ? (m.data().comps ?? []) : null, letters }));
  process.exit(0);
}
await clean();
if (process.argv.includes("--restore")) { console.log("removed the comps v46 fixture"); process.exit(0); }

const put = (path, data) => setDoc(at(...path), data).catch((e) => { console.error(`DENIED writing ${path.join("/")}: ${e.code}`); throw e; });
/* comps v78: a book a letter cannot name yet (no publisher) */
const NOPUB78 = { id: "cmp_cp78nopb", title: "Harbour Song", author: "M. Doyle", year: 2022, source: "user" };
const base = process.argv.includes("--many") ? [...COMPS, ...MORE61] : COMPS;
await put(["manuscripts", MS], ms(MS, process.argv.includes("--nopub") ? [...base, NOPUB78] : base, { inUseLetterId: L3 }));
if (process.argv.includes("--empty")) await put(["manuscripts", MS_EMPTY], ms(MS_EMPTY, []));
if (process.argv.includes("--one")) await put(["manuscripts", MS_ONE], ms(MS_ONE, [plain("cmp_cp61one", "Only One")], { title: "The Single Comp" }));
if (process.argv.includes("--unsent")) await put(["manuscripts", MS_UNSENT], ms(MS_UNSENT, [1, 2, 3].map((n) => plain(`cmp_cp61u${n}`, `Unsent comp ${n}`)), { title: "The Unsent Three" }));
for (const l of LETTERS) {
  await put(["versions", l.id], {
    id: l.id, manuscriptId: MS, userId: uid, componentType: "Query Letter", versionName: l.versionName, fileAttached: false,
    createdDate: l.createdDate, contentType: "text", contentDraft: "Dear agent,", wordCount: 2, ...(l.compIds ? { compIds: l.compIds } : {}),
  });
}
await put(["versions", SYN], { id: SYN, manuscriptId: MS, userId: uid, componentType: "Synopsis", versionName: "Synopsis, 1 page", fileAttached: false, createdDate: day("2026-03-01"), contentType: "text", contentDraft: "It begins on the water.", wordCount: 5 });
for (const p of PKGS) {
  await put(["packages", p.id], {
    id: p.id, manuscriptId: MS, userId: uid, packageName: p.packageName, queryLetterVersionId: p.letter, synopsisVersionId: SYN, samplePagesVersionId: "",
    status: "Active", createdDate: day("2026-03-02"),
  });
}
for (const [n, name, agency, status, sent, pkg] of Q) {
  await put(["agents", agentId(n)], {
    id: agentId(n), userId: uid, name, agency, email: "", website: "", genres: ["Literary fiction"], mswlNotes: "", submissionStatus: "Open",
    submissionMethod: "Email", materialsWanted: ["Query Letter", "Synopsis"], dateAdded: day("2026-02-01"), lastCheckedDate: day("2026-02-01"), notes: "",
  });
  await put(["queries", queryId(n)], {
    id: queryId(n), userId: uid, manuscriptId: MS, agentId: agentId(n), status, dateSent: day(sent), personalisationNotes: "", sendMethod: "Email",
    packageId: pkg, ...(status !== "Queried" ? { lastStatusChange: day(sent) } : {}),
  });
}
console.log(`comps v46 fixture ready: ${MS} · ${COMPS.length} comps · ${LETTERS.length} letters · ${PKGS.length} packages · ${Q.length} queries`);
process.exit(0);
