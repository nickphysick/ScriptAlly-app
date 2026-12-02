/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Preview cards v3 — THE QUERY CARD A JOURNEY ENDS ON IS THE SLIDE-OUT QUERY CARD (Nick, 2 Dec: "you're not looking at
 * my latest query card design"). Not the list's card (QcCard173), not the old grid card (QcCard154): the card that
 * slides out on the Queries page — the stage strip with its track and capsule, the seal and the name, the book, the
 * tabs, the thread, the footer — drawn read-only by the To-do desk's own `PreviewQueryCard`, in the desk's own frame
 * (`.tws-pvz > .spanel.qsp.tws-pvpanel`), so a change to the query card is a change here with no second copy.
 *
 * ⚠️ AS TALL AS ITS CONTENT, NOT THE COLUMN: on the Query Centre and the desk the card is always full height (v158). A
 *    newly logged query has one step, so here the card hugs it (previewTilt.css `.jqc`) and PreviewTilt fits it whole.
 * ⚠️ A DRAWING: `inert`, nothing to press. "Open {First}'s card" in the journey's footer is the door.
 */
import React from "react";
import { PreviewQueryCard, type QueryCardProps } from "../../todo/ws/WsPreview";
import "../../todo/ws/todoWs.css";

/** the slide-out card's true width (WsPreview `TRUE_W`: 504 at 1400 and under, else 540) */
export const journeyCardWidth = (): number => (typeof window !== "undefined" && window.innerWidth <= 1400 ? 504 : 540);

export const JourneyQueryCard: React.FC<Omit<QueryCardProps, "draft" | "mode">> = (p) => (
  <div className="tws-pvz jqc" data-jqc="card" inert aria-hidden="true" style={{ width: journeyCardWidth() }}>
    <aside className="spanel tws-pvpanel qsp">
      <div className="spanel-own"><PreviewQueryCard {...p} draft={null} mode="plain" /></div>
    </aside>
  </div>
);
