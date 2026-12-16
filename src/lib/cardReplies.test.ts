/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card replies v1 (design-refs/card-replies-v1) — the journey's model: the replies offered while a request is open and
 * nothing has gone (BAKED 3), and a chase or a note saved as the agent-reply entry (BAKED 8).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { QueryStatus, type Query } from "../types";
import { KIND, likelyKindsFor, newStatus, openKindWords, openRequestKinds, planOfResponse, type RespAnswers } from "./queryActions/respondStages";
import { AGENT_REPLY_NESTED_TYPE, AGENT_REPLY_TYPE } from "./agentReply";

const S = QueryStatus;

describe("Card replies v1 — the first screen while a request is open (BAKED 3, 4)", () => {
  it("an open partial: full instead, changed, chased, a note, passed — in that order", () => {
    expect(openRequestKinds({ status: S.PARTIAL_REQUESTED })).toEqual(["fr", "pr", "ch", "nt", "no"]);
  });
  it("an open full: no full instead", () => {
    expect(openRequestKinds({ status: S.FULL_REQUESTED })).toEqual(["fr", "ch", "nt", "no"]);
  });
  it("waiting on the agent: no open list, so the journey's own tiles stay (BAKED 4)", () => {
    expect(openRequestKinds(null)).toBeNull();
    expect(likelyKindsFor(S.PARTIAL_SENT, null)).toEqual(["fr", "pr", "no", "rr"]);
  });
  it("the ref's words, the agent named", () => {
    const open = { status: S.PARTIAL_REQUESTED };
    expect(openKindWords("fr", open, "Daniel")).toEqual({ t: "Asked for the full manuscript instead", s: "Replaces the partial on your list" });
    expect(openKindWords("pr", open, "Daniel")).toEqual({ t: "Changed what they want", s: "You say what Daniel is asking for now" });
    expect(openKindWords("ch", open, "Daniel")).toEqual({ t: "Chased you for it", s: "Sits on the card as a note" });
    expect(openKindWords("nt", open, "Daniel")).toEqual({ t: "Sent a note or a question", s: "Sits on the card as a note" });
    /* an open full's own tile is the change */
    expect(openKindWords("fr", { status: S.FULL_REQUESTED }, "Daniel").t).toBe("Changed what they want");
  });
  it("a chase or a note moves no status", () => {
    expect(KIND.ch.to).toBeNull();
    expect(KIND.nt.to).toBeNull();
    expect(newStatus({ kind: "ch", sentQ: null, rrNext: null })).toBeNull();
    expect(newStatus({ kind: "nt", sentQ: null, rrNext: null })).toBeNull();
  });
});

const q = { id: "q1", agentId: "a1", manuscriptId: "m1", status: S.PARTIAL_REQUESTED } as unknown as Query;
const ctx = { uid: "u1", q, agent: { id: "a1", name: "Daniel O’Rourke", agency: "Inkwell" } as never, ms: null, existing: [], feed: [], nowMs: Date.UTC(2026, 11, 16, 12), quietWeeks: 6 };
const base: RespAnswers = {
  kind: "ch", when: new Date(2026, 11, 16).getTime(), ask: { sample: false, full: false, syn: false, other: false }, extras: [], otherTx: "",
  samp: { unit: "pages", amt: 50, from: 1, sect: false, fu: null }, sentQ: null, sentMs: 0, went: null, wsamp: null, synName: null, verId: null,
  sendBy: null, expectBy: null, nudgeOn: null, words: "Just checking you saw my note", rrNext: null, rrBy: null, ofBy: null, others: null,
};

