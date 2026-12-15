/**
 * THREAD TRUTH LOCK v1 — what the card draws, what the header says and what the task asks must always agree.
 *
 * The rule: a display may summarise, but it must never hide the step the app is acting on.
 *
 * Given one query's thread (its `activity` subcollection), its stored fields, its agent and its feed rows, this returns
 * every disagreement between them. It calls the app's own functions, never copies:
 *   the thread as drawn        `buildTimelineRows` (every thread in the app: card, panel, To-do preview, phone)
 *   the card's step order      `orderSteps` (lib/qcThread152), over the steps the card builds (`undatedIds`)
 *   the stored fields' truth   `planQueryRepair` → `computeRecomputedFields` (the single writer's derivation)
 *   the stage tasks            `stageTasksFor` (lib/stageTasks — the engine's own conditions)
 *   the desk's day             `sendAskMs` (the desk's count and bar) / `offerCameMs` (the offer desk)
 *   the send desk's request    `buildJourneyCtx` → `SEND_SPEC.init` (the timeline's "asked", "what X asked for")
 *
 * The invariants:
 *   I1 header          the stage the header shows (the stored status, `qcSummary` row.status) is the stage of the last
 *                      stage step DRAWN in the thread
 *   I2 nothing hidden  every stage step in the thread is drawn, or is the same step as the drawn row next to it (a run:
 *                      one step recorded more than once with nothing different between, drawn once), or is an imported
 *                      provisional rung a real one of its stage supersedes. A step that returns after a different step
 *                      starts a run of its own, so it is always drawn
 *   I3 visible cause   every stage task's cause is a drawn row, it is the step the stage stands on, and the day the task
 *                      and its desk count from is that row's day
 *   I4 desk            the send desk's request (its day and what was asked for) is that same step
 *   I5 stored          the stored stage and step dates equal `computeRecomputedFields` over the thread
 *   I6 order           drawn rows are in event order, and the card's steps never run backwards (a negative gap would read
 *                      "Same day", hiding the misorder)
 *   I7 latest in view  the card's last step — the one its fold always keeps in view — is the newest dated row
 *   I8 starting ticks  a send desk's "Tick what went" starts on exactly the materials the request step names (Nick, 14 Dec),
 *                      and logging it unchanged saves each under the kind and version it was asked for; a request that names
 *                      none (or only free text) keeps the desk's own starting ticks
 *
 *
 * Asked again v1 · Part 6 — the request picture's invariants (lib/requestPicture), judged on every thread:
 *   I9  one request, one task  an open request raises at most one send task, and each request draws one feed line (the
 *                      steps folded into it, a change or the same request recorded twice, make no line of their own)
 *   I10 one kind       at a request stage, the stored record (the lists' `openRequestOf`), the thread's picture, the send
 *                      desk and the last step drawn all name the same kind of request
 *   I11 no text as asked  the send desk never names typed text (an "other" material, `askedFor`, the old `materialsType`)
 *                      as a thing that was asked for
 *   I12 desk ⊆ request  every material the send desk says was asked for is on its own request
 *   I13 write path     at a request stage, the writer (`planRequestWrite`, the one check inside recordQueryResponse and
 *                      planRecord/commitPlan) changes the open request rather than saving a second one of its kind
 *
 * ⚠️ Change a thread, header, task or desk rule and this must stay green (threadTruth.test.ts and its generated run).
 *    Never edit an invariant to pass.
 */
import { isPickedOther } from "./stepMaterials";
import { latestStepOf } from "./stepOf";
import { threadAskOf } from "./threadAsk";
import { Activity, Agent, Query, QueryStatus } from "../types";
import { buildTimelineRows, type RowSpec } from "../components/reading-pane/QueryTimeline";
import { orderSteps, type ThreadStepIn } from "./qcThread152";
import { undatedIds } from "./qcCardStory";
import { planQueryRepair } from "./recomputeRepair";
import type { RawActivityDoc } from "./recomputeFields";
import { byEventOrder, getActivityTime, normalizeResultingStatus } from "./queryDerivation";
import { stageTasksFor, CAUSE_STATUS, type StageTaskType } from "./stageTasks";
import { sendAskMs, offerCameMs } from "../components/todo/ws/wsStartDays";
import { buildJourneyCtx } from "../components/queries/centre/cardJourneySave";
import { SEND_SPEC, wentMats } from "../components/queries/centre/cjSend";
import { isRequestStatus, planRequestWrite, requestKindOf, requestPicture } from "./requestPicture";
import { feedRequestOf, storedRequestOf, type FeedRow } from "./requestPictures";

