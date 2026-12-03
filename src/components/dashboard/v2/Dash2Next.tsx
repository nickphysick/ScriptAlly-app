/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard v2 · Next up — rebuilt by Next up v1 (ref design-refs/next-up-v1.html).
 *
 * The lead task has five rows, in the same places on every card: the agent row (the navy seal, name, agency in italic,
 * a number and its caption on the right), the sentence in the typewriter face, the fixed four-stop track, one label
 * line, the buttons. Then up to two more tasks as rows: a small seal, the task in one line, its wait on the right.
 *
 * ⚠️ THE PLAN IS THE APP'S: the items and their order are `dashList`'s (via Dashboard v3's `withoutContradictions`);
 *    the words and numbers are `lib/nextUp`'s, read from the Query Centre's own rows. ⚠️ THE DASHBOARD NEVER COMPLETES
 *    A TASK: a row calls `onView` (what the task opens today); a lead button calls `onStep`, which opens the slide-out
 *    at that step of the task's own journey, filled in and waiting. The writer confirms there; nothing saves here.
 * ⚠️ STATUS IS DRAWN BY THE REAL StatusDot, the seal is the real AgentDisc; nothing here redraws a mark.
 *
 * DASHBOARD "WITH YOU" + "EXPECTED BACK" v1 (29 Nov; ref design-refs/dashboard-with-you-expected-back-v4.html): the card
 * is With you — the writer's move (lib/withYou). The head: "With you", the count of every task in the typewriter face,
 * "See all →". The journey card is unchanged. The rows under it are 52px, no hairlines, the soft hover: the stage's
 * StatusDot (15px, no disc), the task in bold over "Name · Agency", the timing on the right.
 *
 * DASHBOARD FIRST DAYS v1 · PHASE 3 (ref design-refs/dashboard-first-days-v1.html): from the first query until Getting
 * started is finished or hidden, set-up lives HERE. With no real task the focus card is the next step ("Setting up", the
 * deed as the headline, the note, the filled button); the remaining steps are rows beneath, each with its link on the
 * right. With real tasks they lead as built and every step left follows them as a row. The foot: the five-segment bar,
 * "{n} of 5 set up", Hide. The rows are `lib/setUp`'s — the same derivation the To-do list's Setting up pile reads.
 */
import React, { useMemo } from "react";
import type { QueryStatus } from "../../../types";
import type { ListAction, ListItem, ListPlan } from "../../../lib/dashList";
import type { TaskCtx } from "../../../lib/dashTaskCard";
import { StatusDot } from "../../StatusDot";
import { AgentDisc } from "../../shared/AgentDisc";
import { SetUpGoLabel } from "../../shared/SetUpGoLabel";
import { Frame } from "./Frame";
import { STAGE_COLOURS, quietBackground, statusBand } from "../../../lib/stageColours";
import { nextButtons, nextKind, nextLead, nextRow, taskPolicyCloses, type NextLead, type Track } from "../../../lib/nextUp";
import { WY_NEXT_LEAD, WY_NOTHING, WY_TITLE, WY_VERB, queryIdOf, withYouItems, wyWhen, seeAllParts, type WyWhen } from "../../../lib/withYou";
import { gsCopy, type GsLink, type StartPath } from "../../../lib/dashFirstVisit";
import { SETUP_HIDE, SETUP_WORD, setUpOfFive, type SetUpRow } from "../../../lib/setUp";
import "./nextUp.css";

/** how many tasks the card shows: the top one and the next two */
export const NEXT_SHOWN = 3;
/** the seal's diameter on the lead card; the track's first stop is centred under it */
export const LEAD_SEAL = 40;

/** The fixed four stops, edge to edge: the line fills to the ringed stop. Unreached stops are faint; Offer is the outline seal. */
export const NextTrack: React.FC<{ track: Track }> = ({ track }) => (
  <div className={`nu-track${track.quiet ? " is-quiet" : ""}`} data-nu="track" data-cur={track.cur}>
    <span className="nu-line" aria-hidden="true"><u className="nu-fill" style={{ width: `${(track.cur / 3) * 100}%` }} /></span>
    {track.stops.map((s, i) => (
      <span key={i} className={`nu-stp${i === track.cur ? " is-cur" : ""}${s.reached ? "" : " is-faint"}`} data-nu="stop" data-reached={s.reached ? "1" : "0"}
        style={{ ["--i" as string]: i } as React.CSSProperties}>
        <StatusDot status={s.status} overrideSize={22} reached={s.reached} tone={s.reached ? undefined : "inherit"} decorative />
      </span>
    ))}
  </div>
);

const Lead: React.FC<{ lead: NextLead; children: React.ReactNode }> = ({ lead, children }) => (
  <>
    <div className="nu-who" data-nu="who">
      {lead.seals ? (
        <span className="nu-seals" data-nu="seals">
          {/* each seal sits in a ring of the card's own tint (`background: inherit`), so the overlap reads */}
          {lead.seals.initials.map((x, i) => <span key={i} className="nu-ring"><AgentDisc initials={x} standing="querying" size={34} className="nu-seal" /></span>)}
          {lead.seals.more > 0 && <span className="nu-ring"><AgentDisc initials={`+${lead.seals.more}`} standing="none" size={34} className="nu-seal nu-more" /></span>}
        </span>
      ) : lead.agent ? (
        <>
          <AgentDisc initials={lead.agent.initials} standing="querying" size={LEAD_SEAL} className="nu-seal" attrs={{ "data-nu": "seal" }} />
          <span className="nu-id">
            <b className="nu-name" data-nu="name">{lead.agent.name}</b>
            {lead.agent.agency && <i className="nu-agency" data-nu="agency">{lead.agent.agency}</i>}
          </span>
        </>
      ) : null}
      {lead.figure && (
        <span className="nu-fig" data-nu="fig">
          <span className="nu-n" data-nu="n">{lead.figure.value}</span>
          {lead.figure.caption && <small className="nu-cap" data-nu="cap">{lead.figure.caption}</small>}
        </span>
      )}
    </div>
    <p className="nu-ask" data-nu="ask">{lead.sentence}</p>
    {lead.track ? (
      <>
        <NextTrack track={lead.track} />
        <p className="nu-lab" data-nu="label">{lead.label && <><b>{lead.label.lead}</b>{lead.label.rest}</>}</p>
      </>
    ) : lead.sub ? <p className="nu-sub" data-nu="sub">{lead.sub}</p> : null}
    <div className="nu-acts" data-nu="acts">{children}</div>
  </>
);

/**
 * Dashboard hover v1 (ref design-refs/dashboard-hover-v1.html, "Draw the journey"): each time the pointer ARRIVES on the
 * card the journey plays once — the line draws, each reached stop pops, the current one rings, the button lifts (nextUp.css
 * `[data-play]`). `data-play` is set on the section outside React's attributes (so a re-render never cuts it short),
 * cleared and re-set with a reflow between so the next arrival replays it, and dropped on leave. A pointer moving inside
 * the card fires no enter, so it never re-fires. Nothing under prefers-reduced-motion; `data-plays` counts arrivals for
 * the measurement (tests/e2e/dashHover.measure.ts).
 */
export function playJourney(e: React.PointerEvent<HTMLElement>): void {
  const el = e.currentTarget;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  el.removeAttribute("data-play");
  void el.offsetWidth;
  el.setAttribute("data-play", "1");
  el.dataset.plays = String(Number(el.dataset.plays ?? 0) + 1);
}
export const endJourney = (e: React.PointerEvent<HTMLElement>): void => { e.currentTarget.removeAttribute("data-play"); };

/** Dashboard first days v1 · Phase 3: what With you needs to carry set-up (null once it is finished or hidden) */
export interface WySetUp {
  rows: readonly SetUpRow[];
  path: StartPath | null;
  /** this book's queries: one is "While you wait to hear back", more is "Nothing else needs you yet" */
  queries: number;
  onGo: (go: GsLink) => void;
  onHide?: () => void;
  /** "See all {n} →" opens the To-do list, where the same steps are the Setting up pile */
  onTodo: () => void;
}
export const WY_SETUP_WAIT = { one: "While you wait to hear back", more: "Nothing else needs you yet" } as const;

/** the empty ring every set-up step carries (the ref's glyph) */
export const SetUpRing: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);
/** the five-segment bar, `done` of them filled */
export const SetUpSegs: React.FC<{ done: number; total?: number; className?: string }> = ({ done, total = 5, className = "fd1-segs" }) => (
  <span className={className} aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? "is-on" : undefined} />)}</span>
);

