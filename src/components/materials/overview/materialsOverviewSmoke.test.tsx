/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Render smoke — the Materials overview (`/materials`). See `src/test/pageSmoke.tsx` for why these exist and why they
 * assert almost nothing: one chrome string per state, enough to prove the page is not an empty shell.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { renderPage, renderPageSeeded, renderPageSeededWith, setActiveManuscript } from "../../../test/pageSmoke";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { MaterialsOverviewPage, MO_HEADING } from "./MaterialsOverviewPage";

afterEach(() => setActiveManuscript(null));

describe("/materials (the overview) renders", () => {
  it("renders without throwing on an empty shelf, and draws its own heading", () => {
    const html = renderPage(<MaterialsOverviewPage />, "/materials");
    expect(html).toContain(MO_HEADING);
  });

  /* The populated state runs every derivation (versions, letters, packages, the latest query); none of them run on an
     empty shelf, so a throw there would otherwise reach the page unseen. */
  it("renders with a manuscript on file, and names it in the header", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    expect(html).toContain(MO_HEADING);
    expect(html).toContain("The Smoke Test");
  });

  /* Loading draws the skeleton in the page's own layout (no spinner), and no box is clickable yet. */
  it("draws the loading skeleton before the collections arrive", () => {
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { collectionsReady: false });
    expect(html).toContain('data-mov="skeleton"');
    expect(html).not.toContain('data-mov="s1"');
  });
});
