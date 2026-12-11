/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v1, Phase 1 — `selectMaterialsOverview`'s rules, one describe per rule in the brief. Each case was
 * proved red by breaking the rule it locks (the report, "Red-before").
 */
import { describe, it, expect } from "vitest";
import { ComponentType, QueryStatus } from "../types";
import type { Agent, BookVersion, CompTitle, Manuscript, ManuscriptVersion, Query, SubmissionPackage } from "../types";
import type { AnalyticsRow } from "./analytics";
import {
  MAX_MARKS, compsLine, materialsTallies, pickLine, resultOf, sampleLead, selectMaterialsOverview, sentTitle, type OverviewInput, type PackageBox, type VersionBox,
} from "./materialsOverview";

const BV = (n: number, x: Partial<BookVersion> = {}) =>
  ({ id: `v${n}`, name: `Draft ${n}`, num: n, changes: [`change ${n}`], createdDate: `2026-0${Math.min(n, 9)}-01`, ...x }) as unknown as BookVersion;
const ms = (x: Partial<Manuscript> = {}) =>
  ({ id: "m1", title: "Murphy's Day Out", ageCategory: "Adult", genre: "Upmarket fiction", wordCount: 84000, logline: "A walk.", ...x }) as Manuscript;
const L = (id: string, x: Partial<ManuscriptVersion> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: id, fileAttached: false, createdDate: "2026-01-01", ...x }) as ManuscriptVersion;
const S = (id: string, created = "2026-01-01") =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.SYNOPSIS, versionName: id, fileAttached: false, createdDate: created }) as ManuscriptVersion;
const P = (id: string, x: Partial<SubmissionPackage> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", packageName: id, queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "", createdDate: `2026-01-0${id.replace(/\D/g, "") || 1}`, ...x }) as SubmissionPackage;
const Q = (id: string, x: Partial<Query> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", agentId: "a1", status: QueryStatus.QUERIED, dateSent: "2026-05-01", ...x }) as Query;
const onPkg = (pkgId: string): Partial<Query> => ({ sentHow: "package", sentPackageId: pkgId, packageId: pkgId } as Partial<Query>);
const sample = (type: "pages" | "words" | "chapters", quantity: number) => ({ materialWanted: undefined, materialsWanted: [{ material: "Sample Pages", type, quantity }] } as unknown as Partial<Query>);
const agents = [{ id: "a1", name: "Marcus Okafor", agency: "Bell & Okafor" }] as unknown as Agent[];

/** rows: "more" ids reached a request; "passed" ids replied */
const rowsOf = (more: string[] = [], passed: string[] = []) => new Map<string, AnalyticsRow>([
  ...more.map((id) => [id, { id, reachedRequest: true, hasResponded: true }] as const),
  ...passed.map((id) => [id, { id, reachedRequest: false, hasResponded: true }] as const),
] as [string, AnalyticsRow][]);

const run = (x: Partial<OverviewInput>) => selectMaterialsOverview({ ms: ms(), queries: [], materials: [], packages: [], agents, rows: new Map(), ...x });

describe("versions row — always three slots", () => {
  it("one version sits in the middle, in use", () => {
    const o = run({ ms: ms({ bookVersions: [BV(1)] }) });
    expect(o.versions.slots[0]).toBeNull();
    expect(o.versions.slots[2]).toBeNull();
    expect((o.versions.slots[1] as VersionBox).id).toBe("v1");
    expect((o.versions.slots[1] as VersionBox).inUse).toBe(true);
  });
  it("two versions: left and right, oldest on the left", () => {
    const o = run({ ms: ms({ bookVersions: [BV(2), BV(1)] }) });
    expect(o.versions.slots.map((s) => (s ? (s as VersionBox).id : null))).toEqual(["v1", null, "v2"]);
  });
  it("three versions: all shown, oldest on the left", () => {
    const o = run({ ms: ms({ bookVersions: [BV(2), BV(1), BV(3)], inUseBookVersionId: "v2" }) });
    expect(o.versions.slots.map((s) => (s as VersionBox).id)).toEqual(["v1", "v2", "v3"]);
    expect(o.versions.slots.map((s) => (s as VersionBox).inUse)).toEqual([false, true, false]);
  });
  it("seven versions: in use on the right, the newest other in the middle, the rest folded with their combined result", () => {
    const vs = [1, 2, 3, 4, 5, 6, 7].map((n) => BV(n));
    const qs = [Q("q1", { bookVersionId: "v1" }), Q("q2", { bookVersionId: "v2" }), Q("q3", { bookVersionId: "v4" }), Q("q7", { bookVersionId: "v7" })];
    const o = run({ ms: ms({ bookVersions: vs, inUseBookVersionId: "v4" }), queries: qs, rows: rowsOf(["q1", "q3"]) });
    const [left, mid, right] = o.versions.slots;
    expect((right as VersionBox).id).toBe("v4");
    expect((mid as VersionBox).id).toBe("v7");
    expect(left?.kind).toBe("stack");
    if (left?.kind !== "stack") throw new Error("no stack");
    expect(left.title).toBe("5 earlier versions");
    expect(left.ids).toEqual(["v1", "v2", "v3", "v5", "v6"]);
    expect(left.line).toBe("Draft 1 to Draft 6");
    expect(left.result).toEqual({ more: 1, sent: 2 });
  });
});

describe("results — X of Y, marks in order, capped at 36", () => {
  it("asked for more, then passed, then no reply yet; withdrawn never counted", () => {
    const qs = [Q("w1"), Q("p1"), Q("m1q"), Q("x", { status: QueryStatus.WITHDRAWN })];
    const r = resultOf(qs, rowsOf(["m1q"], ["p1"]));
    expect(r).toMatchObject({ more: 1, sent: 3, extra: 0 });
    expect(r.marks.map((m) => m.kind)).toEqual(["more", "passed", "wait"]);
  });
  it("at most 36 marks, the rest counted as +N", () => {
    const qs = Array.from({ length: 40 }, (_, i) => Q(`q${i}`));
    const r = resultOf(qs, new Map());
    expect(r.marks.length).toBe(MAX_MARKS);
    expect(r.extra).toBe(4);
    expect(r.sent).toBe(40);
  });
});

describe("packages row", () => {
  const ids = (o: ReturnType<typeof run>) => o.packages.slots.map((s) => (s.kind === "one" ? s.id : `stack:${s.ids.join(",")}`));
  it("zero packages: no slots", () => expect(run({}).packages.slots).toEqual([]));
  it("two packages: all shown, in use on the right", () => {
    const o = run({ ms: ms({ activePackageId: "p1" }), packages: [P("p1"), P("p2")] });
    expect(ids(o)).toEqual(["p2", "p1"]);
    expect((o.packages.slots[1] as PackageBox).inUse).toBe(true);
  });
  it("two packages, none in use: oldest first", () => expect(ids(run({ packages: [P("p2"), P("p1")] }))).toEqual(["p1", "p2"]));
  const seven = [1, 2, 3, 4, 5, 6, 7].map((n) => P(`p${n}`));
  const used = [Q("a", onPkg("p3")), Q("b", onPkg("p3")), Q("c", onPkg("p5")), Q("d", onPkg("p5")), Q("e", onPkg("p5")), Q("f", onPkg("p1"))];
  it("seven with one in use: in use right, most used other middle, the rest folded", () => {
    const o = run({ ms: ms({ activePackageId: "p3" }), packages: seven, queries: used, rows: rowsOf(["f"]) });
    expect(ids(o)).toEqual(["stack:p1,p2,p4,p6,p7", "p5", "p3"]);
    const st = o.packages.slots[0];
    if (st.kind !== "stack") throw new Error("no stack");
    expect(st.title).toBe("5 more packages");
    expect(st.result).toEqual({ more: 1, sent: 1 });
  });
  it("seven with none in use: the two most used and the stack", () => {
    const o = run({ packages: seven, queries: used });
    expect(ids(o)).toEqual(["stack:p1,p2,p4,p6,p7", "p3", "p5"]);
  });
  it("inside a package the version is listed first, then the letter, the synopsis and extras", () => {
    const o = run({
      ms: ms({ bookVersions: [BV(1)], extras: [{ id: "x1", name: "Author bio" }] }),
      materials: [L("Hook-first"), S("One page")],
      packages: [P("p1", { bookVersionId: "v1", queryLetterVersionId: "Hook-first", synopsisVersionId: "One page", extraIds: ["x1"] })],
    });
    expect((o.packages.slots[0] as PackageBox).parts.map((p) => p.kind)).toEqual(["version", "letter", "synopsis", "extra"]);
  });
});

describe("samples — top three by queries, then 'and N more lengths'", () => {
  const qsOf = (specs: [("pages" | "words" | "chapters"), number, number][]) =>
    specs.flatMap(([u, amt, n], i) => Array.from({ length: n }, (_, k) => Q(`s${i}-${k}`, { ...sample(u, amt), dateSent: `2026-05-${String(10 + i).padStart(2, "0")}` })));
  it("three lengths: all three, in count order, with the 'so far' lead", () => {
    const o = run({ queries: qsOf([["pages", 50, 2], ["chapters", 3, 5], ["words", 10000, 1]]) });
    expect(o.samples.rows.map((r) => [r.label, r.n])).toEqual([["First 3 chapters", 5], ["First 50 pages", 2], ["First 10,000 words", 1]]);
    expect(o.samples.more).toBe(0);
    expect(sampleLead(o.samples.distinct)).toBe("Picked on each query. You've sent these so far:");
  });
  it("nine lengths: the top three and 'and 6 more', with the 'most' lead", () => {
    const o = run({ queries: qsOf([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ["pages", n * 10, 10 - n] as ["pages", number, number])) });
    expect(o.samples.rows.map((r) => r.label)).toEqual(["First 10 pages", "First 20 pages", "First 30 pages"]);
    expect(o.samples.more).toBe(6);
    expect(sampleLead(o.samples.distinct)).toBe("Picked on each query. The lengths you've sent most:");
  });
  it("the example line is the latest query's sample and its agent", () => {
    const o = run({ queries: qsOf([["pages", 50, 1], ["chapters", 3, 1]]) });
    expect(o.samples.example).toEqual({ agent: "Marcus Okafor", initials: "MO", sample: "first 3 chapters" });
  });
});

describe("the pick pill — the Query letters page's own no-letter count", () => {
  it("zero unpicked: no pill", () => {
    const o = run({ materials: [L("a")], queries: [Q("q1", { sentVersions: ["a"] })] });
    expect(o.letters.unpicked).toBe(0);
    expect(pickLine(o.letters.unpicked)).toBe("");
  });
  it("one unpicked query (sent after the first letter, recording none)", () => {
    const o = run({ materials: [L("a", { createdDate: "2026-01-01" })], queries: [Q("q1", { dateSent: "2026-06-01" })] });
    expect(o.letters.unpicked).toBe(1);
    expect(pickLine(o.letters.unpicked)).toBe("1 query to pick");
  });
});

describe("letters — live only, in use first, then most sent, three rows then 'and N more'", () => {
  it("orders and folds", () => {
    const mats = [L("a"), L("b"), L("c"), L("d"), L("r", { status: "Retired" })];
    const qs = [Q("1", { sentVersions: ["c"] }), Q("2", { sentVersions: ["c"] }), Q("3", { sentVersions: ["b"] })];
    const o = run({ ms: ms({ inUseLetterId: "a" }), materials: mats, queries: qs });
    expect(o.letters.rows.map((r) => [r.name, r.note])).toEqual([["a", "not sent yet"], ["c", "2 sent"], ["b", "1 sent"]]);
    expect(o.letters.count).toBe(4);
    expect(o.letters.more).toBe(1);
  });
});

describe("comps — the small box inside Query letters", () => {
  const shelf = (n: number): CompTitle[] => Array.from({ length: n }, (_, i) => ({ id: `c${i + 1}`, title: `T${i + 1}` }) as CompTitle);
  it("none: the dashed empty line", () => expect(compsLine(run({}).comps)).toBe("The books you name in your letter. None yet."));
  it("one: named alone", () => expect(compsLine(run({ ms: ms({ comps: shelf(1) }) }).comps)).toBe("T1"));
  it("two: both named, no 'and N more'", () => expect(compsLine(run({ ms: ms({ comps: shelf(2) }) }).comps)).toBe("T2 and T1"));
  it("five, in-use letter names two: those two first, then 'and 3 more'", () => {
    const o = run({ ms: ms({ comps: shelf(5), inUseLetterId: "a" }), materials: [L("a", { compIds: ["c1", "c3"] })] });
    expect(o.comps.count).toBe(5);
    expect(compsLine(o.comps)).toBe("T1, T3 and 3 more");
  });
  it("an in-use letter that names no comps: the two most recently added", () => {
    const o = run({ ms: ms({ comps: shelf(5), inUseLetterId: "a" }), materials: [L("a", { compIds: [] })] });
    expect(compsLine(o.comps)).toBe("T5, T4 and 3 more");
  });
});

describe("synopses, extras, the latest query", () => {
  it("synopsis rows say how many live packages hold each; four rows then 'and N more'", () => {
    const syns = [S("s1", "2026-01-01"), S("s2", "2026-01-02"), S("s3", "2026-01-03"), S("s4", "2026-01-04"), S("s5", "2026-01-05")];
    const o = run({ materials: syns, packages: [P("p1", { synopsisVersionId: "s5" }), P("p2", { synopsisVersionId: "s5" }), P("p3", { synopsisVersionId: "s4", status: "Retired" })] });
    expect(o.synopses.rows.map((r) => [r.name, r.note])).toEqual([["s5", "in 2 packages"], ["s4", "not in a package"], ["s3", "not in a package"], ["s2", "not in a package"]]);
    expect(o.synopses.more).toBe(1);
  });
  it("extras say how many packages include them", () => {
    const o = run({ ms: ms({ extras: [{ id: "x1", name: "Author bio" }] }), packages: [P("p1", { extraIds: ["x1"] })] });
    expect(o.extras.rows).toEqual([{ id: "x1", name: "Author bio", note: "in 1 package" }]);
  });
  it("the latest query names its agent, agency and day, and what went with it: version, sample, package, letter, synopsis (v2)", () => {
    const o = run({
      ms: ms({ bookVersions: [BV(1)] }),
      materials: [L("Hook-first"), S("One page")],
      packages: [P("p1", { packageName: "New round", bookVersionId: "v1", queryLetterVersionId: "Hook-first", synopsisVersionId: "One page" })],
      queries: [Q("old", { dateSent: "2026-01-01" }), Q("new", { ...onPkg("p1"), sentPackageName: "New round", dateSent: "2026-11-28", ...sample("chapters", 3) } as Partial<Query>)],
    });
    expect(o.queries.sent).toBe(2);
    expect(sentTitle(o.queries.sent)).toBe("2 queries sent");
    expect(o.queries.latest).toMatchObject({ agent: "Marcus Okafor", agency: "Bell & Okafor", day: "2026-11-28" });
    expect(o.queries.latest?.chips.map((c) => [c.kind, c.name])).toEqual([
      ["version", "Draft 1"], ["sample", "First 3 chapters"], ["package", "New round"], ["letter", "Hook-first"], ["synopsis", "One page"],
    ]);
  });
});

describe("facts only — no appraisal words in anything the selector returns", () => {
  it("never 'best', 'worst', 'overdue' or 'poor'", () => {
    const o = run({ ms: ms({ bookVersions: [1, 2, 3, 4, 5].map((n) => BV(n)) }), packages: [1, 2, 3, 4, 5].map((n) => P(`p${n}`)) });
    expect(JSON.stringify(o)).not.toMatch(/\b(best|worst|overdue|poor)\b/i);
  });
});

describe("the rail panel's tallies agree with the page's own counts", () => {
  it("live versions, live letters, comps, live packages for the book; manuscripts on the shelf", () => {
    const book = ms({ bookVersions: [BV(1), BV(2), BV(3, { archived: true } as Partial<BookVersion>)], comps: [{ id: "c1", title: "T1" } as CompTitle, { id: "c2", title: "T2" } as CompTitle] });
    const other = ms({ id: "m2", title: "Other" });
    const mats = [L("a"), L("b"), L("r", { status: "Retired" }), L("x", { manuscriptId: "m2" })];
    const pkgs = [P("p1"), P("p2", { status: "Retired" }), P("p3"), P("p4", { manuscriptId: "m2" })];
    const t = materialsTallies([book, other], book, mats, pkgs);
    const o = run({ ms: book, materials: mats, packages: pkgs });
    expect(t).toEqual({ manuscripts: 2, versions: 2, letters: 2, comps: 2, packages: 2, library: 4 });
    expect([t.versions, t.letters, t.comps, t.packages]).toEqual([o.versions.count, o.letters.count, o.comps.count, o.packages.count]);
  });
  it("Materials shelves v1: the Materials row counts the four shelves — live letters, comps, live synopses, supplementary materials", () => {
    const book = ms({ comps: [{ id: "c1", title: "T1" } as CompTitle], extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Pitch sheet" }] } as Partial<Manuscript>);
    const syn = (id: string, more: Partial<ManuscriptVersion> = {}) => ({ ...L(id), componentType: ComponentType.SYNOPSIS, ...more }) as ManuscriptVersion;
    const mats = [L("a"), L("r", { status: "Retired" }), syn("s1"), syn("s2", { status: "Retired" }), syn("s3", { manuscriptId: "m2" })];
    const t = materialsTallies([book], book, mats, []);
    const o = run({ ms: book, materials: mats, packages: [] });
    expect(t.library).toBe(1 + 1 + 1 + 2);
    expect(t.library).toBe(o.letters.count + o.comps.count + o.synopses.count + o.extras.count);
  });
  it("no book in scope: nothing but the shelf", () => {
    expect(materialsTallies([], null, [L("a")], [P("p1")])).toEqual({ manuscripts: 0, versions: 0, letters: 0, comps: 0, packages: 0, library: 0 });
  });
});
