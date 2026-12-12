/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v1 (4 Dec; design-refs/materials-overview-v1.html), v2 (design-refs/materials-overview-v2.html) — EVERYTHING THE OVERVIEW PAGE SHOWS, IN ONE
 * PURE SELECTOR. The page draws what this returns and derives nothing itself.
 *
 * ⚠️ DERIVED OVER STORED. Nothing here is new data: every figure is read through the library its own page reads —
 *    versions through `versionsModel` (Versions), letters through `resolveLetters` / `letterFacts` / `unpickedQueries`
 *    (Query letters), packages through `sentRecordOf` (Submission packages), samples through `sampleOfMaterials`.
 *    "Asked for more" is `isMore` everywhere, so the overview cannot disagree with the page a box opens.
 * ⚠️ FACTS ONLY. No label here ranks or appraises: "most used" only chooses which package is drawn in the middle slot.
 * ⚠️ THE FOLD RULES ARE THE BRIEF'S (Phase 1) and materialsOverview.test.ts locks each one.
 */
import type { Agent, CompTitle, Manuscript, ManuscriptVersion, Query, SubmissionPackage } from "../types";
import { ComponentType, QueryStatus } from "../types";
import type { AnalyticsRow } from "./analytics";
import { readVersions, type V2Version } from "./bookVersions";
import { manuscriptComps } from "./comps";
import { compsInLetter } from "./compUsage";
import { inUseLetter, isLiveLetter, letterFacts, lettersFor, resolveLetters, unpickedQueries, activePackageOf } from "./queryLetters";
import { sentRecordOf } from "./queryActions/sentRecord";
import { capFirst, sampleName, type Sample } from "./queryActions/sample";
import { sampleOfMaterials } from "./sentSample";
import { dayOfStored, isMore, isReply, versionsModel } from "./versionsV2";
import { agentInitials, agentPrimary, agentSecondary } from "./agentDisplay";
import { ageDisplay, mainGenre } from "./manuscriptV29";
import { extrasOf, packageExtras } from "./packagesV26";
import { resolveActivePackage } from "./packageMetrics";
import { inUseId } from "./versionsV2";
import { formatDate } from "./dates";

/* ══ results ════════════════════════════════════════════════════════════════════════════════════════════════ */

export type MarkKind = "more" | "passed" | "wait";
export interface Mark { id: string; kind: MarkKind; status: string }
/** "X of Y asked for more", and one mark per query (at most `MAX_MARKS`; `extra` is the rest) */
export interface Result { more: number; sent: number; marks: Mark[]; extra: number }

/** the most marks a box draws; beyond it the row ends "+N more" */
export const MAX_MARKS = 36;
const MARK_ORDER: MarkKind[] = ["more", "passed", "wait"];
const counted = (q: Query) => q.status !== QueryStatus.WITHDRAWN;

/** One result over the queries that went with something. Withdrawn queries are never counted. Marks: asked for more,
 *  then passed, then no reply yet — the Query letters page's own order (`letterMarks`). */
export function resultOf(qs: readonly Query[], rows: Map<string, AnalyticsRow>): Result {
  const live = qs.filter(counted);
  const kindOf = (q: Query): MarkKind => (isMore(q, rows) ? "more" : isReply(q, rows) ? "passed" : "wait");
  const all = live.map((q) => ({ id: q.id, kind: kindOf(q), status: String(q.status) }))
    .sort((a, b) => MARK_ORDER.indexOf(a.kind) - MARK_ORDER.indexOf(b.kind));
  return {
    more: all.filter((m) => m.kind === "more").length,
    sent: all.length,
    marks: all.slice(0, MAX_MARKS),
    extra: Math.max(0, all.length - MAX_MARKS),
  };
}

/** "X of Y asked for more" — the sentence alone (a folded box shows only this). */
export const askedSentence = (r: Pick<Result, "more" | "sent">): string => `${r.more} of ${r.sent} asked for more`;

/* ══ the shape ══════════════════════════════════════════════════════════════════════════════════════════════ */

export interface VersionBox { kind: "one"; id: string; name: string; line: string; inUse: boolean; result: Result }
export interface StackBox { kind: "stack"; ids: string[]; title: string; line: string; result: Pick<Result, "more" | "sent"> }
export type VersionSlot = VersionBox | StackBox | null;

export interface Row { id: string; name: string; note: string; inUse?: boolean }
export interface MoreRow { more: number }

export interface PackagePart { kind: "version" | "letter" | "synopsis" | "extra"; name: string }
export interface PackageBox { kind: "one"; id: string; name: string; parts: PackagePart[]; inUse: boolean; result: Result }
export type PackageSlot = PackageBox | StackBox;

export interface SampleRow { key: string; label: string; unit: "pages" | "words" | "chapters"; n: number }