describe("Card replies v1 — a chase or a note is the agent-reply entry (BAKED 8)", () => {
  it("one plan: the nested row and its feed twin under one id, no status, no query field", () => {
    const plans = planOfResponse(ctx, base, []);
    expect(plans).toHaveLength(1);
    const [p] = plans;
    expect(p.query).toEqual({});
    const nested = p.set.find((x) => x.path.startsWith("queries/q1/activity/"))!;
    const feed = p.set.find((x) => x.path.startsWith("activities/"))!;
    expect(nested.path.split("/").pop()).toBe(feed.path.split("/").pop());
    expect(nested.data.type).toBe(AGENT_REPLY_NESTED_TYPE);
    expect(nested.data.replyKind).toBe("chaser");
    expect(nested.data.replyNote).toBe("Just checking you saw my note");
    expect(nested.data).not.toHaveProperty("resultingStatus");
    expect(feed.data.activityType).toBe(AGENT_REPLY_TYPE);
    expect(feed.data).not.toHaveProperty("resultingStatus");
    expect(typeof feed.data.recordedAt).toBe("string");
  });
  it("a note is kind note; words are optional", () => {
    const [p] = planOfResponse(ctx, { ...base, kind: "nt", words: "  " }, []);
    const nested = p.set.find((x) => x.path.startsWith("queries/q1/activity/"))!;
    expect(nested.data.replyKind).toBe("note");
    expect(nested.data).not.toHaveProperty("replyNote");
  });
  it("the journey offers the open list on the desktop only (the phone is unchanged)", () => {
    const src = readFileSync(new URL("../components/queries/centre/QcRespondStages.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/const openList = p\.phone \? null : openRequestKinds\(openReq\);/);
  });
});

describe("Card replies v1 — the sample rule (BAKED 7)", () => {
  const pr: RespAnswers = { ...base, kind: "pr", words: "", ask: { sample: true, full: false, syn: true, other: false }, sentQ: "no", sendBy: null };
  it("a sample with no amount is never saved", () => {
    expect(() => planOfResponse(ctx, { ...pr, samp: { ...pr.samp, amt: 0 } }, [])).toThrow(/amount/);
  });
  it("with an amount, the saved step's material reads it", () => {
    const plans = planOfResponse(ctx, { ...pr, samp: { unit: "chapters", amt: 3, from: 1, sect: false, fu: null } }, []);
    const step = plans[0].set.find((x) => x.path.startsWith("queries/q1/activity/"))!;
    expect(step.data.materials).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "sample", unit: "chapters", n: 3 })]));
  });
  it("what went is held to the same rule", () => {
    const went = { ...pr, samp: { ...pr.samp, amt: 3 }, sentQ: "yes" as const, went: { main: true, syn: false, x: [] }, wsamp: { ...pr.samp, amt: 0 } };
    expect(() => planOfResponse(ctx, went, [])).toThrow(/amount/);
  });
  it("the desktop starts a sample with no amount, gates every step that takes one, and the phone keeps its own", () => {
    const src = readFileSync(new URL("../components/queries/centre/QcRespondStages.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/samp: \{ unit: "pages", amt: phone \? 50 : 0,/);
    expect(src).toMatch(/noAmountYet=\{!p\.phone\}/);
    expect(src).toMatch(/askBlock\(\) \? hint\(askBlock\(\)!\)/);
    expect(src).toMatch(/wentBlock \? hint\("Say how much of the sample went"\)/);
    expect(src).toMatch(/"Say what else they asked for"/);
    /* every fresh state is made for the journey it is in */
    expect(src.match(/fresh\(nowMs, [^)]*\)/g)!.every((c) => /p\.phone\)$/.test(c))).toBe(true);
  });
});

