/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FIRST DAYS v1 (ref design-refs/dashboard-first-days-v1.html) — SETTING UP, ONE DERIVATION FOR EVERY PAGE.
 *
 * The five Getting started steps are read here once, and the Dashboard's start card, With you's set-up rows and the To-do
 * list's "Setting up" pile all call `setUpRows`, so the pages cannot disagree about what is done or in what order.
 *
 * ⚠️ NOTHING HERE IS STORED. A step is done because its record exists (`gettingStartedRows`, `gsRowDone`); the only
 * preference is Hide (`todoPrefs.dash.gsHidden`), which hides set-up on the Dashboard AND the To-do list. Set-up rows
 * are never tasks: no tick, no snooze, no delete, and never counted in the Tasks badge or "need you".
 */
import { ComponentType, type Agent, type CompTitle, type Manuscript, type ManuscriptVersion, type Query, type User } from "../types";
import { gettingStartedRows } from "./dashEmpty";
import { manuscriptComps } from "./comps";
import { MONTHS_SHORT } from "./dates";
import { answerFor, dashPrefsOf, gsCopy, gsOrder, gsRowDone, legacyStartOf, seg, type GsKey, type GsLink, type StartPath } from "./dashFirstVisit";

export interface SetUpRow { key: GsKey; done: boolean }

export interface SetUpInput {
  path: StartPath | null;
  manuscripts: readonly Manuscript[];
  agentCount: number;
  /** queries on the active manuscript */
  scopedQueryCount: number;
  versions: readonly ManuscriptVersion[];
  activeManuscript: Manuscript | null;
}

/** The five steps in the path's order, each done when its record exists. */
export function setUpRows(i: SetUpInput): SetUpRow[] {
  const shared = gettingStartedRows({ manuscripts: i.manuscripts, agentCount: i.agentCount, queryCount: i.scopedQueryCount, versions: i.versions, activeManuscript: i.activeManuscript });
  const msId = i.activeManuscript?.id ?? null;
  const letter = !!msId && i.versions.some((v) => v.manuscriptId === msId && v.componentType === ComponentType.QUERY_LETTER);
  return gsOrder(i.path).map((k) => ({ key: k, done: gsRowDone(k, { shared, letter }) }));
}

/** The sign-up answer for a book, as the Dashboard reads it (no dashboard-held change). */
export const setUpPathOf = (user: Pick<User, "queryingStage" | "todoPrefs"> | null | undefined, ms: Pick<Manuscript, "id" | "status"> | null): StartPath | null =>
  answerFor({ stage: user?.queryingStage, status: ms?.status, legacy: legacyStartOf(dashPrefsOf(user), ms?.id ?? null) });

/** Hide (the existing `gsHidden` pref), per manuscript. */
export const setUpHiddenFor = (user: Pick<User, "todoPrefs"> | null | undefined, msId: string | null): boolean =>
  !!msId && !!dashPrefsOf(user).gsHidden[seg(msId)];

export const setUpDoneCount = (rows: readonly SetUpRow[]): number => rows.filter((r) => r.done).length;
export const setUpLeft = (rows: readonly SetUpRow[]): SetUpRow[] => rows.filter((r) => !r.done);

/**
 * Whether set-up is drawn once the first query exists (With you and the To-do pile): a step is left and the writer has
 * not hidden it. Before the first query the Dashboard's start card is always drawn; the To-do pile follows this too.
 */
export const setUpShown = (rows: readonly SetUpRow[], hidden: boolean): boolean => !hidden && rows.some((r) => !r.done);

/* ── words ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

export const SETUP_TITLE = "Let's get you set up";
export const SETUP_WORD = "Setting up";
export const SETUP_FOOT = "Any order you like. Each one ticks off when it's done.";
export const SETUP_HIDE = "Hide";
export const SETUP_HIDE_DESK = "Hide setting up";
export const doneOfFive = (done: number, total = 5): string => `${done} of ${total} done`;
export const setUpOfFive = (done: number, total = 5): string => `${done} of ${total} set up`;
export const setUpThings = (n: number): string => `${n} ${n === 1 ? "thing" : "things"} to set up`;
/** Dashboard chart: first point v1 — EVERY SET-UP BUTTON'S LABEL, "{label} →": one string, the space in it, so no
 *  element boundary can swallow the space (With you's arrow sat in an inline-block span whose leading space collapsed:
 *  "Add materials→"). Locked by fd1SetUpLocks L6. */
export const setUpGoLabel = (label: string): string => `${label} →`;
export const lowerFirst = (s: string): string => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** The bubble's greeting: the first visit (one step done), two, three or more. */
export const bubbleHi = (done: number, first: string): string => {
  const who = first ? `, ${first}` : "";
  return done <= 1 ? `Welcome${who}.` : done === 2 ? `Good start${who}.` : `Nearly there${who}.`;
};
/** "Start here: add an agent to your contact list. Even one is enough…" */
export const bubbleLine = (done: number, deed: string, note: string): string =>
  `${done <= 1 ? "Start here:" : "Next:"} ${lowerFirst(deed)}. ${note}`;

