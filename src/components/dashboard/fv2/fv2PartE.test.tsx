/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FV2-E — re-pointed by Dashboard first days v1 (Phase 1): THE EXAMPLE DASHBOARD IS RETIRED. Every card is in its real
 * place before the first query and says in words what it will hold, so there is no busy-dashboard link and no overlay.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("FD1 · no example dashboard", () => {
  it("its overlay and its sample data are gone, and the page opens neither", () => {
    expect(existsSync(resolve(__dirname, "ExampleDashboard.tsx"))).toBe(false);
    expect(existsSync(resolve(__dirname, "../../../lib/dashExample.ts"))).toBe(false);
    const dash = readFileSync(resolve(__dirname, "../v58/Dash58.tsx"), "utf8");
    expect(dash).not.toMatch(/ExampleDashboard|openExample|exampleOpen|example_opened/);
    expect(readFileSync(resolve(__dirname, "EmptyFeed.tsx"), "utf8")).not.toContain("See what a busy dashboard looks like");
  });
});