describe("Card replies v1 — a pass asks how (BAKED 9, 10)", () => {
  const no: RespAnswers = { ...base, kind: "no", words: "I admired the premise but the voice did not quite land for me." };
  const stepOf = (a: RespAnswers) => {
    const [p] = planOfResponse(ctx, a, []);
    return { step: p.set.find((x) => x.path.startsWith("queries/q1/activity/"))!.data, query: p.query };
  };
  it("not logged until it says how", () => {
    expect(() => planOfResponse(ctx, { ...no, how: null }, [])).toThrow(/says how/);
  });
  it("a reply with feedback: the kind, what it pointed to, the words and the next book are all stored", () => {
    const { step, query } = stepOf({ ...no, how: "detailed", points: ["The voice", "Pacing"], nextBook: true });
    expect(step.feedbackType).toBe("detailed");
    expect(step.passPoints).toEqual(["The voice", "Pacing"]);
    expect(step.openToMore).toBe(true);
    expect(step.replyNote).toBe(no.words);
    expect(query.rejectionFeedbackType).toBe("detailed");
    expect(query.rejectionFeedbackText).toBe(no.words);
  });
  it("a personal reply: the stored triad's `standard`, no points", () => {
    const { step, query } = stepOf({ ...no, how: "standard", points: ["The voice"], nextBook: true });
    expect(step.feedbackType).toBe("standard");
    expect(step.passPoints).toEqual([]);
    expect(step.openToMore).toBe(true);
    expect(query.rejectionFeedbackType).toBe("standard");
  });
  it("a form reply never carries the next book", () => {
    const { step } = stepOf({ ...no, how: "form", nextBook: true });
    expect(step.feedbackType).toBe("form");
    expect(step.passPoints).toEqual([]);
    expect(step).not.toHaveProperty("openToMore");
  });
  it("the phone's pass (no `how`) saves as it always did", () => {
    const { step } = stepOf({ ...no });
    expect(step.feedbackType).toBe("detailed");
    expect(step).not.toHaveProperty("passPoints");
  });
  it("the desktop's pass step is the only way to Record, and the phone keeps its words step", async () => {
    const { stagesOf } = await import("./queryActions/respondStages");
    expect(stagesOf("no")).toEqual(["who", "reply", "when", "how", "check"]);
    expect(stagesOf("no", true)).toEqual(["who", "reply", "when", "words", "check"]);
    const src = readFileSync(new URL("../components/queries/centre/QcRespondStages.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/passReady\(s\.how\) \? carry\("how-go"/);
  });
});

/* ── Phase 5 — the card shows it ─────────────────────────────────────────────────────────────────────────────────── */
import { passBubble } from "./queryActions/respondStages";
import { requestPicture } from "./requestPicture";
import { replacedFlag } from "./requestVoice";
import { footer1522, type FootCtx } from "./qcFoot1522";

describe("Card replies v1 — the pass bubble (BAKED 10, 11)", () => {
  it("feedback: its kind and the points above the words, the next-book line under them", () => {
    expect(passBubble({ feedbackType: "detailed", passPoints: ["The pacing", "The voice"], openToMore: true }))
      .toEqual({ lead: "A reply with feedback · The pacing, The voice", sub: "Would like to see your next book" });
  });
  it("a personal reply with no tick, and a form reply (which never carries the next-book line)", () => {
    expect(passBubble({ feedbackType: "standard", passPoints: [] })).toEqual({ lead: "A personal reply", sub: null });
    expect(passBubble({ feedbackType: "form", passPoints: [], openToMore: true })).toEqual({ lead: "A form reply", sub: null });
  });
  it("a pass stored before (no passPoints list) keeps its old line: nothing is back-filled", () => {
    expect(passBubble({ feedbackType: "detailed", openToMore: true })).toBeNull();
  });
  it("the card view reads it, and the card hands it to the bubble above the words", () => {
    const view = readFileSync(new URL("../components/queries/centre/qcCardView.ts", import.meta.url), "utf8");
    expect(view).toMatch(/passBubble\(e\)/);
    const card = readFileSync(new URL("../components/queries/centre/QcCard152.tsx", import.meta.url), "utf8");
    expect(card).toMatch(/noteSub=\{it\.t === "msg" && it\.lead \? it\.lead : null\}/);
  });
});

describe("Card replies v1 — a partial the full replaced (BAKED 5, rule 3)", () => {
  let n = 0;
  const step = (status: QueryStatus, iso: string) => ({ id: `r${++n}`, type: status, resultingStatus: status, createdAt: iso });
  it("the partial is kept and flagged; the full is the open request", () => {
    const p = requestPicture([step(S.QUERIED, "2026-06-25T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z"), step(S.FULL_REQUESTED, "2026-07-10T12:00:00Z")]);
    const [partial, full] = p.requests;
    expect(partial.open).toBe(false);
    expect(partial.replacedById).toBe(full.ids[0]);
    expect(replacedFlag(partial)).toBe("Replaced by a later request");
    expect(p.open).toBe(full);
    expect(replacedFlag(full)).toBeNull();
  });
  it("a partial that was sent is never 'replaced'", () => {
    const p = requestPicture([step(S.QUERIED, "2026-06-25T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z"), step(S.PARTIAL_SENT, "2026-07-01T12:00:00Z"), step(S.FULL_REQUESTED, "2026-07-10T12:00:00Z")]);
    expect(replacedFlag(p.requests[0])).toBeNull();
  });
});

describe("Card replies v1 — the footer after a chase (BAKED 8)", () => {
  const NOW = new Date(2026, 9, 8, 12).getTime();
  const base: FootCtx = { state: "materials", status: S.PARTIAL_REQUESTED, first: "Daniel", fullName: "Daniel Ross", nowMs: NOW, phase: null, dueMs: null, replyMs: null,
    nudgeMs: null, quietWeeks: 4, closeLeads: false, toTell: 0, request: null, closedMs: null, closedHow: null };
  it("no send-by date: the chase replaces 'No date set'", () => {
    expect(footer1522(base).sub).toBe("No date set");
    expect(footer1522({ ...base, chasedMs: new Date(2026, 9, 6, 12).getTime() }).sub).toMatch(/^Daniel chased on /);
  });
  it("a send-by date still wins", () => {
    expect(footer1522({ ...base, dueMs: NOW + 3 * 86_400_000, chasedMs: NOW }).sub).not.toMatch(/chased/);
  });
  it("no first name saved: 'The agent chased on'", () => {
    expect(footer1522({ ...base, first: "the agent", chasedMs: NOW }).sub).toMatch(/^The agent chased on /);
  });
});
