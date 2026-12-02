/**
 * The regression guard for the reply-task precedence. Every other surface (db.tsx generator,
 * dashboard urgent panel, Queries Hub) reads this — so the state matrix is proven here: exactly
 * one of {nudge, close, none} fires for every row, and close SUCCEEDS nudge, never competes.
 */

import { describe, it, expect } from "vitest";
import { QueryStatus } from "../types";
import { replyTask, replyTaskFor, replyOverdue, replyDeadlineMs, closeAfterDays, NUDGE_GRACE_DAYS, ReplyTask, ReplyTaskInput } from "./taskPrecedence";

const NOW = Date.parse("2026-07-09T12:00:00Z");
const DAY = 86400000;
const daysAgo = (n: number) => new Date(NOW - n * DAY).toISOString();

const WEEKS = 8; // window = 56 days; grace ends 70d after send; ceiling = max(112,90)=112d after send

const base = (over: Partial<ReplyTaskInput>): ReplyTaskInput => ({
  status: QueryStatus.QUERIED,
  responseTimeWeeks: WEEKS,
  noResponseMeansNo: false,
  now: NOW,
  ...over,
});

describe("constants", () => {
  it("NUDGE_GRACE_DAYS = 14", () => expect(NUDGE_GRACE_DAYS).toBe(14));
  it("CLOSE_AFTER = max(2×window, 90d)", () => {
    expect(closeAfterDays(8)).toBe(112); // 2×56 = 112 > 90
    expect(closeAfterDays(4)).toBe(90); // 2×28 = 56 < 90 → floor 90
  });
});

describe("replyTask — the state matrix (exactly one fires per row)", () => {
  const rows: { name: string; input: ReplyTaskInput; expected: ReplyTask }[] = [
    // Non-awaiting statuses never chase a reply.
    { name: "Offer → none", input: base({ status: QueryStatus.OFFER, dateSent: daysAgo(200) }), expected: "none" },
    { name: "Partial Requested (writer's court) → none", input: base({ status: QueryStatus.PARTIAL_REQUESTED, dateSent: daysAgo(200) }), expected: "none" },

    // No reply window recorded → neither fires (data_quality handles it).
    { name: "no window (0) → none", input: base({ responseTimeWeeks: 0, dateSent: daysAgo(200) }), expected: "none" },
    { name: "no window (undefined) → none", input: base({ responseTimeWeeks: undefined, dateSent: daysAgo(200) }), expected: "none" },

    // Undated → can't place in time.
    { name: "undated → none", input: base({ dateSent: undefined, responseDeadline: undefined }), expected: "none" },

    // Inside window / inside grace → nothing yet.
    { name: "inside window → none", input: base({ dateSent: daysAgo(30) }), expected: "none" },
    { name: "past deadline but inside 14d grace → none", input: base({ dateSent: daysAgo(60) }), expected: "none" },

    // noResponseMeansNo === true → close at window+grace, never nudge.
    { name: "no-means-no, past grace → close", input: base({ noResponseMeansNo: true, dateSent: daysAgo(80) }), expected: "close" },
    { name: "no-means-no, inside grace → none", input: base({ noResponseMeansNo: true, dateSent: daysAgo(60) }), expected: "none" },

    // noResponseMeansNo === false → nudge, until ignored or ceiling.
    { name: "past grace, never nudged, before ceiling → nudge", input: base({ dateSent: daysAgo(80) }), expected: "nudge" },
    { name: "past grace, nudged recently (window not elapsed) → nudge", input: base({ dateSent: daysAgo(80), lastNudgeSentDate: daysAgo(10) }), expected: "nudge" },
    { name: "nudge ignored (nudge + full window elapsed) → close", input: base({ dateSent: daysAgo(90), lastNudgeSentDate: daysAgo(60) }), expected: "close" },
    { name: "never nudged but past hard ceiling (112d) → close", input: base({ dateSent: daysAgo(120) }), expected: "close" },

    // Deadline computed from dateSent + window when responseDeadline is absent.
    { name: "computed deadline, past grace → nudge", input: base({ dateSent: daysAgo(80), responseDeadline: undefined }), expected: "nudge" },
    // Stored responseDeadline wins over the computed one.
    { name: "stored deadline far future → none", input: base({ dateSent: daysAgo(200), responseDeadline: new Date(NOW + 30 * DAY).toISOString() }), expected: "none" },
  ];

  for (const { name, input, expected } of rows) {
    it(name, () => expect(replyTask(input)).toBe(expected));
  }

  it("always returns exactly one of the three", () => {
    const valid = new Set<ReplyTask>(["nudge", "close", "none"]);
    for (const { input } of rows) expect(valid.has(replyTask(input))).toBe(true);
  });

  it("PARTIAL_SENT and FULL_SENT are also awaiting states", () => {
    expect(replyTask(base({ status: QueryStatus.PARTIAL_SENT, dateSent: daysAgo(80) }))).toBe("nudge");
    /* To-do nudge or close v1 (Nick, 2 Dec): no reply means no closes at query stage only — a full they asked for is nudged */
    expect(replyTask(base({ status: QueryStatus.FULL_SENT, dateSent: daysAgo(80), noResponseMeansNo: true }))).toBe("nudge");
    expect(replyTask(base({ status: QueryStatus.QUERIED, dateSent: daysAgo(80), noResponseMeansNo: true }))).toBe("close");
  });
});

