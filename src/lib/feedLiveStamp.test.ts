/**
 * Feed live v1 · Phase 1 — `recordedAt` is stamped once, at create, by one helper, on LIVE writes only.
 *
 * The write sites are the Step 0 table (reports/feed-live-v1/REPORT.md). The LIVE ones spread `recordedNow()`; the
 * HISTORIC ones never do; an edit, a move or an undo's restore carries the stored row as it was.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import { resolve } from "path";
import { fakeStore, fakeFirestoreModule } from "../test/fakeFirestore";
vi.mock("firebase/firestore", () => fakeFirestoreModule);
import { writeActivity } from "./activityWrite";
import { ActivityType } from "../types";

const act = { activityType: ActivityType.AGENT_ADDED, description: "d", manuscriptId: "", queryId: "", date: "2026-12-03T12:00:00.000Z", details: "" };
const stored = (id: string) => fakeStore.docs.get(`users/u1/activities/${id}`) as Record<string, unknown> | undefined;
const src = (p: string) => readFileSync(resolve(__dirname, "../..", p), "utf8");
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

describe("writeActivity stamps recordedAt", () => {
  beforeEach(() => { fakeStore.reset(); });

  it("a LIVE write is stamped now, as a full ISO datetime", async () => {
    const before = Date.now();
    await writeActivity({} as never, "u1", { ...act, id: "a-live" });
    const r = stored("a-live")!;
    expect(r.recordedAt).toMatch(ISO);
    expect(new Date(r.recordedAt as string).getTime()).toBeGreaterThanOrEqual(before);
    /* the real day is untouched */
    expect(r.date).toBe(act.date);
  });

  it("a HISTORIC write is not stamped", async () => {
    await writeActivity({} as never, "u1", { ...act, id: "a-hist" }, { historic: true });
    expect(stored("a-hist")).toBeDefined();
    expect("recordedAt" in stored("a-hist")!).toBe(false);
  });

  it("a caller cannot pass its own value", async () => {
    await writeActivity({} as never, "u1", { ...act, id: "a-smuggle", recordedAt: "1999-01-01T00:00:00.000Z" } as never);
    expect(stored("a-smuggle")!.recordedAt).not.toBe("1999-01-01T00:00:00.000Z");
    await writeActivity({} as never, "u1", { ...act, id: "a-smuggle-h", recordedAt: "1999-01-01T00:00:00.000Z" } as never, { historic: true });
    expect("recordedAt" in stored("a-smuggle-h")!).toBe(false);
  });
});

