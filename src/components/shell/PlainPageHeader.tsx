/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials fixes v2 (12 Dec; design-refs/materials-four-tabs-v5) — THE PLAIN PAGE HEADER shared by Materials
 * (/materials/library) and Manuscript (/manuscripts, /manuscripts/versions): the title, a one-line subheader under it,
 * and one compact primary button on the right, centred against both.
 *
 * ⚠️ ITS VALUES ARE SUBMISSION PACKAGES' HEADER, COPIED (packages/v68/Pk68Head `.pk68-top`, pk68.css): the h1 in the
 *    typewriter face at 30px/1.15, the 15px serif line on one line, the 38px navy button (`.pk68-btn.is-p.is-lg`), 58px
 *    above. Pk68Head itself is not shared: it also draws "My packages" and the Live/Retired tabs, and Submission
 *    packages is not touched by this pass. A measurement holds the three headers to each other
 *    (tests/e2e/materialsFixesV2.measure.ts H1).
 * ⚠️ `lib/brand.tsx` forces a family on headings and bare spans: every face here is `!important` on two classes.
 * ⚠️ NO HAIRLINE: the page under it draws its own first edge (Materials' first shelf, Manuscript's tab bar).
 */
import React from "react";
import "./plainPageHeader.css";

export interface PlainHeaderButton {
  label: string;
  onClick: () => void;
  /** extra attributes for the button (probes; `aria-haspopup` for a menu) */
  attrs?: Record<string, string | boolean | undefined>;
  buttonRef?: React.Ref<HTMLButtonElement>;
}

export const PlainPageHeader: React.FC<{
  title: string;
  line?: React.ReactNode;
  button?: PlainHeaderButton | null;
  /** drawn under the button, in its box (Materials' "+ Add material" menu) */
  under?: React.ReactNode;
  /** extra attributes for the header (probes) */
  attrs?: Record<string, string>;
  titleRef?: React.Ref<HTMLHeadingElement>;
}> = ({ title, line, button, under, attrs, titleRef }) => (
  <header className="pph" data-pph="header" {...attrs}>
    <h1 ref={titleRef} className="pph-h pph-h" data-pph="title" tabIndex={-1}>{title}</h1>
    {line ? <p className="pph-l pph-l" data-pph="line">{line}</p> : null}
    {button ? (
      <div className="pph-a" data-pph="actions">
        <button ref={button.buttonRef} type="button" className="pph-b pph-b" data-pph="button" onClick={button.onClick} {...button.attrs}>{button.label}</button>
        {under}
      </div>
    ) : null}
  </header>
);