const DAY = 86_400_000;
const dayStart = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** a row under the journey card: its stage, its task in the app's short words, who, and the task's date */
export function wyRow(it: ListItem, ctx: TaskCtx): { status: QueryStatus | null; task: string; name: string; agency: string; when: WyWhen } {
  const l = nextLead(it, ctx), k = l.kind;
  const task = k === "other" ? nextRow(it, ctx).text : WY_VERB[k];
  const id = queryIdOf(it), qc = id ? ctx.qcRows.find((x) => x.id === id) : undefined;
  const d = qc?.expectedMs != null ? Math.round((dayStart(qc.expectedMs) - dayStart(ctx.nowMs)) / DAY) : null;
  return { status: qc?.status ?? it.status ?? null, task, name: l.agent?.name ?? (k === "other" ? "" : it.who), agency: l.agent?.agency ?? "", when: wyWhen(d) };
}

/** dev only: see the review aid in Dash2Next. A kind with no task leaves the plan as it is. */
function leadFirst(items: readonly ListItem[]): readonly ListItem[] {
  const want = typeof window !== "undefined" ? (window as unknown as { __SA_NEXT_LEAD?: string }).__SA_NEXT_LEAD : undefined;
  if (!want) return items;
  const at = items.findIndex((it) => nextKind(it) === want);
  return at > 0 ? [items[at], ...items.slice(0, at), ...items.slice(at + 1)] : items;
}

