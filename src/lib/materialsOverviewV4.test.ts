/**
 * Materials overview v4 (brief 3 of materials-four-tabs-v1, 11 Dec) — the Overview's two states and what the up-and-
 * running page shows. Every function here is pure and lives in lib/materialsOverview.ts; each was seen to fail first.
 */
import { describe, it, expect } from "vitest";
import { QueryStatus } from "../types";
import type { Manuscript, Query } from "../types";
import { overviewMode, overviewLine, OVERVIEW_LINE_NONE } from "./materialsOverview";

const ms = (x: Partial<Manuscript> = {}) => ({ id: "m1", title: "Murphy's Day Out", ...x }) as Manuscript;
const Q = (id: string, x: Partial<Query> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", agentId: "a1", status: QueryStatus.QUERIED, dateSent: "2026-05-01", ...x }) as Query;

describe("which state shows — day one until the first logged query", () => {
  it("no manuscript: day one", () => {
    expect(overviewMode(null, [Q("q1")])).toBe("day-one");
  });
  it("a manuscript with no query logged against it: day one (another book's queries do not count)", () => {
    expect(overviewMode(ms(), [])).toBe("day-one");
    expect(overviewMode(ms(), [Q("q1", { manuscriptId: "m2" })])).toBe("day-one");
  });
  it("from the first logged query: up and running — a withdrawn query was logged too", () => {
    expect(overviewMode(ms(), [Q("q1")])).toBe("running");
    expect(overviewMode(ms(), [Q("q1", { status: QueryStatus.WITHDRAWN })])).toBe("running");
  });
});

describe("the header's line", () => {
  it("names no book (Materials fixes v2: the container under it does), or says where things will live", () => {
    expect(overviewLine("Murphy's Day Out")).toBe("Everything you send to agents");
    expect(overviewLine(null)).toBe(OVERVIEW_LINE_NONE);
    expect(OVERVIEW_LINE_NONE).toBe("Everything you send to agents will live here");
  });
});

/* Nick's correction 6: every tile counts what its shelf counts */
import { materialsTallies, selectMaterialsOverview } from "./materialsOverview";
import { extrasOf } from "./packagesV26";
describe("Supplementary counts what the shelf counts (extrasOf)", () => {
  it("an extra with no name yet is on the shelf, so it is in the count", () => {
    const book = ms({ extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "  " }] } as Partial<Manuscript>);
    const o = selectMaterialsOverview({ ms: book, queries: [], materials: [], packages: [], agents: [], rows: new Map() });
    expect(o.extras.count).toBe(extrasOf(book).length);
    expect(materialsTallies([book], book, [], []).library).toBe(extrasOf(book).length);
  });
});

/* ══ Phase 3 · up and running ══════════════════════════════════════════════════════════════════════════════════ */
import { ComponentType } from "../types";
import type { BookVersion, CompTitle, ManuscriptVersion, SubmissionPackage } from "../types";
import {
  selectRunning, mostUsedLine, NONE_IN_USE, NONE_SAVED, type RunInput,
} from "./materialsOverview";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-11T12:00:00Z");
const BV = (n: number, x: Partial<BookVersion> = {}) =>
  ({ id: `v${n}`, name: `Draft ${n}`, num: n, changes: [], createdDate: `2026-0${n}-01`, ...x }) as unknown as BookVersion;
