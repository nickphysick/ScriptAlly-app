/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * THE SLIM FOOTER (Materials margins and footer v1, 12 Dec; moved here from versions/v15/V15Foot.tsx, unchanged in
 * look): a hairline, "© {year} QueryHawk" on the left, Help centre · Privacy · Terms on the right, 56px above the
 * hairline. Versions v15 drew it first (design-refs/versions-v15 `.v8f`); Comparable titles took it at v78.1. Since this
 * brief it is the footer of every Materials page: the Overview, the Materials page, Manuscript (both tabs), Versions and
 * Comparable titles. The links go where AppFooter's go, through the app's own navigate bridge. AppFooter (the full one,
 * brand and three link columns) is unchanged and stays on the pages outside Materials.
 *
 * ⚠️ `data-vv15="foot"` is kept as a probe beside `data-probe="slim-footer"`: the Versions and Comparable titles
 *    measurements find it by that name.
 */
import React from "react";
import "./slimFooter.css";

export const SlimFooter: React.FC<{ onNavigate: (tab: string, sub?: string) => void }> = ({ onNavigate }) => (
  <footer className="sft" data-probe="slim-footer" data-vv15="foot">
    <span>© {new Date().getFullYear()} QueryHawk</span>
    <i aria-hidden="true" />
    <button type="button" onClick={() => onNavigate("help")}>Help centre</button>
    <button type="button" onClick={() => onNavigate("privacy")}>Privacy</button>
    <button type="button" onClick={() => onNavigate("terms")}>Terms</button>
  </footer>
);
