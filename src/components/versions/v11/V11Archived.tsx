/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 (6 Dec; design-refs/versions-v11, the ref's `.shelf` / `.ret`) — ARCHIVED: the heading, its one line,
 * and a full-width dashed strip per archived version (name, its figure, "Bring back"). It replaces v7's shelf
 * (V7Shelf, deleted in the same commit). The strips are Query letters v5's retired shelf (`.ql5-shelf`, `.ql5-rt`),
 * laid out full width by versionsV11.css.
 *
 * ⚠️ "Bring back" is the one write here, and it is the page's (onBack): one bringBackVersion batch, Undo its snapshot.
 */
import React from "react";
import type { V2Version } from "../../../lib/bookVersions";
import { V11, askedFor } from "../../../lib/versionsV11";

export const V11Archived = React.forwardRef<HTMLElement, {
  items: readonly { v: V2Version; more: number; sent: number }[];
  /** just archived: the strip's edge marks it for a moment */
  fresh?: ReadonlySet<string>;
  onBack: (id: string) => void;
}>(({ items, fresh, onBack }, ref) => (
  <section ref={ref} className="ql5-shelf v11-shelf" data-vv11="archived-sec" aria-labelledby="vv11-arch-h">
    <div className="ql5-shelf-h v11-shelf-h">
      <h2 className="ql5-h ql5-shelf-t" id="vv11-arch-h">{V11.archived}</h2>
      <span>{V11.archivedLine}</span>
    </div>
    <div className="ql5-ret v11-ret">
      {items.map(({ v, more, sent }) => (
        <div key={v.id} className={`ql5-rt v11-rt${fresh?.has(v.id) ? " is-fresh" : ""}`} data-vv11="archived" data-id={v.id}>
          <b>{v.name}</b>
          <span data-vv11="archived-fig">{sent ? askedFor(more, sent) : "Not sent"}</span>
          <button type="button" className="ql5-lnk" data-vv11="back" onClick={() => onBack(v.id)}>{V11.bringBack}</button>
        </div>
      ))}
    </div>
  </section>
));
V11Archived.displayName = "V11Archived";