export interface LatestQuery {
  id: string;
  agent: string;
  agency: string;
  initials: string;
  /** "YYYY-MM-DD", or null when the query records no send day */
  day: string | null;
  chips: { kind: "version" | "package" | "letter" | "synopsis" | "extra" | "sample"; name: string; unit?: SampleRow["unit"] }[];
}

export interface MaterialsOverview {
  manuscript: { title: string; facts: string[]; logline: string } | null;
  versions: { slots: [VersionSlot, VersionSlot, VersionSlot]; count: number };
  letters: { count: number; rows: Row[]; more: number; unpicked: number; any: boolean };
  comps: { count: number; named: string[]; more: number };
  synopses: { count: number; rows: Row[]; more: number };
  extras: { count: number; rows: Row[] };
  samples: { rows: SampleRow[]; more: number; distinct: number; example: { agent: string; initials: string; sample: string } | null };
  packages: { slots: PackageSlot[]; count: number };
  queries: { sent: number; latest: LatestQuery | null };
}

export interface OverviewInput {
  ms: Manuscript | null;
  queries: readonly Query[];
  /** every material (`ManuscriptVersion`) the writer has; filtered to the manuscript here */
  materials: readonly ManuscriptVersion[];
  packages: readonly SubmissionPackage[];
  agents: readonly Agent[];
  /** Analytics' rows (`buildRows`), keyed by query id — the one source of "asked for more" */
  rows: Map<string, AnalyticsRow>;
}

/* ══ helpers ════════════════════════════════════════════════════════════════════════════════════════════════ */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const isLivePkg = (p: SubmissionPackage) => (p.status ?? "Active") !== "Retired" && !p.retiredAt;
const sentDay = (q: Query, rows: Map<string, AnalyticsRow>): number => {
  const r = rows.get(q.id)?.sentMs;
  if (typeof r === "number") return r;
  const d = dayOfStored(q.dateSent);
  return d ? Date.parse(`${d}T12:00:00Z`) : 0;
};
const sum = (rs: readonly Pick<Result, "more" | "sent">[]) => rs.reduce((a, r) => ({ more: a.more + r.more, sent: a.sent + r.sent }), { more: 0, sent: 0 });
/** "A, B and N more" over names; two or fewer are named with no tail */
export function nameRun(names: readonly string[], shown = 2): string {
  if (names.length <= shown) return names.length === 2 ? `${names[0]} and ${names[1]}` : names.join("");
  return `${names.slice(0, shown).join(", ")} and ${names.length - shown} more`;
}

/* ══ the versions row ══════════════════════════════════════════════════════════════════════════════════════
   Always three slots. One: the middle, in use. Two: left and right. Three: all, oldest on the left. More than three: the in-use one
   on the right, the most recently added other in the middle, the rest folded into one stack on the left. */
export function versionSlots(vs: readonly V2Version[], inUse: string | null, resultFor: (id: string) => Result): [VersionSlot, VersionSlot, VersionSlot] {
  const box = (v: V2Version): VersionBox => ({ kind: "one", id: v.id, name: v.name, line: v.changes[0] ?? "", inUse: v.id === inUse, result: resultFor(v.id) });
  const oldest = [...vs].sort((a, b) => a.num - b.num);
  if (oldest.length === 0) return [null, null, null];
  if (oldest.length === 1) return [null, box(oldest[0]), null];
  /* two: left and right, the middle slot empty, so the row stays balanced (oldest still on the left) */
  if (oldest.length === 2) return [box(oldest[0]), null, box(oldest[1])];
  if (oldest.length === 3) return [box(oldest[0]), box(oldest[1]), box(oldest[2])];
  const right = oldest.find((v) => v.id === inUse) ?? oldest[oldest.length - 1];
  const others = oldest.filter((v) => v.id !== right.id);
  const middle = others[others.length - 1];
  const folded = others.filter((v) => v.id !== middle.id);
  const stack: StackBox = {
    kind: "stack", ids: folded.map((v) => v.id),
    title: `${folded.length} earlier versions`,
    line: `${folded[0].name} to ${folded[folded.length - 1].name}`,
    result: sum(folded.map((v) => resultFor(v.id))),
  };
  return [stack, box(middle), box(right)];
}

/* ══ the packages row ══════════════════════════════════════════════════════════════════════════════════════
   None: no slots (the page draws one empty box). One to three: all, in use on the right (the rest oldest first). More
   than three: in use on the right, the most used other in the middle, the rest folded on the left. None in use: the
   two most used (the most used on the right) and the stack. */
