/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The plain Materials page header (Query letters v7, 6 Dec; design-refs/query-letters-v7: the ref's `.mh` and `.mb`).
 * Nick's ruling: every Materials page except Overview drops the navy header for this one. Built once, used on Query
 * letters only for now; the other Materials pages follow in their own prompts.
 *
 * The title in the typewriter face at 56px on the page itself (no panel, no navy, no drawing), a line under it passed in
 * by the page, a solid navy primary action at the right aligned to the bottom of the text, an optional outline secondary
 * action to its left, and a 1px hairline under the lot.
 *
 * ⚠️ NOT THE SHARED NAVY HEADER. `shell/OpenHeader` and its sheets are untouched; pages that still use it keep it.
 */
import React from "react";
import "./materialsPageHeader.css";

export interface MaterialsHeaderAction {
  label: string;
  onClick: () => void;
  /** a data attribute value for probes (`data-mph`) */
  probe?: string;
}

export interface MaterialsPageHeaderProps {
  title: string;
  line?: string | null;
  primary?: MaterialsHeaderAction | null;
  secondary?: MaterialsHeaderAction | null;
  /** extra attributes for the header element (probes) */
  attrs?: Record<string, string>;
  titleRef?: React.Ref<HTMLHeadingElement>;
  /** Materials shelves v1: the actions as given, in place of `primary`/`secondary` (the Materials page's "+ Add material"
   *  and its menu, which sits under the button) */
  actions?: React.ReactNode;
}

export const MaterialsPageHeader: React.FC<MaterialsPageHeaderProps> = ({ title, line, primary, secondary, attrs, titleRef, actions }) => (
  <header className="mph" data-mph="header" {...attrs}>
    <div className="mph-t">
      <h1 ref={titleRef} className="mph-h" data-mph="title" tabIndex={-1}>{title}</h1>
      {line ? <p className="mph-l" data-mph="line">{line}</p> : null}
    </div>
    {actions ? <div className="mph-a">{actions}</div> : primary || secondary ? (
      <div className="mph-a">
        {secondary ? <button type="button" className="mph-b mph-b--o" data-mph={secondary.probe ?? "secondary"} onClick={secondary.onClick}>{secondary.label}</button> : null}
        {primary ? <button type="button" className="mph-b mph-b--p" data-mph={primary.probe ?? "primary"} onClick={primary.onClick}>{primary.label}</button> : null}
      </div>
    ) : null}
  </header>
);