describe("the write sites (Step 0 table)", () => {
  const db = src("src/lib/db.tsx");
  const body = (name: string) => {
    const at = db.indexOf(`  const ${name} = async`);
    expect(at, name).toBeGreaterThan(0);
    const next = db.indexOf("\n  const ", at + 10);
    return db.slice(at, next);
  };

  it("LIVE direct writes in db.tsx spread recordedNow()", () => {
    for (const fn of ["addQuery", "updateQueryStatus", "recordMaterialsSent"]) expect(body(fn), fn).toMatch(/recordedNow\(\)/);
  });

  it("LIVE direct writes elsewhere spread recordedNow()", () => {
    for (const p of [
      "src/lib/recordResponse.ts", "src/lib/saveQueryEdits.ts", "src/lib/queryActions/stepSaves.ts",
      "src/components/queryActions/journeys/OfferJourney.tsx", "src/lib/qc152Write.ts",
      /* Card replies v1 — Record a response's chase or note: the agent-reply entry's feed twin, as a plan */
      "src/lib/queryActions/respondStages.ts",
    ]) expect(src(p), p).toMatch(/recordedNow\(\)/);
    /* the Query Centre composer (Phase 4 found it unstamped): the told row and every other step it appends */
    expect(src("src/lib/qc152Write.ts").match(/\.\.\.recordedNow\(\)/g)?.length).toBe(2);
    /* both of stepSaves' writes */
    expect(src("src/lib/queryActions/stepSaves.ts").match(/recordedNow\(\)/g)?.length).toBe(2);
  });

  it("an imported query seeds nothing (its rows are the import's), and an imported history row is historic", () => {
    expect(src("src/lib/addQueryShape.ts")).toMatch(/return !opts\?\.imported;/);
    expect(body("addQuery")).toMatch(/if \(!seedsOwnHistory\(opts\)\) return \[\];\s*\n\s*const logged = recordedNow\(\);/);
    expect(src("src/components/ImportCsv.tsx")).toMatch(/addActivity\(actData, \{ historic: true \}\)/);
  });

  it("HISTORIC writers never stamp", () => {
    /* the email import is an import: "Import no clock" (importNoClock.test.ts) already forbids it the clock */
    for (const p of ["src/lib/importEvent.ts", "src/lib/smartImportCommit.ts", "src/lib/emailImportCommit.ts"]) expect(src(p), p).not.toMatch(/recordedAt|recordedNow/);
  });

  it("edits, moves and restores never stamp", () => {
    for (const fn of ["editActivity", "moveActivity", "deleteActivities"]) expect(body(fn), fn).not.toMatch(/recordedNow|recordedAt/);
  });

  it("a recorded reply's feed row carries the reply's real day, not the moment it was logged", () => {
    const rr = src("src/lib/recordResponse.ts");
    expect(rr).toMatch(/date: eventTime\.toDate\(\)\.toISOString\(\),/);
    expect(rr).not.toMatch(/date: new Date\(\)\.toISOString\(\)/);
  });

  /* ⚠️ THE CENSUS IS A SCAN, NOT A LIST (Phase 4: a hand-written list missed the Query Centre's whole write path).
     Every source file that names the global `activities` collection is classed here; a new one fails until it is. */
  it("every file that names the activities collection is classed", () => {
    const LIVE = new Set([
      "src/lib/activityWrite.ts", "src/lib/db.tsx", "src/lib/recordResponse.ts", "src/lib/saveQueryEdits.ts",
      "src/lib/queryActions/stepSaves.ts", "src/components/queryActions/journeys/OfferJourney.tsx", "src/lib/qc152Write.ts",
      "src/lib/queryActions/respondStages.ts",
    ]);
    /* writes only through writeActivity / addActivity, which stamp (or are told `historic`) */
    const VIA_HELPER = new Set(["src/lib/agentCardSave.ts", "src/components/ImportCsv.tsx"]);
    const HISTORIC = new Set(["src/lib/importEvent.ts", "src/lib/smartImportCommit.ts", "src/lib/emailImportCommit.ts"]);
    /* read, delete or restore a stored row as it was — never a create */
    const NO_CREATE = new Set([
      "src/components/todo/ToDoPage.tsx", "src/components/todo/useDockActivity.ts", "src/lib/cascade.ts", "src/lib/dashBreakdown.ts",
      "src/lib/dataExport.ts", "src/lib/entryDeleteWrite.ts", "src/lib/importMatcher.ts", "src/lib/nudgeUndo.ts", "src/lib/qc1522Write.ts",
      "src/lib/queryActions/respondSave.ts", "src/lib/queryActions/snapshot.ts", "src/lib/scoutStore.ts", "src/lib/todoTray.ts",
    ]);
    const root = resolve(__dirname, "../..");
    const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
      const p = `${d}/${n}`;
      return statSync(p).isDirectory() ? (n === "test" ? [] : walk(p)) : /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
    });
    const found = walk(`${root}/src`).map((p) => p.slice(root.length + 1))
      .filter((p) => /"activities"|activities\/\$\{|\/activities`/.test(src(p)));
    const unclassed = found.filter((p) => !LIVE.has(p) && !VIA_HELPER.has(p) && !HISTORIC.has(p) && !NO_CREATE.has(p));
    expect(unclassed, "class each new writer of the activities collection").toEqual([]);
    expect(found.length, "the scan finds the files").toBeGreaterThanOrEqual(20);
    for (const p of LIVE) expect(src(p), p).toMatch(/recordedNow\(\)/);
    for (const p of VIA_HELPER) expect(src(p), p).toMatch(/writeActivity|addActivity/);
    for (const p of HISTORIC) expect(src(p), p).not.toMatch(/recordedAt|recordedNow/);
    /* a no-create file never builds a row of its own: no set/add aimed at the collection */
    for (const p of NO_CREATE) expect(src(p), p).not.toMatch(/(setDoc|addDoc|batch\.set)\(\s*doc\([^)]*"activities"/);
  });

  it("nothing derives from it: recomputeQuery never reads it", () => {
    const rq = src("src/lib/recomputeQuery.ts");
    expect(rq).not.toMatch(/recordedAt/);
  });
});
