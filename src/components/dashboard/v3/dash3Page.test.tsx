/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DB3 (page) — Dashboard v3, Phase 5: where Getting started sits, by stage, on the real page.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { Dash58 } from "../v58/Dash58";
import { QueryStatus, type Agent, type Manuscript, type Query, type User } from "../../../types";

const MS = { id: "ms-1", title: "Murphy's Day Out" } as unknown as Manuscript;
const A = [{ id: "a1", name: "Daniel O'Rourke", agency: "O'Rourke Literary" } as unknown as Agent];
const Q = [{ id: "q1", status: QueryStatus.QUERIED, agentId: "a1", manuscriptId: "ms-1", dateSent: "2026-10-20T11:00:00.000Z" } as unknown as Query];
const page = (queries: Query[]) => renderToStaticMarkup(
  <MemoryRouter initialEntries={["/dashboard"]}>
    <Dash58 loading={false} queries={queries} agents={A} manuscripts={[MS]} tasks={[]} userTasks={[]} activities={[]} taskFlags={[]}
      currentUser={{ id: "u1", name: "Bethany Carter", notifyPrefs: { nudges: true } } as unknown as User} activeManuscript={MS} onNavigate={() => {}} now={new Date(2026, 10, 18, 12)} />
  </MemoryRouter>,
);
const at = (h: string, s: string) => h.indexOf(s);

describe("DB3-5 · Getting started by stage", () => {
  /* RE-POINTED (Dashboard first days v1): before the first query Getting started is the start card, ahead of every column */
  it("no queries: the start card leads the grid, above Agents on file; no Getting started sheet", () => {
    const h = page([]);
    expect(h).toContain('data-gs="start"');
    expect(at(h, 'data-fd1="start"')).toBeGreaterThan(-1);
    expect(at(h, 'data-fd1="start"')).toBeLessThan(at(h, 'data-d60="agents-hoop"'));
    expect(h).not.toContain('data-fv2="gs"');
    for (const s of ['data-fv2="empty-feed"', 'data-d2-card="coming-up"']) expect(h, s).toContain(s);
  });
  /* RE-POINTED (Dashboard first days v1, Phase 3): once querying, the steps left are With you's, above Agents on file */
  it("queries logged, steps left: set-up inside With you, above Agents on file; no sheet, no fold", () => {
    const h = page(Q);
    expect(h).toContain('data-gs="with-you"');
    expect(at(h, 'data-d2-card="next"')).toBeLessThan(at(h, 'data-fd1="su-foot"'));
    expect(at(h, 'data-fd1="su-foot"')).toBeLessThan(at(h, 'data-d60="agents-hoop"'));
    expect(h).not.toContain('data-fv2="gs"');
    expect(h).not.toContain('data-d3="gs-row"');
  });
});
