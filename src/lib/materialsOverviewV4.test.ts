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
  selectRunning, lastSentLabel, mostUsedLine, NONE_IN_USE, NONE_SAVED, NOT_SAVED, type RunInput,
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

describe("in use — the readers, and the card's two forms", () => {
  const book = (x: Partial<Manuscript> = {}) => ms({ bookVersions: [BV(1), BV(2)], comps: [comp("c1"), comp("c2")], extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Chapter outline" }], ...x } as Partial<Manuscript>);
  const mats = [L("Hook-first", { compIds: ["c1", "c2"] } as Partial<ManuscriptVersion>), L("Character-led"), SY("One page"), SY("Long")];
  const std = P("std", { packageName: "Standard UK", bookVersionId: "v2", queryLetterVersionId: "Hook-first", synopsisVersionId: "One page", extraIds: ["x1"] });

  it("the package's own version and letter in use: Current package, its name, the queries sent with it, five rows", () => {
    const r = R({ ms: book({ activePackageId: "std", inUseBookVersionId: "v2", inUseLetterId: "Hook-first" }), materials: mats, packages: [std],
      queries: [QS("a", "2026-11-01", viaPkg("std")), QS("b", "2026-11-02", viaPkg("std")), QS("w", "2026-11-03", { ...viaPkg("std"), status: QueryStatus.WITHDRAWN })] });
    expect(r.card.form).toBe("package");
    expect(r.card.title).toBe("Current package");
    expect(r.card.pkg).toEqual({ id: "std", name: "Standard UK", sent: 2 });
    expect(r.card.note).toBe("2 queries sent with it");
    expect(r.card.rows.map((x) => [x.kind, x.name, x.changed, x.off])).toEqual([
      ["version", "Draft 2", false, false], ["sample", "Cut from Draft 2 to what each agent asks for", false, false],
      ["letter", "Hook-first", false, false], ["synopsis", "One page", false, false], ["supplementary", "Author bio", false, false],
    ]);
    expect(r.card.rows.find((x) => x.kind === "letter")?.sub).toBe("mentions two comparable titles");
  });

  it("a letter other than the package's: Currently being sent, not saved, the letter is different, its row Changed, and Go back is offered", () => {
    const r = R({ ms: book({ activePackageId: "std", inUseBookVersionId: "v2", inUseLetterId: "Character-led" }), materials: mats, packages: [std] });
    expect(r.card.form).toBe("sending");
    expect(r.card.title).toBe("Currently being sent");
    expect(r.card.note).toBe("Not saved as a package. The query letter is different from Standard UK.");
    expect(r.card.rows.filter((x) => x.changed).map((x) => x.kind)).toEqual(["letter"]);
    expect(r.card.goBack).toEqual({ id: "std", name: "Standard UK", versionId: "v2", letterId: "Hook-first" });
  });

  it("both differ: the version and the query letter are different", () => {
    const r = R({ ms: book({ activePackageId: "std", inUseBookVersionId: "v1", inUseLetterId: "Character-led" }), materials: mats, packages: [std] });
    expect(r.card.note).toBe("Not saved as a package. The version and the query letter are different from Standard UK.");
    expect(r.card.rows.filter((x) => x.changed).map((x) => x.kind)).toEqual(["version", "letter"]);
  });

  it("no active package: Currently being sent, Not saved as a package. alone; synopsis and supplementary none; no Go back", () => {
    const r = R({ ms: book({ inUseBookVersionId: "v1" }), materials: mats, packages: [std] });
    expect(r.card.form).toBe("sending");
    expect(r.card.note).toBe(NOT_SAVED);
    expect(NOT_SAVED).toBe("Not saved as a package.");
    expect(r.card.goBack).toBeNull();
    expect(r.card.rows.filter((x) => x.off).map((x) => [x.kind, x.name])).toEqual([["synopsis", "None chosen"], ["supplementary", "None chosen"]]);
    expect(r.inUse.version?.id).toBe("v1");
    expect(r.inUse.letter?.id).toBe("Hook-first");
  });

  it("a retired active package is not in use (resolveActivePackage)", () => {
    const r = R({ ms: book({ activePackageId: "std" }), materials: mats, packages: [{ ...std, status: "Retired" } as SubmissionPackage] });
    expect(r.inUse.package).toBeNull();
    expect(r.card.form).toBe("sending");
  });

  it("Go back is not offered when the package has no live letter to go back to", () => {
    const r = R({ ms: book({ activePackageId: "std", inUseBookVersionId: "v2", inUseLetterId: "Character-led" }), materials: [L("Hook-first", { status: "Retired" }), ...mats.slice(1)], packages: [std] });
    expect(r.card.goBack).toBeNull();
  });

  it("the tiles' strips: In use and the name; None in use; None saved yet", () => {
    const r = R({ ms: book({ activePackageId: "std", inUseBookVersionId: "v2", inUseLetterId: "Hook-first" }), materials: mats, packages: [std] });
    expect(r.strip).toEqual({ versions: { use: "Draft 2" }, letters: { use: "Hook-first" }, synopsis: { use: "One page" }, extras: { use: "Author bio" }, packages: { use: "Standard UK" } });
    const none = R({ ms: ms(), materials: [SY("One page")], packages: [P("p1")] });
    expect(none.strip).toEqual({ versions: { none: NONE_SAVED }, letters: { none: NONE_SAVED }, synopsis: { none: NONE_IN_USE }, extras: { none: NONE_SAVED }, packages: { none: NONE_IN_USE } });
    expect([NONE_IN_USE, NONE_SAVED]).toEqual(["None in use", "None saved yet"]);
  });
});

describe("Most used — the one with the most queries per kind, largest first, a fill of count ÷ total", () => {
  it("each kind's top, ties to the most recent, empty kinds left out, withdrawn queries not counted", () => {
    const book = ms({ bookVersions: [BV(1), BV(2)], comps: [comp("c1"), comp("c2")] } as Partial<Manuscript>);
    const mats = [L("A", { compIds: ["c1"] } as Partial<ManuscriptVersion>), L("B", { compIds: ["c1", "c2"] } as Partial<ManuscriptVersion>)];
    const qs = [
      QS("1", "2026-10-01", { bookVersionId: "v1", letter: "A", sample: ["chapters", 3] }),
      QS("2", "2026-10-02", { bookVersionId: "v1", letter: "B", sample: ["chapters", 3] }),
      QS("3", "2026-10-03", { bookVersionId: "v2", letter: "B", sample: ["pages", 50] }),
      QS("4", "2026-10-04", { bookVersionId: "v2" }),
      QS("w", "2026-10-05", { bookVersionId: "v2", letter: "A", status: QueryStatus.WITHDRAWN }),
    ];
    const r = R({ ms: book, materials: mats, queries: qs });
    expect(r.mostUsed.total).toBe(4);
    expect(r.mostUsed.line).toBe("What has gone out with the most of your 4 queries.");
    expect(r.mostUsed.rows.map((x) => [x.kind, x.name, x.n, x.pct])).toEqual([
      ["comp", "Title c1", 3, 75],
      ["version", "Draft 2", 2, 50],          /* v1 and v2 tie on 2: v2 went out most recently */
      ["letter", "B", 2, 50],
      ["sample", "First 3 chapters", 2, 50],
    ]);
  });
  it("nothing sent: no rows", () => {
    expect(R({ ms: ms({ bookVersions: [BV(1)] } as Partial<Manuscript>) }).mostUsed.rows).toEqual([]);
    expect(mostUsedLine(1)).toBe("What has gone out with the most of your 1 query.");
  });
});

describe("Not in use — live things outside the in-use set, with when each last went out", () => {
  it("versions, letters, synopses, supplementary, packages in that order; archived and retired left out; Never sent", () => {
    const book = ms({ bookVersions: [BV(1), BV(2), BV(3, { archived: true } as Partial<BookVersion>)], inUseBookVersionId: "v2", inUseLetterId: "A",
      activePackageId: "p1", extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Outline" }] } as Partial<Manuscript>);
    const mats = [L("A"), L("B"), L("R", { status: "Retired" }), SY("S1"), SY("S2")];
    const pkgs = [P("p1", { bookVersionId: "v2", queryLetterVersionId: "A", synopsisVersionId: "S1", extraIds: ["x1"] }), P("p2", { extraIds: ["x2"], synopsisVersionId: "S2" }), P("p3", { status: "Retired" })];
    const qs = [
      QS("1", "2026-09-14", { bookVersionId: "v1", letter: "B" }),
      QS("2", "2026-12-08", viaPkg("p2")),
    ];
    const r = R({ ms: book, materials: mats, packages: pkgs, queries: qs });
    expect(r.notInUse.map((x) => [x.kind, x.name, x.last])).toEqual([
      ["version", "Draft 1", "last sent in September"],
      ["letter", "B", "last sent in September"],
      ["synopsis", "S2", "last sent this week"],
      ["supplementary", "Outline", "last sent this week"],
      ["package", "p2", "last sent this week"],
    ]);
    const never = R({ ms: book, materials: mats, packages: pkgs });
    expect(never.notInUse.every((x) => x.last === null)).toBe(true);
  });
  it("the in-use set alone: empty", () => {
    expect(R({ ms: ms({ bookVersions: [BV(1)] } as Partial<Manuscript>), materials: [L("A")] }).notInUse).toEqual([]);
  });
  it("last sent: within seven days is this week; another year names it", () => {
    expect(lastSentLabel(NOW - 6 * DAY, NOW)).toBe("last sent this week");
    expect(lastSentLabel(Date.parse("2026-11-20T12:00:00Z"), NOW)).toBe("last sent in November");
    expect(lastSentLabel(Date.parse("2025-11-20T12:00:00Z"), NOW)).toBe("last sent in November 2025");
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
