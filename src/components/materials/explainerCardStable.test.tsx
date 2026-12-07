/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 — Phase 1. THE EXPLAINER CARD IS UNCHANGED EVERYWHERE BUT PACKAGES.
 * v65 gave ExplainerCard two optional additions (no close cross when `onClose` is absent; a slot for the page's own
 * buttons). With the props Query letters, Versions and Comparable titles pass, the markup must be byte-for-byte what it
 * was before them: the snapshot below was written from the card at 2e8fde30b, before the edit, and is committed with it.
 */
import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ExplainerCard } from "./ExplainerCard";

const noop = () => {};

describe("v65 · ExplainerCard on the other Materials pages renders exactly as before", () => {
  it("Query letters (mirrored art, no How it works, closable)", () => {
    expect(renderToStaticMarkup(<ExplainerCard label="Why keep more than one letter" heading="H" line="L"
      art={{ src: "/images/packages/packages-hero-boxes.png?v=aee79d51", mirrored: true }} onClose={noop} />)).toMatchSnapshot();
  });
  it("Versions (art, How it works, closable)", () => {
    expect(renderToStaticMarkup(<ExplainerCard label="What versions are for" heading="H" line="L"
      art={{ src: "/images/versions/versions-scrolls-hawk.webp" }} onHow={noop} onClose={noop} />)).toMatchSnapshot();
  });
  it("Comparable titles (art, How it works, closable)", () => {
    expect(renderToStaticMarkup(<ExplainerCard label="What comparable titles are for" heading="H" line="L"
      art={{ src: "/images/comps/comparable-titles-explainer.webp?v=33f892e8" }} onHow={noop} onClose={noop} />)).toMatchSnapshot();
  });
  it("no art at all", () => {
    expect(renderToStaticMarkup(<ExplainerCard label="x" heading="H" line="L" onClose={noop} />)).toMatchSnapshot();
  });
});
