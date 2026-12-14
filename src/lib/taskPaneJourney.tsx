/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * taskPaneJourney — the data side of the port.
 *
 * ⚠️ THIS FILLS IN THE MOCKUP'S `DATA` SHAPE AND NOTHING MORE. `design-refs/todo-materials-contract.html`
 * declares one object per journey — deed, sub, fig/figU, btns, tiles, body,
 * will/quiet/prim, tl — and the pane renders whatever is in it. So the wiring's whole job is to
 * answer those fields from a `BoardCard`; it never reaches into the pane's markup, and the pane
 * never branches on a task type.
 *
 * ⚠️ ABSENCE IS A VALUE HERE, NOT A MISSING BRANCH. `tiles: null` hides the tile row; `tl: null`
 * drops the story column and leaves the middle one column. Both are the contract's own handling,
 * which is exactly why the structure does not have to bend when a journey is thin.
 *
 * ⚠️ THE DERIVATIONS ARE THE ONES ALREADY IN THE APP — `liveFamily`/`GROUP_CLASS` for the paper,
 * `bandDeed`/`bandSubline` for the words, `panePresence` for what a journey carries, `cardBucket`
 * for the act. Re-deriving any of them here would give the pane a second opinion about a card the
 * rest of the page has already settled.
 */
import { firstStepIndex } from "./stepOf";
import React from "react";
import { QueryStatus } from "../types";
import { BoardCard } from "./todoBoard";
import { GROUP_CLASS, liveFamily } from "./todoFamily";
import { anchorNoun, bandSubline, bandPreline, bandUnder, panePresence } from "./todoHandoff";
import { deedSentence, type DeedParts } from "./todoBuckets";
import { primaryFill } from "./paneFill";
import { paneCopy } from "./taskListRow";
import type { TaskPaneEvent, TaskPaneJourney, TaskPaneTile } from "../components/todo/TaskPane";

