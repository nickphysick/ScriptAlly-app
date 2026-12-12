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
  /** Tasks overview v1: drawn but not pressable (the To-do list's Quick fill with nothing to fill) */
  disabled?: boolean;
}

export interface MaterialsPageHeaderProps {
  title: string;
  line?: string | null;
  /** Tasks overview v1: the line as markup (a book's name in the typewriter face), in place of `line` */
  lineNode?: React.ReactNode;
  /** Tasks overview v1: a class beside `mph`, for a page that places the header its own way */
  className?: string;
  primary?: MaterialsHeaderAction | null;
  secondary?: MaterialsHeaderAction | null;
  /** extra attributes for the header element (probes) */
  attrs?: Record<string, string>;
  titleRef?: React.Ref<HTMLHeadingElement>;
  /** Materials shelves v1: the actions as given, in place of `primary`/`secondary` (the Materials page's "+ Add material"
   *  and its menu, which sits under the button) */
  actions?: React.ReactNode;
  /** Corkboard v17: something drawn between the text and the actions (the Corkboard's "Pick a colour" and its papers) */
  aside?: React.ReactNode;
}

export const MaterialsPageHeader: React.FC<MaterialsPageHeaderProps> = ({ title, line, lineNode, className, primary, secondary, attrs, titleRef, actions, aside }) => (
  <header className={className ? `mph ${className}` : "mph"} data-mph="header" {...attrs}>
    <div className="mph-t">
      <h1 ref={titleRef} className="mph-h" data-mph="title" tabIndex={-1}>{title}</h1>
      {lineNode ? <p className="mph-l" data-mph="line">{lineNode}</p> : line ? <p className="mph-l" data-mph="line">{line}</p> : null}
    </div>
    {aside ? <div className="mph-x" data-mph="aside">{aside}</div> : null}
    {actions ? <div className="mph-a">{actions}</div> : primary || secondary ? (
      <div className="mph-a">
        {secondary ? <button type="button" className="mph-b mph-b--o" data-mph={secondary.probe ?? "secondary"} disabled={secondary.disabled} onClick={secondary.onClick}>{secondary.label}</button> : null}
        {primary ? <button type="button" className="mph-b mph-b--p" data-mph={primary.probe ?? "primary"} disabled={primary.disabled} onClick={primary.onClick}>{primary.label}</button> : null}
      </div>
    ) : null}
  </header>
);