const L = (id: string, x: Partial<ManuscriptVersion> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: id, fileAttached: false, createdDate: "2026-01-01", ...x }) as ManuscriptVersion;
const SY = (id: string, x: Partial<ManuscriptVersion> = {}) => L(id, { componentType: ComponentType.SYNOPSIS, ...x });
const P = (id: string, x: Partial<SubmissionPackage> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", packageName: id, queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "", createdDate: "2026-01-01", status: "Active", ...x }) as SubmissionPackage;
const comp = (id: string) => ({ id, title: `Title ${id}` }) as CompTitle;
/** a query sent on a day, with what it recorded */
const QS = (id: string, day: string, x: Partial<Query> & { letter?: string; sample?: [unit: "pages" | "chapters" | "words", n: number] } = {}) => {
  const { letter, sample, ...rest } = x;
  return Q(id, {
    dateSent: day,
    ...(letter ? { sentHow: "individual", sentVersions: [letter], sentMaterials: "Query letter" } as Partial<Query> : {}),
    ...(sample ? { materialsWanted: [{ material: "Sample Pages", type: sample[0], quantity: sample[1] }] } as unknown as Partial<Query> : {}),
    ...rest,
  });
};
const viaPkg = (pkgId: string) => ({ sentHow: "package", sentPackageId: pkgId, packageId: pkgId } as Partial<Query>);
const R = (x: Partial<RunInput>) => selectRunning({ ms: ms(), queries: [], materials: [], packages: [], agents: [], rows: new Map(), now: NOW, ...x });

describe("in use — the readers each page uses (v5 removed the card that drew them; the list reads them)", () => {
  const book = (x: Partial<Manuscript> = {}) => ms({ bookVersions: [BV(1), BV(2)], comps: [comp("c1"), comp("c2")], extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Chapter outline" }], ...x } as Partial<Manuscript>);
  const mats = [L("Hook-first", { compIds: ["c1", "c2"] } as Partial<ManuscriptVersion>), L("Character-led"), SY("One page"), SY("Long")];
  const std = P("std", { packageName: "Standard UK", bookVersionId: "v2", queryLetterVersionId: "Hook-first", synopsisVersionId: "One page", extraIds: ["x1"] });

  it("no active package: the version and letter the pages set; synopsis and supplementary none", () => {
    const r = R({ ms: book({ inUseBookVersionId: "v1" }), materials: mats, packages: [std] });
    expect(r.inUse.version?.id).toBe("v1");
    expect(r.inUse.letter?.id).toBe("Hook-first");
    expect(r.inUse.synopsis).toBeNull();
    expect(r.inUse.supplementary).toEqual([]);
  });

  it("a retired active package is not in use (resolveActivePackage)", () => {
    const r = R({ ms: book({ activePackageId: "std" }), materials: mats, packages: [{ ...std, status: "Retired" } as SubmissionPackage] });
    expect(r.inUse.package).toBeNull();
  });

  it("the list's lines: In use and the name; None in use; None saved yet", () => {
    const r = R({ ms: book({ activePackageId: "std", inUseBookVersionId: "v2", inUseLetterId: "Hook-first" }), materials: mats, packages: [std] });
    expect(r.strip).toEqual({ versions: { use: "Draft 2" }, letters: { use: "Hook-first" }, synopsis: { use: "One page" }, extras: { use: "Author bio" }, packages: { use: "Standard UK" } });
    const none = R({ ms: ms(), materials: [SY("One page")], packages: [P("p1")] });
    expect(none.strip).toEqual({ versions: { none: NONE_SAVED }, letters: { none: NONE_SAVED }, synopsis: { none: NONE_IN_USE }, extras: { none: NONE_SAVED }, packages: { none: NONE_IN_USE } });
    expect([NONE_IN_USE, NONE_SAVED]).toEqual(["None in use", "None saved yet"]);
  });
});

describe("what each saved item went out with — Most used's tally, item by item (v5)", () => {
  it("every saved item of the six kinds, its queries and its asked-for-more; withdrawn queries not counted; archived and retired left out", () => {
    const book = ms({ bookVersions: [BV(1), BV(2), BV(3, { archived: true } as Partial<BookVersion>)], comps: [comp("c1"), comp("c2")],
      extras: [{ id: "x1", name: "Author bio" }] } as Partial<Manuscript>);
    const mats = [L("A", { compIds: ["c1"] } as Partial<ManuscriptVersion>), L("B", { compIds: ["c1", "c2"] } as Partial<ManuscriptVersion>), L("R", { status: "Retired" }), SY("S1")];
    const pkgs = [P("p1", { bookVersionId: "v2", queryLetterVersionId: "B", synopsisVersionId: "S1", extraIds: ["x1"] }), P("p9", { status: "Retired" })];
    const qs = [
      QS("1", "2026-10-01", { bookVersionId: "v1", letter: "A" }),
      QS("2", "2026-10-02", { bookVersionId: "v1", letter: "B" }),
      QS("3", "2026-10-03", viaPkg("p1")),
      QS("w", "2026-10-05", { bookVersionId: "v2", letter: "A", status: QueryStatus.WITHDRAWN }),
    ];
    /* "asked for more" is the analytics row's reachedRequest (isMore): query 1 reached a request */
    const rows = new Map([["1", { id: "1", reachedRequest: true }]]) as unknown as RunInput["rows"];
    const r = R({ ms: book, materials: mats, packages: pkgs, queries: qs, rows });
    expect(r.sent).toEqual({ total: 3, line: "What has gone out with the most of your 3 queries." });
    expect(r.items.map((x) => [x.kind, x.name, x.n, x.more])).toEqual([
      ["version", "Draft 1", 2, 1], ["version", "Draft 2", 1, 0],
      ["letter", "A", 1, 1], ["letter", "B", 2, 0],
      ["comp", "Title c1", 3, 1], ["comp", "Title c2", 2, 0],
      ["synopsis", "S1", 1, 0],
      ["supplementary", "Author bio", 1, 0],
      ["package", "p1", 1, 0],
    ]);
  });
  it("nothing sent: every item at nought", () => {
    const r = R({ ms: ms({ bookVersions: [BV(1)] } as Partial<Manuscript>), materials: [L("A")] });
    expect(r.items.map((x) => [x.kind, x.n, x.more])).toEqual([["version", 0, 0], ["letter", 0, 0]]);
    expect(mostUsedLine(1)).toBe("What has gone out with the most of your 1 query.");
  });
});

describe("Queries with materials missing — the notices' own counts", () => {
  it("no query letter (the letters page's unpicked), no version (Versions' unrecorded), no sample (the Overview's own reader)", () => {
    const book = ms({ bookVersions: [BV(1, { createdDate: "2026-10-10" } as Partial<BookVersion>)] } as Partial<Manuscript>);
    const qs = [
      QS("1", "2026-11-01", { bookVersionId: "v1", letter: "A", sample: ["pages", 50] }),
      QS("2", "2026-11-02", { letter: "A" }),
      QS("3", "2026-11-03", { bookVersionId: "v1" }),
      QS("w", "2026-11-04", { status: QueryStatus.WITHDRAWN }),
    ];
    const r = R({ ms: book, materials: [L("A", { createdDate: "2026-10-30" })], queries: qs });
    expect(r.missing).toEqual({ letter: 1, version: 1, sample: 2, ids: ["2", "3"] });
  });
  it("all three nought: no card", () => {
    expect(R({ ms: ms() }).missing).toBeNull();
  });
});