/** what the page hands in — every one of these is already computed for the list */
export interface JourneyInputs {
  card: BoardCard;
  /** the stat pair the header already derives */
  facts: { k: string; v: string }[];
  /* the drawer's hero — built by the session from `ticketFacts`, never re-derived here */
  line?: string;
  ms?: string;
  wait?: string;
  /** what already went to this agent, formatted through the one formatter */
  sentPreviously: string | null;
  /**
   * The activity-log timeline, oldest first.
   *
   * ⚠️ `status` IS THE LOG'S OWN `resultingStatus ?? type`, PASSED THROUGH UNJUDGED. It is a
   * QueryStatus on a status change and an activity type otherwise; deciding which is `toEntry`'s
   * job, above, and doing it at the call site would put that test in two places.
   */
  events: { key: string; label: string; when: string; via?: string; status?: string; incoming?: boolean; minor?: boolean; reconstructed?: boolean; extra?: React.ReactNode }[];
  /** the verb the list row states, so the pane cannot name the deed differently */
  primaryLabel: string;
  /** a note's age, already formatted — "2 days ago". Absent on every other journey. */
  noteAdded?: string;
  /** a send whose material is a partial — the sentence's only split */
  partial?: boolean;
  /** the query's status word, through `getStatusLabel` — never mapped again here */
  statusWord?: string;
  /* the Quick Look column's derived header and its agent row (tightened round, Phase 4) — all
     computed in the session from the query's own dates and status; nothing stored */
  stage?: string;
  status?: QueryStatus;
  since?: string;
  agent?: { name: string; agency?: string; initials: string; onOpen?: () => void };
  /** how the materials were recorded — the shared SentChip, beneath the agent (item 3, 28 Sep) */
  sentHow?: React.ReactNode;
  /** a note's own added date, for the form's meta line — "18 Aug" */
  noteAddedDate?: string;
  /** what is still unanswered — the ONE list the chip, the line and the square all read */
  missing?: { id: string; name: string }[];
  /**
   * ⚠️ HOW MANY THE FLOW REQUIRES — the denominator the fill needs, and the ONE number that was
   * missing from this interface. `missing` alone cannot say how full the button should be: two
   * outstanding out of two is empty and two out of four is half, and the pane has always known the
   * difference without ever passing it down.
   */
  required?: number;
  /** the writer pressed an incomplete primary */
  showMissing?: boolean;
  onJump?: (id: string) => void;
  /** what pressing the primary will write */
  /** ⚠️ A NODE, NOT A STRING (deed round, Phase 2). The strip is prose with two emphasised dates
   *  in it; a string could only carry them by holding markup, which is how a display string becomes
   *  something the next reader has to escape. */
  will: React.ReactNode;
  body: React.ReactNode;
  btns?: { label: string; onPress: (anchor: HTMLElement) => void }[];
  quiet?: { label: string; onPress: () => void };
  onOpenQuery?: () => void;
  /**
   * ⚠️ THE DEED'S TWO DESTINATIONS, AND ABSENCE MEANS "NOT REACHABLE FROM HERE" RATHER THAN
   * "DISABLED". The manuscript and the agent are records this app holds; the agency is not, and has
   * no third callback for that reason. A host with no route to one passes neither, and the span
   * renders as weight — a bold word promises nothing, a dead anchor promises somewhere to go.
   */
  onOpenManuscript?: () => void;
  onOpenAgent?: () => void;
  /**
   * ⚠️ THE COHORT'S TWO NUMBERS. `count` is how many queries the gap stands for; `touched` is how
   * many the writer has filled in. One source for the band, the strip and the primary's own label —
   * three surfaces that must never be able to state different totals about one table.
   */
  bulk?: { count: number; touched: number };
  /** the action bar's verbs — see `TaskPaneJourney` for why absence is not the same as disabled */
  onSnooze?: (anchor: HTMLElement) => void;
  onDismiss?: () => void;
  /* ── the fork (journey round, Phase 2) ──────────────────────────────────────────────────── */
  /** the band's paper, from the JOURNEY's declaration — a crossover changes it with everything else */
  band?: "now" | "house" | "yours";
  /** the sentence the ACTIVE journey would say — see `DeedParts.as`; a crossover needs it */
  deedAs?: DeedParts["as"];
  fork?: TaskPaneFork;
  receipt?: TaskPaneReceipt;
  /** answers were discarded when the intent changed, and the pane says so once */
  clearedNote?: boolean;
  /** a standing line above the ledger where the flow declares one */
  flowInfo?: string;
  /**
   * ⚠️ THE PRIMARY IS THE FLOW'S, AND `null` MEANS THERE IS NO VERB TO OFFER YET. While the fork is
   * showing the pane has not been told what the writer wants, so a button would have to guess.
   * Snooze and Dismiss stay — both are honest answers to "not now".
   */
  primary?: string | null;
}

/**
 * ⚠️ THE DEED CARRIES AN `<em>` (the mockup: `Send your <em>full manuscript</em>`), and it is built
 * rather than parsed out of a string. The emphasis falls on the OBJECT — what is being sent, chased
 * or logged — because that is the word you scan for; the verb is the same on every card in a group.
 */
function deedNode(
  c: BoardCard,
  parts: DeedParts,
  open?: { manuscript?: () => void; agent?: () => void },
): React.ReactNode {
  /* ⚠️ WEIGHT, NOT ITALIC, AND NEVER COLOUR (workspace round, Phase 5). The deed is a sentence of
     VARIABLES set against frame words; the contract puts the variables in Playfair 600. Italic was
     right when one word was emphasised and reads as prose-with-something-wrong when three of five
     spans carry it. The colour prohibition is unchanged and is repo law — the stylesheet declares
     `color: inherit` on both the weight span and the link, so a burgundy revival has to edit a rule
     that says why it must not.

     ⚠️ A LINK IS RENDERED ONLY WHERE THE HOST OFFERS ONE. `link` says the span IS a record; whether
     it can be reached from this surface is the host's business, and a dead anchor is worse than a
     bold word — it promises somewhere to go. No handler, no anchor. */
  const spans = deedSentence(c, parts);
  if (spans.length === 1 && !spans[0].em) return spans[0].text;
  return <>{spans.map((s, i) => {
    const go = s.link === "manuscript" ? open?.manuscript : s.link === "agent" ? open?.agent : undefined;
    if (go) return (
      <a key={i} href="#" className="dl"
        onClick={(e) => { e.preventDefault(); go(); }}>{s.text}</a>
    );
    return s.em
      ? <b key={i}>{s.text}</b>
      : <React.Fragment key={i}>{s.text}</React.Fragment>;
  })}</>;
}

