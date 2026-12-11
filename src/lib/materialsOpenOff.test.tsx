/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 — Nick's correction 2: with MATERIALS_ALL_OPEN set to false, exactly today's behaviour. The
 * constant is replaced here by a mock of lib/materialsOpen whose helpers are the real ones with `open` false.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

vi.mock("./materialsOpen", async (orig) => {
  const real = await orig<typeof import("./materialsOpen")>();
  return {
    ...real,
    MATERIALS_ALL_OPEN: false,
    materialsLocked: (t: boolean, p: Parameters<typeof real.materialsLocked>[1], d: boolean) => real.materialsLocked(t, p, d, false),
    materialsProMark: <T extends string>(pro: T) => real.materialsProMark(pro, false),
    packageWriteOpen: (u: boolean) => real.packageWriteOpen(u, false),
  };
});
const FREE = { basis: "free", pro: false, prompts: true, trialEndsMs: null };
const PRO = { basis: "pro", pro: true, prompts: false, trialEndsMs: null };
let ent: typeof FREE = FREE;
vi.mock("./db", () => ({ useScriptAllyDb: () => ({ entitlement: ent }) }));
const { MaterialsLock } = await import("../components/letters/MaterialsLock");
const { workspaceSections } = await import("./workspaceNav");
const { MATERIALS_ALL_OPEN, packageWriteOpen } = await import("./materialsOpen");
const lockOf = (page: Parameters<typeof MaterialsLock>[0]["page"], desktop?: boolean) =>
  renderToStaticMarkup(<MemoryRouter><MaterialsLock page={page} desktop={desktop}><p>page</p></MaterialsLock></MemoryRouter>);

describe("MATERIALS_ALL_OPEN, off: today's behaviour", () => {
  it("is off in this file", () => expect(MATERIALS_ALL_OPEN).toBe(false));
  it("a Free writer's Materials pages are read-only again, on a computer as on the phone; Pro is open", () => {
    ent = FREE;
    for (const page of ["letters", "synopses", "comps", "packages", "overview", "library"] as const) {
      for (const desktop of [true, false]) expect(lockOf(page, desktop), `${page} ${desktop}`).toContain('data-mlk="read-only"');
    }
    expect(lockOf("scout", true)).toContain('data-mlk="lock"');
    ent = PRO;
    for (const page of ["letters", "library", "packages", "overview"] as const) expect(lockOf(page, true)).not.toContain("data-mlk");
    ent = FREE;
  });
  it("a package is saved only when the resolver allows it", () => {
    expect(packageWriteOpen(false)).toBe(false);
    expect(packageWriteOpen(true)).toBe(true);
  });
  it("the Overview, Materials and Submission packages tabs carry today's Pro mark", () => {
    const mats = workspaceSections({ todo: 0 }).find((s) => s.id === "materials")!.children!;
    expect(mats.map((c) => [c.id, c.pro ?? null])).toEqual([["m-overview", "materials"], ["m-ms", null], ["m-lib", "materials"], ["q-pkg", "materials"]]);
  });
});
