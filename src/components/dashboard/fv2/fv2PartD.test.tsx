/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FV2-D — re-pointed by Dashboard first days v1 (Phase 1): THE FIRST-VISIT TOUR IS RETIRED AND CANNOT START. One start
 * card leaves nothing to point at. The stored `todoPrefs.dash.tour` stays readable so old accounts don't break; nothing
 * writes it, the "?" menu has no "Show me round again", and the dashboard mounts no tour.
 */
import { describe, it, expect } from "vitest";
import React from "react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { HelpMenu } from "../../shell/HelpMenu";
import { dashPrefsOf } from "../../../lib/dashFirstVisit";
import type { User } from "../../../types";

const read = (p: string) => readFileSync(resolve(__dirname, p), "utf8");

describe("FD1 · the tour cannot start", () => {
  it("the stored flag is still read (old accounts), and nothing writes it", () => {
    expect(dashPrefsOf({ todoPrefs: { dash: { tour: "done" } } } as unknown as User).tour).toBe(true);
    expect(dashPrefsOf({ todoPrefs: {} } as unknown as User).tour).toBe(false);
    for (const f of ["../v58/Dash58.tsx", "../../shell/WorkspaceShell.tsx", "../../shell/HelpMenu.tsx"]) {
      expect(read(f)).not.toMatch(/todoPrefs\.dash\.tour|TOUR_DONE_PATH/);
    }
  });
  it("the dashboard mounts no tour, and its modules are gone", () => {
    const dash = read("../v58/Dash58.tsx");
    expect(dash).not.toMatch(/FirstVisitTour|dashTour|setTour\(|TOUR_STOPS|registerTourReplay/);
    expect(existsSync(resolve(__dirname, "FirstVisitTour.tsx"))).toBe(false);
    expect(existsSync(resolve(__dirname, "../../../lib/dashTour.ts"))).toBe(false);
  });
  it("the ? menu has no Show me round again", () => {
    const html = renderToStaticMarkup(
      <HelpMenu pageName="Dashboard" legacyGuide={false} onLegacyGuide={() => {}} onClose={() => {}} onGo={() => {}} menuRef={{ current: null }} style={{}} />,
    );
    expect(html).not.toContain(`data-hm="tour"`);
    expect(html).not.toContain("Show me round again");
  });
});