export const Dash2Next: React.FC<{
  loading: boolean;
  plan: ListPlan;
  ctx: TaskCtx;
  /** a row: opens what the task opens today */
  onView: (a: ListAction) => void;
  /** a lead button: opens the slide-out at the task's step, filled in and waiting (rows' `onView` where omitted) */
  onStep?: (a: ListAction) => void;
  onSeeAll: () => void;
  /** the first reply Expected back shows, for the empty panel's second line; null when Expected back is empty too */
  nextBack?: { name: string; when: string } | null;
  /** Dashboard first days v1 · Phase 3: set-up, while any step is left and it is not hidden */
  setUp?: WySetUp | null;
}> = ({ loading, plan, ctx, onView, onStep = onView, onSeeAll, nextBack = null, setUp = null }) => {
  /* the measurement's review aid (development builds only; the MODE literal is replaced at build time, so production
     ships none of it): `window.__SA_NEXT_LEAD = "<kind>"` puts that kind's first task in the lead, the rest in order,
     so every kind can be measured leading on one seeded account. The plan and its order are untouched. */
  /* Dashboard "With you" + "Expected back" v1: the plan's "Coming up" fallback is Expected back's job, never this card's */
  const own = withYouItems(plan);
  const items = import.meta.env.MODE !== "production" ? leadFirst(own) : own;
  const n = items.length;
  const top = items[0] ?? null;
  const lead = useMemo(() => (top ? nextLead(top, ctx) : null), [top, ctx]);
  const rest = items.slice(1, NEXT_SHOWN);
  /* Dashboard v3, Phase 3: the head takes the stage of the lead task's query; a task not about a query has a paper head.
     Gone quiet fades the head, as the Queries cards do. */
  const stage = !loading && lead?.stage ? lead.stage : null;
  /* Plumage colours v1 — the head is the lead query's STATUS band, flat (v2: no outline; the stripes are for the two
     query card bands only) */
  const st = lead?.status ?? null;
  const quietHead = lead?.kind === "quiet" && stage !== "offer";
  const head = stage ? (quietHead ? quietBackground(st) : statusBand(st)) : null;
  /* set-up: every step left; with no real task the first is the focus card and the rest are rows */
  const left = setUp ? setUp.rows.filter((r) => !r.done) : [];
  const su = setUp && left.length > 0 ? setUp : null;
  const suDone = su ? su.rows.filter((r) => r.done).length : 0;
  const suFocus = su && !top ? left[0] : null;
  const suRows = su ? (suFocus ? left.slice(1) : left) : [];
  /* "See all {n} →" counts the real tasks and the set-up steps together, and opens the To-do list */
  const all = n + (su ? left.length : 0);
  const seeAll = su ? su.onTodo : onSeeAll;
  const fc = suFocus && su ? gsCopy(suFocus.key, su.path) : null;
  return (
    <Frame tone="paper" title={WY_TITLE} label={WY_TITLE} probe="next" loading={loading} onPointerEnter={playJourney} onPointerLeave={endJourney}
      bandStyle={head ? { background: head } : undefined} data={{ stage: stage ?? "none" }}
      /* v1.1 — title left, "See all N →" right; no separate count. None to see, no link (the empty panel says so) */
      meta={all > 0 && !loading ? <button type="button" className="d2-link" data-d2="see-all" data-n={all} onClick={seeAll}>{seeAllParts(all)[0]}<span className="d2-ar">{seeAllParts(all)[1]}</span></button> : null}>
      <div className="d2-body d2-next" data-d2="next" data-n={n} data-setup={su ? left.length : undefined}
        /* the measurement's probe: every query With you holds (tests/e2e/dashWithYou.measure.ts, WY-1) */
        data-qids={items.map(queryIdOf).filter(Boolean).join(" ")}>
        {loading ? (
          <div className="d2-nup d2-sk" aria-hidden="true"><span className="d2-skl" /></div>
        ) : suFocus && fc && su ? (
          /* Phase 3: no real task — the next set-up step is the focus card */
          <div className="d2-nup nu-lead fd1-su" data-d2="next-top" data-kind="setup" data-fd1="su-focus" data-key={suFocus.key}>
            <div className="nu-who" data-nu="who">
              <span className="fd1-gl" aria-hidden="true"><SetUpRing /></span>
              <span className="nu-id">
                <b className="nu-name">{SETUP_WORD}</b>
                <i className="nu-agency" data-fd1="su-wait">{su.queries === 1 ? WY_SETUP_WAIT.one : WY_SETUP_WAIT.more}</i>
              </span>
            </div>
            <p className="nu-ask" data-nu="ask">{fc.deed}.</p>
            <p className="nu-sub fd1-su-note" data-fd1="su-note">{fc.note}</p>
            <div className="nu-acts" data-nu="acts">
              <button type="button" className="d2-open" data-d2="open-task" data-fd1="su-go" data-go={fc.go} onClick={() => su.onGo(fc.go)}><SetUpGoLabel label={fc.link} /></button>
            </div>
          </div>
        ) : !top || !lead ? (
          /* Dashboard "With you" + "Expected back" v1, Phase 3: the last fallback — no task, no housekeeping, no agent
             ready to query. In the journey card's place, a soft slate panel; the next reply only while Expected back has one. */
          <div className="nu-nothing" data-d2="next-empty">
            <p data-nu="nothing">{WY_NOTHING}</p>
            {nextBack ? <span data-nu="next-back">{WY_NEXT_LEAD}<b>{nextBack.name}</b>, {nextBack.when}.</span> : null}
          </div>
        ) : (
          <>
            <div className="d2-nup nu-lead" data-d2="next-top" data-key={top.key} data-kind={lead.kind}
              style={stage ? { background: STAGE_COLOURS[stage].tint } : undefined}>
              <Lead lead={lead}>
                {nextButtons(top, lead.kind, taskPolicyCloses(top, ctx)).map((b) => (
                  <button key={b.label} type="button" className={b.filled ? "d2-open" : "sp-btn sp-btn--line nu-out"}
                    data-d2={b.filled ? "open-task" : "open-task-alt"} onClick={() => onStep(b.action)}>{b.label}</button>
                ))}
              </Lead>
            </div>
            {rest.length > 0 && (
              <ul className="d2-later nu-rows" data-d2="next-rest">
                {rest.map((it) => {
                  const r = wyRow(it, ctx);
                  return (
                    <li key={it.key}>
                      {/* the whole row is the click target */}
                      <button type="button" className="nu-row" data-d2="next-row" data-key={it.key} onClick={() => onView(it.action)}>
                        <span className="nu-sg" data-nu="row-glyph">{r.status ? <StatusDot status={r.status} overrideSize={15} decorative /> : null}</span>
                        <span className="nu-two">
                          <b className="nu-task" data-nu="row-task">{r.task}</b>
                          {r.name ? <span className="nu-who2" data-nu="row-who">{r.name}{r.agency ? <> · <i>{r.agency}</i></> : null}</span> : null}
                        </span>
                        <span className="nu-when" data-nu="row-when">{r.when[0] ? <span>{r.when[0]}</span> : null}{r.when[1] ? <b>{r.when[1]}</b> : null}{r.when[2] ? <span>{r.when[2]}</span> : null}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
        {!loading && su && suRows.length > 0 && (
          <ul className="d2-later nu-rows fd1-su-rows" data-fd1="su-rows">
            {suRows.map((r) => {
              const c = gsCopy(r.key, su.path);
              return (
                <li key={r.key}>
                  <button type="button" className="nu-row" data-fd1="su-row" data-key={r.key} data-go={c.go} onClick={() => su.onGo(c.go)}>
                    <span className="nu-sg fd1-su-sg"><SetUpRing /></span>
                    <span className="nu-two">
                      <b className="nu-task">{c.deed}</b>
                      <span className="nu-who2">{SETUP_WORD}</span>
                    </span>
                    <span className="nu-when fd1-su-link"><SetUpGoLabel label={c.link} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!loading && su && (
          <div className="fd1-setfoot" data-fd1="su-foot">
            <SetUpSegs done={suDone} />
            <span data-fd1="su-count">{setUpOfFive(suDone)}</span>
            {su.onHide && <button type="button" className="fd1-hide" data-fd1="su-hide" onClick={su.onHide}>{SETUP_HIDE}</button>}
          </div>
        )}
      </div>
    </Frame>
  );
};
