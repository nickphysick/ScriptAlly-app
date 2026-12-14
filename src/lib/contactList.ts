/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list v11 — the pure derivations (design authority: design-refs/contact-list-v11.html).
 *
 * ⚠️ THE ROWS COME FROM `buildQcRows` — the Query Centre's OWN derivation — so this page and the
 * QC cannot disagree about a court, an expected date or a past-the-date reading. This module
 * derives the AGENT-major view over those rows and adds exactly one page-local definition:
 *
 * ⚠️ "YOUR MOVE" ON THIS PAGE IS `tileCourt` ∪ (agent's court ∧ past the expected date) — Nick's
 * ruling (a), 25 Sep. The Query Centre's `courtOf` keeps a past-expected query in the agent's
 * court with `pastExpected` as a flag, and it is UNTOUCHED; this page groups by what the writer
 * should act on, which is the same reading the To-do board's nudge task already takes. Offer
 * folds into Your move exactly as `tileCourt` folds it. One function below owns the union.
 */
import { sendTheWords } from "./requestVoice";
import { FULL_REQUESTED_WORD, PARTIAL_REQUESTED_WORD } from "./stageWords";
import type { Agent, Manuscript, Query, QueryStatus } from "../types";
import type { QcRow } from "./qcSummary";
import { isYourMoveRow } from "./queryCentreGroups";
import { isDoorOpen, isDoorClosed, doorOf, DOOR_NOT_KNOWN, type DoorState } from "./agentList";
import { bookGenres, genreKey, takesBook } from "./genreMatch";
import { joinGenres } from "./genreNoun";

/** The rail's breathing room from the viewport's edges, and its height clamp (mock: the rail's
 *  JS writes an inline height; CSS carries `position: sticky; top: 16px; max-height: 860px`).
 *  Measured on the rendered mock at 1440×900: load → top 92, height 792; scrolled 600 → top 16,
 *  height 860 (the cap binding — 900 − 16 − 16 = 868 → 860). The brief's bracket "16 → 884" is
 *  the one place its text and the render disagree; the mock wins. */
export const RAIL_TOP_GAP = 16;
export const RAIL_MIN = 360;
export const RAIL_MAX = 860;

/**
 * The rail's height from its own MEASURED top — never `100vh` with a constant offset (the house
 * viewport law: the offset is a guess about everything above the element, and the beta strip,
 * the bar and the hero all sit above this one).
 *
 * ⚠️ RETURNS NULL FOR A READING THAT CANNOT BE A LAYOUT — a zero/negative top with a zero-height
 * window is the page before layout or a container under the loading cover, and writing a height
 * from it publishes a wrong floor (the dashboard's −115 clamp is the standing example). The
 * caller keeps the previous height rather than storing the sentinel.
 */
export function railHeight(top: number, innerHeight: number): number | null {
  if (!Number.isFinite(top) || !Number.isFinite(innerHeight) || innerHeight <= 0) return null;
  const clampedTop = Math.max(RAIL_TOP_GAP, top);
  const room = innerHeight - clampedTop - RAIL_TOP_GAP;
  return Math.max(RAIL_MIN, Math.min(RAIL_MAX, room));
}

/* ── the manuscript in scope ──────────────────────────────────────────────────────────────── */
/* ⚠️ THERE IS NO SCOPE RESOLVER HERE, DELIBERATELY. The page reads the switcher's own —
   `resolveScopedManuscript` (lib/shellSidebar.ts) — because §10 says the manuscript IS the one
   in the switcher, and a second resolver with a different fallback put a null beside a chip
   showing a book. (agentTiles' only-one fallback retired with it.) */

/* ── where you stand, per agent, for the manuscript in scope ─────────────────────────────── */

/** THE page-local union (ruling a): the writer's move on a query. */
export const rowYourMove = (r: Pick<QcRow, "court" | "pastExpected">): boolean => isYourMoveRow(r);

export type ContactStanding =
  | { kind: "none" }
  | { kind: "open"; yourMove: boolean }
  | { kind: "closed"; status: QueryStatus };

/** An agent's rows for the manuscript in scope — null scope means every query (one-manuscript
 *  accounts and unscoped views read the same either way). */
export const agentRows = (rows: readonly QcRow[], agentId: string, msId: string | null): QcRow[] =>
  rows.filter((r) => r.query.agentId === agentId && (msId == null || r.manuscriptId === msId));

/** Where things stand between the writer and this agent, for the manuscript in scope.
 *  Open beats closed; the latest close speaks for a wholly-closed history. */
export function contactStanding(rows: readonly QcRow[]): ContactStanding {
  if (rows.length === 0) return { kind: "none" };
  const open = rows.filter((r) => r.court !== "closed");
  if (open.length) return { kind: "open", yourMove: open.some(rowYourMove) };
  let last = rows[0];
  for (const r of rows.slice(1)) if (r.lastMs > last.lastMs) last = r;
  return { kind: "closed", status: last.status };
}

/* ── the three count cards (v11 §3.3) ─────────────────────────────────────────────────────── */

export type ContactCardKey = "active" | "never" | "closed";

export interface ContactCard {
  key: ContactCardKey;
  name: string;
  count: number;
  /** The mono fact line beneath the name. */
  fact: string;
  /** The fact carries ink 700 (the Active card's "N your move", only while N > 0). */
  urgent: boolean;
}

export interface ContactCensus {
  cards: ContactCard[];
  /** Agent id → standing, computed once — the rows, the bands and the filter all read it. */
  standing: Map<string, ContactStanding>;
}

/**
 * One pass over the agents. Counts are TOTALS over the whole list (the house tile law); the
 * cards' facts split their own population and never read the filtered view.
 */
export function contactCensus(agents: readonly Agent[], rows: readonly QcRow[], msId: string | null): ContactCensus {
  const standing = new Map<string, ContactStanding>();
  for (const a of agents) standing.set(a.id, contactStanding(agentRows(rows, a.id, msId)));

  const of = (k: ContactStanding["kind"]) => agents.filter((a) => standing.get(a.id)!.kind === k);
  const active = of("open");
  const never = of("none");
  const closed = of("closed");

  const yourMove = active.filter((a) => (standing.get(a.id) as { yourMove: boolean }).yourMove).length;
  const openNow = never.filter((a) => isDoorOpen(a)).length;
  const shutNow = never.filter((a) => isDoorClosed(a)).length;
  /* ⚠️ THE SPLIT NAMES PASSED AND NO-REPLY ONLY (the mock's own line). A withdrawn close is in
     the COUNT — the card is "agents whose query closed" — and deliberately not in the split. */
  const passed = closed.filter((a) => (standing.get(a.id) as { status: QueryStatus }).status === "Rejected").length;
  const noReply = closed.filter((a) => (standing.get(a.id) as { status: QueryStatus }).status === "No Response").length;

  return {
    standing,
    cards: [
      { key: "active", name: "Active queries", count: active.length, fact: `${yourMove} your move`, urgent: yourMove > 0 },
      { key: "never", name: "Never queried", count: never.length, fact: `${openNow} open now · ${shutNow} closed`, urgent: false },
      { key: "closed", name: "Query closed", count: closed.length, fact: `${passed} passed · ${noReply} no reply`, urgent: false },
    ],
  };
}

/** The card selection is a multi-select OR (v11 §3.3): empty set means everyone. */
export const matchesCards = (sel: ReadonlySet<ContactCardKey>, s: ContactStanding): boolean =>
  sel.size === 0 || sel.has(s.kind === "open" ? "active" : s.kind === "none" ? "never" : "closed");

/* ⚠️ RETIRED (Contact list v15 §2): `heroFacts` / `HeroFacts` — the facts sentence's derivation; its one reader was the
   v12–v14 living header, which the open header replaced. */

/* ⚠️ THE HERO'S PLACEMENT CHAIN IS RETIRED (page header v2 §4): `ART`, `HERO_CARD_W`,
   `HERO_STACK_BELOW` and `heroLayout` solved where the blank card sat inside the Archivist's
   drawing. The card is a quick-add panel under the shared header's actions now and the drawing is
   the hawk alone, so there is no chain to solve. Recover at 25cb2cad if ever wanted. */

/* ══ phase 3 — the list: row facts, the date line, filters, groups and sorts (v11 §4–6) ═════ */
import { STAGE_NAME } from "./qcSummary";
import { countryName, normaliseCountry } from "./territory";
import { formatDate } from "./dates";

const DAY = 86_400_000;
const dmy = (ms: number): string =>
  formatDate(new Date(ms), { day: "numeric", month: "short" });
const dmyY = (ms: number): string =>
  formatDate(new Date(ms), { day: "numeric", month: "short", year: "numeric" });
/** v19.2 §D — past the expected date by more than this many days, the line stops counting ("Overdue since …") */
export const LONG_OVER = 30;

/** The agent's STANDING QUERY — what the row's right column speaks about. The furthest-along
 *  live one (the board's own law), else the latest close, else null. One rule, stated once.
 *  It reads only `court`, `status` and `lastMs`, so search (lib/searchPalette buildCorpus) asks it too. */
export function standingQuery<R extends Pick<QcRow, "court" | "status" | "lastMs">>(rows: readonly R[]): R | null {
  const open = rows.filter((r) => r.court !== "closed");
  const pool = open.length ? open : rows;
  if (pool.length === 0) return null;
  if (open.length) {
    const order = ["Queried", "Partial Requested", "Partial Sent", "Full Requested", "Full Sent", "Revise & Resubmit", "Resubmitted", "Offer"];
    let best = pool[0];
    for (const r of pool.slice(1)) if (order.indexOf(r.status) > order.indexOf(best.status)) best = r;
    return best;
  }
  let last = pool[0];
  for (const r of pool.slice(1)) if (r.lastMs > last.lastMs) last = r;
  return last;
}

/** v19.2 §C — the Replies cell's words: "~6 weeks", "~1 week"; null for an absent or zero window (the cell then
 *  reads "Not stated"). Spelled out, never "wks". The number is the STORED one: nothing records whether a stored
 *  window was entered or was the Smart Import review's old 6-week fill (retired 11 Oct, 92bd6485), so none is hidden. */
export function replyWeeksLabel(weeks: number | null | undefined): string | null {
  if (typeof weeks !== "number" || !Number.isFinite(weeks) || weeks <= 0) return null;
  return `~${weeks} ${weeks === 1 ? "week" : "weeks"}`;
}

/** The row's second line (v11 §6.2) — five shapes, every date the engine's own. */
export interface RowDateLine {
  text: string;
  /** ink 700 — a date gone by on the agent's side. */
  over: boolean;
}
export function rowDateLine(q: QcRow, nowMs: number): RowDateLine | null {
  if (q.court === "closed") {
    const when = ` · ${dmy(q.lastMs)}`;
    if (q.closedHow === "passed") {
      const on = q.furthest === "full" ? "Passed on the full" : q.furthest === "partial" ? "Passed on the partial" : "Passed";
      return { text: `${on}${when}`, over: false };
    }
    if (q.closedHow === "noReply") return { text: `Closed with no reply${when}`, over: false };
    return { text: `Withdrawn${when}`, over: false };
  }
  if (q.expectedMs == null) return null;
  const days = Math.max(1, Math.round(Math.abs(q.expectedMs - nowMs) / DAY));
  const past = q.expectedMs < nowMs;
  if (q.court === "offer") return { text: `Answer by ${dmy(q.expectedMs)} · ${days}d left`, over: past };
  if (q.court === "you") {
    return past
      ? { text: `Send by ${dmy(q.expectedMs)} · ${days}d over`, over: true }
      : { text: `Send by ${dmy(q.expectedMs)} · ${days}d left`, over: false };
  }
  /* the agent's court: a future date is a reply coming; a past one is past the expected date. v19.2 §D: up to
     LONG_OVER days it reads "Expected 3 Sep · 18d over"; beyond that a count of days says nothing useful, so it reads
     "Overdue since 15 May" (the year added when it is not this year's) — Nick's wording, the same ink. */
  if (past && days > LONG_OVER) {
    const y = new Date(q.expectedMs).getFullYear() === new Date(nowMs).getFullYear();
    return { text: `Past expected since ${y ? dmy(q.expectedMs) : dmyY(q.expectedMs)}`, over: true };
  }
  return past
    ? { text: `Expected ${dmy(q.expectedMs)} · ${days}d over`, over: true }
    : { text: `Reply by ${dmy(q.expectedMs)} · in ${days}d`, over: false };
}

/* ── the per-agent facts every list mechanism reads (computed once per agent) ── */

/** v13 "Open to queries": the record's own word — Open, Closed, or not stated at all */
export type OpenKey = "open" | "closed" | "unstated";
export const OPEN_LABEL: Record<OpenKey, string> = { open: "Open now", closed: "Closed to queries", unstated: "Not stated" };
export function openKeyOf(a: Pick<Agent, "submissionStatus">): OpenKey {
  const s = String(a.submissionStatus ?? "").trim().toLowerCase();
  if (s === "open") return "open";
  if (s === "closed") return "closed";
  return "unstated";
}

export type StandKey = "you" | "agent" | "none" | "closed";
export const STAND_LABEL: Record<StandKey, string> = {
  you: "Your move", agent: "With the agent", none: "Not yet queried", closed: "Closed",
};

export interface AgentFacts {
  agent: Agent;
  standing: ContactStanding;
  stand: StandKey;
  q: QcRow | null;
  /** any live agent-court row past its date (v13: the row draws it through `stand`, the page's union — this flag is the fixture checks' precondition) */
  pastExpected: boolean;
  /** the location as displayed: city, else the country's name, else null */
  loc: string | null;
  /** Contact list rows v1.3 — how many details List health counts as missing (Housekeeping's `gapsById`, the one gap rule:
   *  reply time, materials, genres, wishlist, a reopen task, agency), set by the page that owns Housekeeping's model */
  lhGaps?: number;
  /** their door: open, closed, or not known (an Unknown or absent status; counted with neither) */
  door: DoorState;
  /** v13: the same fact under the filter's keys — Open, Closed, or not stated */
  openKey: OpenKey;
  /** the status the filter's Query status section reads (v11 §5.1's seven) */
  statusKey: string;
  /** v14 §4 (ruling Q6): the agent's query status for this manuscript, as the Status filter and grouping read it */
  status14: StatusKey;
  rating: number | null;
  genres: string[];
  lastMs: number | null;
  /** Contact list v25.4 — Housekeeping's gap count for the agent (`agentGapAction(hk, id).n`), set by the page that
   *  owns Housekeeping's model; absent reads as 0. The "Missing details" filter reads it. */
  gaps?: number;
}

export function agentFacts(a: Agent, rows: readonly QcRow[], msId: string | null): AgentFacts {
  const mine = agentRows(rows, a.id, msId);
  const standing = contactStanding(mine);
  const q = standingQuery(mine);
  const open = mine.filter((r) => r.court !== "closed");
  const stand: StandKey =
    standing.kind === "none" ? "none"
    : standing.kind === "closed" ? "closed"
    : standing.yourMove ? "you" : "agent";
  const statusKey =
    standing.kind === "none" ? "Not queried yet"
    : standing.kind === "closed" ? "Closed"
    : STAGE_NAME[(q as QcRow).status as keyof typeof STAGE_NAME] ?? String((q as QcRow).status);
  return {
    agent: a,
    standing,
    stand,
    q,
    pastExpected: open.some((r) => r.court === "agent" && r.pastExpected),
    loc: (a.city ?? "").trim() || countryName(a.country) || null,
    door: doorOf(a),
    openKey: openKeyOf(a),
    statusKey,
    status14: status14Of(standing.kind === "none" ? null : q),
    rating: typeof a.starRating === "number" ? a.starRating : null,
    genres: a.genres ?? [],
    lastMs: mine.length ? Math.max(...mine.map((r) => r.lastMs)) : null,
  };
}

/* ══ v14 §4 — FILTERS, GROUPING AND SORT: Nick's set (supersedes v13's ruling Q4) ═══════════════════════════════
 * Filters, on one line: Status (tick several) · Action required (on/off) · Open for submissions · Queried or not ·
 * Missing materials (on/off) · Always responds (on/off) · + Genre tokens (any | all). AND across the controls; OR
 * within Status, and within the genres unless "all". Grouping: Letter (default) · Status · Action required · Country.
 * Sort: Surname · Agency · Response time · Recent activity · Status, each with a direction toggle. */

export const NOT_RECORDED = "Not recorded";

/** Ruling Q6: every status is reachable — eleven choices, this order, Revise & resubmit, Resubmitted and Signed
 *  their own. "Closed" is Rejected, No response and Withdrawn. */
export type StatusKey = "none" | "queried" | "pr" | "ps" | "fr" | "fs" | "rr" | "resub" | "offer" | "signed" | "closed";
export const STATUS_CHOICES: { key: StatusKey; label: string }[] = [
  { key: "none", label: "Not queried" },
  { key: "queried", label: "Queried" },
  { key: "pr", label: PARTIAL_REQUESTED_WORD },
  { key: "ps", label: "Partial sent" },
  { key: "fr", label: FULL_REQUESTED_WORD },
  { key: "fs", label: "Full sent" },
  { key: "rr", label: "Revise & resubmit" },
  { key: "resub", label: "Resubmitted" },
  { key: "offer", label: "Offer" },
  { key: "signed", label: "Signed" },
  { key: "closed", label: "Closed" },
];
export const STATUS_LABEL = Object.fromEntries(STATUS_CHOICES.map((c) => [c.key, c.label])) as Record<StatusKey, string>;
/** grouped by Status: furthest along first, then Not queried, Closed last (ruling Q6) */
export const STATUS_GROUP_ORDER: StatusKey[] = ["signed", "offer", "resub", "rr", "fs", "fr", "ps", "pr", "queried", "none", "closed"];

/** the status of one query, as the filter names it; null (no query for this manuscript) is "none" */
export function status14Of(q: Pick<QcRow, "status"> | null): StatusKey {
  if (!q) return "none";
  switch (String(q.status)) {
    case "Queried": return "queried";
    case "Partial Requested": return "pr";
    case "Partial Sent": return "ps";
    case "Full Requested": return "fr";
    case "Full Sent": return "fs";
    case "Revise & Resubmit": return "rr";
    case "Resubmitted": return "resub";
    case "Offer": return "offer";
    case "Signed": return "signed";
    default: return "closed"; // Rejected, No Response, Withdrawn
  }
}

export type OpenChoice = "either" | "open" | "closed" | "unknown";
export type QueriedChoice = "either" | "yes" | "no";
export type GenreMode = "any" | "all";
export interface ContactFilters {
  status: StatusKey[];
  action: boolean;
  open: OpenChoice;
  queried: QueriedChoice;
  mats: boolean;
  always: boolean;
  /** genre KEYS (`genreKey`) — canonical ids for anything picked from the app's genre list */
  genres: string[];
  genreMode: GenreMode;
  /** v25.4 D — "Missing details": agents with any Housekeeping gap (`AgentFacts.gaps > 0`) */
  missing?: boolean;
  /* ══ Contact list rows v1.3 — the smart panel's keys (v1.2's fit / reply / abroad / noGenres are retired with their panel) */
  /** Minimum fit: the writer's own rating (starRating) at least this; null is any. Never derived from genres. */
  fitMin?: number | null;
  /** with a minimum set, also the agents not rated yet */
  fitUnrated?: boolean;
  /** Reply time: weeks [from, to]; to 16 means "16 or more"; null is any */
  rt?: [number, number] | null;
  /** with a range set, also the agents whose reply time is not known (on from the moment a range is set) */
  rtUnknown?: boolean;
  /** Location: ISO country codes (the agent's own `country`); [] is anywhere */
  countries?: string[];
  /** Always reply / Not always: `noResponseMeansNo === false`, or not */
  alwaysReply?: "any" | "yes" | "no";
  /** Full profile / Has gaps: List health's own gap rule (`AgentFacts.lhGaps`, from Housekeeping's `gapsById`) */
  profile?: "any" | "full" | "gaps";
}
export const RT_MIN = 1, RT_MAX = 16;
export const emptyContactFilters = (): ContactFilters =>
  ({ status: [], action: false, open: "either", queried: "either", mats: false, always: false, genres: [], genreMode: "any", missing: false, fitMin: null, fitUnrated: false, rt: null, rtUnknown: true, countries: [], alwaysReply: "any", profile: "any" });
export const OPEN_CHOICES: { key: OpenChoice; label: string }[] = [
  { key: "either", label: "Either" }, { key: "open", label: "Open now" }, { key: "closed", label: "Closed for now" },
  { key: "unknown", label: DOOR_NOT_KNOWN },
];
export const QUERIED_CHOICES: { key: QueriedChoice; label: string }[] = [
  { key: "either", label: "Either" }, { key: "yes", label: "Queried" }, { key: "no", label: "Not queried yet" },
];
export type FilterSection = "status" | "action" | "open" | "queried" | "mats" | "always" | "genres" | "missing" | "fitMin" | "rt" | "countries" | "alwaysReply" | "profile";
export const FILTER_SECTIONS: FilterSection[] = ["status", "action", "open", "queried", "mats", "always", "genres", "missing", "fitMin", "rt", "countries", "alwaysReply", "profile"];
/** how many filters are on — one per applied-filters chip (search is not a filter here and is never counted) */
export const contactFilterCount = (f: ContactFilters): number => appliedFilters(f, (k) => k).length;

/* ══ v19 §F — FILTERING: the quick picks, the applied-filters row and "what the list would show" ═══════════════════
 * One model (`ContactFilters`) behind one menu and one row. A quick pick is a preset over that model, never a field
 * of its own, so a pick and the controls it sets can never disagree:
 *   - Your move            → `action` (the band's "your move" count reads the same fact: `stand === "you"`);
 *   - Ready to query       → `queried: "no"` + `open: "open"` — the pack's definition, not lib/contactNextStep's
 *                            `isReady` (which also asks that the agent's genres fit the book). Choosing it therefore
 *                            also selects Open to submissions, and the applied row shows its two parts;
 *   - Waiting to hear back → `status` exactly Queried, Partial sent and Full sent;
 *   - Open to submissions  → `open: "open"`. */
export type QuickPickKey = "you" | "ready" | "wait" | "open";
export const WAITING_STATUSES: readonly StatusKey[] = ["queried", "ps", "fs"];
export interface QuickPick { key: QuickPickKey; title: string; line: string; on: (f: ContactFilters) => boolean; set: (f: ContactFilters, on: boolean) => ContactFilters }
export const QUICK_PICKS: readonly QuickPick[] = [
  { key: "you", title: "Your move", line: "Agents waiting on you", on: (f) => f.action, set: (f, v) => ({ ...f, action: v }) },
  {
    key: "ready", title: "Ready to query", line: "Not queried yet and open now",
    on: (f) => f.queried === "no" && f.open === "open",
    set: (f, v) => ({ ...f, queried: v ? "no" : "either", open: v ? "open" : "either" }),
  },
  {
    key: "wait", title: "Waiting to hear back", line: "Queried, or sent pages",
    on: (f) => f.status.length === WAITING_STATUSES.length && WAITING_STATUSES.every((k) => f.status.includes(k)),
    set: (f, v) => ({ ...f, status: v ? [...WAITING_STATUSES] : [] }),
  },
  { key: "open", title: "Open to submissions", line: "Taking queries now", on: (f) => f.open === "open", set: (f, v) => ({ ...f, open: v ? "open" : "either" }) },
];

/** the Submissions control: Any · Open · Closed (a door nobody has stated is in Any only) */
export const SUBMISSION_CHOICES: { key: "either" | "open" | "closed"; label: string }[] = [
  { key: "either", label: "Any" }, { key: "open", label: "Open" }, { key: "closed", label: "Closed" },
];

/**
 * Dashboard v118 Part B — the Contact list opened on one of the dashboard's Agents-on-file groups: `?status=` is
 * `querying`, `closed` or `notq`. On arrival it presses the matching "At a glance" card (Querying · Closed · Not queried),
 * which is the list's own status filter today — the card shows it pressed, and pressing it again clears it, like any
 * other visit to that card. (The filter menu's model also holds a `status` field, but no control shows or clears it, so
 * setting it from a link would narrow the list invisibly.) No second notion of "status" lives in the URL layer.
 */
export const CONTACT_STATUS_PARAM = "status";
export type ContactStatusParam = "querying" | "closed" | "notq";
export const CONTACT_STATUS_GLANCE: Record<ContactStatusParam, "querying" | "closed" | "none"> = { querying: "querying", closed: "closed", notq: "none" };
export const glanceForParam = (p: string | null | undefined): "querying" | "closed" | "none" | null =>
  p && Object.prototype.hasOwnProperty.call(CONTACT_STATUS_GLANCE, p) ? CONTACT_STATUS_GLANCE[p as ContactStatusParam] : null;
/** the dashboard's Agents-on-file keys, as the Contact list's link */
export const contactListForStatus = (k: "querying" | "closed" | "none"): string =>
  `/agents?${CONTACT_STATUS_PARAM}=${k === "none" ? "notq" : k}`;

/** "Where your query stands": the pack's eight, plus Revise & resubmit, Resubmitted and Signed while anyone is there */
export const STANDS_ROWS: readonly StatusKey[] = ["none", "queried", "pr", "ps", "fr", "fs", "offer", "closed"];
export const STANDS_EXTRA: readonly StatusKey[] = ["rr", "resub", "signed"];
export function standsRows(present: (k: StatusKey) => boolean, f: ContactFilters): StatusKey[] {
  return STATUS_CHOICES.map((c) => c.key).filter((k) => STANDS_ROWS.includes(k) || (STANDS_EXTRA.includes(k) && (present(k) || f.status.includes(k))));
}

/** one applied filter: its words on the row, and the filters without it */
export interface AppliedFilter { key: string; label: string; drop: (f: ContactFilters) => ContactFilters }
/** every filter that is on, one chip each, in the menu's order (search and the band's group are the page's to add) */
export function appliedFilters(f: ContactFilters, genreLabel: (k: string) => string): AppliedFilter[] {
  const out: AppliedFilter[] = [];
  if (f.status.length) {
    const first = STATUS_LABEL[f.status[0]];
    out.push({ key: "status", label: `Status: ${first}${f.status.length > 1 ? ` +${f.status.length - 1}` : ""}`, drop: (g) => ({ ...g, status: [] }) });
  }
  if (f.action) out.push({ key: "action", label: "Your move", drop: (g) => ({ ...g, action: false }) });
  if (f.open !== "either") {
    const label = f.open === "open" ? "Open to submissions" : f.open === "closed" ? "Closed to submissions" : "Submissions not stated";
    out.push({ key: "open", label, drop: (g) => ({ ...g, open: "either" }) });
  }
  if (f.queried !== "either") out.push({ key: "queried", label: f.queried === "yes" ? "Queried" : "Not queried yet", drop: (g) => ({ ...g, queried: "either" }) });
  if (f.mats) out.push({ key: "mats", label: "Missing materials", drop: (g) => ({ ...g, mats: false }) });
  if (f.always) out.push({ key: "always", label: "Always replies", drop: (g) => ({ ...g, always: false }) });
  if (f.missing) out.push({ key: "missing", label: "Missing details", drop: (g) => ({ ...g, missing: false }) });
  /* Contact list rows v1.3 — the smart panel's chips */
  if (f.fitMin != null) out.push({ key: "fitMin", label: `Fit: ${f.fitMin}★ and up${f.fitUnrated ? ", or not rated" : ""}`, drop: (g) => ({ ...g, fitMin: null, fitUnrated: false }) });
  if (f.rt) out.push({ key: "rt", label: `Reply time: ${rtWords(f.rt)}`, drop: (g) => ({ ...g, rt: null, rtUnknown: true }) });
  if (f.countries && f.countries.length) {
    const first = countryName(f.countries[0]) ?? f.countries[0];
    out.push({ key: "countries", label: `Location: ${first}${f.countries.length > 1 ? ` +${f.countries.length - 1}` : ""}`, drop: (g) => ({ ...g, countries: [] }) });
  }
  if (f.alwaysReply && f.alwaysReply !== "any") out.push({ key: "alwaysReply", label: f.alwaysReply === "yes" ? "Always reply" : "Not always", drop: (g) => ({ ...g, alwaysReply: "any" }) });
  if (f.profile && f.profile !== "any") out.push({ key: "profile", label: f.profile === "full" ? "Full profile" : "Has gaps", drop: (g) => ({ ...g, profile: "any" }) });
  if (f.genres.length) {
    out.push({
      key: "genres", label: `Genre: ${genreLabel(f.genres[0])}${f.genres.length > 1 ? ` +${f.genres.length - 1}` : ""}`,
      drop: (g) => ({ ...g, genres: [] }),
    });
  }
  return out;
}

/** how many rows the list would show under `f` — the count every choice in the menu states */
export const wouldShow = (facts: readonly AgentFacts[], f: ContactFilters, pool: (x: AgentFacts) => boolean): number =>
  facts.reduce((n, x) => n + (pool(x) && matchesContactFilters(x, f) ? 1 : 0), 0);

/** the genres on the list, largest first (then A to Z), each with its key, its words and how many agents carry it */
export function genreList(facts: readonly AgentFacts[], label: (k: string, raw: string) => string): { key: string; label: string; n: number }[] {
  const m = new Map<string, { label: string; n: number }>();
  for (const x of facts) {
    const seen = new Set<string>();
    for (const raw of x.genres) {
      const k = genreKey(raw);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const cur = m.get(k);
      if (cur) cur.n += 1; else m.set(k, { label: label(k, raw), n: 1 });
    }
  }
  return [...m.entries()].map(([key, v]) => ({ key, ...v })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
}

/* the one-line facts each filter reads */
export const isActionRequired = (x: Pick<AgentFacts, "stand">) => x.stand === "you";
export const isQueried = (x: Pick<AgentFacts, "standing">) => x.standing.kind !== "none";
/** Stated open. An agent whose door is not known is neither open nor closed. */
export const isOpenNow = (x: Pick<AgentFacts, "openKey">) => x.openKey === "open";
export const isClosedNow = (x: Pick<AgentFacts, "openKey">) => x.openKey === "closed";
export const isDoorUnknown = (x: Pick<AgentFacts, "openKey">) => x.openKey === "unstated";
export const isMissingMaterials = (x: Pick<AgentFacts, "agent">) => (x.agent.materialsWanted ?? []).length === 0;
export const isAlwaysResponds = (x: Pick<AgentFacts, "agent">) => x.agent.noResponseMeansNo === false;
/** v25.4 D — any Housekeeping gap: the count the card's "{n} details missing" line states */
export const hasMissingDetails = (x: Pick<AgentFacts, "gaps">) => (x.gaps ?? 0) > 0;

const sectionMatch: Record<FilterSection, (x: AgentFacts, f: ContactFilters) => boolean> = {
  status: (x, f) => f.status.length === 0 || f.status.includes(x.status14),
  action: (x, f) => !f.action || isActionRequired(x),
  open: (x, f) => f.open === "either" || (f.open === "open" ? isOpenNow(x) : f.open === "closed" ? isClosedNow(x) : isDoorUnknown(x)),
  queried: (x, f) => f.queried === "either" || (f.queried === "yes" ? isQueried(x) : !isQueried(x)),
  mats: (x, f) => !f.mats || isMissingMaterials(x),
  always: (x, f) => !f.always || isAlwaysResponds(x),
  missing: (x, f) => !f.missing || hasMissingDetails(x),
  /* Contact list rows v1.3 — the smart panel's sections */
  fitMin: (x, f) => f.fitMin == null || (ratingOf(x) == null ? !!f.fitUnrated : ratingOf(x)! >= f.fitMin),
  rt: (x, f) => {
    if (!f.rt) return true;
    const w = weeksOf(x);
    if (w == null) return f.rtUnknown !== false;
    return w >= f.rt[0] && (f.rt[1] >= RT_MAX || w <= f.rt[1]);
  },
  countries: (x, f) => !f.countries || f.countries.length === 0 || f.countries.includes(normaliseCountry(x.agent.country) ?? ""),
  alwaysReply: (x, f) => !f.alwaysReply || f.alwaysReply === "any" || (f.alwaysReply === "yes") === (x.agent.noResponseMeansNo === false),
  profile: (x, f) => !f.profile || f.profile === "any" || (f.profile === "gaps") === ((x.lhGaps ?? 0) > 0),
  genres: (x, f) => {
    if (f.genres.length === 0) return true;
    const mine = new Set(x.genres.map(genreKey));
    return f.genreMode === "all" ? f.genres.every((g) => mine.has(g)) : f.genres.some((g) => mine.has(g));
  },
};
/** the writer's own rating (starRating), or null when not rated */
export const ratingOf = (x: Pick<AgentFacts, "agent">): number | null =>
  (typeof x.agent.starRating === "number" && x.agent.starRating > 0 ? x.agent.starRating : null);
/** a stated reply window in weeks, or null (the quick-add stub 0 is "not known") */
export const weeksOf = (x: Pick<AgentFacts, "agent">): number | null =>
  (typeof x.agent.responseTimeWeeks === "number" && x.agent.responseTimeWeeks > 0 ? x.agent.responseTimeWeeks : null);
/** "2–8 wks", "6 wks", "6–16+ wks" */
export const rtWords = (r: readonly [number, number]): string =>
  `${r[0] === r[1] ? r[0] : `${r[0]}–${r[1] >= RT_MAX ? `${RT_MAX}+` : r[1]}`} wks`;
export const matchesContactFilters = (x: AgentFacts, f: ContactFilters, except?: FilterSection): boolean =>
  FILTER_SECTIONS.every((k) => k === except || sectionMatch[k](x, f));

/** each control's count, FACETED — under every OTHER active control and Find (`pool`) */
export function facetCounts(facts: readonly AgentFacts[], f: ContactFilters, pool: (x: AgentFacts) => boolean) {
  const under = (k: FilterSection) => facts.filter((x) => pool(x) && matchesContactFilters(x, f, k));
  const S = under("status");
  return {
    status: Object.fromEntries(STATUS_CHOICES.map((c) => [c.key, S.filter((x) => x.status14 === c.key).length])) as Record<StatusKey, number>,
    action: under("action").filter(isActionRequired).length,
    mats: under("mats").filter(isMissingMaterials).length,
    always: under("always").filter(isAlwaysResponds).length,
    open: {
      open: under("open").filter(isOpenNow).length, closed: under("open").filter(isClosedNow).length,
      unknown: under("open").filter(isDoorUnknown).length,
    },
    queried: { yes: under("queried").filter(isQueried).length, no: under("queried").filter((x) => !isQueried(x)).length },
  };
}

/** "N on your list" — how many agents carry each genre key, over the whole list */
export function genreTallies(facts: readonly AgentFacts[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of facts) for (const k of new Set(x.genres.map(genreKey))) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
}

/* ── the helpful dead end (v14 §7.8) ─────────────────────────────────────────────────────────────────────────────
   When the filters return nothing, each ACTIVE control (each genre token, and the Find text, counting as their own)
   is offered as one drop: the label names it, the count is how many agents it brings back with everything else
   left on. Up to four, most first; none that help means none is offered and the page says so. */
export interface DropOption { key: string; label: string; n: number; drop: (f: ContactFilters) => ContactFilters; clearsSearch?: boolean }
export function dropOptions(
  facts: readonly AgentFacts[], f: ContactFilters, search: string,
  matchesSearch: (x: AgentFacts, q: string) => boolean, genreLabel: (k: string) => string, limit = 4,
): DropOption[] {
  const cands: Omit<DropOption, "n">[] = [];
  if (f.status.length) cands.push({ key: "status", label: f.status.length === 1 ? STATUS_LABEL[f.status[0]] : "Status", drop: (g) => ({ ...g, status: [] }) });
  /* v19 §F — the same words as the applied-filters row */
  for (const a of appliedFilters(f, genreLabel)) if (a.key !== "status" && a.key !== "genres") cands.push({ key: a.key, label: a.label, drop: a.drop });
  for (const gk of f.genres) cands.push({ key: `genre:${gk}`, label: genreLabel(gk), drop: (g) => ({ ...g, genres: g.genres.filter((x) => x !== gk) }) });
  const q = search.trim();
  if (q) cands.push({ key: "find", label: `\u201c${q}\u201d`, drop: (g) => g, clearsSearch: true });
  return cands
    .map((c) => {
      const g = c.drop(f), qq = c.clearsSearch ? "" : q;
      return { ...c, n: facts.filter((x) => (!qq || matchesSearch(x, qq)) && matchesContactFilters(x, g)).length };
    })
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit);
}

/* ── grouping (v14 §4) — a PARTITION of the already-sorted list ── */
/* v16 §C: "none" is the default — one list, A to Z by surname, no dividers.
   v19 §E: the menu reads Letter · Status · Action required · Country · Priority, then (below a rule) No grouping;
   only Letter carries a line. Priority groups by the agent's own star rating (`Agent.starRating`), five stars first
   and the unrated last. Every key from before is kept. */
export type GroupKey = "none" | "letter" | "status" | "action" | "country" | "priority";
export const GROUP_OPTIONS: { key: GroupKey; label: string; line?: string }[] = [
  { key: "letter", label: "Letter", line: "Surname initial, with the A\u2013Z strip" },
  { key: "status", label: "Status" },
  { key: "action", label: "Action required" },
  { key: "country", label: "Country" },
  { key: "priority", label: "Priority" },
  { key: "none", label: "No grouping" },
];
/** Priority's groups, in order: the stated rating, then nobody's rating */
export type PriorityKey = "p5" | "p4" | "p3" | "p2" | "p1" | "unrated";
export const PRIORITY_GROUPS: { key: PriorityKey; label: string }[] = [
  { key: "p5", label: "5 stars" }, { key: "p4", label: "4 stars" }, { key: "p3", label: "3 stars" },
  { key: "p2", label: "2 stars" }, { key: "p1", label: "1 star" }, { key: "unrated", label: "Not rated" },
];
export const priorityOf = (x: Pick<AgentFacts, "agent">): PriorityKey => {
  const r = x.agent.starRating;
  return r && r >= 1 && r <= 5 ? (`p${r}` as PriorityKey) : "unrated";
};
/** Action required's groups, in order. Ruling Q6: Revise & resubmit is "Send the revision" (your move);
 *  Resubmitted waits on the agent; Signed has nothing to do. */
export type ActionKey = "offer" | "partial" | "full" | "revision" | "nudge" | "ready" | "waiting" | "shut" | "nothing";
export const ACTION_GROUPS: { key: ActionKey; label: string }[] = [
  { key: "offer", label: "Answer the offer" },
  { key: "partial", label: sendTheWords(null, "partial") },
  { key: "full", label: sendTheWords(null, "full") },
  { key: "revision", label: sendTheWords(null, "rr") },
  { key: "nudge", label: "Nudge due" },
  { key: "ready", label: "Ready to query" },
  { key: "waiting", label: "Waiting on the agent" },
  { key: "shut", label: "Closed to queries for now" },
  { key: "nothing", label: "Nothing to do" },
];
/** what the agent needs from the writer — `takes` is the book-genre fact (ruling Q5) */
export function actionOf(x: AgentFacts, takes: (x: AgentFacts) => boolean): ActionKey {
  const st = x.status14;
  if (st === "offer") return "offer";
  if (st === "pr") return "partial";
  if (st === "fr") return "full";
  if (st === "rr") return "revision";
  if (x.pastExpected) return "nudge";
  /* ready needs a door stated open; a door nobody has stated is neither shut nor ready */
  if (st === "none") return isClosedNow(x) ? "shut" : isOpenNow(x) && takes(x) ? "ready" : "nothing";
  if (st === "queried" || st === "ps" || st === "fs" || st === "resub") return "waiting";
  return "nothing";
}
/** Country, as the app records it — the country's name (ruling Q3); UK nations are not stored and never guessed */
export const countryOf = (x: Pick<AgentFacts, "agent">): string => countryName(x.agent.country) || NOT_RECORDED;
const deThe = (s: string) => s.replace(/^the\s+/i, "");

/* ── v12: the surname and its initial (the card index's key) ──────────────────────────────
   ⚠️ THE MOCK IS THE RULE: the last word of the primary name, with a leading O' folded to O
   (`sur(c)[0]` in the oracle — O'Brien files under O, apostrophe normalised, NOT under B),
   and NO Mc/Mac handling (McAllister files under M). The agent model has no surname field.
   Diacritics fold to their base letter so Édouard files under E; an initial still outside
   A–Z keeps its own character — the strip simply has no cell to jump to it, which the
   delivered data never produces. */
export function surnameOf(a: Pick<Agent, "name" | "agency">): string {
  const primary = (a.name ?? "").trim() || (a.agency ?? "").trim();
  const last = primary.split(/\s+/).filter(Boolean).pop() ?? "";
  return last.replace(/^O'/i, "O");
}

export function surnameInitial(a: Pick<Agent, "name" | "agency">): string {
  const ch = surnameOf(a).normalize("NFD").replace(/[\u0300-\u036f]/g, "").charAt(0).toUpperCase();
  return ch || "#";
}

/** The strip's per-letter counts over the SAME set the list shows (§9 — a filter moves them). */
export function letterCounts(facts: readonly AgentFacts[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of facts) {
    const L = surnameInitial(x.agent);
    m.set(L, (m.get(L) ?? 0) + 1);
  }
  return m;
}


export interface ContactGroup { label: string; ids: string[]; extra?: string; key?: string }

export function contactGroups(
  key: GroupKey, ordered: readonly AgentFacts[], ctx: { takes?: (x: AgentFacts) => boolean } = {},
): ContactGroup[] {
  const buckets = new Map<string, string[]>();
  const put = (k: string, id: string) => { const l = buckets.get(k); if (l) l.push(id); else buckets.set(k, [id]); };
  const takes = ctx.takes ?? (() => false);
  /* no grouping: the ordered list as one group with no label (an empty list has no group at all) */
  if (key === "none") return ordered.length ? [{ label: "", key: "all", ids: ordered.map((x) => x.agent.id) }] : [];
  for (const x of ordered) {
    if (key === "letter") put(surnameInitial(x.agent), x.agent.id);
    else if (key === "status") put(x.status14, x.agent.id);
    else if (key === "action") put(actionOf(x, takes), x.agent.id);
    else if (key === "priority") put(priorityOf(x), x.agent.id);
    else put(countryOf(x), x.agent.id);
  }
  if (key === "letter") return [...buckets.keys()].sort((a, b) => a.localeCompare(b)).map((k) => ({ label: k, key: k, ids: buckets.get(k)! }));
  if (key === "status") return STATUS_GROUP_ORDER.filter((k) => buckets.has(k)).map((k) => ({ label: STATUS_LABEL[k], key: k, ids: buckets.get(k)! }));
  if (key === "action") return ACTION_GROUPS.filter((g) => buckets.has(g.key)).map((g) => ({ label: g.label, key: g.key, ids: buckets.get(g.key)! }));
  if (key === "priority") return PRIORITY_GROUPS.filter((g) => buckets.has(g.key)).map((g) => ({ label: g.label, key: g.key, ids: buckets.get(g.key)! }));
  return [...buckets.keys()]
    .sort((a, b) => (a === NOT_RECORDED ? 1 : b === NOT_RECORDED ? -1 : a.localeCompare(b)))
    .map((k) => ({ label: k, key: k, ids: buckets.get(k)! }));
}

/* ── sorting (v14 §4) — within groups when grouped ── */

export type SortKey = "surname" | "agency" | "reply" | "activity" | "status" | "added" | "fit" | "urgency" | "rating";
/** Contact list v25.1 E4 — the List's five headings, each a sort; the pill, the menu and the remembered sort offer these */
/* Contact list v26 E — the four sorts the page offers (Surname, Date added, Reply time, Query status); the remembered sort
   is one of these, an older key reads as A to Z */
/* Contact list rows v1 — the four headings that sort, in column order: Agent (surname), Fit (the writer's own rating,
   `rating`), Response policy (`reply`), Query status. Genres sought does not sort. */
export const HEADING_SORTS: readonly SortKey[] = ["surname", "rating", "reply", "status"];
/** the sorts a device remembers: the headings' four, and the menu's Date added */
export const REMEMBERED_SORTS: readonly SortKey[] = [...HEADING_SORTS, "added"];
/** each with its italic line and the direction toggle's two words */
export const SORT_OPTIONS: { key: SortKey; label: string; line: string; dir: [string, string] }[] = [
  { key: "surname", label: "Surname", line: "By family name", dir: ["A to Z", "Z to A"] },
  { key: "agency", label: "Agency", line: "Agencies by name, \u201cThe\u201d ignored", dir: ["A to Z", "Z to A"] },
  { key: "reply", label: "Response time", line: "Unknown last, either way", dir: ["Fastest first", "Slowest first"] },
  { key: "activity", label: "Recent activity", line: "The latest change to each agent's query", dir: ["Most recent first", "Oldest first"] },
  { key: "status", label: "Query status", line: "Your move first, closed last", dir: ["Your move first", "Closed first"] },
  /* v19 §C — the Date added heading: newest first, a record with no readable date last either way */
  { key: "added", label: "Date added", line: "Newest first", dir: ["Newest first", "Oldest first"] },
  /* v25.1 E4 — the Genres, Your query and Agent fit headings */
  { key: "fit", label: "Genre fit", line: "Most matches with the book first", dir: ["Best fit first", "Weakest fit first"] },
  { key: "urgency", label: "Urgency", line: "The soonest dated next step first", dir: ["Most urgent first", "Least urgent first"] },
  { key: "rating", label: "Fit", line: "Your own rating; unrated last, either way", dir: ["Best first", "Lowest first"] },
];

/** v19 §C/§J — when the agent was added, from the record's own `dateAdded` (ISO); null when it does not parse */
export function addedMs(a: Pick<Agent, "dateAdded">): number | null {
  const t = typeof a.dateAdded === "string" ? Date.parse(a.dateAdded) : NaN;
  return Number.isFinite(t) ? t : null;
}

/** v19.1 §C — the row's Date added cell: "25 Jun 2026", day, short month and full year, all ink, through the app's one UK
 *  formatter (lib/dates — never "Sept"); null for a missing or unreadable date */
export function addedLabel(a: Pick<Agent, "dateAdded">): string | null {
  const t = addedMs(a);
  return t == null ? null : formatDate(t, { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Sort within groups. ⚠️ REVERSED KEEPS THE MISSING LAST (the house law): reversing a list whose tail is
 * "unknown" would otherwise lead with the agents nobody can sort. Names are never missing.
 */
/** v25.1 E4 — what two of the heading sorts need beyond the facts: the day, and how many of an agent's genres match the
 *  book in scope (the page's own genre match, `genreHit`) */
export interface SortCtx { nowMs: number; fitOf: (x: AgentFacts) => number }

/** v25.1 E4 — "Your query", most urgent first: a dated next step (soonest first; a your-move step with no date after the
 *  dated ones), then by stage (Full sent, Partial sent, Queried, then a closed query, "Passed"), then not queried */
const STAGE_TIER: Record<string, number> = { "Full Sent": 0, "Partial Sent": 1, "Queried": 2 };
export function urgencyOf(x: Pick<AgentFacts, "stand" | "q">, nowMs: number): [number, number] {
  const q = x.q;
  if (!q || x.stand === "none") return [2, 0];
  if (x.stand === "you") {
    /* a nudge due is due now; a send or a decision is due by its date */
    const due = q.court === "agent" ? Math.min(q.expectedMs ?? nowMs, nowMs) : q.expectedMs;
    return [0, due ?? Number.MAX_SAFE_INTEGER];
  }
  /* with the agent, by stage; then a closed query ("Passed") */
  return [1, x.stand === "closed" ? 3 : STAGE_TIER[String(q.status)] ?? 2.5];
}

export function sortFacts(facts: readonly AgentFacts[], key: SortKey, reversed = false, ctx?: SortCtx): AgentFacts[] {
  const by = [...facts];
  const name = (x: AgentFacts) => (x.agent.name.trim() || x.agent.agency).toLowerCase();
  const sur = (a: AgentFacts, b: AgentFacts) => surnameOf(a.agent).localeCompare(surnameOf(b.agent)) || name(a).localeCompare(name(b));
  /* a stated window only — the quick-add stub 0 is "unknown", not "replies at once" */
  const weeks = (x: AgentFacts) => (typeof x.agent.responseTimeWeeks === "number" && x.agent.responseTimeWeeks > 0 ? x.agent.responseTimeWeeks : null);
  const active = (x: AgentFacts) => x.lastMs ?? null;
  const rank = (x: AgentFacts) => STATUS_GROUP_ORDER.indexOf(x.status14);
  /* Contact list rows v1 — Query status: your move first, then the rest, closed last; within each, furthest along first */
  const tier = (x: AgentFacts) => (x.stand === "you" ? 0 : x.stand === "closed" ? 2 : 1);
  const missing: Partial<Record<SortKey, (x: AgentFacts) => boolean>> = {
    reply: (x) => weeks(x) == null, activity: (x) => active(x) == null, added: (x) => addedMs(x.agent) == null,
  };
  /* v25.1 E4 — the new heading sorts: the primary key alone turns with the direction; ties ALWAYS fall back to surname
     A–Z, and an unrated agent (or, for reply, an unknown time) stays last both ways */
  const turn = reversed ? -1 : 1;
  if (key === "fit") {
    const fit = ctx?.fitOf ?? (() => 0);
    return by.sort((a, b) => turn * (fit(b) - fit(a)) || sur(a, b));
  }
  if (key === "rating") {
    const r = (x: AgentFacts) => (typeof x.rating === "number" && x.rating > 0 ? x.rating : null);
    /* Add agent v1 — ties fall to the shorter response time (the fit order), then surname */
    const wk = (a: AgentFacts, b: AgentFacts) => { const x = weeks(a), y = weeks(b); return x === y ? 0 : x == null ? 1 : y == null ? -1 : x - y; };
    return by.sort((a, b) => { const x = r(a), y = r(b); if (x == null || y == null) return x == null && y == null ? wk(a, b) || sur(a, b) : x == null ? 1 : -1; return turn * (y - x) || wk(a, b) || sur(a, b); });
  }
  if (key === "urgency") {
    const now = ctx?.nowMs ?? Date.now();
    return by.sort((a, b) => { const [ta, va] = urgencyOf(a, now), [tb, vb] = urgencyOf(b, now); return turn * (ta - tb || va - vb) || sur(a, b); });
  }
  if (key === "status") {
    /* the whole key turns with the direction; ties stay A to Z by surname */
    return by.sort((a, b) => turn * (tier(a) - tier(b) || rank(a) - rank(b)) || sur(a, b));
  }
  if (key === "reply") {
    return by.sort((a, b) => { const x = weeks(a), y = weeks(b); if (x == null || y == null) return x == null && y == null ? sur(a, b) : x == null ? 1 : -1; return turn * (x - y) || sur(a, b); });
  }
  switch (key) {
    case "surname": by.sort(sur); break;
    case "agency": by.sort((a, b) => deThe(a.agent.agency || "\uffff").toLowerCase().localeCompare(deThe(b.agent.agency || "\uffff").toLowerCase()) || sur(a, b)); break;
    case "activity": by.sort((a, b) => (active(b) ?? 0) - (active(a) ?? 0) || sur(a, b)); break;
    case "added": by.sort((a, b) => (addedMs(b.agent) ?? -Infinity) - (addedMs(a.agent) ?? -Infinity) || sur(a, b)); break;
  }
  if (!reversed) return by;
  const gone = missing[key];
  if (!gone) return by.reverse();
  return [...by.filter((x) => !gone(x)).reverse(), ...by.filter((x) => gone(x))];
}

/* ── the add card's duplicate check (v11 §8.2) ────────────────────────────────────────────── */

/**
 * The agent already on the list whose NAME matches the typed one — case-insensitive, trimmed —
 * or null. Name only: the prompt asks whether the model could also match on agency, and it
 * could (agency-less agents are valid, so agency+name pairs are not unique keys either way);
 * proposed in the report, deliberately not built.
 */
export function findDuplicateAgent(name: string, agents: readonly Agent[]): Agent | null {
  const typed = name.trim().toLowerCase();
  if (!typed) return null;
  /* Add agent v1 — an agent whose agency is unknown is never the match: two such agents never match each other on
     an empty agency */
  return agents.find((a) => a.agencyUnknown !== true && (a.name ?? "").trim().toLowerCase() === typed) ?? null;
}