/**
 * ⚠️ THE BOUNDARY WHERE A STRING BECOMES A STATUS (pane round, Phase 8). The log's rung carries
 * `resultingStatus ?? type`, which is a status on a status change and an ACTIVITY TYPE otherwise —
 * `NUDGE_SENT` among them. Nothing downstream can tell those apart by looking, so the telling
 * happens once, here, against the enum itself.
 *
 * ⚠️ DERIVED FROM `QueryStatus`, NEVER A HAND-WRITTEN LIST. A tenth status added to the enum is
 * admitted the moment it exists; a list here would have quietly demoted it to a mark and drawn a
 * hollow circle where a real dot belonged.
 */
const QUERY_STATUSES = new Set<string>(Object.values(QueryStatus));
const asQueryStatus = (s: string | undefined): QueryStatus | null =>
  s && QUERY_STATUSES.has(s) ? (s as QueryStatus) : null;

/**
 * One log rung → one typed entry; the status test decides which kind it is.
 *
 * ⚠️ EXPORTED, BECAUSE THE DASHBOARD'S QUERY PEEK DRAWS THE SAME RAIL BESIDE A FEED ENTRY. It builds
 * `TaskPaneEvent[]` from `lib/dockTimeline` exactly as the pane does and renders it with its own
 * markup — one model, two renderers. A second copy of this test is how one surface comes to draw a
 * status dot where the other draws a mark, for the same rung.
 */
export function toEntry(e: JourneyInputs["events"][number]): TaskPaneEvent {
  const status = asQueryStatus(e.status);
  const base = { key: e.key, t: e.label, d: e.via ? `${e.when} · ${e.via}` : e.when };
  return status
    ? { ...base, kind: "status", status, ...(e.reconstructed ? { reconstructed: true } : {}), ...(e.extra ? { extra: e.extra } : {}) }
    : { ...base, kind: "mark", ...(e.incoming ? { incoming: true } : {}) };
}

/**
 * THE SEND RUNG CARRIES WHAT WENT AND WHY (clean-up pass, 28 Sep): the extra node lands on the first
 * Queried rung; where the log has none (an older query whose send was never logged), on the first
 * rung, so it is never silently dropped.
 */
export function withSendExtra<T extends { status?: string; extra?: React.ReactNode }>(events: T[], extra: React.ReactNode): T[] {
  if (!extra || !events.length) return events;
  const i = Math.max(0, firstStepIndex(events, (e) => e.status === QueryStatus.QUERIED));
  return events.map((e, j) => (j === i ? { ...e, extra } : e));
}

/**
 * ⚠️ THE TERMINUS IS PART OF THE DATA, not something a renderer appends. Exported with `toEntry` so
 * the peek's rail ends the same way the pane's does — a list that stopped at the last thing that
 * happened would be a shorter array, not a different renderer.
 */
export const withTerminus = (events: TaskPaneEvent[]): TaskPaneEvent[] =>
  [...events, { key: "__now", kind: "now" as const, t: "Your turn", d: "Today" }];

export interface TaskPaneForkOption {
  id: string;
  title: string;
  subtitle: string;
  /** ⚠️ THE INTENT'S OWN MARK, CARRIED THROUGH — `IntentGlyph`, not re-derived here. The view type
   *  restates the four values rather than importing the union so this module keeps its one-way
   *  dependency on `journeys`; `journeyRegister.test.ts` reconciles the two, so they cannot drift
   *  into meaning different sets. */
  glyph: "✓" | "⏱" | "×" | "↻";
  /** the journey this intent crosses to, where it does — the contract's "crosses to closing →" */
  crossesTo?: string;
}
export interface TaskPaneFork {
  label: string;
  options: TaskPaneForkOption[];
  onChoose: (id: string) => void;
}
/** the collapsed fork: what the writer chose, or where they crossed from */
export type TaskPaneReceipt =
  | { kind: "chose"; label: string; onChange: () => void }
  | { kind: "crossed"; label: string; journey: string; onBack: () => void };

