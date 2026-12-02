/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2.1 — ONE NUDGE-OR-CLOSE RULE. A query 14 days past its reply date is asked to be CLOSED when the
 * policy says silence is a pass — the query's own answer (`nrmnOverride`) first, then the agent's `noResponseMeansNo` —
 * at QUERY STAGE (To-do nudge or close v1, Nick, 2 Dec — v2.1 had said every waiting stage); otherwise it is NUDGED. Once the
 * agent has asked for pages (partial, full, revision sent) an overdue reply is a nudge whatever the policy: p-nrmn and f-nrmn.
 * Every surface reads the one rule (`nrmnFor` + `policyCloses`, lib/taskPrecedence), so they all agree:
 *   · the task engine (`replyTaskFor` → the To-do task, With you's task; db.tsx calls the same `nrmnFor`)
 *   · the Query Centre's stamped row (`stampRows` → `closeLeads`): its Next box (`nextCell172`), its row button (`rowAct`)
 *   · the query card's footer and the phone's query sheet (`footer1522`, from the same stamped row)
 * Red on the build before v2.1: Partial / Full sent said Nudge in the Query Centre (the policy counted at Queried only),
 * and the task adapter ignored the query's own override.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus, type Agent, type Query } from "../types";
import { buildQcRows, type QcRow } from "./qcSummary";
import { stampRows, type Stamped } from "./queryState";
import { replyTaskFor } from "./taskPrecedence";
import { nextCell172 } from "./nextCell172";
import { rowAct } from "./qc1512";
import { footer1522 } from "./qcFoot1522";

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 29, 15).getTime();
const iso = (d: number) => { const t = new Date(NOW); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };

type Case = { id: string; status: QueryStatus; agent?: boolean; override?: boolean; want: "close" | "nudge" };
const CASES: Case[] = [
  { id: "q-nrmn", status: QueryStatus.QUERIED, agent: true, want: "close" },
  /* To-do nudge or close v1 — the other way: pages they asked for + no reply means no → a nudge (v2.1 said close) */
  { id: "p-nrmn", status: QueryStatus.PARTIAL_SENT, agent: true, want: "nudge" },
  { id: "f-nrmn", status: QueryStatus.FULL_SENT, agent: true, want: "nudge" },
  { id: "q-over-no", status: QueryStatus.QUERIED, agent: false, override: true, want: "close" },
  { id: "q-over-all", status: QueryStatus.QUERIED, agent: true, override: false, want: "nudge" },
  { id: "q-all", status: QueryStatus.QUERIED, agent: false, want: "nudge" },
  { id: "q-unset", status: QueryStatus.QUERIED, want: "nudge" },
  { id: "p-all", status: QueryStatus.PARTIAL_SENT, agent: false, want: "nudge" },
];
const agents: Agent[] = CASES.map((c) => ({
  id: `${c.id}-ag`, name: `Agent ${c.id}`, agency: "Hale & Finch", responseTimeWeeks: 6, submissionStatus: "Open", genres: [], mswlNotes: "",
  materialsWanted: ["Query Letter"], dateAdded: iso(-200), ...(c.agent != null ? { noResponseMeansNo: c.agent } : {}),
}) as unknown as Agent);
const queries: Query[] = CASES.map((c) => {
  /* the writer's own reply-by date, 14 days ago (the cards' date: due 14 days after it, whoever set it) */
  const q: Record<string, unknown> = { id: c.id, agentId: `${c.id}-ag`, manuscriptId: "ms", status: c.status, sendMethod: "Email",
    dateSent: iso(-45), writerExpectedDate: iso(-14), writerExpectedSetAt: iso(-30), lastStatusChange: iso(-35) };
  if (c.status === QueryStatus.PARTIAL_SENT) { q.partialRequestedDate = iso(-40); q.partialSentDate = iso(-35); }
  if (c.status === QueryStatus.FULL_SENT) { q.fullRequestedDate = iso(-40); q.fullSentDate = iso(-35); }
  if (c.override != null) q.nrmnOverride = c.override;
  return q as unknown as Query;
});
const rows = stampRows(buildQcRows(queries, agents, [], NOW), agents, { quietWeeks: 4, nowMs: NOW }) as (QcRow & Stamped)[];
const row = (id: string) => rows.find((r) => r.id === id)!;
const askOf = (s: string | undefined | null): "close" | "nudge" | string =>
  s === "close" || s === "Close it" || s === "Consider closing" ? "close" : s === "nudge" || s === "Nudge" ? "nudge" : String(s);

/** what each surface asks for, for one query */
function surfaces(c: Case) {
  const q = queries.find((x) => x.id === c.id)!, a = agents.find((x) => x.id === q.agentId)!, r = row(c.id);
  const task = replyTaskFor(q, a, NOW, undefined, { expectedMs: r.expectedMs });
  const foot = footer1522({ state: r.qs!, status: r.status, first: "Agent", fullName: a.name, nowMs: NOW, phase: null, dueMs: null, replyMs: r.expectedMs,
    nudgeMs: null, quietWeeks: 4, closeLeads: !!r.closeLeads, toTell: 0, askedFor: null, closedMs: null, closedHow: null });
  return {
    "task (With you, To-do)": askOf(task),
    "Query Centre Next box": askOf(nextCell172(r, NOW).mode),
    "Query Centre row button": askOf(rowAct(r, NOW)?.label),
    "card footer and phone sheet": askOf(foot.button?.act),
  };
}

describe("v2.1 — one nudge-or-close rule, every surface agrees", () => {
  for (const c of CASES) {
    it(`${c.id} (${c.status}${c.agent != null ? `, agent ${c.agent ? "no reply means no" : "replies"}` : ", agent unset"}${c.override != null ? `, override ${c.override}` : ""}) → ${c.want}`, () => {
      const s = surfaces(c);
      expect(s).toEqual(Object.fromEntries(Object.keys(s).map((k) => [k, c.want])));
    });
  }
  it("the separate copies are gone: every reader goes through nrmnFor / policyCloses", () => {
    const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
    expect(src("./db.tsx")).toMatch(/noResponseMeansNo: nrmnFor\(q, agent\)/);
    expect(src("./queryState.ts")).not.toMatch(/r\.nrmn && r\.status === QueryStatus\.QUERIED/);
    expect(src("./queryState.ts")).toMatch(/policyCloses\(r\.status, r\.nrmn\)/);
    expect(src("./taskPrecedence.ts")).toMatch(/noResponseMeansNo: nrmnFor\(query, agent\)/);
    for (const p of ["../components/queries/centre/qcCardView.ts", "./cardOffers.ts", "../components/queryActions/journeys/common.ts", "./packageAnalytics.ts"]) {
      expect(src(p), p).not.toMatch(/typeof \(?q\??\.nrmnOverride|!!agent\?\.noResponseMeansNo/);
    }
  });
});