export function packageSlots(ps: readonly PackageBox[], created: (id: string) => string): PackageSlot[] {
  if (ps.length === 0) return [];
  const byAge = [...ps].sort((a, b) => created(a.id).localeCompare(created(b.id)));
  const use = byAge.find((p) => p.inUse) ?? null;
  if (byAge.length <= 3) return use ? [...byAge.filter((p) => p !== use), use] : byAge;
  /* most used: most queries, then the newest */
  const byUse = [...byAge].sort((a, b) => (b.result.sent - a.result.sent) || created(b.id).localeCompare(created(a.id)));
  const right = use ?? byUse[0];
  const middle = byUse.find((p) => p !== right)!;
  const folded = byAge.filter((p) => p !== right && p !== middle);
  const stack: StackBox = {
    kind: "stack", ids: folded.map((p) => p.id),
    title: `${folded.length} more packages`,
    line: nameRun(folded.map((p) => p.name)),
    result: sum(folded.map((p) => p.result)),
  };
  return [stack, middle, right];
}

/* ══ the selector ═════════════════════════════════════════════════════════════════════════════════════════ */

export const LETTER_ROWS = 3;
export const SYNOPSIS_ROWS = 4;
export const SAMPLE_ROWS = 3;

/**
 * The rail panel's plain tallies for the Materials rows (materials overview v1): the shelf's manuscripts, then the book
 * in scope's live versions, live letters, comps and live packages — the SAME filters the page's boxes count with, so
 * the panel and the page can never disagree. No query is read, so the shell can afford it on every render.
 */
export function materialsTallies(
  manuscripts: readonly Manuscript[], ms: Manuscript | null,
  materials: readonly ManuscriptVersion[], packages: readonly SubmissionPackage[],
): { manuscripts: number; versions: number; letters: number; comps: number; packages: number; library: number } {
  const msId = ms?.id ?? "";
  const mats = materials.filter((m) => m.manuscriptId === msId);
  const letters = ms ? lettersFor(msId, mats).filter(isLiveLetter).length : 0;
  const comps = ms ? manuscriptComps(ms).length : 0;
  /* the Overview's own synopses and extras counts (selectMaterialsOverview 3c, 3d) */
  const synopses = ms ? mats.filter((m) => m.componentType === ComponentType.SYNOPSIS && (m.status ?? "Active") !== "Retired").length : 0;
  /* v4 (correction 6): the Supplementary shelf's own derivation */
  const extras = ms ? extrasOf(ms).length : 0;
  return {
    manuscripts: manuscripts.length,
    versions: readVersions(ms).filter((v) => !v.archived).length,
    letters,
    comps,
    packages: packages.filter((p) => p.manuscriptId === msId && isLivePkg(p)).length,
    /* Materials shelves v1: the Materials page's four shelves together */
    library: letters + comps + synopses + extras,
  };
}