/** The To-do row's chip: where the step is done. */
export function setUpWhere(key: GsKey, path: StartPath | null): string {
  const writing = path === "writing" || path === "revising";
  switch (key) {
    case "manuscript": return "Manuscripts";
    case "agent": return writing ? "Discover" : "Add an agent";
    case "query": return path === "querying" ? "Smart Import" : "Log a query";
    case "materials": return "Materials page";
    case "comps": return "Comparable titles";
    case "letter": return "Query letters";
    case "ready": return "your manuscript";
    default: { const unhandled: never = key; return unhandled; }
  }
}

/**
 * The start card's secondary link beside a step's filled button (the filled button is `gsCopy`'s link, unchanged).
 * The ref's: Add an agent → Browse Discover; Import your tracker → Log them one at a time; still writing, Add comparable
 * titles → Browse Discover.
 */
export function setUpAlt(key: GsKey, path: StartPath | null): { label: string; go: GsLink } | null {
  const writing = path === "writing" || path === "revising";
  if (key === "agent" && !writing) return { label: "Browse Discover", go: "discover" };
  if (key === "query" && path === "querying") return { label: "Log them one at a time", go: "log" };
  if (key === "comps" && writing) return { label: "Browse Discover", go: "discover" };
  return null;
}

/** The Dashboard cards a step fills, ringed while the step is pointed at or focused on the start card. */
export type SetUpCardKey = "ag" | "wy" | "ch" | "cu";
export function setUpFills(key: GsKey, path: StartPath | null): SetUpCardKey[] {
  if (key === "agent") return ["ag"];
  if (key === "query") return path === "querying" ? ["wy", "ch", "cu", "ag"] : ["wy", "ch", "cu"];
  return [];
}

/* ── the To-do desk's parts ──────────────────────────────────────────────────────────────────────────────────────────── */

/** What a button on the desk opens. Each is an existing flow; nothing here writes. */
export type SetUpGo =
  | { kind: "manuscript" } | { kind: "agent" } | { kind: "discover" } | { kind: "log"; agentId?: string } | { kind: "import" }
  | { kind: "materials" } | { kind: "comps" } | { kind: "letter" } | { kind: "ready" };

export interface SetUpPart { id: string; title: string; sub: string; btn: string; ok: boolean; disc?: string; go: SetUpGo; open?: SetUpGo }
export interface SetUpParts { kind: "doors" | "parts"; q: string; then: string; parts: SetUpPart[] }

export interface SetUpPartsCtx {
  path: StartPath | null;
  /** the contact list's agents with no query for this manuscript, most recent first */
  unqueried: readonly Pick<Agent, "id" | "name" | "agency">[];
  /** the latest saved letter and synopsis for this book, with how many versions of each */
  letter: { at: string; n: number } | null;
  synopsis: { at: string; n: number } | null;
  comps: readonly Pick<CompTitle, "title" | "author" | "year">[];
}