export function buildJourney(input: JourneyInputs): TaskPaneJourney {
  const { card: c } = input;
  const presence = panePresence(c);
  const isNote = !!(c.userTaskId || c.nature || c.stream === "nt");

  /**
   * ⚠️ A LABEL MAY NOT REPEAT INSIDE ONE TILE ROW (frame2 Phase 3). `paneFacts` can return two
   * entries whose keys resolve to the same word — a card with no query behind it produced "Added"
   * twice, one reading "12 days" and one "7 August", which states one fact under one name in two
   * places and invites the reader to think they are different. The FIRST wins: it is the row's own
   * order, and the second was the duplicate.
   */
  /**
   * ⚠️ THE "MOST RECENT INTERACTION" TILE READS THE STORY COLUMN'S OWN LAST RUNG (pane round,
   * Phase 5), rather than re-deriving "the latest thing" from the query. Two derivations of the
   * same fact, side by side in one pane, is how a tile comes to say 4 May while the rail beneath it
   * ends on 23 July — and the reader has no way to tell which is the record. One array, read twice.
   *
   * ⚠️ AND IT DEGRADES TO THE DATE RATHER THAN TO NOTHING. A close card whose query has no logged
   * activity still has an anchor date, which is a true fact; what it does not have is an
   * interaction to name, so the tile keeps the date and adds no second line.
   */
  const lastEvent = input.events.length ? input.events[input.events.length - 1] : null;
  const anchorKey = anchorNoun(c);

  const seen = new Set<string>();
  const tiles: TaskPaneTile[] | null = presence.tiles
    ? [
        ...input.facts.map((f) =>
          f.k === anchorKey && lastEvent
            ? {
                k: f.k,
                val: lastEvent.label,
                small: lastEvent.via ? `${lastEvent.when} · ${lastEvent.via}` : lastEvent.when,
              }
            : { k: f.k, val: f.v }),
        {
          k: "Sent previously",
          val: input.sentPreviously ?? "None sent",
          absent: !input.sentPreviously,
        },
      ].filter((t) => {
        const key = t.k.trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
    : null;

  /**
   * ⚠️ THE TERMINUS IS PART OF THE DATA, not something the pane appends. The mockup's own array
   * ends `['now','Your turn','Today']`, so a rail that stopped at the last thing that happened
   * would be a shorter array, not a different renderer.
   */
  const tl: TaskPaneEvent[] | null = presence.timeline ? withTerminus(input.events.map(toEntry)) : null;

  return {
    /* ⚠️ THE BAND IS THE JOURNEY'S WHERE THE JOURNEY DECLARES ONE (Phase 2) — a crossover changes
       band, deed, flow and primary TOGETHER, and reading `liveFamily` here would leave the paper
       behind on the origin journey. `liveFamily` is still the fallback for any caller that supplies
       no journey, which is what keeps the older locks and the fixtures working. */
    cls: `u-${input.band ?? GROUP_CLASS[liveFamily(c)]}` as TaskPaneJourney["cls"],
    /* ⚠️ THE SENTENCE'S PARTS COME FROM THE CARD THE LIST ALREADY BUILT — `msTitle`, `who`, and the
       agency the band already splits out of `record`. Nothing is looked up again, so the pane and
       the row cannot name different people. */
    deed: isNote ? c.title : deedNode(c, {
      title: c.msTitle,
      agent: c.who,
      agency: bandUnder(c),
      ...(typeof input.partial === "boolean" ? { partial: input.partial } : {}),
      ...(input.bulk ? { bulkCount: input.bulk.count } : {}),
      /* ⚠️ THE ACTIVE JOURNEY'S SENTENCE. Without this the deed stays the CARD's while the band,
         the flow and the primary have all crossed — measured, and it read as the pane describing
         the act the writer had just decided against. */
      ...(input.deedAs ? { as: input.deedAs } : {}),
    }, {
      ...(input.onOpenManuscript ? { manuscript: input.onOpenManuscript } : {}),
      ...(input.onOpenAgent ? { agent: input.onOpenAgent } : {}),
    }),
    hand: isNote,
    /* ⚠️ THE NOTE'S SUB-LINE SAYS WHOSE IT IS AND HOW OLD (finishing round, Phase 5). It printed
       `cardFootHint`, which is the sentence about ticking it off — the SAME sentence the form's
       meta line carries, so the pane said it twice, three inches apart. The band now states the
       provenance, which is the thing a sub-line is for; the form keeps the sentence. */
    /* ⚠️ A COHORT'S SUB-LINE STATES THE COHORT (finishing round, Phase 6). `bandSubline` composes
       a preline with an AGENT, and a bulk card has none — so it fell through to the preline alone
       and the band read "A gap on the record for", a sentence stopped in the middle of itself. The
       count is the subject here, and it comes from the same `bulkCount` the row states.
       ⚠️ AND THE IMPORT DATE IS ABSENT BECAUSE NOTHING STORES ONE — see the report. The earliest
       `dateSent` in the cohort would be a FIRST-QUERY date wearing an import label, which is the
       fault the Manuscripts tile already paid for once. The clause is omitted, not invented. */
    /**
     * ⚠️ THE SUB-LINE GOES WHERE THE DEED BECAME A SENTENCE (deed round, Phase 1). It existed to
     * name the agent and the agency the deed could not fit; the sentence names them, and a second
     * line repeating the pair three millimetres below is the same fact twice. The request DATE it
     * also carried is in the tiles, which is where a date belongs.
     *
     * ⚠️ THE NOTE KEEPS ITS SUB-LINE, and that is not an exception being carved — a note's deed is
     * the WRITER'S OWN WORDS, so it never gained a sentence to absorb the provenance. "Your own
     * note · added 2 days ago" is the only place that fact is stated.
     */
    sub: isNote
      ? (input.noteAdded ? `Your own note · added ${input.noteAdded}` : "Your own note")
      : "",
    ...(input.line ? { line: input.line } : {}),
    ...(input.ms ? { ms: input.ms } : {}),
    ...(input.wait ? { wait: input.wait } : {}),
    btns: input.btns,
    tiles,
    /* (`actTitle`/`actSub` are RETIRED — workspace round, Phase 4. The heading restated the deed in
       weaker words; the generic foot hint said something true and unnecessary. The one line that
       was neither is the close journey's reassurance, and it went to the `When` row's hint rather
       than being deleted with the row it sat in — see `whenHint` in `useTaskPaneSession`.) */
    body: input.body,
    will: input.will,
    quiet: input.quiet,
    /* ⚠️ THE BULK PRIMARY STATES ITS COUNT, AND IS INERT AT ZERO — the ONE journey whose primary is
       not always clickable, and the reason is stated rather than inherited: every other journey can
       point at the first missing field, and a table cannot, because every row is equally the one
       meant. A button reading "Log 0 queries" says what it would do; a disabled button with a
       generic label would say only that something is wrong. */
    statusWord: input.statusWord,
    stage: input.stage,
    status: input.status,
    since: input.since,
    agent: input.agent,
    ...(input.sentHow ? { sentHow: input.sentHow } : {}),
    bulk: input.bulk,
    missing: input.missing,
    showMissing: input.showMissing,
    onJump: input.onJump,
    /* ⚠️ THE PRIMARY COMES FROM THE FLOW NOW (Phase 2), and `null` is the fork's own state — no
       intent, no verb. The bulk journey keeps its counted label, which is the flow's primary with
       the cohort's number in it rather than a second source. */
    prim: input.primary === null ? null
      : input.bulk
        ? `Log ${input.bulk.touched} ${input.bulk.touched === 1 ? "query" : "queries"}`
        : input.primary ?? paneCopy(c).primary,
    /**
     * ⚠️ `primDisabled` IS RETIRED, AND ITS RETIREMENT IS THE POINT OF THIS PHASE (Phase 7).
     *
     * It was set for exactly one journey — the cohort at zero touched rows — and a truly disabled
     * button is a dead end: no click, no focus, nothing for a screen reader to explain, and no way
     * to find out what is missing. The gate's own handler already does the right thing (open the
     * first unanswered question and focus it) and `s-rows` is a real anchor on the cohort's table,
     * so the `disabled` attribute was preventing the route it needed.
     *
     * What replaces it is `fill.ready`: the button LOOKS not-yet and stays clickable, with
     * `aria-disabled` and a live count carrying the truth to assistive tech.
     */
    fill: primaryFill({
      required: input.required ?? 0,
      missing: input.missing?.length ?? 0,
      ...(input.bulk ? { bulk: input.bulk } : {}),
    }),
    tl,
    onOpenQuery: c.relatedRecordId ? input.onOpenQuery : undefined,
    onSnooze: input.onSnooze,
    onDismiss: input.onDismiss,
    fork: input.fork,
    receipt: input.receipt,
    clearedNote: input.clearedNote,
    flowInfo: input.flowInfo,
  };
}
