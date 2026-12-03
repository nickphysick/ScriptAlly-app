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
 * ⚠️ THE MODES ARE THE DESK'S OWN (WsPreview): "future" draws the card as the save will leave it (the query's log plus
 *    the draft's new step, through the card's own derivation), "logged" the live card just after it. Log a query passes
 *    neither — its query is new, its record is the save's own (`log` empty). A journey over an existing query passes no
 *    `log` and the card reads the query's own activity log (`useQueryLog`, the desk's reader).
 * ⚠️ `foldWhenShort` (After testing fixes v3.1, Nick 3 Dec — the card journeys' Send): on an end screen that is tight and
 *    still too short at the floor (PreviewTilt's `PvtOver`), the thread shows only its latest two steps, through the
 *    card's own fold ("N earlier steps · show", QcCard152 `ThreadFoldCtx`). Nothing else about the card changes.
 */
import React, { useContext } from "react";
import { PreviewQueryCard, useQueryLog, type QueryCardProps } from "../../todo/ws/WsPreview";
import type { Draft } from "../../todo/ws/wsFlows";
import { PvtOver } from "./PreviewTilt";
import { ThreadFoldCtx } from "./QcCard152";
import "../../todo/ws/todoWs.css";

/** the slide-out card's true width (WsPreview `TRUE_W`: 504 at 1400 and under, else 540) */
export const journeyCardWidth = (): number => (typeof window !== "undefined" && window.innerWidth <= 1400 ? 504 : 540);

export type JourneyCardMode = "plain" | "future" | "logged";
/** the fold a short end screen uses: more than two steps, and all but the latest two sit behind the fold */
export const FOLD_LATEST_TWO = { over: 2, keep: 2 } as const;

export const JourneyQueryCard: React.FC<Omit<QueryCardProps, "draft" | "mode" | "log"> & {
  /** the query's activity log; absent, it is read live for `uid` */
  log?: Record<string, unknown>[];
  uid?: string | null;
  mode?: JourneyCardMode;
  /** "future" only: the save's new step and the fields it leaves (the desk's Draft) */
  draft?: Draft | null;
  /** fold the thread to its latest two steps when the end screen has no room for the card at the floor */
  foldWhenShort?: boolean;
}> = ({ log, uid, mode = "plain", draft = null, foldWhenShort = false, ...p }) => {
  const liveLog = useQueryLog(log ? null : uid ?? null, log ? null : p.q.id);
  const short = useContext(PvtOver);
  const fold = foldWhenShort && short;
  const body = <PreviewQueryCard {...p} log={log ?? liveLog} draft={draft} mode={mode} />;
  return (
    <div className="tws-pvz jqc" data-jqc="card" data-jqc-mode={mode} data-jqc-fold={fold ? "2" : undefined} inert aria-hidden="true" style={{ width: journeyCardWidth() }}>
      <aside className="spanel tws-pvpanel qsp">
        <div className="spanel-own">{fold ? <ThreadFoldCtx.Provider value={FOLD_LATEST_TWO}>{body}</ThreadFoldCtx.Provider> : body}</div>
      </aside>
    </div>
  );
};

/**
 * A journey's preview over an EXISTING query (Record a response, the card journeys): on the review, the card as the
 * save will leave it — the planned query (`row.query`) laid over the live one, with the new step when the stage moves
 * ("future"); on the done screen, the live card ("logged"). Pure: the host renders the card from it.
 */
export function journeyCardOf(live: QueryCardProps["q"], row: NonNullable<QueryCardProps["row"]>, done: boolean): { q: QueryCardProps["q"]; mode: JourneyCardMode; draft: Draft | null } {
  if (done) return { q: live, mode: "logged", draft: null };
  const after = row.query;
  const st = row.status;
  if (!st || st === live.status) return { q: after, mode: "plain", draft: null };
  const d = new Date(row.stageStartMs ?? Date.now());
  return {
    q: live, mode: "future",
    draft: { status: st, ghost: { id: "__ghost", type: st, resultingStatus: st, createdAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString() },
      future: after as unknown as Record<string, unknown> },
  };
}
