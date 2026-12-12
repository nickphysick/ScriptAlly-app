/**
 * Materials overview v1 — the Busy fixture for `materialsOverview.measure.ts`. EMULATOR ONLY (demo-scriptally; refused
 * anywhere else).
 *
 *   node tests/e2e/movEmu.mjs busy      clone "The Smoke Test" (seed-ms-1) as "The Busy Fixture" (busy-ms): seven
 *                                       versions, seven packages (one version each), the queries spread across them,
 *                                       with their activity so every result derives
 *   node tests/e2e/movEmu.mjs remove    delete every doc `busy` wrote (ids ending "-busy" or starting "busy-")
 *
 * ⚠️ EVERY e2e:emu RUN IMPORTS THE COMMITTED SNAPSHOT AND EXPORTS NOTHING, so neither command can leave residue for the
 *    next run; the spec still removes what it wrote in the same run (a measurement that writes restores).
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { assertTarget, EMULATOR_HOSTS, EMULATOR_PROJECT, ROOT } from "./fsTarget.mjs";

assertTarget(EMULATOR_PROJECT);
process.env.FIRESTORE_EMULATOR_HOST = EMULATOR_HOSTS.firestore;
const require = createRequire(resolve(ROOT, "functions/package.json"));
const admin = require("firebase-admin");
const db = admin.initializeApp({ projectId: EMULATOR_PROJECT }, "mov-emu").firestore();
const H = JSON.parse(readFileSync(resolve(ROOT, "tests/emulator-seed/harness.json"), "utf8"));
const U = `users/${H.uid}`;
const SUF = "-busy";
const COLLECTIONS = ["manuscripts", "versions", "packages", "queries", "activities", "activity"];

async function remove() {
  let n = 0;
  for (const c of COLLECTIONS) {
    const s = await db.collection(`${U}/${c}`).get();
    /* batched (v3): one delete at a time took past the spec's 120s after a long run */
    const mine = s.docs.filter((d) => d.id.endsWith(SUF) || d.id.startsWith("busy-"));
    for (let i = 0; i < mine.length; i += 400) {
      const b = db.batch();
      for (const d of mine.slice(i, i + 400)) b.delete(d.ref);
      await b.commit();
    }
    n += mine.length;
  }
  return n;
}

async function busy() {
  await remove();
  const docs = H.docs;
  let n = 0;
  const put = async (path, v) => { await db.doc(path).set(v); n++; };
  const src = Object.entries(docs).find(([p]) => p.endsWith("/manuscripts/seed-ms-1"))[1];
  const NAMES = ["First draft", "Second draft", "Prologue cut", "Third draft", "Flashback cut", "Fourth draft", "Final pass"];
  const bookVersions = NAMES.map((name, i) => ({ id: `bv-b${i + 1}`, name, createdDate: `2026-0${i + 2}-0${i + 1}`, kind: "revision", ...(i % 2 ? { note: `Redraft ${i + 1}` } : {}) }));
  await put(`${U}/manuscripts/busy-ms`, { ...src, id: "busy-ms", title: "The Busy Fixture", bookVersions, activePackageId: "busy-pkg-7" });

  for (const [, v] of Object.entries(docs).filter(([p, v]) => p.includes("/versions/") && v.manuscriptId === "seed-ms-1")) {
    await put(`${U}/versions/${v.id}${SUF}`, { ...v, id: v.id + SUF, manuscriptId: "busy-ms" });
  }
  const PK = ["UK agents", "New round", "Spring list", "US agents", "Short synopsis set", "Referral round", "Autumn list"];
  const LET = ["seed-mat-ql1", "seed-mat-ql2", "seed-mat-ql3", "seed-mat-ql4"];
  for (let i = 0; i < 7; i++) await put(`${U}/packages/busy-pkg-${i + 1}`, {
    id: `busy-pkg-${i + 1}`, packageName: PK[i], manuscriptId: "busy-ms", userId: H.uid, status: "Active",
    bookVersionId: `bv-b${i + 1}`, queryLetterVersionId: LET[i % 4] + SUF, synopsisVersionId: "seed-mat-syn" + SUF,
    samplePagesVersionId: "seed-mat-pag" + SUF, createdDate: `2026-0${i + 2}-10T10:00:00.000Z`,
  });

  const qs = Object.entries(docs).filter(([p, v]) => p.includes("/queries/") && v.manuscriptId === "seed-ms-1").map(([, v]) => v);
  const qmap = new Map(qs.map((q, i) => [q.id, { id: q.id + SUF, pkg: `busy-pkg-${(i % 7) + 1}` }]));
  for (const q of qs) {
    const m = qmap.get(q.id);
    /* the sent record names seed-ms-1's packages and letters: dropped, so the query resolves through its package */
    const { sentPackageId, sentPackageEdition, sentVersions, sentPackageName, sentMaterials, ...rest } = q;
    await put(`${U}/queries/${m.id}`, { ...rest, id: m.id, manuscriptId: "busy-ms", packageId: m.pkg });
  }
  for (const c of ["activities", "activity"]) {
    for (const [p, v] of Object.entries(docs).filter(([p, v]) => p.includes(`/${c}/`) && qmap.has(v.queryId))) {
      const id = p.split("/").pop() + SUF;
      const { bookVersionId, packageId, ...rest } = v;
      await put(`${U}/${c}/${id}`, { ...rest, ...(v.id ? { id } : {}), queryId: qmap.get(v.queryId).id, manuscriptId: "busy-ms" });
    }
  }
  return n;
}

const cmd = process.argv[2];
if (cmd === "busy") console.log("wrote", await busy());
else if (cmd === "remove") console.log("removed", await remove());
else { console.error("usage: movEmu.mjs busy|remove"); process.exit(2); }
process.exit(0);
