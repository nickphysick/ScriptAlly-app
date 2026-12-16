/**
 * Asked again v1 — the Record a response journey (QcRespondStages, the desktop's live-query response) words its request
 * tiles through the voice: after a send the partial tile is "Asked for more" (rule A); with a request open, that
 * request's tile is "Change what {A} asked for", offered first, under "{A}'s request from {date} is still open" (rule C).
 * The save is unchanged: `planRecord` records both (lib/requestPicture `planRequestWrite`).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { QueryStatus } from "../types";
import { likelyKindsFor, replyKindWords, KIND } from "./queryActions/respondStages";

const S = QueryStatus;
describe("Asked again v1 — Record a response's request tiles", () => {
  it("nothing sent, nothing open: the tiles keep their own words", () => {
    expect(replyKindWords("pr", S.QUERIED, null, "Greg")).toEqual({ t: KIND.pr.t, s: KIND.pr.s });
    expect(replyKindWords("fr", S.QUERIED, null, "Greg")).toEqual({ t: KIND.fr.t, s: KIND.fr.s });
  });
  it("after a send, nothing open: the partial tile is a request for more; the full keeps its words", () => {
    for (const st of [S.PARTIAL_SENT, S.FULL_SENT, S.RESUBMITTED]) {
      expect(replyKindWords("pr", st, null, "Greg").t).toBe("Asked for more");
      expect(replyKindWords("pr", st, null, "Greg").s).toBe("More pages, or something Greg hasn’t seen yet");
      expect(replyKindWords("fr", st, null, "Greg").t).toBe(KIND.fr.t);
    }
  });
  it("a request open: its own tile changes it, and is offered first; the other request tile keeps its words", () => {
    const open = { status: S.PARTIAL_REQUESTED };
    expect(replyKindWords("pr", S.PARTIAL_REQUESTED, open, "Cora")).toEqual({ t: "Change what Cora asked for", s: "The open request changes and keeps its first date" });
    expect(replyKindWords("fr", S.PARTIAL_REQUESTED, open, "Cora").t).toBe(KIND.fr.t);
    expect(likelyKindsFor(S.PARTIAL_REQUESTED, open)).toEqual(["pr", "no"]);
    expect(likelyKindsFor(S.FULL_REQUESTED, { status: S.FULL_REQUESTED })).toEqual(["fr", "no"]);
    expect(likelyKindsFor(S.QUERIED, null)).toEqual(["pr", "fr", "no"]);
  });
  it("the journey reads them, shows the still-open line, and names the stage through stageName", () => {
    const src = readFileSync(new URL("../components/queries/centre/QcRespondStages.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/const openReq = q \? openRequestOf\(\{ id: q\.id \}\) : null;/);
    expect(src).toMatch(/<b>\{kw\(k\)\.t\}<\/b><span>\{kw\(k\)\.s\}<\/span>/);
    /* Card replies v1 — on the desktop an open request's first screen is its own list (BAKED 3); the phone, and a query
       with nothing open, keep these tiles */
    expect(src).toMatch(/const openList = p\.phone \? null : openRequestKinds\(openReq\);/);
    expect(src).toMatch(/const likely = openList \?\? likelyKindsFor\(q\.status, openReq\);/);
    expect(src).toMatch(/data-rar="still-open">\{stillOpenTitle\(\{ askedMs: openReq\.askedMs \}, first\)\}/);
    expect(src).not.toMatch(/\{KIND\[k\]\.t\}/);
    expect(src).not.toMatch(/STAGE_NAME\[/);
  });
});