export function selectMaterialsOverview({ ms, queries, materials, packages, agents, rows }: OverviewInput): MaterialsOverview {
  const msId = ms?.id ?? "";
  const msQueries = ms ? queries.filter((q) => q.manuscriptId === msId) : [];
  const live = msQueries.filter(counted);
  const mats = materials.filter((m) => m.manuscriptId === msId);
  const msPkgs = packages.filter((p) => p.manuscriptId === msId);
  const livePkgs = msPkgs.filter(isLivePkg);
  const versionsAll = readVersions(ms);
  const vName = (id: string | null | undefined) => (id ? versionsAll.find((v) => v.id === id)?.name ?? null : null);
  const matName = (id: string | null | undefined) => (id ? mats.find((m) => m.id === id)?.versionName ?? null : null);

  /* 1 · the manuscript */
  const manuscript = ms ? {
    title: ms.title,
    facts: [ageDisplay(ms.ageCategory), mainGenre(ms), typeof ms.wordCount === "number" && ms.wordCount > 0 ? `${ms.wordCount.toLocaleString("en-GB")} words` : ""].filter(Boolean),
    logline: (ms.logline ?? "").trim(),
  } : null;

  /* 2 · versions (live only: an archived version is put away) */
  const vm = versionsModel(ms, msQueries, msPkgs, mats, rows);
  const vResult = (id: string) => resultOf(vm.facts.get(id)?.qs ?? [], rows);
  const versions = { slots: versionSlots(vm.live, vm.inUse, vResult), count: vm.live.length };

  /* 3a · query letters: live, in use first, then most sent (then newest) */
  const letters = lettersFor(msId, mats);
  const liveLetters = letters.filter(isLiveLetter);
  const use = inUseLetter(ms, mats, msPkgs);
  const resolved = ms ? resolveLetters(msId, msQueries, mats, msPkgs) : new Map();
  const sentOf = new Map(liveLetters.map((l) => [l.id, letterFacts(l, msQueries, resolved, rows).sent]));
  const ordered = liveLetters
    .map((l, i) => ({ l, i }))
    .sort((a, b) => (a.l.id === use?.id ? -1 : b.l.id === use?.id ? 1 : ((sentOf.get(b.l.id) ?? 0) - (sentOf.get(a.l.id) ?? 0)) || (a.i - b.i)))
    .map((x) => x.l);
  const letterRows: Row[] = ordered.slice(0, LETTER_ROWS).map((l) => {
    const n = sentOf.get(l.id) ?? 0;
    return { id: l.id, name: l.versionName, note: n ? `${n} sent` : "not sent yet", inUse: l.id === use?.id };
  });

  /* 3b · comps: the two the in-use letter names first, otherwise the two most recently added (the shelf's last two) */
  const shelf: CompTitle[] = ms ? manuscriptComps(ms) : [];
  const inLetter = use ? compsInLetter(shelf, use) : [];
  const recent = [...shelf].reverse();
  const pickTwo = [...inLetter, ...recent.filter((c) => !inLetter.includes(c))].slice(0, 2).map((c) => c.title);
  const comps = { count: shelf.length, named: pickTwo, more: Math.max(0, shelf.length - pickTwo.length) };

  /* 3c · synopses (live), newest first, with the live packages that hold each */
  const synopses = mats.filter((m) => m.componentType === ComponentType.SYNOPSIS && (m.status ?? "Active") !== "Retired")
    .sort((a, b) => String(b.createdDate ?? "").localeCompare(String(a.createdDate ?? "")));
  const inPkgs = (n: number) => (n ? `in ${plural(n, "package")}` : "not in a package");
  const synRows: Row[] = synopses.slice(0, SYNOPSIS_ROWS).map((s) => ({ id: s.id, name: s.versionName, note: inPkgs(livePkgs.filter((p) => p.synopsisVersionId === s.id).length) }));

  /* 3d · supplementary: the manuscript's extras, with the live packages that tick each. v4 (Nick's correction 6): the
     Supplementary shelf's own derivation (`extrasOf`), so the tile and the shelf's count circle cannot differ */
  const extras = extrasOf(ms);
  const extraRows: Row[] = extras.map((x) => ({ id: x.id, name: x.name, note: inPkgs(livePkgs.filter((p) => (p.extraIds ?? []).includes(x.id)).length) }));

  /* 3e · samples: the distinct samples recorded on counted queries, by how many queries */
  const sampleOf = (q: Query): Sample | null => { const s = sampleOfMaterials(q.materialsWanted); return s && s.unit !== "none" ? s : null; };
  const tally = new Map<string, SampleRow>();
  for (const q of live) {
    const s = sampleOf(q);
    if (!s) continue;
    const key = sampleName(s);
    const r = tally.get(key) ?? { key, label: capFirst(key), unit: s.unit as SampleRow["unit"], n: 0 };
    r.n += 1;
    tally.set(key, r);
  }
  const sampleList = [...tally.values()].sort((a, b) => (b.n - a.n) || a.key.localeCompare(b.key));
  const newest = [...live].sort((a, b) => (sentDay(b, rows) - sentDay(a, rows)) || String(b.id).localeCompare(String(a.id)));
  const withSample = newest.find((q) => !!sampleOf(q)) ?? null;
  const agentOf = (q: Query) => agents.find((a) => a.id === q.agentId) ?? null;
  const example = withSample ? { agent: agentPrimary(agentOf(withSample)), initials: agentInitials(agentOf(withSample)), sample: sampleName(sampleOf(withSample)) } : null;

  /* 4 · packages (live), each with its credited queries */
  const pkgBoxes: PackageBox[] = livePkgs.map((p) => {
    const parts: PackagePart[] = [];
    const v = vName(p.bookVersionId); if (v) parts.push({ kind: "version", name: v });
    const l = matName(p.queryLetterVersionId); if (l) parts.push({ kind: "letter", name: l });
    const s = matName(p.synopsisVersionId); if (s) parts.push({ kind: "synopsis", name: s });
    for (const id of p.extraIds ?? []) { const x = extras.find((e) => e.id === id); if (x) parts.push({ kind: "extra", name: x.name }); }
    const credited = msQueries.filter((q) => { const r = sentRecordOf(q); return r.how === "package" && r.packageId === p.id; });
    return { kind: "one", id: p.id, name: p.packageName, parts, inUse: activePackageOf(ms, msPkgs)?.id === p.id, result: resultOf(credited, rows) };
  });
  const created = (id: string) => String(msPkgs.find((p) => p.id === id)?.createdDate ?? "");

  /* 5 · the latest query and what went with it */
  const latestQ = newest[0] ?? null;
  let latest: LatestQuery | null = null;
  if (latestQ) {
    const rec = sentRecordOf(latestQ);
    const pkg = rec.packageId ? msPkgs.find((p) => p.id === rec.packageId) ?? null : null;
    const chips: LatestQuery["chips"] = [];
    /* v2: the version, then the sample (a cut of that version), then the package when one was used, the letter, the synopsis */
    const vid = vm.resolved.get(latestQ.id); const vn = vName(vid); if (vn) chips.push({ kind: "version", name: vn });
    const s = sampleOf(latestQ); if (s) chips.push({ kind: "sample", name: capFirst(sampleName(s)), unit: s.unit as SampleRow["unit"] });
    if (rec.how === "package" && rec.packageName) chips.push({ kind: "package", name: rec.packageName });
    const lid = resolved.get(latestQ.id)?.letterId ?? null; const ln = matName(lid); if (ln) chips.push({ kind: "letter", name: ln });
    const sent = new Set([...(rec.versions ?? []), ...(pkg?.synopsisVersionId ? [pkg.synopsisVersionId] : [])]);
    for (const id of sent) { const m = mats.find((x) => x.id === id); if (m?.componentType === ComponentType.SYNOPSIS) chips.push({ kind: "synopsis", name: m.versionName }); }
    const a = agentOf(latestQ);
    latest = { id: latestQ.id, agent: agentPrimary(a), agency: agentSecondary(a), initials: agentInitials(a), day: dayOfStored(latestQ.dateSent), chips };
  }

  return {
    manuscript,
    versions,
    letters: { count: liveLetters.length, rows: letterRows, more: Math.max(0, liveLetters.length - LETTER_ROWS), unpicked: ms ? unpickedQueries(msId, msQueries, mats, msPkgs).length : 0, any: letters.length > 0 },
    comps,
    synopses: { count: synopses.length, rows: synRows, more: Math.max(0, synopses.length - SYNOPSIS_ROWS) },
    extras: { count: extraRows.length, rows: extraRows },
    samples: { rows: sampleList.slice(0, SAMPLE_ROWS), more: Math.max(0, sampleList.length - SAMPLE_ROWS), distinct: sampleList.length, example },
    packages: { slots: packageSlots(pkgBoxes, created), count: pkgBoxes.length },
    queries: { sent: live.length, latest },
  };
}