export type Invariant = "I1" | "I2" | "I3" | "I4" | "I5" | "I6" | "I7" | "I8" | "I9" | "I10" | "I11" | "I12" | "I13";
export interface Disagreement { inv: Invariant; what: string; a: string; b: string }
export interface TruthIn {
  /** the thread: the query's `activity` subcollection, as `{ id, data }` */
  log: readonly RawActivityDoc[];
  /** the query document as stored */
  stored: Query;
  agent: Agent | null;
  /** the top-level feed rows for this query (`activities`) */
  feed: readonly Activity[];
  nowMs: number;
}

const day = (ms: number | null | undefined): string => (ms == null || !Number.isFinite(ms) || ms <= 0 ? "—" : new Date(ms).toISOString().slice(0, 10));
const matKey = (m: unknown): string => {
  const x = (m ?? {}) as Record<string, unknown>;
  return [x.kind, x.unit ?? "", x.n ?? "", String(x.text ?? x.name ?? "").trim()].join(":");
};
const matsKey = (ms: readonly unknown[]): string => ms.map(matKey).sort().join(" + ");

/* I8 — a requested material, as the save must keep it: its kind; a sample's unit (and size, where the request names one);
   a letter's or synopsis's name; a sample's or full's version (where the request names one); an "other"'s words */
const tickKey = (m: Record<string, unknown>, asked?: Record<string, unknown>): string => {
  const a = asked ?? m;
  const txt = (v: unknown) => String(v ?? "").trim();
  return [m.kind,
    m.kind === "sample" ? txt(m.unit) : "",
    m.kind === "sample" && a.n != null ? txt(m.n) : "",
    (m.kind === "sample" || m.kind === "full") && a.versionId != null ? txt(m.versionId) : "",
    (m.kind === "letter" || m.kind === "synopsis") && a.name != null ? txt(m.name) : "",
    m.kind === "other" ? txt(m.text) : ""].join(":");
};
const ticksKey = (ms: readonly Record<string, unknown>[]): string => ms.map((m) => tickKey(m)).sort().join(" + ") || "nothing";
/** null when `saved` holds each asked material once (by the fields the request names) and nothing else */
export function startTickMismatch(asked: readonly Record<string, unknown>[], saved: readonly Record<string, unknown>[]): string | null {
  const left = [...saved];
  for (const a of asked) {
    const i = left.findIndex((m) => tickKey(m, a) === tickKey(a));
    if (i < 0) return `${tickKey(a)} is not saved as asked`;
    left.splice(i, 1);
  }
  return left.length ? `${left.map((m) => tickKey(m)).join(" + ")} saved but not asked for` : null;
}

/** the rows every thread draws, and the ids among them that have no date (the card leaves those undated) */
export function drawnThread(t: Pick<TruthIn, "log" | "stored" | "agent">): { rows: RowSpec[]; noDate: Set<string> } {
  const events = t.log.map((d) => ({ id: d.id, ...d.data }));
  return { rows: buildTimelineRows(events, t.stored, t.agent), noDate: undatedIds(events) };
}