/**
 * ══ Query Centre §5 / §2 — ONE RULE, TWO CONSUMERS ═══════════════════════════════════════════
 *
 * The list's OVERDUE group and the Nudge button's greying both come from `replyTask`. These cases
 * assert the RELATIONSHIP between the two rather than either against a literal: a pair of
 * `toBe(true)` assertions would go green the day someone changed both in the same wrong direction,
 * which is the failure mode the dashboard/board urgent-count reconciliation was written to catch.
 */
describe("replyOverdue / replyDeadlineMs — one deadline, three predicates", () => {
  /**
   * ⚠️ REVISED BY §5. `replyOverdue` was DEFINED as `replyTask !== "none"`, which made it drift-proof
   * but put the overdue boundary 14 days after the window closed — and Query Centre's row figure
   * turns burgundy at the window, not at the grace. Two boundaries three pixels apart is exactly the
   * contradiction the shared rule exists to prevent, so the shared thing moved DOWN a level: both
   * predicates now read one `replyDeadlineMs`, and they differ only in what they do about the grace.
   *
   * ⚠️ THE GRACE IS THE APP'S MANNERS, NOT A CLAIM ABOUT THE WINDOW. It exists so nothing nags on
   * day one; it does not mean the query is still inside the agent's stated time.
   */
  const matrix: Array<[string, ReplyTaskInput]> = [
    ["inside window", base({ dateSent: daysAgo(30) })],
    ["past deadline, inside grace", base({ dateSent: daysAgo(60) })],
    ["past grace, chaseable", base({ dateSent: daysAgo(80) })],
    ["past grace, stated pass", base({ noResponseMeansNo: true, dateSent: daysAgo(80) })],
    ["nudge ignored", base({ dateSent: daysAgo(90), lastNudgeSentDate: daysAgo(60) })],
    ["past hard ceiling", base({ dateSent: daysAgo(120) })],
    ["no window stated", base({ responseTimeWeeks: 0, dateSent: daysAgo(200) })],
    ["undated", base({ dateSent: undefined, responseDeadline: undefined })],
    ["not an awaiting status", base({ status: QueryStatus.REJECTED, dateSent: daysAgo(200) })],
  ];

  /* ⚠️ THE INVARIANT IS ASSERTED AS A RELATIONSHIP, not as a pair of literals per row. Two
     `toBe(true)`s would go green the day someone changed both sides in the same wrong direction —
     the failure the dashboard/board urgent-count reconciliation was written to catch. */
  for (const [name, input] of matrix) {
    it(`every verb it suggests is on a query it calls overdue: ${name}`, () => {
      if (replyTask(input) !== "none") expect(replyOverdue(input)).toBe(true);
    });
  }

  it("⚠️ THE GRACE IS THE ONLY DIFFERENCE — overdue at the window, a verb 14 days later", () => {
    const justPast = base({ dateSent: daysAgo(57) });   // window = 56d
    expect(replyOverdue(justPast), "a query one day past its window is not overdue").toBe(true);
    expect(replyTask(justPast), "the app started nagging on day one").toBe("none");
    const pastGrace = base({ dateSent: daysAgo(80) });
    expect(replyOverdue(pastGrace)).toBe(true);
    expect(replyTask(pastGrace)).toBe("nudge");
  });

  it("⚠️ NUDGE IS NARROWER — a stated pass is overdue and must never be chased", () => {
    const statedPass = base({ noResponseMeansNo: true, dateSent: daysAgo(80) });
    expect(replyOverdue(statedPass), "a lapsed query was hidden from the list built to show it").toBe(true);
    expect(replyTask(statedPass), "a chase was offered against a stated pass").toBe("close");
  });

  it("nothing is overdue against a window that was never stated", () => {
    expect(replyOverdue(base({ responseTimeWeeks: undefined, dateSent: daysAgo(400) }))).toBe(false);
    expect(replyOverdue(base({ dateSent: undefined, responseDeadline: undefined }))).toBe(false);
    expect(replyOverdue(base({ status: QueryStatus.REJECTED, dateSent: daysAgo(400) }))).toBe(false);
  });

  it("the stored override wins over the computed deadline, for both predicates", () => {
    const future = new Date(NOW + 30 * DAY).toISOString();
    const inp = base({ dateSent: daysAgo(200), responseDeadline: future });
    expect(replyDeadlineMs(inp)).toBe(Date.parse(future));
    expect(replyOverdue(inp), "the override was ignored — a query the writer re-dated read as lapsed").toBe(false);
    expect(replyTask(inp)).toBe("none");
  });
});

