/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2 — the row tooltip's placement and hiding. `placeTip` keeps it wholly inside the window; the component
 * opens it on focus as well as hover, and hides it on blur, Escape (the app's one Escape handler) and scroll.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { placeTip, TIP_EDGE } from "./ComingUp";

const src = readFileSync(new URL("./ComingUp.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("./comingUp.css", import.meta.url), "utf8");

describe("Expected back v2 — the tooltip stays in the window", () => {
  it("right of and below the pointer where it fits", () => {
    expect(placeTip(100, 100, 270, 120, 1280, 800)).toEqual({ left: 114, top: 118 });
  });
  it("flips left at the right edge and above at the bottom edge, never past either", () => {
    const p = placeTip(1250, 760, 270, 120, 1280, 800);
    expect(p.left + 270).toBeLessThanOrEqual(1280 - TIP_EDGE);
    expect(p.top + 120).toBeLessThanOrEqual(800 - TIP_EDGE);
    expect(p).toEqual({ left: 1250 - 14 - 270, top: 760 - 12 - 120 });
  });
  it("never closer than the edge margin, even in a window smaller than it", () => {
    const p = placeTip(5, 5, 270, 120, 200, 100);
    expect(p.left).toBeGreaterThanOrEqual(TIP_EDGE);
    expect(p.top).toBeGreaterThanOrEqual(TIP_EDGE);
  });
});

describe("Expected back v2 — opens on focus, hides on blur, Escape and scroll", () => {
  it("the row opens it on focus and closes it on blur", () => {
    expect(src).toMatch(/onFocus=\{onFocusRow\} onBlur=\{\(\) => setTip\(null\)\}/);
  });
  it("Escape goes through the one Escape handler, as a page's own pop-up", () => {
    expect(src).toContain("useEscapeLayer(!!tip, () => setTip(null), ESC_LEVEL.page);");
  });
  it("any scroll hides it (capture, so a scrolling panel counts too)", () => {
    expect(src).toMatch(/addEventListener\("scroll", hide, \{ capture: true, passive: true \}\)/);
  });
  it("fixed to the page, portalled to body; its fade is 150ms, once, and off under reduced motion", () => {
    expect(src).toContain("</div>, document.body);");
    expect(css).toMatch(/\.cu-tip \{ position: fixed;[^}]*animation: cu-tip-in 150ms ease-out both; \}/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce) { .cu-tip { animation: none; } }");
    expect(css).not.toMatch(/cu-tip-in[^;]*infinite/);
  });
});
