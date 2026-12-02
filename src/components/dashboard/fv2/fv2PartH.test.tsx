/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FV2-H — re-pointed by Dashboard first days v1, Phase 3: the finish line, its slot and "Close this list" are retired.
 * Once querying, set-up lives in With you until the fifth step is done (the "All set up" stamp) or it is hidden.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { Dash58 } from "../v58/Dash58";
import { ComponentType, QueryStatus, type Agent, type Manuscript, type ManuscriptVersion, type Query, type User } from "../../../types";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { winCopy, winKey } from "../../../lib/dashFirstVisit";

describe("FD1-3 · the finish line is retired; the stamp takes its place", () => {
  const dir = resolve(__dirname, "..");
  it("GsSheet, the one-row fold and the finish line are deleted, and the Dashboard imports none of them", () => {
    for (const f of ["fv2/GsSheet.tsx", "v3/Dash3GsRow.tsx", "fv2/FinishLine.tsx"]) expect(existsSync(resolve(dir, f)), f).toBe(false);
    const src = readFileSync(resolve(dir, "v58/Dash58.tsx"), "utf8");
    for (const n of ["GsSheet", "Dash3GsRow", "FinishLine", "gsSlot"]) expect(src, n).not.toMatch(new RegExp(`\\b${n}\\b`));
  });
  it("the fifth step's stamp: \"All set up\" and the day, remembered once per account", () => {
    expect(winCopy.setup("2026-12-09")).toEqual({ title: "All set up", sub: "9 Dec" });
    expect(winKey("setup", "ms-1")).toBe("setup");
    expect(winKey("setup", null)).toBe("setup");
  });
});

describe("FV2-H · on the page", () => {
  const comps = [{ title: "A" }, { title: "B" }, { title: "C" }];
  const ms = { id: "ms-1", title: "The Lantern Keepers", comps } as unknown as Manuscript;
  const agent = { id: "a1", name: "Tessa Rowe" } as unknown as Agent;
  const q = { id: "q1", status: QueryStatus.QUERIED, agentId: "a1", manuscriptId: "ms-1", dateSent: "2026-10-20T11:00:00.000Z" } as unknown as Query;
  const v = (id: string, t: ComponentType) => ({ id, manuscriptId: "ms-1", componentType: t } as unknown as ManuscriptVersion);
  const versions = [v("v1", ComponentType.QUERY_LETTER), v("v2", ComponentType.SYNOPSIS)];
  const page = (todoPrefs?: unknown, vs = versions) => renderToStaticMarkup(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Dash58 loading={false} queries={[q]} agents={[agent]} manuscripts={[ms]} versions={vs} tasks={[]} userTasks={[]} activities={[]} taskFlags={[]}
        currentUser={{ id: "u1", name: "Audit S1", todoPrefs, notifyPrefs: { nudges: true } } as unknown as User} activeManuscript={ms} onNavigate={() => {}} onPrefs={() => {}} now={new Date(2026, 9, 29, 12)} />
    </MemoryRouter>,
  );
  /* RE-POINTED (Dashboard first days v1, Phase 3): all done, set-up is gone from the Dashboard */
  it("all five done: set-up is gone from With you", () => {
    const html = page();
    expect(html).toContain('data-gs="none"');
    expect(html).not.toContain('data-fd1="su-foot"');
    expect(html).not.toContain('data-fd1="su-focus"');
  });
  /* RE-POINTED (Dashboard first days v1, Phase 3): one step left is With you's — the focus card when no real task leads,
     else a row under the real ones; either way the foot says 4 of 5 set up, with Hide */
  it("one undone: the step is in With you, the foot says 4 of 5 set up", () => {
    const html = page(undefined, [versions[0]]);
    expect(html).toContain('data-gs="with-you"');
    expect(html).toMatch(/data-fd1="su-(focus|row)"[^>]*data-key="materials"|data-key="materials"[^>]*data-fd1="su-(focus|row)"/);
    expect(html).toContain("Add your query letter and synopsis");
    expect(html).toContain(">4 of 5 set up<");
    expect(html).toContain('data-fd1="su-hide"');
    expect(html).not.toContain('data-d3="gs-row"');
    expect(html).not.toContain('data-fv2="gs"');
  });
  it("hidden: set-up goes and nothing takes its place", () => {
    const html = page({ dash: { gsHidden: { "ms-1": true } } }, [versions[0]]);
    expect(html).toContain('data-gs="none"');
    expect(html).not.toContain('data-fd1="su-focus"');
  });
});