/**
 * §3 (policy pack) — one suggestion at a time: a scheduled nudge supersedes the close.
 *
 * ⚠️ THE INPUTS ARE BUILT BY `replyTaskFor`, THE ADAPTER EVERY UI CALLER USES, rather than by hand.
 * The suppression has to hold through the assembly as well as through the predicate — the file's own
 * note above says the assembly is the second place this can drift and the one nobody watches.
 */
describe("§3 · a scheduled nudge supersedes the close suggestion", () => {
  const NOW = Date.UTC(2026, 7, 18);
  const DAY_MS = 86400000;
  /* a query long past a stated window, with a nudge already ignored — a close candidate by every
     other clause in the function */
  const q = {
    status: QueryStatus.QUERIED,
    dateSent: new Date(NOW - 700 * DAY_MS).toISOString(),
    lastNudgeSentDate: new Date(NOW - 300 * DAY_MS).toISOString(),
  };
  const agent = { responseTimeWeeks: 8, noResponseMeansNo: false };

  it("without a reminder it is a close candidate", () => {
    expect(replyTaskFor(q, agent, NOW)).toBe("close");
  });

  it("with a future reminder it suggests nothing at all", () => {
    expect(replyTaskFor(q, agent, NOW, true), "the close suggestion survived a scheduled nudge").toBe("none");
  });

  /* ⚠️ IT SUPERSEDES THE NUDGE SUGGESTION TOO. A reminder to chase, beside the app suggesting a
     chase, is the same contradiction one step earlier. */
  it("it supersedes the nudge suggestion as well as the close", () => {
    const fresh = { status: QueryStatus.QUERIED, dateSent: new Date(NOW - 100 * DAY_MS).toISOString() };
    expect(replyTaskFor(fresh, agent, NOW)).toBe("nudge");
    expect(replyTaskFor(fresh, agent, NOW, true)).toBe("none");
  });

  /* ⚠️ DERIVED EVERY TIME, NEVER STORED — deleting the reminder brings the suggestion back, which
     is asserted by calling the same function twice rather than by reasoning about it. */
  it("removing the reminder surfaces the suggestion again", () => {
    expect(replyTaskFor(q, agent, NOW, true)).toBe("none");
    expect(replyTaskFor(q, agent, NOW, false)).toBe("close");
  });

  /* ⚠️ AND IT DOES NOT REACH THE AGENCY'S OWN STATED PASS BY ACCIDENT: an agent whose silence IS
     their answer is still superseded, because the writer's booked chase is a decision either way. */
  it("a stated-pass agency is superseded too", () => {
    expect(replyTaskFor(q, { responseTimeWeeks: 8, noResponseMeansNo: true }, NOW)).toBe("close");
    expect(replyTaskFor(q, { responseTimeWeeks: 8, noResponseMeansNo: true }, NOW, true)).toBe("none");
  });
});