/* ══ the words the page prints around the figures (pure, so the tests can read them) ══════════════════════ */

/** "1 query to pick" / "3 queries to pick"; nothing at zero */
export const pickLine = (n: number): string => (n > 0 ? `${plural(n, "query", "queries")} to pick` : "");
/** the sample box's lead: three or fewer distinct lengths, or more */
export const sampleLead = (distinct: number): string => (distinct > SAMPLE_ROWS ? "Picked on each query. The lengths you've sent most:" : "Picked on each query. You've sent these so far:");
/** the comps box's line: two named then "and N more"; one or two named alone; none is the empty line */
export const compsLine = (c: MaterialsOverview["comps"]): string =>
  c.count === 0 ? "The books you name in your letter. None yet."
    : c.more > 0 ? `${c.named.join(", ")} and ${c.more} more`
      : c.named.join(c.named.length === 2 ? " and " : "");
/** "39 queries sent" */
export const sentTitle = (n: number): string => `${plural(n, "query", "queries")} sent`;

/* ══ Materials overview v4 (11 Dec; brief 3 of design-refs/materials-four-tabs-v1/) ═════════════════════════════
   Two states: DAY ONE (the journey, with tiles and an add on every step) and UP AND RUNNING (what is saved and what is
   in use). Every figure below is a pure function, unit-tested in materialsOverviewV4.test.ts. */

export type OverviewMode = "day-one" | "running";
/** Day one with no manuscript, or none of the manuscript's queries logged; up and running from the first logged query.
 *  A withdrawn query was logged, so it counts here (the counts below leave it out, as every page does). */
export function overviewMode(ms: Pick<Manuscript, "id"> | null, queries: readonly Pick<Query, "manuscriptId">[]): OverviewMode {
  return ms && queries.some((q) => q.manuscriptId === ms.id) ? "running" : "day-one";
}
export const OVERVIEW_LINE_NONE = "Everything you send to agents will live here";
/** the line under the header's title */
/** Materials fixes v2 (A5): the navy header no longer names the book (the manuscript container under it does) */
export const OVERVIEW_LINE = "Everything you send to agents";
export const overviewLine = (title: string | null | undefined): string => (title ? OVERVIEW_LINE : OVERVIEW_LINE_NONE);

/* ══ v4 Phase 3 · up and running ═══════════════════════════════════════════════════════════════════════════════
   What is in use, the in-use card, Most used, Not in use and the missing counts. Every reader is the one its own page
   uses: the in-use version `versionsV2.inUseId`, the in-use letter `queryLetters.inUseLetter`, the package
   `packageMetrics.resolveActivePackage`; a query's version `versionsModel` (resolved), its letter `resolveLetters`, its
   sample `sampleOfMaterials`, its package `sentRecordOf`. A comparable title goes out with a query when the query's
   letter names it (`compsInLetter`); a supplementary material when the query's package ticks it — a query records
   extras no other way. */

