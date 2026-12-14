/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard stat selectors — the ONE data source behind the v37 dashboard's stat renderings
 * (full-width cards, focus-slot minis, focused panels) and the greeting eyebrow. Pure functions
 * over the queries/agents collections so they are unit-testable; no component may re-derive
 * these numbers its own way.
 *
 * Canon respected here (do not re-invent):
 *  - Response counting: each query counts at most once — `hasAgentResponded` (derived by
 *    recomputeQuery) with the legacy status-set fallback for un-migrated docs.
 *  - Active = the non-terminal pipeline statuses (STATUS_ORDER journey).
 *  - "Awaiting a reply" = active queries whose ball-holder is the agent (Queried / Partial
 *    Sent / Full Sent) — mirrors getPrimaryAction's classification without storing it.
 *  - Agents/idle = agentBuckets (lib/lifecycle.ts): idle = no queries ∧ open/unknown ∧ not set aside.
 */
import { STAGE_WORDS } from "./stageWords";
import { Activity, Agent, Query, QueryStatus } from "../types";
import { agentBuckets } from "./lifecycle";
import { agentStanding, agentTurn } from "./agentList";
import { agentPrimary, AGENT_NOT_SPECIFIED } from "./agentDisplay";
import { STATUS_ORDER } from "./statusOrder";
import { AGENT_RESPONSE_STATUSES } from "./queryDerivation";
import { resolveExpectedDate } from "./expectedDate";
import { formatDate } from "./dates";