const dayMonth = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS_SHORT[Number(m[2]) - 1] ?? ""}` : "";
};
const firstWord = (s: string): string => s.trim().split(/\s+/)[0] ?? "";
const initials = (name: string): string => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

/** Each step's parts, as the ref draws them. */
export function setUpParts(key: GsKey, c: SetUpPartsCtx): SetUpParts {
  const writing = c.path === "writing" || c.path === "revising";
  switch (key) {
    case "agent":
      return writing
        ? { kind: "doors", q: "Who might suit the book?", then: "They're on your shortlist, ready for when you query.", parts: [
          { id: "discover", title: "Look through Discover", sub: "UK agents and what each one is looking for.", btn: "Browse Discover", ok: false, go: { kind: "discover" } },
          { id: "add", title: "Already have someone in mind", sub: "A name and an agency are enough.", btn: "Add an agent", ok: false, go: { kind: "agent" } },
        ] }
        : { kind: "doors", q: "Who's first on your list?", then: "Agents on file fills in, and you can log a query to them.", parts: [
          { id: "add", title: "Someone you already have in mind", sub: "A name and an agency are enough. Add their reply time and every query to them gets its date.", btn: "Add an agent", ok: false, go: { kind: "agent" } },
          { id: "discover", title: "Not sure who yet", sub: "Discover has UK agents and what each one is looking for.", btn: "Browse Discover", ok: false, go: { kind: "discover" } },
        ] };
    case "query":
      if (c.path === "querying") {
        return { kind: "doors", q: "How do you want to bring them in?", then: "Every query, its agent and its dates are on the dashboard.", parts: [
          { id: "import", title: "Bring your tracker across", sub: "A spreadsheet, a document or photos. Smart Import reads it and you check it.", btn: "Import your tracker", ok: false, go: { kind: "import" } },
          { id: "log", title: "Log them one at a time", sub: "Quicker if there are only a handful.", btn: "Log a query", ok: false, go: { kind: "log" } },
        ] };
      }
      return { kind: "doors", q: "Who did you send it to?", then: "The chart starts, and Coming up shows when to expect a reply.", parts: c.unqueried.length
        ? [
          ...c.unqueried.slice(0, 3).map((a): SetUpPart => {
            const name = (a.name || a.agency || "").trim();
            return { id: `agent-${a.id}`, title: name, sub: [a.agency && a.agency !== name ? a.agency : "", "on your contact list"].filter(Boolean).join(" · "),
              btn: `Log a query to ${firstWord(a.name || a.agency || "them")}`, ok: false, disc: initials(name), go: { kind: "log", agentId: a.id } };
          }),
          { id: "else", title: "Someone else", sub: "Add the agent as you log it.", btn: "Log a query", ok: false, go: { kind: "log" } },
        ]
        : [{ id: "now", title: "Log it now", sub: "Add the agent as you go: who, when, and what went with it.", btn: "Log a query", ok: false, go: { kind: "log" } }] };
    case "materials": {
      const one = (x: { at: string; n: number } | null) => (x ? `Added ${dayMonth(x.at)} · version ${x.n}` : "Paste it in or upload it.");
      const parts: SetUpPart[] = [
        { id: "letter", title: "Your query letter", sub: one(c.letter), btn: "Add your letter", ok: !!c.letter, go: { kind: "materials" }, open: { kind: "materials" } },
        { id: "synopsis", title: "Your synopsis", sub: one(c.synopsis), btn: "Add your synopsis", ok: !!c.synopsis, go: { kind: "materials" }, open: { kind: "materials" } },
      ];
      const n = parts.filter((p) => p.ok).length;
      return { kind: "parts", q: n ? `${n} of 2 added` : "Two things to add", then: "Every query you log can say exactly what went with it.", parts };
    }
    case "comps": {
      const have = c.comps.slice(0, 3);
      const firstEmpty = have.length;
      const names = ["First title", "Second title", "Third title"];
      const parts: SetUpPart[] = names.map((t, i) => {
        const x = have[i];
        return x
          ? { id: `comp-${i}`, title: x.title, sub: [x.author ?? "", x.year ? String(x.year) : ""].filter(Boolean).join(" · "), btn: "Add a title", ok: true, go: { kind: "comps" }, open: { kind: "comps" } }
          : { id: `comp-${i}`, title: t, sub: i === firstEmpty ? "A book like yours, out in the last few years." : "", btn: "Add a title", ok: false, go: { kind: "comps" } };
      });
      return { kind: "parts", q: have.length ? `${have.length} of 3 added` : "Three titles to add",
        then: writing ? "They help you spot agents who took on books like yours." : "They're ready to drop into your packages.", parts };
    }
    case "letter":
      return { kind: "parts", q: "One thing to add", then: "It's saved as version 1, and later versions sit beside it.", parts: [
        { id: "letter", title: "Your query letter", sub: "Paste in what you have. A first draft is plenty.", btn: "Start a letter", ok: false, go: { kind: "letter" } },
      ] };
    case "ready":
      return { kind: "parts", q: "One question", then: "The dashboard switches to sending and tracking queries.", parts: [
        { id: "ready", title: "Is the book ready to go out?", sub: "Say so whenever it is. There's no rush.", btn: "It's ready to query", ok: false, go: { kind: "ready" } },
      ] };
    case "manuscript":
      return { kind: "parts", q: "One thing to add", then: "The dashboard and this list are set up for that book.", parts: [
        { id: "manuscript", title: "Your manuscript", sub: "Even a working title and a word count is enough to start.", btn: "Add a manuscript", ok: false, go: { kind: "manuscript" } },
      ] };
    default: { const unhandled: never = key; return unhandled; }
  }
}

/** The desk's parts context, read from the records the page already holds. */
export function setUpPartsCtx(i: { path: StartPath | null; agents: readonly Agent[]; queries: readonly Pick<Query, "agentId" | "manuscriptId">[]; versions: readonly ManuscriptVersion[]; activeManuscript: Manuscript | null }): SetUpPartsCtx {
  const msId = i.activeManuscript?.id ?? null;
  const queried = new Set(i.queries.filter((q) => q.manuscriptId === msId).map((q) => q.agentId));
  const unqueried = i.agents.filter((a) => !queried.has(a.id)).sort((a, b) => (b.dateAdded ?? "").localeCompare(a.dateAdded ?? ""));
  const latest = (t: ComponentType) => {
    const vs = i.versions.filter((v) => v.manuscriptId === msId && v.componentType === t).sort((a, b) => (b.createdDate ?? "").localeCompare(a.createdDate ?? ""));
    return vs[0] ? { at: vs[0].createdDate, n: vs.length } : null;
  };
  return {
    path: i.path, unqueried,
    letter: latest(ComponentType.QUERY_LETTER), synopsis: latest(ComponentType.SYNOPSIS),
    comps: i.activeManuscript ? manuscriptComps(i.activeManuscript) : [],
  };
}

/** The deed and note for a step (gsCopy's, unchanged). */
export const setUpCopy = (key: GsKey, path: StartPath | null) => gsCopy(key, path);