export const NONE_IN_USE = "None in use";
export const NONE_SAVED = "None saved yet";
export const NOT_SAVED = "Not saved as a package.";
export const NONE_CHOSEN = "None chosen";
export const CARD_PACKAGE = "Current package";
export const CARD_SENDING = "Currently being sent";

export interface RunInput extends OverviewInput {
  /** the clock, for "last sent this week" */
  now: number;
}
export type StripKey = "versions" | "letters" | "synopsis" | "extras" | "packages";
export type Strip = { use: string } | { none: typeof NONE_IN_USE | typeof NONE_SAVED };
export interface CardRow {
  kind: "version" | "sample" | "letter" | "synopsis" | "supplementary";
  /** the item, where it has one (the version, the letter, the synopsis, the first extra) */
  id: string | null;
  name: string;
  /** the line after the name ("89,100 words", "mentions two comparable titles"), or "" */
  sub: string;
  /** differs from the active package (the card's second form) */
  changed: boolean;
  /** nothing of this kind is in use */
  off: boolean;
}
export interface InUseCard {
  form: "package" | "sending";
  title: typeof CARD_PACKAGE | typeof CARD_SENDING;
  /** the active package, and the counted queries sent with it */
  pkg: { id: string; name: string; sent: number } | null;
  note: string;
  rows: CardRow[];
  /** "Go back to {package}": what the existing setters would set, or null when it cannot be offered */
  goBack: { id: string; name: string; versionId: string | null; letterId: string | null } | null;
}
export type MostKind = "version" | "letter" | "comp" | "sample" | "synopsis";
export interface MostRow { kind: MostKind; id: string; name: string; n: number; pct: number }
export type NotKind = "version" | "letter" | "synopsis" | "supplementary" | "package";
export interface NotRow { kind: NotKind; id: string; name: string; last: string | null }
export interface Missing { letter: number; version: number; sample: number; ids: string[] }
export interface Running {
  inUse: {
    version: { id: string; name: string } | null;
    letter: { id: string; name: string } | null;
    package: { id: string; name: string } | null;
    synopsis: { id: string; name: string } | null;
    supplementary: { id: string; name: string }[];
  };
  strip: Record<StripKey, Strip>;
  card: InUseCard;
  mostUsed: { total: number; line: string; rows: MostRow[] };
  notInUse: NotRow[];
  missing: Missing | null;
}

const WEEK = 7 * 86_400_000;
/** "last sent this week" within seven days; else the month, and the year when it is not this one */
export function lastSentLabel(at: number, now: number): string {
  if (now - at < WEEK) return "last sent this week";
  const sameYear = new Date(at).getUTCFullYear() === new Date(now).getUTCFullYear();
  return `last sent in ${formatDate(at, sameYear ? { month: "long", timeZone: "UTC" } : { month: "long", year: "numeric", timeZone: "UTC" })}`;
}
export const mostUsedLine = (n: number): string => `What has gone out with the most of your ${plural(n, "query", "queries")}.`;
const NUM_WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const mentions = (n: number) => (n ? `mentions ${NUM_WORD[n] ?? n} comparable ${n === 1 ? "title" : "titles"}` : "");
const MOST_ORDER: MostKind[] = ["version", "letter", "comp", "sample", "synopsis"];

