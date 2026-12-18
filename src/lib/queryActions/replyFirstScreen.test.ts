/**
 * Reply first screen v1 — the first screen's words beside an open, unsent request (BAKED 2 to 4), and the track's rule
 * (BAKED 1) as the journey's source states it. The rendered page is tests/e2e/replyFirstScreen.measure.ts.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("../firebase", () => ({ db: {}, auth: {} }));
import { readFileSync } from "node:fs";
import { QueryStatus } from "../../types";
import { askedAgo, headline, joinAnd, openKindWords } from "./respondStages";

const NOW = new Date(2026, 11, 18, 12).getTime();
const ago = (n: number) => NOW - n * 86_400_000;
const open = { status: QueryStatus.PARTIAL_REQUESTED };
const facts = (n: number, mats: string[] = ["30 pages", "Synopsis"]) => ({ mats, askedMs: ago(n), taskTitle: "Send Rhea your partial", nowMs: NOW });
const H = { kind: null, first: "Rhea", recorded: false, sitting: 0, picked: true, requests: null, activeLeft: null, offers: null, rrNext: null } as const;

describe("BAKED 2 · the headline", () => {
  it("names the agent while the request is open; line two never changes", () => {
    expect(headline({ ...H, again: "Rhea" })).toEqual(["Rhea’s been in touch again.", "Let’s record the details."]);
  });
  it("keeps “You’ve heard back.” with no first name saved, and in every other state", () => {
    expect(headline({ ...H, again: null })[0]).toBe("You’ve heard back.");
    expect(headline({ ...H })[0]).toBe("You’ve heard back.");
    expect(headline({ ...H, kind: "pr", again: "Rhea" })[0]).toBe("A partial request. Great work!");
  });
});

describe("BAKED 3 · how long it has waited", () => {
  it("n days, the count apart (it is drawn stronger)", () => expect(askedAgo(ago(20), NOW, "Rhea")).toEqual(["That was ", "20 days ago", ", and you haven’t sent it yet."]));
  it("yesterday", () => expect(askedAgo(ago(1), NOW, "Rhea")).toEqual(["That was yesterday, and you haven’t sent it yet.", null, ""]));
  it("today", () => expect(askedAgo(ago(0), NOW, "Rhea")).toEqual(["Rhea asked today, and you haven’t sent it yet.", null, ""]));
});

describe("BAKED 4 · what each reply does to this query", () => {
  it("the full replaces the open task, by its own title", () => expect(openKindWords("fr", open, "Rhea", facts(20)).s).toBe("Replaces “Send Rhea your partial” on your list"));
  it("a changed request says what is asked for now", () => {
    expect(openKindWords("pr", open, "Rhea", facts(20)).s).toBe("At the moment: 30 pages and Synopsis");
    expect(openKindWords("pr", open, "Rhea", facts(20, ["Covering letter", "Synopsis", "30 pages"])).s).toBe("At the moment: Covering letter, Synopsis and 30 pages");
    expect(openKindWords("pr", open, "Rhea", facts(20, [])).s).toBe("You say what Rhea is asking for now");
  });
  it("a chase counts the days, from two; today and yesterday keep the note line", () => {
    expect(openKindWords("ch", open, "Rhea", facts(20)).s).toBe("It’s been 20 days since Rhea asked");
    expect(openKindWords("ch", open, "Rhea", facts(1)).s).toBe("Sits on the card as a note");
    expect(openKindWords("ch", open, "Rhea", facts(0)).s).toBe("Sits on the card as a note");
  });
  it("a note and a pass are unchanged, and without the request in front of it every line is as Card replies v1 built it", () => {
    expect(openKindWords("nt", open, "Rhea", facts(20)).s).toBe("Sits on the card as a note");
    expect(openKindWords("no", open, "Rhea", facts(20)).s).toBe("Closes the query, once you’ve said how");
    expect(openKindWords("fr", open, "Rhea").s).toBe("Replaces the partial on your list");
    expect(openKindWords("pr", open, "Rhea").s).toBe("You say what Rhea is asking for now");
    expect(openKindWords("ch", open, "Rhea").s).toBe("Sits on the card as a note");
  });
  it("joins with commas and “and”", () => { expect(joinAnd(["a"])).toBe("a"); expect(joinAnd(["a", "b"])).toBe("a and b"); expect(joinAnd(["a", "b", "c"])).toBe("a, b and c"); });
});

describe("BAKED 1 · the track", () => {
  const src = readFileSync("src/components/queries/centre/QcRespondStages.tsx", "utf8");
  it("drops the Agent step only for the query a door named, and only on the desktop", () => {
    expect(src).toContain(`.filter((k) => !(fixed && !p.phone && s.qid === p.seedQueryId && k === "who"))`);
  });
  it("items 2 to 6 need the named query, the desktop and an open request", () => {
    expect(src).toMatch(/const ask = fixed && !p\.phone && s\.qid === p\.seedQueryId && !!openReq && !!openRequestKinds\(openReq\) \? p\.openAsk \?\? null : null;/);
  });
});
