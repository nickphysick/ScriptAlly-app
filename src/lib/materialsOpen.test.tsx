/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 — Nick's correction 2: MATERIALS_ALL_OPEN. On, a computer's Materials pages are open to every
 * account and no Overview / Materials / Submission packages tab carries a Pro mark; the phone, the Scout and Versions
 * keep their gates. Off is exactly today's behaviour — materialsOpenOff.test.tsx proves it with the constant false.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { MATERIALS_ALL_OPEN, materialsLocked, materialsProMark, packageWriteOpen } from "./materialsOpen";
import { workspaceSections } from "./workspaceNav";

const FREE = { basis: "free", pro: false, prompts: true, trialEndsMs: null };
vi.mock("./db", () => ({ useScriptAllyDb: () => ({ entitlement: FREE }) }));
const { MaterialsLock } = await import("../components/letters/MaterialsLock");
const lockOf = (page: Parameters<typeof MaterialsLock>[0]["page"], desktop?: boolean) =>
  renderToStaticMarkup(<MemoryRouter><MaterialsLock page={page} desktop={desktop}><p>page</p></MaterialsLock></MemoryRouter>);

describe("MATERIALS_ALL_OPEN, on", () => {
  it("is on", () => expect(MATERIALS_ALL_OPEN).toBe(true));
  it("opens every Materials page on a computer, and only there; never the Scout", () => {
    for (const page of ["letters", "synopses", "comps", "packages", "overview", "library"] as const) {
      expect(materialsLocked(true, page, true), page).toBe(false);
      expect(materialsLocked(true, page, false), `${page} on the phone`).toBe(true);
      expect(materialsLocked(false, page, true), `${page}, already open`).toBe(false);
    }
    expect(materialsLocked(true, "scout", true)).toBe(true);
  });
  it("a Free writer's Materials pages on a computer draw no read-only line; the phone's and the Scout's are today's", () => {
    for (const page of ["letters", "synopses", "comps", "packages", "overview", "library"] as const) expect(lockOf(page, true), page).not.toContain("data-mlk");
    expect(lockOf("packages")).toContain('data-mlk="read-only"');
    expect(lockOf("scout", true)).toContain('data-mlk="lock"');
  });
  it("lets anyone save a package", () => {
    expect(packageWriteOpen(false)).toBe(true);
    expect(packageWriteOpen(true)).toBe(true);
  });
  it("marks no Overview, Materials or Submission packages tab Pro; the Scout keeps its mark", () => {
    expect(materialsProMark("materials")).toBeUndefined();
    const nav = workspaceSections({ todo: 0 });
    const mats = nav.find((s) => s.id === "materials")!.children!;
    expect(mats.map((c) => [c.id, c.pro ?? null])).toEqual([["m-overview", null], ["m-ms", null], ["m-lib", null], ["q-pkg", null]]);
    expect(nav.find((s) => s.id === "agents")!.children!.find((c) => c.id === "a-disc")!.pro).toBe("discover");
  });
});
