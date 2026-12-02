/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3 · Phase 3 — a journey over an existing query previews the slide-out card: "as it will be" on
 * the review (the desk's "future" mode, the save's new step), the live card on the done screen ("logged").
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
import { readFileSync } from "node:fs";
import { journeyCardOf } from "./JourneyQueryCard";
import { QueryStatus, type Query } from "../../../types";
import type { QcRow } from "../../../lib/qcSummary";

const live = { id: "q1", agentId: "a", manuscriptId: "m", status: QueryStatus.PARTIAL_REQUESTED, dateSent: "2026-10-01" } as unknown as Query;
const rowOf = (q: Query, stageStartMs: number | null = null) => ({ id: q.id, query: q, status: q.status, stageStartMs } as unknown as QcRow);

describe("journeyCardOf", () => {
  it("done: the live card, logged, no draft", () => {
    expect(journeyCardOf(live, rowOf(live), true)).toEqual({ q: live, mode: "logged", draft: null });
  });
  it("review with a new stage: the live query, future, the new step at noon on its day, the planned fields laid on", () => {
    const after = { ...live, status: QueryStatus.PARTIAL_SENT, writerExpectedDate: "2026-12-30" } as Query;
    const at = new Date(2026, 11, 2, 9).getTime();
    const c = journeyCardOf(live, rowOf(after, at), false);
    expect(c.mode).toBe("future");
    expect(c.q).toBe(live);
    expect(c.draft?.status).toBe(QueryStatus.PARTIAL_SENT);
    expect(c.draft?.ghost).toMatchObject({ id: "__ghost", type: QueryStatus.PARTIAL_SENT, resultingStatus: QueryStatus.PARTIAL_SENT });
    expect(new Date(String(c.draft?.ghost?.createdAt)).getHours()).toBe(12);
    expect(c.draft?.future).toMatchObject({ writerExpectedDate: "2026-12-30" });
  });
  it("review with no change of stage: the planned query, plain", () => {
    const after = { ...live, nudgeDate: "2027-01-05" } as Query;
    expect(journeyCardOf(live, rowOf(after), false)).toEqual({ q: after, mode: "plain", draft: null });
  });
});

describe("every desktop journey's preview is the slide-out card (source)", () => {
  const src = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
  for (const [view, host] of [["QcLogStages.tsx", "LogStagesHost.tsx"], ["QcRespondStages.tsx", "RespondStagesHost.tsx"], ["QcCardJourney.tsx", "CardJourneyHost.tsx"]]) {
    it(`${view}: PreviewTilt over the host's renderCard; no QcCard154; the done screen is the fit's space`, () => {
      const s = src(view);
      expect(s).not.toMatch(/QcCard154/);
      expect(s).toMatch(/<PreviewTilt fit=/);
      expect(s).toMatch(/p\.renderCard \? p\.renderCard\(/);
      expect(s).toMatch(/className="laq-yay" data-[a-z]+="(?:yay|done)" data-pvt-space=""/);
      expect(src(host)).toMatch(/<JourneyQueryCard /);
    });
  }
});