export function threadTruth(t: TruthIn): Disagreement[] {
  const out: Disagreement[] = [];
  const push = (inv: Invariant, what: string, a: unknown, b: unknown) => out.push({ inv, what, a: String(a), b: String(b) });
  const plan = planQueryRepair(t.stored as unknown as Record<string, unknown>, t.log);
  /* a query whose thread holds no stage step is the repair's "no history": nothing is derived from it, so nothing can
     disagree with it (the card draws the synthesised "Query sent" root from dateSent) */
  if (plan.kind === "no-history") return out;

  /* I5 stored */
  if (plan.kind === "change") for (const c of plan.changes) push("I5", `stored ${c.field} differs from the thread's`, c.from ?? "—", c.to ?? "—");

  const { rows, noDate } = drawnThread(t);
  const drawn = rows.filter((r) => !r.kind);
  const last = drawn[drawn.length - 1] ?? null;

  /* I1 header */
  if (!last) push("I1", "the header shows a stage but the thread draws no stage step", t.stored.status, "nothing drawn");
  else if (last.status !== t.stored.status) push("I1", "the header's stage is not the last stage step drawn", t.stored.status, `${last.status} · ${day(last.timeMs)}`);

  /* I2 nothing hidden */
  const stage = t.log
    .map((d, i) => ({ d, status: normalizeResultingStatus(d.data.resultingStatus ?? d.data.type), time: getActivityTime(d.data.createdAt), id: d.id, i }))
    .filter((x): x is typeof x & { status: QueryStatus } => x.status !== null)
    .sort(byEventOrder);
  const real = new Set(stage.filter((x) => x.d.data.dateProvisional !== true).map((x) => x.status));
  const superseded = (x: (typeof stage)[number]) => x.d.data.dateProvisional === true && real.has(x.status);
  const drawnIds = new Set(drawn.map((r) => r.activityId).filter((x): x is string => !!x));
  /* a RUN is one step recorded more than once with nothing different between: exactly one of it is drawn, and every
     step that comes after a different one starts a run of its own, so it can never be the one left out */
  const runs: (typeof stage)[] = [];
  for (const x of stage) {
    if (superseded(x)) continue;
    const run = runs[runs.length - 1];
    if (run && run[0].status === x.status) run.push(x); else runs.push([x]);
  }
  for (const run of runs) {
    const n = run.filter((x) => drawnIds.has(x.id)).length;
    if (n === 0) push("I2", `a ${run[0].status} step after a different step is not drawn`, run.map((x) => `${x.id} · ${day(x.time)}`).join(", "), `drawn: ${drawn.map((r) => r.status).join(" → ")}`);
    else if (n > 1) push("I2", `a ${run[0].status} step recorded twice in a row is drawn twice`, run.map((x) => `${x.id} · ${day(x.time)}`).join(", "), `drawn: ${drawn.map((r) => r.status).join(" → ")}`);
  }

  /* I3 visible cause, I4 desk */
  const tasks: StageTaskType[] = stageTasksFor(t.stored, t.feed as Activity[]);
  /* the desks read the journey's context: the feed as `buildJourneyCtx` orders it */
  const ask = threadAskOf(t.log, t.stored, t.agent);
  const ctx0 = tasks.length ? buildJourneyCtx(t.stored.id, { queries: [t.stored], agents: t.agent ? [t.agent] : [], manuscripts: [], activities: t.feed as Activity[] }, t.nowMs) : null;
  /* the To-do desk reads the thread's request (useThreadAsks → ctx.ask, sendAskMs's third argument) */
  const ctx = ctx0 ? { ...ctx0, ask } : null;
  for (const task of tasks) {
    const want = CAUSE_STATUS[task];
    const cause = latestStepOf(drawn, (r) => r.status === want) ?? null;
    if (!cause) { push("I3", `${task}: its cause, a ${want} step, is not drawn`, task, `drawn: ${drawn.map((r) => r.status).join(" → ")}`); continue; }
    if (cause !== last) push("I3", `${task}: its cause is not the step the stage stands on`, `${cause.status} · ${day(cause.timeMs)}`, `last drawn: ${last?.status} · ${day(last?.timeMs)}`);
    const deskMs = task === "offer_received" ? (ctx ? offerCameMs(ctx) : null) : sendAskMs(t.stored, t.nowMs, ask?.ms);
    const causeDay = cause.activityId && noDate.has(cause.activityId) ? "—" : day(cause.timeMs);
    if (day(deskMs) !== causeDay) push("I3", `${task}: the day the task and its desk count from is not the cause's day`, day(deskMs), causeDay);
    if (task === "partial_requested" || task === "full_requested") {
      if (!ctx) continue;
      const s = SEND_SPEC.init(ctx);
      if (day(s.askMs) !== causeDay) push("I4", `${task}: the send desk's "asked" day is not the cause's day`, day(s.askMs), causeDay);
      /* Asked again v1 — rule 5: what was asked for is the step's REAL materials; its typed text is a note, which the desk
         never names as asked (the new invariant I10 judges that) */
      const own0 = t.log.find((d) => d.id === cause.activityId)?.data.materials;
      const own = Array.isArray(own0) ? own0.filter((m) => !!m && typeof m === "object" && ((m as { kind?: unknown }).kind !== "other" || isPickedOther(m as { kind?: unknown; name?: unknown }))) : [];
      if (own.length && matsKey(s.asked) !== matsKey(own)) push("I4", `${task}: what the desk says was asked for is not the cause step's materials`, matsKey(s.asked), matsKey(own));
    }
    /* I8 starting ticks: logged as it opens, the send desk saves exactly what the request step names, each under the kind
       and version it was asked for (a request naming nothing, or only free text, keeps the desk's own ticks: not judged) */
    if ((task === "partial_requested" || task === "full_requested" || task === "revise_resubmit") && ctx) {
      const own = t.log.find((d) => d.id === cause.activityId)?.data.materials;
      const asked = (Array.isArray(own) ? own : []).filter((m): m is Record<string, unknown> => !!m && typeof m === "object" && typeof (m as { kind?: unknown }).kind === "string");
      if (asked.some((m) => m.kind !== "other" || isPickedOther(m))) {
        const s = SEND_SPEC.init(ctx);
        const synName = ctx.synopses.find((x) => x.id === s.synId)?.name ?? null;
        const saved = wentMats(s, synName) as unknown as Record<string, unknown>[];
        const miss = startTickMismatch(asked, saved);
        if (miss) push("I8", `${task}: the send desk's starting ticks are not the request's materials (${miss})`, ticksKey(saved), ticksKey(asked));
      }
    }
  }

  /* ── Asked again v1 · Part 6 — I9 to I13 ── */
  const pic = requestPicture(t.log as unknown as Record<string, unknown>[]);
  const SEND_TASKS = new Set<StageTaskType>(["partial_requested", "full_requested", "revise_resubmit"]);
  /* I9 one request, one task, one feed line */
  const sendTasks = tasks.filter((x) => SEND_TASKS.has(x));
  if (sendTasks.length > 1) push("I9", "one request raises more than one send task", sendTasks.join(", "), "one");
  const feedRows = t.feed as unknown as FeedRow[];
  const cache = new Map();
  for (const req of pic.requests) {
    const lines = feedRows.filter((f) => req.ids.includes(f.logEntryId || f.id) && !feedRequestOf(f, feedRows, cache).folded);
    const inFeed = feedRows.some((f) => req.ids.includes(f.logEntryId || f.id));
    if (inFeed && lines.length !== 1) push("I9", `a ${req.kind} request draws ${lines.length} feed lines`, req.ids.join(", "), "one");
  }
  if (isRequestStatus(t.stored.status)) {
    /* I10 one kind */
    const want = requestKindOf(t.stored.status);
    const sr = storedRequestOf(t.stored)?.kind ?? null;
    const lastKind = last ? requestKindOf(last.status) : null;
    const picKind = pic.open?.kind ?? null;
    const s = ctx && (want === "partial" || want === "full") ? SEND_SPEC.init(ctx) : null;
    const deskKind = s ? s.k : want;
    const kinds = [sr, picKind, deskKind, lastKind];
    if (kinds.some((k) => k !== want)) push("I10", "the surfaces name different kinds of request", `stored ${sr} · picture ${picKind} · desk ${deskKind} · drawn ${lastKind}`, want);
    if (s) {
      /* I11 no text as asked */
      const txt = s.asked.filter((m) => m.kind === "other" && !isPickedOther(m));
      if (txt.length) push("I11", "the send desk names typed text as asked for", matsKey(txt), "only materials");
      /* I12 desk ⊆ request */
      const own = new Set((pic.open?.mats ?? []).map(matKey));
      const extra = s.asked.filter((m) => !own.has(matKey(m)));
      if (extra.length) push("I12", "the send desk names a material its request does not", matsKey(extra), matsKey(pic.open?.mats ?? []) || "nothing");
    }
    /* I13 write path */
    const w = planRequestWrite(t.log as unknown as Record<string, unknown>[], { status: t.stored.status as QueryStatus, materials: [] });
    if (!w || w.mode !== "change") push("I13", "a second request of the open kind would be saved beside it", w?.mode ?? "none", "change");
    else if (!pic.open?.ids.includes(w.stepId)) push("I13", "the writer changes a step that is not the open request's", w.stepId, pic.open?.ids.join(", ") ?? "—");
  }

  /* I6 order: the drawn rows, then the card's own order */
  const dated = rows.filter((r) => !(r.activityId && noDate.has(r.activityId)) && typeof r.timeMs === "number" && r.timeMs > 0);
  for (let i = 1; i < dated.length; i++) {
    const a = dated[i - 1], b = dated[i];
    if (b.timeMs! < a.timeMs!) push("I6", "drawn rows run backwards", `${a.status}${a.kind ? `/${a.kind}` : ""} · ${day(a.timeMs)}`, `${b.status}${b.kind ? `/${b.kind}` : ""} · ${day(b.timeMs)}`);
  }
  const ledger = rows.map((r) => (r.activityId && noDate.has(r.activityId) ? { ...r, timeMs: undefined } : r)).sort((a, b) => (a.timeMs ?? Infinity) - (b.timeMs ?? Infinity));
  const steps: ThreadStepIn[] = ledger.map((r) => ({ key: r.key, activityId: r.activityId, status: r.kind ? null : r.status, kind: r.kind ?? null, ms: r.timeMs ?? null, chips: [] }));
  const card = orderSteps(steps);
  const cardDated = card.filter((s) => s.ms != null);
  for (let i = 1; i < cardDated.length; i++) if (cardDated[i].ms! < cardDated[i - 1].ms!) push("I6", "the card's steps run backwards (a negative gap)", day(cardDated[i - 1].ms), day(cardDated[i].ms));

  /* I7 latest in view */
  const newest = dated.length ? [...dated].sort((a, b) => a.timeMs! - b.timeMs!).at(-1)! : null;
  const end = card[card.length - 1] ?? null;
  if (newest && end && end.key !== newest.key && !(end.ms != null && end.ms === newest.timeMs)) push("I7", "the card's last step is not the newest row", `${end.status ?? end.kind} · ${day(end.ms)}`, `${newest.status}${newest.kind ? `/${newest.kind}` : ""} · ${day(newest.timeMs)}`);
  return out;
}