/**
 * ⚠️ THE WRITER'S OWN REMINDER RAISES THE EXISTING NUDGE (reminder round, Phase 2) — not a new kind,
 * not a new bucket. It is a third route into a decision this function already makes, so everything
 * downstream (deed, pill, group, count) is the nudge derivation's own and there is still one push
 * site, which is what makes "it counts once" structural rather than asserted.
 */
describe("⚠️ a stored reminder becomes a nudge", () => {
  const DAY = 864e5;
  const NOW = Date.parse("2026-08-21T12:00:00.000Z");
  const q = (over: Record<string, unknown> = {}) => ({
    status: QueryStatus.QUERIED,
    dateSent: new Date(NOW - 20 * DAY).toISOString(),
    ...over,
  }) as never;
  /* a 52-week window, so the ordinary overdue route cannot fire and the reminder is the only cause */
  const agent = { responseTimeWeeks: 52, noResponseMeansNo: false };

  it("a reminder that has arrived raises exactly one nudge", () => {
    expect(replyTaskFor(q({ nudgeDate: new Date(NOW - DAY).toISOString() }), agent, NOW)).toBe("nudge");
  });

  it("a reminder still ahead raises nothing", () => {
    expect(replyTaskFor(q({ nudgeDate: new Date(NOW + 30 * DAY).toISOString() }), agent, NOW)).toBe("none");
  });

  it("no reminder raises nothing, ever", () => {
    expect(replyTaskFor(q(), agent, NOW)).toBe("none");
  });

  /**
   * ⚠️ IT MUST NOT FIRE INTO A WORLD THAT HAS MOVED ON. Three cancellations, and each is a fact the
   * function already had: a reply since, a send since, a chase since. A writer who has already acted
   * has answered the reminder by doing the thing.
   */
  it("a reply after the reminder date cancels it", () => {
    const inp = { ...(q({ nudgeDate: new Date(NOW - 5 * DAY).toISOString() }) as object) } as never;
    expect(replyTask({
      status: QueryStatus.QUERIED, dateSent: new Date(NOW - 20 * DAY).toISOString(),
      responseTimeWeeks: 52, noResponseMeansNo: false, now: NOW,
      writerNudgeDate: new Date(NOW - 5 * DAY).toISOString(),
      repliedSinceMs: NOW - 2 * DAY,
    })).toBe("none");
    void inp;
  });

  it("a chase already sent after the reminder date cancels it", () => {
    expect(replyTaskFor(q({
      nudgeDate: new Date(NOW - 5 * DAY).toISOString(),
      lastNudgeSentDate: new Date(NOW - 2 * DAY).toISOString(),
    }), agent, NOW)).toBe("none");
  });

  /* Log a query v1.3 — a nudge booked on a query whose agent states no reply time (the journey's Unknown) */
  it("a booked nudge fires on its day even when the agent states no window", () => {
    const base = { status: QueryStatus.QUERIED, dateSent: new Date(NOW - 50 * DAY).toISOString(), responseTimeWeeks: undefined, noResponseMeansNo: false, now: NOW };
    expect(replyTask({ ...base, writerNudgeDate: new Date(NOW - DAY).toISOString() })).toBe("nudge");
    expect(replyTask({ ...base, writerNudgeDate: new Date(NOW + DAY).toISOString() })).toBe("none");
    expect(replyTask(base)).toBe("none");
    expect(replyTask({ ...base, status: QueryStatus.NO_RESPONSE, writerNudgeDate: new Date(NOW - DAY).toISOString() })).toBe("none");
  });

  it("a closed query raises nothing, whatever the reminder says", () => {
    expect(replyTaskFor(q({
      status: QueryStatus.REJECTED, nudgeDate: new Date(NOW - DAY).toISOString(),
    }), agent, NOW)).toBe("none");
  });
});