/** Monday 00:00 (local) of the ISO week containing `d`. */
export const isoWeekStart = (d: Date): Date => {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = (out.getDay() + 6) % 7; // Mon=0 … Sun=6
  out.setDate(out.getDate() - dow);
  return out;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * ⚠️ EXPORTED (Contact list, Phase 5) SO THERE IS ONE OF IT. The agent board has to order closed
 * queries by when they closed, which means reading the same three derived fields in the same
 * order; a second parser would be a fork that agrees until one of them learns about a shape the
 * other does not. Firestore hands these back as Timestamps, as `{seconds}`, as Dates or as ISO
 * strings depending on where they came from, which is exactly the kind of variety a second
 * implementation gets partly right.
 */
export const parseWhen = (v: unknown): number | null => {
  if (!v && v !== 0) return null;
  // Firestore Timestamps (lastStatusChange / responseReceivedAt) arrive as objects.
  if (typeof v === "object" && v !== null) {
    const anyV = v as any;
    if (typeof anyV.toDate === "function") return anyV.toDate().getTime();
    if (typeof anyV.seconds === "number") return anyV.seconds * 1000;
    if (v instanceof Date) return v.getTime();
    return null;
  }
  if (typeof v === "number") return Number.isFinite(v) ? v : null; // epoch ms
  const t = typeof v === "string" ? new Date(v).getTime() : NaN;
  return Number.isFinite(t) ? t : null;
};

/** Monday 00:00 of each of the trailing `bins` ISO weeks, oldest first (current week last). */
export const trailingWeekStarts = (now: Date, bins = 8): Date[] => {
  const cur = isoWeekStart(now).getTime();
  return Array.from({ length: bins }, (_, i) => new Date(cur - (bins - 1 - i) * WEEK_MS));
};

/** Sends per ISO week for the trailing `bins` weeks; index bins-1 = the current week. */
export const weeklySendSeries = (queries: Query[], now: Date, bins = 8): number[] => {
  const series = Array(bins).fill(0);
  const thisWeek = isoWeekStart(now).getTime();
  for (const q of queries) {
    const t = parseWhen(q.dateSent);
    if (t === null) continue;
    const diff = Math.round((thisWeek - isoWeekStart(new Date(t)).getTime()) / WEEK_MS);
    const idx = bins - 1 - diff;
    if (idx >= 0 && idx < bins) series[idx]++;
  }
  return series;
};

/** Sends in the current ISO week (the "+N this week" pill). */
export const sendsThisWeek = (queries: Query[], now: Date): number =>
  weeklySendSeries(queries, now, 1)[0];

const ACTIVE_STATUSES: ReadonlySet<QueryStatus> = new Set([
  QueryStatus.QUERIED,
  QueryStatus.PARTIAL_REQUESTED,
  QueryStatus.PARTIAL_SENT,
  QueryStatus.FULL_REQUESTED,
  QueryStatus.FULL_SENT,
  QueryStatus.REVISE_RESUBMIT,
  QueryStatus.RESUBMITTED,
]);

/** Active queries whose ball-holder is the agent (writer has sent; no agent move yet). */
const AWAITING_REPLY_STATUSES: ReadonlySet<QueryStatus> = new Set([
  QueryStatus.QUERIED,
  QueryStatus.PARTIAL_SENT,
  QueryStatus.FULL_SENT,
  QueryStatus.RESUBMITTED,
]);

/** Legacy fallback for docs recomputeQuery hasn't migrated — mirrors Dashboard's rule exactly. */
const LEGACY_RESPONSE_STATUSES: ReadonlySet<QueryStatus> = new Set([
  QueryStatus.PARTIAL_REQUESTED,
  QueryStatus.PARTIAL_SENT,
  QueryStatus.FULL_REQUESTED,
  QueryStatus.FULL_SENT,
  QueryStatus.REVISE_RESUBMIT,
  QueryStatus.RESUBMITTED,
  QueryStatus.OFFER,
  QueryStatus.SIGNED,
  QueryStatus.REJECTED,
]);

/**
 * ⚠️ THE RESPONSE RATE READS REPLIES, NOT CLOSES — and this fallback was reading closes.
 *
 * `hasAgentResponded` is DERIVED from the activity log (`deriveResponseFlags`): it asks whether an
 * agent-response rung EXISTS, which is the honest question. The fallback below it, for docs
 * `recomputeQuery` has not migrated, asked a different one — `LEGACY_RESPONSE_STATUSES.has(q.status)`,
 * which is how the query ENDED. A close erases the history from the status, so:
 *
 *   · WITHDRAWN — you pulled a query the agent had already asked to see. The agent DID respond;
 *     the status says nothing about it, so the query counted as unanswered and the writer's own
 *     response rate fell for a decision they made.
 *   · NO_RESPONSE — the same, wherever a request preceded the silence: a partial requested in
 *     March and closed unanswered in December is a reply that the close hid.
 *   · REJECTED read correctly BY LUCK, because a rejection is itself a reply, so the status
 *     happened to imply what the log would have said. One of three right for the wrong reason is
 *     not a rule; it is a coincidence that made the fault harder to see.
 *
 * The fix is not to special-case withdrawn. It is to stop reading the ending at all: the four
 * stamps below are each written from the activity log, so any one of them present means the agent
 * acted — whatever the query did afterwards. `packageMetrics.reachedRequest` already reads the
 * pair this way (`REQUEST_OR_BEYOND.has(q.status) || !!q.partialRequestedDate || …`); this brings
 * the response rate into line with it.
 *
 * ⚠️ AND THE DENOMINATOR IS UNCHANGED, deliberately. A query withdrawn before the agent ever acted
 * has no response and is counted as one that got none — which is true. It needs no special case in
 * either half; the arithmetic simply works once the numerator stops reading the close.
 */
const agentEverActed = (q: Query): boolean =>
  !!q.responseReceivedAt
  || !!q.partialRequestedDate
  || !!q.fullRequestedDate
  || !!q.rejectedDate
  /* position in the journey, for a doc carrying neither the flag nor a stamp */
  || LEGACY_RESPONSE_STATUSES.has(q.status);

export const activeQueriesOf = (queries: Query[]): Query[] =>
  queries.filter((q) => ACTIVE_STATUSES.has(q.status));

export const awaitingReplyCount = (queries: Query[]): number =>
  queries.filter((q) => AWAITING_REPLY_STATUSES.has(q.status)).length;

export const responsesReceivedCount = (queries: Query[]): number =>
  queries.filter((q) =>
    q.hasAgentResponded !== undefined ? q.hasAgentResponded : agentEverActed(q),
  ).length;

/**
 * ⚠️ KNOWN UNDERSTATEMENT, AND STILL OWED: this divides by EVERY query on file, so an unsent draft
 * pulls the rate down. The retired dashboard counter divided by queries SENT, and the two
 * disagreed; that counter is gone (dashboard header, stage 1), so the note moved here, to the
 * selector that still carries the fault. Fix at source and check each caller.
 */
export const responseRatePercent = (queries: Query[]): number =>
  queries.length > 0 ? Math.round((responsesReceivedCount(queries) / queries.length) * 100) : 0;

export const idleAgentCount = (agents: Agent[], queries: Query[]): number =>
  agentBuckets<Agent>(agents, queries).idle.length;

export const shownAgentCount = (agents: Agent[], queries: Query[]): number => {
  const b = agentBuckets<Agent>(agents, queries);
  return b.queried.length + b.idle.length;
};

/** Active-pipeline mix for the segmented bar, in journey order, zero stages dropped. */
export const pipelineMix = (queries: Query[]): { status: QueryStatus; count: number }[] => {
  const order = [
    QueryStatus.QUERIED,
    QueryStatus.PARTIAL_REQUESTED,
    QueryStatus.PARTIAL_SENT,
    QueryStatus.FULL_REQUESTED,
    QueryStatus.FULL_SENT,
    QueryStatus.REVISE_RESUBMIT,
    QueryStatus.RESUBMITTED,
  ];
  return order
    .map((status) => ({ status, count: queries.filter((q) => q.status === status).length }))
    .filter((s) => s.count > 0);
};

/**
 * ⚠️ THE STAGE'S DISPLAY LABEL — a MAPPING, never a comparison.
 *
 * The enum strings are canonical and are not touched (`"Revise & Resubmit"`, `"Partial Requested"`).
 * The settled-desk ref writes them in sentence case, and writes REVISE_RESUBMIT as "In revision".
 * Both are true at once because one is a value and the other is words on a card.
 *
 * ⚠️ CAMELCASE DRIFT HERE IS A NAMED, RECURRING REGRESSION. The failure mode is a component
 * comparing against the label instead of the enum, or hand-writing `"reviseResubmit"`. Every stage
 * row keys off `QueryStatus`; this map is the only place the words live, and it is locked
 * exhaustively — a new enum member fails the test rather than rendering `undefined`.
 */
export const STAGE_LABEL: Record<QueryStatus, string> = {
  [QueryStatus.QUERIED]: "Queried",
  [QueryStatus.PARTIAL_REQUESTED]: STAGE_WORDS[QueryStatus.PARTIAL_REQUESTED],
  [QueryStatus.PARTIAL_SENT]: "Partial sent",
  [QueryStatus.FULL_REQUESTED]: STAGE_WORDS[QueryStatus.FULL_REQUESTED],
  [QueryStatus.FULL_SENT]: "Full sent",
  [QueryStatus.REVISE_RESUBMIT]: "In revision",
  [QueryStatus.OFFER]: "Offer",
  [QueryStatus.REJECTED]: "Rejected",
  [QueryStatus.WITHDRAWN]: "Withdrawn",
  [QueryStatus.NO_RESPONSE]: "No response",
  [QueryStatus.RESUBMITTED]: "Resubmitted",
  [QueryStatus.SIGNED]: "Signed",
};

export interface StageRow {
  status: QueryStatus;
  label: string;
  count: number;
}

/**
 * Where the active queries stand, by stage, in journey order.
 *
 * ⚠️ ZERO-COUNT STAGES ARE KEPT, DIMMED — never dropped. `pipelineMix` filters them out, which is
 * right for a pipeline strip and wrong here: a breakdown that silently omits "In revision" says
 * the stage does not exist, and the list jumps as data changes. Their absence is information.
 */
export const activeStageBreakdown = (queries: Query[]): StageRow[] =>
  STATUS_ORDER.map((status) => ({
    status,
    label: STAGE_LABEL[status],
    count: queries.filter((q) => q.status === status).length,
  }));

/* ⚠️ OFFER IS NOT HERE (17 Sep): an offer is an active query everywhere, and `oneScreen`'s ledger —
   which this set is kept in step with — changed in the same pass. */
const TERMINAL_STATUSES: ReadonlySet<QueryStatus> = new Set([
  QueryStatus.REJECTED,
  QueryStatus.WITHDRAWN,
  QueryStatus.NO_RESPONSE,
  QueryStatus.SIGNED,
]);

/** When a terminal query stopped being active — the derived audit fields, oldest-truth first.
 *  A terminal doc with no usable timestamp closes at its dateSent (conservative: it never
 *  contributes to the historical active line). */
const closedAtOf = (q: Query): number | null => {
  if (!TERMINAL_STATUSES.has(q.status)) return null; // still active — never closed
  return parseWhen(q.lastStatusChange) ?? parseWhen(q.responseReceivedAt) ?? parseWhen(q.dateSent);
};

/**
 * Active-count sampled at the END of each of the trailing `bins` ISO weeks (the last sample is
 * clamped to `now`, so it always equals the live active count). A query is active at time T when
 * it was sent by T and had not reached a terminal status by T. Uses only derived fields
 * (status + dateSent + lastStatusChange/responseReceivedAt) — no hand-rolled status logic.
 */
export const activeWeeklySeries = (queries: Query[], now: Date, bins = 8): number[] => {
  const starts = trailingWeekStarts(now, bins);
  return starts.map((ws, i) => {
    const sampleAt = i === bins - 1 ? now.getTime() : ws.getTime() + WEEK_MS - 1;
    let n = 0;
    for (const q of queries) {
      const sent = parseWhen(q.dateSent);
      if (sent === null || sent > sampleAt) continue;
      const closed = closedAtOf(q);
      if (closed !== null && closed <= sampleAt) continue;
      n++;
    }
    return n;
  });
};

/**
 * The agents pictogram's glyph tone — one glyph per agent, coloured by where YOUR query with them
 * stands (ref design-refs/dashboard-settled-desk.html).
 *
 * ⚠️ IT REUSES THE THREE AXES, IT DOES NOT RE-DERIVE THEM. `agentStanding` and `agentTurn` already
 * define "has a live query" and "whose move" — and `agentTurn` reads the CTA engine, so this card
 * and the To-do board cannot disagree about whose turn it is. Re-listing writer's-turn statuses
 * here is the mistake this avoids.
 *
 * ⚠️ AND "CLOSED" HERE MEANS *YOUR QUERY* IS CLOSED, NOT THEIR DOOR. The agent list's own colour
 * grammar is a separate, sanctioned convention; on the dashboard this card sits beside three
 * others that are all about the state of your querying, so the glyph follows the query. An agency
 * that has shut its doors while holding your full still reads as live, because it is.
 */
export type GlyphTone = "queried" | "yours" | "closed";

export const agentGlyphTone = (agent: Agent, queries: Query[]): GlyphTone => {
  if (agentStanding(agent, queries) !== "active") return "closed";
  return agentTurn(agent, queries) === "you" ? "yours" : "queried";
};

/** What each tone means, in the axes' own words — so the legend and the filters cannot drift. */
export const GLYPH_TONE_LABEL: Record<GlyphTone, string> = {
  queried: "Waiting on the agent",
  yours: "Awaiting your pages",
  closed: "No active query",
};

export interface AgentStatusSummary {
  id: string;
  name: string;
  /** Agency (empty string when unknown) — the hover panel's sub-line. */
  agency: string;
  /** The agent's most advanced ACTIVE status (STATUS_ORDER journey), or null when idle. */
  status: QueryStatus | null;
  /** The ranked query's response deadline (ISO), when one exists. */
  respondBy: string | null;
}

/** One entry per agent shown on the Agents card (agentBuckets order: queried then idle). */
export const agentStatusSummaries = (agents: Agent[], queries: Query[]): AgentStatusSummary[] => {
  const buckets = agentBuckets<Agent>(agents, queries);
  const rank = (s: QueryStatus) => STATUS_ORDER.indexOf(s);
  const summarise = (a: Agent): AgentStatusSummary => {
    const base = { id: a.id, name: a.name, agency: a.agency || "" };
    const active = queries.filter((q) => q.agentId === a.id && ACTIVE_STATUSES.has(q.status));
    if (active.length === 0) return { ...base, status: null, respondBy: null };
    const best = active.reduce((top, q) => (rank(q.status) > rank(top.status) ? q : top));
    /* ⚠️ F2 · RESOLVED, NOT READ OFF THE QUERY. `responseDeadline` is no longer seeded and the
       provenance migration deletes it, so this clause — the `· RESPOND BY 12 SEP` on the agents
       card and its tooltip — had silently stopped appearing on every agent. The agency's weeks are
       right here on `a`, which is the whole reason the window is worth deriving. */
    const sends = [best.dateSent, best.partialSentDate, best.fullSentDate]
      .map((iso) => (iso ? new Date(iso).getTime() : NaN))
      .filter((t) => !Number.isNaN(t));
    const resolved = resolveExpectedDate(best, sends.length ? Math.max(...sends) : null, a.responseTimeWeeks);
    return { ...base, status: best.status, respondBy: resolved.ms != null ? new Date(resolved.ms).toISOString() : null };
  };
  return [...buckets.queried, ...buckets.idle].map(summarise);
};

/* ── hover-panel selectors (locked designs S1·A·A·A, 4 Jul) ── */

/** "MON".."SUN" day chip from a query's dateSent. */
export const dayChip = (when: unknown): string => {
  const t = parseWhen(when);
  if (t === null) return "—";
  return new Date(t).toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase();
};

export interface WeekRecipient {
  id: string;
  agentName: string;
  agency: string;
  day: string;
}

/** The queries sent in the ISO week starting `weekStart`, as panel rows ordered by send time. */
export const weekRecipients = (queries: Query[], agents: Agent[], weekStart: Date): WeekRecipient[] => {
  const from = weekStart.getTime();
  const to = from + WEEK_MS;
  return queries
    .map((q) => ({ q, t: parseWhen(q.dateSent) }))
    .filter((x): x is { q: Query; t: number } => x.t !== null && x.t >= from && x.t < to)
    .sort((a, b) => a.t - b.t)
    .map(({ q, t }) => {
      const agent = agents.find((a) => a.id === q.agentId);
      return {
        id: q.id,
        agentName: agent ? agentPrimary(agent) : AGENT_NOT_SPECIFIED,
        agency: agent && agent.name?.trim() ? agent.agency || "" : "",
        day: dayChip(t),
      };
    });
};

/**
 * The queries sent in an ISO week, as the settled desk's hover rows.
 *
 * ⚠️ A SIBLING OF `weekRecipients`, NOT A REPLACEMENT. That one feeds the v37 hover panel, which
 * shows a monogram and a day chip; this one feeds the settled desk, which shows the real
 * `StatusDot` and a calendar date. Same source, same week maths, different presentation — and
 * folding them together would mean one shape carrying two panels' fields, half of them unread.
 */
export interface WeekQueryRow {
  id: string;
  agentName: string;
  agency: string;
  /** The query's CURRENT status — the dot says where it stands now, not where it stood then. */
  status: QueryStatus;
  /** "22 Jun" — the day it went out. */
  sentLabel: string;
}

export const weekQueryRows = (queries: Query[], agents: Agent[], weekStart: Date): WeekQueryRow[] => {
  const from = weekStart.getTime();
  const to = from + WEEK_MS;
  return queries
    .map((q) => ({ q, t: parseWhen(q.dateSent) }))
    .filter((x): x is { q: Query; t: number } => x.t !== null && x.t >= from && x.t < to)
    .sort((a, b) => a.t - b.t)
    .map(({ q, t }) => {
      const agent = agents.find((a) => a.id === q.agentId);
      return {
        id: q.id,
        agentName: agent ? agentPrimary(agent) : AGENT_NOT_SPECIFIED,
        agency: agent && agent.name?.trim() ? agent.agency || "" : "",
        status: q.status,
        sentLabel: formatDate(new Date(t), { day: "numeric", month: "short" }),
      };
    });
};

/**
 * The responses bar's split: requests for more · passes · offers.
 *
 * ⚠️ IT RECONCILES BY CONSTRUCTION. The headline "responses received" is the canonical
 * once-per-query count; this split is derived from the SAME responded set, and whatever the
 * precedence chain cannot classify is returned as `unclassified` rather than dropped. So
 * `requests + passes + offers + unclassified === total`, always — a bar whose segments quietly
 * summed to less than the number printed above it would be the page disagreeing with itself.
 *
 * `unclassified` is the rare legacy shape `outcomeGroups` already documents (e.g. withdrawn with a
 * bare `hasAgentResponded`). It is counted, never drawn as a segment and never guessed at.
 */
export interface ResponseSplit {
  requests: number;
  passes: number;
  offers: number;
  unclassified: number;
  total: number;
}

export const responseSplit = (queries: Query[]): ResponseSplit => {
  const responded = queries.filter((q) =>
    q.hasAgentResponded !== undefined ? q.hasAgentResponded : LEGACY_RESPONSE_STATUSES.has(q.status),
  );
  let requests = 0, passes = 0, offers = 0, unclassified = 0;
  for (const q of responded) {
    if (q.status === QueryStatus.OFFER || q.status === QueryStatus.SIGNED) offers++;
    /* An R&R IS a request for more — the agent asked for the work again. Grouping it with passes
       would read as a rejection, and giving it a fourth segment would split a three-part bar into
       one nobody can see at 8px tall. */
    else if (
      q.status === QueryStatus.REVISE_RESUBMIT || q.status === QueryStatus.RESUBMITTED ||
      q.fullRequestedDate || q.status === QueryStatus.FULL_REQUESTED || q.status === QueryStatus.FULL_SENT ||
      q.partialRequestedDate || q.status === QueryStatus.PARTIAL_REQUESTED || q.status === QueryStatus.PARTIAL_SENT
    ) requests++;
    else if (q.status === QueryStatus.REJECTED) passes++;
    else unclassified++;
  }
  return { requests, passes, offers, unclassified, total: responded.length };
};

/** Footer for the recipients panel: `▲ +1 VS PRIOR WEEK · 10 TOTAL` (total = cumulative sends
 *  through the hovered week). Delta omitted for the oldest bin (prior week underivable). */
export const sentWeekFooter = (series: number[], idx: number): string => {
  const cumulative = series.slice(0, idx + 1).reduce((a, b) => a + b, 0);
  const total = `${cumulative} TOTAL`;
  if (idx <= 0) return total;
  const delta = series[idx] - series[idx - 1];
  const deltaLabel = delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : `· ±0`;
  return `${deltaLabel} VS PRIOR WEEK · ${total}`;
};

export interface OutcomeGroup {
  key: string;
  label: string;
  /** Which status the group's StatusDot renders (the real component, never a recreation). */
  dotStatus: QueryStatus;
  count: number;
}

/**
 * Responses grouped by outcome, per the canonical once-per-query rule. Precedence per query:
 * Offer > Revise & resubmit (current) > Full requested (derived stage date or current stage) >
 * Partial requested (ditto) > Pass (Rejected). A legacy responder matching none of these (e.g.
 * withdrawn with a bare hasAgentResponded flag) is skipped — the header count stays canonical,
 * so group sums may undercount in that rare shape rather than guess. Zero groups drop out.
 */
export const outcomeGroups = (queries: Query[]): OutcomeGroup[] => {
  const responded = queries.filter((q) =>
    q.hasAgentResponded !== undefined ? q.hasAgentResponded : LEGACY_RESPONSE_STATUSES.has(q.status),
  );
  const counts = { offers: 0, rr: 0, fulls: 0, partials: 0, passes: 0 };
  for (const q of responded) {
    if (q.status === QueryStatus.OFFER || q.status === QueryStatus.SIGNED) counts.offers++;
    else if (q.status === QueryStatus.REVISE_RESUBMIT || q.status === QueryStatus.RESUBMITTED) counts.rr++;
    else if (q.fullRequestedDate || q.status === QueryStatus.FULL_REQUESTED || q.status === QueryStatus.FULL_SENT) counts.fulls++;
    else if (q.partialRequestedDate || q.status === QueryStatus.PARTIAL_REQUESTED || q.status === QueryStatus.PARTIAL_SENT) counts.partials++;
    else if (q.status === QueryStatus.REJECTED) counts.passes++;
  }
  const groups: OutcomeGroup[] = [
    { key: "offers", label: "Offers", dotStatus: QueryStatus.OFFER, count: counts.offers },
    { key: "rr", label: "Revise & resubmit", dotStatus: QueryStatus.REVISE_RESUBMIT, count: counts.rr },
    { key: "fulls", label: "Fulls requested", dotStatus: QueryStatus.FULL_REQUESTED, count: counts.fulls },
    { key: "partials", label: "Partials requested", dotStatus: QueryStatus.PARTIAL_REQUESTED, count: counts.partials },
    { key: "passes", label: "Passes", dotStatus: QueryStatus.REJECTED, count: counts.passes },
  ];
  return groups.filter((g) => g.count > 0);
};

/**
 * Median days from dateSent to the FIRST agent-response activity (resultingStatus in the
 * canonical AGENT_RESPONSE_STATUSES), rounded; null when no query has a derivable pair —
 * the panel then omits its footer entirely (never estimate).
 */
export const medianReplyDays = (queries: Query[], activities: Activity[]): number | null => {
  const byQuery = new Map<string, number>();
  for (const a of activities) {
    if (!a.resultingStatus || !AGENT_RESPONSE_STATUSES.has(a.resultingStatus)) continue;
    const t = parseWhen(a.date);
    if (t === null || !a.queryId) continue;
    const prev = byQuery.get(a.queryId);
    if (prev === undefined || t < prev) byQuery.set(a.queryId, t);
  }
  const spans: number[] = [];
  for (const q of queries) {
    const sent = parseWhen(q.dateSent);
    const first = byQuery.get(q.id);
    if (sent === null || first === undefined || first < sent) continue;
    spans.push((first - sent) / 86400000);
  }
  if (spans.length === 0) return null;
  spans.sort((a, b) => a - b);
  const mid = Math.floor(spans.length / 2);
  const median = spans.length % 2 ? spans[mid] : (spans[mid - 1] + spans[mid]) / 2;
  return Math.round(median);
};

/** Ball-holder split for the mix panel footer: `2 WITH AGENTS · 1 WAITING ON YOU`. */
export const ballHolderSplit = (queries: Query[]): string => {
  const active = activeQueriesOf(queries);
  const withAgents = active.filter((q) => AWAITING_REPLY_STATUSES.has(q.status)).length;
  const onYou = active.length - withAgents;
  return `${withAgents} WITH ${withAgents === 1 ? "AGENT" : "AGENTS"} · ${onYou} WAITING ON YOU`;
};

/* ── agent icon grid (pure sizing — the Agents card renders every agent it can) ──
   Rules (owner-locked): max 8 icons per row before wrapping; icons centred both axes in the
   available box; sized as large as the box height allows WITHOUT growing the container; as
   volume grows the size shrinks — and once the roster cannot fit at the legibility floor, the
   grid caps at its capacity and the final slot becomes a "+N" overflow chip, so the container
   still never grows and nothing is ever silently cut off (adversarial-review fix, 4 Jul). */
export interface AgentGridLayout {
  cols: number;
  rows: number;
  /** Icon edge in px (square glyph). */
  size: number;
  /** How many agent glyphs to render (== count unless overflowing). */
  shown: number;
  /** Agents beyond capacity, represented by the "+N" chip (0 = no chip). */
  overflow: number;
}

export const AGENT_GRID_MAX_PER_ROW = 8;
export const AGENT_GRID_GAP = 5;
/** The legibility floor — small enough to pack, big enough to read, hover and focus, and tall
 *  enough that the +N chip fits an icon row without growing it. */
export const AGENT_GRID_MIN_SIZE = 14;

const EMPTY_GRID: AgentGridLayout = { cols: 0, rows: 0, size: 0, shown: 0, overflow: 0 };

export const agentGridLayout = (count: number, boxW: number, boxH: number, gap = AGENT_GRID_GAP): AgentGridLayout => {
  if (count <= 0 || boxW <= 0 || boxH <= 0) return EMPTY_GRID;
  const cols = Math.min(AGENT_GRID_MAX_PER_ROW, count);
  const rows = Math.ceil(count / AGENT_GRID_MAX_PER_ROW);
  const fit = (r: number, c: number) =>
    Math.min(
      Math.floor((boxH - (r - 1) * gap) / r),
      Math.floor((boxW - (c - 1) * gap) / c),
    );
  const size = fit(rows, cols);
  if (size >= AGENT_GRID_MIN_SIZE) return { cols, rows, size, shown: count, overflow: 0 };

  // Overflow mode: cap the rows to what the box fits at the floor; the last slot is the chip.
  const maxRows = Math.max(1, Math.floor((boxH + gap) / (AGENT_GRID_MIN_SIZE + gap)));
  const cappedRows = Math.min(rows, maxRows);
  const shown = Math.max(0, cappedRows * AGENT_GRID_MAX_PER_ROW - 1);
  return {
    cols: Math.min(AGENT_GRID_MAX_PER_ROW, shown + 1),
    rows: cappedRows,
    size: Math.max(AGENT_GRID_MIN_SIZE, fit(cappedRows, AGENT_GRID_MAX_PER_ROW)),
    shown,
    overflow: count - shown,
  };
};

/* ── tooltip label builders (pure — one formatting source for every stat hover) ── */

/** "W/C 23 JUN" — week-commencing label, en-GB, uppercase, no year. */
export const wcLabel = (weekStart: Date): string =>
  `W/C ${formatDate(weekStart, { day: "numeric", month: "short" }).toUpperCase()}`;

export const sentTooltip = (weekStart: Date, n: number): string =>
  `${wcLabel(weekStart)} · ${n} SENT`;

export const activeTooltip = (weekStart: Date, n: number): string =>
  `${wcLabel(weekStart)} · ${n} ACTIVE`;

export const agentTooltip = (name: string, status: QueryStatus | null): string =>
  `${name.toUpperCase()} · ${status ? String(status).toUpperCase() : "NO ACTIVE QUERIES"}`;

export const overflowTooltip = (n: number): string =>
  `+${n} MORE ${n === 1 ? "AGENT" : "AGENTS"}`;

export const responsesTooltip = (answered: number, total: number, pct: number): string =>
  `${answered} OF ${total} ${total === 1 ? "QUERY" : "QUERIES"} ANSWERED · ${pct}%`;

const WEEK_WORDS = [
  "one", "two", "three", "four", "five", "six",
  "seven", "eight", "nine", "ten", "eleven", "twelve",
];

/**
 * "WEEK NINE OF QUERYING" — ISO weeks since the user's earliest query activity (earliest
 * dateSent), spelled as a word when ≤ twelve, numeric after; `week one` when underivable.
 */
export const weekOfQuerying = (queries: Query[], now: Date): string => {
  const times = queries.map((q) => parseWhen(q.dateSent)).filter((t): t is number => t !== null);
  if (times.length === 0) return "week one";
  const earliest = isoWeekStart(new Date(Math.min(...times))).getTime();
  const diff = Math.round((isoWeekStart(now).getTime() - earliest) / WEEK_MS);
  const n = Math.max(1, diff + 1);
  return `week ${n <= 12 ? WEEK_WORDS[n - 1] : n}`;
};

/** The attention chip's text — singular at exactly 1. */
export const chipText = (n: number): string =>
  n === 1 ? "1 thing needs your attention" : `${n} things need your attention`;

/** Greeting salutation by local hour: morning < 12 ≤ afternoon < 18 ≤ evening. */
export const salutation = (now: Date): "Good morning" | "Good afternoon" | "Good evening" => {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

/** "Friday 3 July" (en-GB, no ordinal suffix — v37 top bar + eyebrow format). */
export const longDate = (now: Date): string =>
  now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