export function selectRunning(i: RunInput): Running {
  const { ms, queries, materials, packages, rows, now } = i;
  const msId = ms?.id ?? "";
  const msQueries = ms ? queries.filter((q) => q.manuscriptId === msId) : [];
  const live = msQueries.filter(counted);
  const mats = materials.filter((m) => m.manuscriptId === msId);
  const msPkgs = packages.filter((p) => p.manuscriptId === msId);
  const livePkgs = msPkgs.filter(isLivePkg);
  const versionsAll = readVersions(ms);
  const liveVersions = versionsAll.filter((v) => !v.archived);
  const vm = versionsModel(ms, msQueries, msPkgs, mats, rows);
  const resolved = ms ? resolveLetters(msId, msQueries, mats, msPkgs) : new Map();
  const liveLetters = lettersFor(msId, mats).filter(isLiveLetter);
  const liveSyn = mats.filter((m) => m.componentType === ComponentType.SYNOPSIS && (m.status ?? "Active") !== "Retired");
  const extras = extrasOf(ms);
  const shelf: CompTitle[] = ms ? manuscriptComps(ms) : [];
  const matOf = (id: string | null | undefined) => (id ? mats.find((m) => m.id === id) ?? null : null);
  const sampleOf = (q: Query): Sample | null => { const s = sampleOfMaterials(q.materialsWanted); return s && s.unit !== "none" ? s : null; };

  /* ── in use ── */
  const vId = inUseId(ms, msPkgs);
  const v = vId ? versionsAll.find((x) => x.id === vId) ?? null : null;
  const l = inUseLetter(ms, mats, msPkgs);
  const pkg = ms ? resolveActivePackage(ms, msPkgs as SubmissionPackage[]) : null;
  const synDoc = pkg ? liveSyn.find((m) => m.id === pkg.synopsisVersionId) ?? null : null;
  const sups = pkg ? packageExtras(pkg, extras) : [];
  const inUse: Running["inUse"] = {
    version: v ? { id: v.id, name: v.name } : null,
    letter: l ? { id: l.id, name: l.versionName } : null,
    package: pkg ? { id: pkg.id, name: pkg.packageName } : null,
    synopsis: synDoc ? { id: synDoc.id, name: synDoc.versionName } : null,
    supplementary: sups.map((x) => ({ id: x.id, name: x.name })),
  };

  /* ── the tiles' strips ── */
  const stripOf = (use: string | null, saved: number): Strip => (use ? { use } : { none: saved ? NONE_IN_USE : NONE_SAVED });
  const strip: Record<StripKey, Strip> = {
    versions: stripOf(inUse.version?.name ?? null, liveVersions.length),
    letters: stripOf(inUse.letter?.name ?? null, liveLetters.length),
    synopsis: stripOf(inUse.synopsis?.name ?? null, liveSyn.length),
    extras: stripOf(inUse.supplementary.length ? inUse.supplementary.map((x) => x.name).join(", ") : null, extras.length),
    packages: stripOf(inUse.package?.name ?? null, livePkgs.length),
  };

  /* ── the card ── */
  const vDiff = !!pkg && (pkg.bookVersionId || null) !== (v?.id ?? null);
  const lDiff = !!pkg && (pkg.queryLetterVersionId || null) !== (l?.id ?? null);
  const form: InUseCard["form"] = pkg && !vDiff && !lDiff ? "package" : "sending";
  const credited = pkg ? live.filter((q) => { const r = sentRecordOf(q); return r.how === "package" && r.packageId === pkg.id; }).length : 0;
  const diffWords = vDiff && lDiff ? "The version and the query letter are" : vDiff ? "The version is" : "The query letter is";
  const note = form === "package" ? `${plural(credited, "query", "queries")} sent with it`
    : pkg ? `${NOT_SAVED} ${diffWords} different from ${pkg.packageName}.` : NOT_SAVED;
  const words = v?.wordCount ? `${v.wordCount.toLocaleString("en-GB")} words` : "";
  const cardRows: CardRow[] = [
    { kind: "version", id: v?.id ?? null, name: v?.name ?? NONE_CHOSEN, sub: words, changed: form === "sending" && vDiff, off: !v },
    { kind: "sample", id: null, name: v ? `Cut from ${v.name} to what each agent asks for` : "Cut to what each agent asks for", sub: "", changed: false, off: false },
    { kind: "letter", id: l?.id ?? null, name: l?.versionName ?? NONE_CHOSEN, sub: l ? mentions(compsInLetter(shelf, l).length) : "", changed: form === "sending" && lDiff, off: !l },
    { kind: "synopsis", id: synDoc?.id ?? null, name: synDoc?.versionName ?? NONE_CHOSEN, sub: "", changed: false, off: !synDoc },
    { kind: "supplementary", id: sups[0]?.id ?? null, name: sups.length ? sups.map((x) => x.name).join(", ") : NONE_CHOSEN, sub: "", changed: false, off: !sups.length },
  ];
  /* "Go back" sets what the package holds; it can only be offered when each differing piece names a live one */
  const pkgV = pkg?.bookVersionId && liveVersions.some((x) => x.id === pkg.bookVersionId) ? pkg.bookVersionId : null;
  const pkgL = pkg?.queryLetterVersionId && liveLetters.some((x) => x.id === pkg.queryLetterVersionId) ? pkg.queryLetterVersionId : null;
  const goBack = pkg && form === "sending" && (!vDiff || pkgV) && (!lDiff || pkgL)
    ? { id: pkg.id, name: pkg.packageName, versionId: pkgV, letterId: pkgL } : null;
  const card: InUseCard = { form, title: form === "package" ? CARD_PACKAGE : CARD_SENDING, pkg: pkg ? { id: pkg.id, name: pkg.packageName, sent: credited } : null, note, rows: cardRows, goBack };

  /* ── what each counted query carried ── */
  const pkgOfQ = (q: Query) => { const r = sentRecordOf(q); return r.how === "package" && r.packageId ? msPkgs.find((p) => p.id === r.packageId) ?? null : null; };
  const synOfQ = (q: Query): string[] => {
    const r = sentRecordOf(q); const p = pkgOfQ(q);
    const ids = new Set([...(r.versions ?? []), ...(p?.synopsisVersionId ? [p.synopsisVersionId] : [])]);
    return [...ids].filter((id) => matOf(id)?.componentType === ComponentType.SYNOPSIS);
  };
  const carried = (q: Query) => {
    const lid = resolved.get(q.id)?.letterId ?? null;
    const s = sampleOf(q);
    const p = pkgOfQ(q);
    return {
      version: vm.resolved.get(q.id) ?? null,
      letter: lid,
      comps: lid ? compsInLetter(shelf, matOf(lid)).map((c) => c.id as string) : [],
      sample: s ? sampleName(s) : null,
      synopses: synOfQ(q),
      extras: p ? (p.extraIds ?? []) : [],
      pkg: p?.id ?? null,
    };
  };
  const tally = new Map<string, { n: number; last: number }>();
  const bump = (k: string, at: number) => { const t = tally.get(k) ?? { n: 0, last: 0 }; t.n += 1; t.last = Math.max(t.last, at); tally.set(k, t); };
  for (const q of live) {
    const at = sentDay(q, rows);
    const c = carried(q);
    if (c.version) bump(`version:${c.version}`, at);
    if (c.letter) bump(`letter:${c.letter}`, at);
    for (const id of c.comps) bump(`comp:${id}`, at);
    if (c.sample) bump(`sample:${c.sample}`, at);
    for (const id of c.synopses) bump(`synopsis:${id}`, at);
    for (const id of c.extras) bump(`supplementary:${id}`, at);
    if (c.pkg) bump(`package:${c.pkg}`, at);
  }

  /* ── Most used ── */
  const nameOf = (kind: MostKind, id: string): string => {
    switch (kind) {
      case "version": return versionsAll.find((x) => x.id === id)?.name ?? id;
      case "letter": case "synopsis": return matOf(id)?.versionName ?? id;
      case "comp": return shelf.find((c) => c.id === id)?.title ?? id;
      case "sample": return capFirst(id);
      default: { const unhandled: never = kind; return unhandled; }
    }
  };
  const total = live.length;
  const most: MostRow[] = [];
  for (const kind of MOST_ORDER) {
    let best: { id: string; n: number; last: number } | null = null;
    for (const [k, t] of tally) {
      if (!k.startsWith(`${kind}:`)) continue;
      const id = k.slice(kind.length + 1);
      if (!best || t.n > best.n || (t.n === best.n && t.last > best.last)) best = { id, ...t };
    }
    if (best) most.push({ kind, id: best.id, name: nameOf(kind, best.id), n: best.n, pct: total ? Math.round((best.n / total) * 100) : 0 });
  }
  most.sort((a, b) => (b.n - a.n) || (MOST_ORDER.indexOf(a.kind) - MOST_ORDER.indexOf(b.kind)));

  /* ── Not in use ── */
  const lastOf = (kind: NotKind, id: string) => tally.get(`${kind}:${id}`)?.last ?? 0;
  const group = (kind: NotKind, items: { id: string; name: string }[], inUseIds: readonly string[]): NotRow[] => items
    .filter((x) => !inUseIds.includes(x.id))
    .map((x, i) => ({ x, i, at: lastOf(kind, x.id) }))
    .sort((a, b) => (b.at - a.at) || (a.i - b.i))
    .map(({ x, at }) => ({ kind, id: x.id, name: x.name, last: at ? lastSentLabel(at, now) : null }));
  const notInUse: NotRow[] = [
    ...group("version", [...liveVersions].sort((a, b) => b.num - a.num).map((x) => ({ id: x.id, name: x.name })), v ? [v.id] : []),
    ...group("letter", liveLetters.map((x) => ({ id: x.id, name: x.versionName })), l ? [l.id] : []),
    ...group("synopsis", liveSyn.map((x) => ({ id: x.id, name: x.versionName })), synDoc ? [synDoc.id] : []),
    ...group("supplementary", extras.map((x) => ({ id: x.id, name: x.name })), inUse.supplementary.map((x) => x.id)),
    ...group("package", livePkgs.map((x) => ({ id: x.id, name: x.packageName })), pkg ? [pkg.id] : []),
  ];

  /* ── Queries with materials missing: the two notices' own counts, and the sample the Overview reads ── */
  const noLetter = ms ? unpickedQueries(msId, msQueries, mats, msPkgs) : [];
  const noVersion = vm.unrecorded;
  const noSample = live.filter((q) => !sampleOf(q));
  const idSet = new Set([...noLetter, ...noVersion, ...noSample].map((q) => q.id));
  const missing = noLetter.length || noVersion.length || noSample.length
    ? { letter: noLetter.length, version: noVersion.length, sample: noSample.length, ids: msQueries.filter((q) => idSet.has(q.id)).map((q) => q.id) }
    : null;

  return { inUse, strip, card, mostUsed: { total, line: mostUsedLine(total), rows: most }, notInUse, missing };
}
