/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `.v8f`, screen 19) — THE PAGE FOOTER, in all three states: a hairline,
 * "© {year} QueryHawk" on the left; Help centre, Privacy, Terms on the right; 56px above the hairline. COPIED from the
 * reference: Comparable titles' footer is the shell's full AppFooter (brand, three link columns), not this one. The links
 * go where AppFooter's go, through the app's own navigate bridge.
 */
import React from "react";

export const V15Foot: React.FC<{ onNavigate: (tab: string, sub?: string) => void }> = ({ onNavigate }) => (
  <footer className="v15-f" data-vv15="foot">
    <span>© {new Date().getFullYear()} QueryHawk</span>
    <i aria-hidden="true" />
    <button type="button" onClick={() => onNavigate("help")}>Help centre</button>
    <button type="button" onClick={() => onNavigate("privacy")}>Privacy</button>
    <button type="button" onClick={() => onNavigate("terms")}>Terms</button>
  </footer>
);
