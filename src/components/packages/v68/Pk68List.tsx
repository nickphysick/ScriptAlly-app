/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68 (8 Dec; design-refs/submission-packages-v68 `zList`, "v98 cards", "v101 pale blue-grey") —
 * THE LIST, as cards, on the left of the workspace card. Replaces v65's Pk65List (its tiles and ghost slots are gone).
 *
 * The pane is pale blue-grey; each package is its own white card: a 32px blush disc, the name (one line) with "In use"
 * beside it, "{letter} · {version}" (lib/packagesV67 perfContents), then how it is doing — a 6px bar in the stage
 * colours and "{asked} of {sent} asked for more", or a grey dot and "Not sent yet", or a blush dot and what it still
 * needs (lib/packagesV62 needsOf). The open package's card has a navy outline and a navy disc. The list ends with a
 * dashed "+ New package" card (not on the Retired tab), which opens the same drawer as the heading's button.
 *
 * ⚠️ NOTHING HERE WRITES. Choosing a card only opens it.
 * ⚠️ THE ORDER IS THE PAGE'S (v64's "In use first").
 * ⚠️ The pane is full height; its inner list is what sticks (pk68.css), so the pane's colour runs the card's height.
 */
import React from "react";
import { iconOf } from "../../../lib/packagesV26";
import { needsOf } from "../../../lib/packagesV62";
import { NOT_SENT, askedOfSent } from "../../../lib/packagesV63";
import { NO_RETIRED, type ListView } from "../../../lib/packagesV64";
import { NEW_BUTTON } from "../../../lib/packagesV65";
import { perfContents } from "../../../lib/packagesV67";
import { IN_USE, cardState } from "../../../lib/packagesV68";
import { RESULT_GROUPS, resultBarLabel, resultGroupOf, type ResultGroup } from "../../../lib/queryLetters";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import type { Query, SubmissionPackage } from "../../../types";
import type { Pk26Model } from "../v26/usePk26Model";
import { Pic } from "../v26/icons";
import type { Pk62 } from "../v62/usePk62";
import { GROUP_STAGE } from "../v63/Pk63Chart";

/** a package's icon in its round disc (blush; navy on the open package) */
export const Pk68Disc: React.FC<{ p: SubmissionPackage; on?: boolean }> = ({ p, on }) => (
  <span className={`pk68-ic${on ? " on" : ""}`} aria-hidden="true" data-pk68="disc"><Pic ic={iconOf(p)} cls="k62-pic" /></span>
);

/** the four result groups counted for one package's queries */
export const groupsOf = (queries: readonly Pick<Query, "id" | "status">[], rowsById: Parameters<typeof resultGroupOf>[1]): Record<ResultGroup, number> => {
  const g: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
  for (const q of queries) g[resultGroupOf(q, rowsById)] += 1;
  return g;
};

export const Pk68List: React.FC<{
  d: Pk62;
  model: Pk26Model;
  /** the packages the page shows (live or retired), already in order */
  pkgs: SubmissionPackage[];
  view: ListView;
  openId: string | null;
  stamp: boolean;
  onOpen: (p: SubmissionPackage) => void;
  onNew: () => void;
}> = ({ d, model, pkgs, view, openId, stamp, onOpen, onNew }) => (
  <div className="pk68-lp" data-pk68="list-pane">
    <div className="pk68-li" role="group" aria-label={view === "ret" ? "Retired packages" : "Your packages"} data-pk62="list" data-pk64-view={view}>
      {view === "ret" && !pkgs.length ? <p className="pk64-none" data-pk64="no-retired">{NO_RETIRED}</p> : null}
      {pkgs.map((p) => {
        const i = d.info(p);
        const st = cardState(i.finished, i.counts.sent);
        const g = st === "sent" ? groupsOf(i.queries, model.rowsById) : null;
        const on = p.id === openId;
        return (
          <button key={p.id} type="button" className="pk68-row" data-pk62-row={p.id} data-pk63="tile" data-pk68="card" data-state={st}
            data-retired={i.retired ? "true" : undefined} data-in-use={i.inUse ? "true" : undefined} aria-pressed={on} onClick={() => onOpen(p)}>
            <Pk68Disc p={p} on={on} />
            <span className="pk68-rt">
              <span className="pk68-rn">
                <b data-pk63="tile-name">{p.packageName}</b>
                {i.inUse ? <em className={`pk68-badge${stamp ? " pk63-stamp" : ""}`} data-pk65="tile-in-use">{IN_USE}</em> : null}
              </span>
              <em className="pk68-has" data-pk68="has">{perfContents(i.letter?.name ?? null, i.version?.name ?? null)}</em>
              <span className="pk68-rst" data-pk65="tile-row">
                {g ? (
                  <span className="pk68-mini" role="img" aria-label={resultBarLabel(g)} data-pk68="mini-bar">
                    {RESULT_GROUPS.filter((k) => g[k] > 0).map((k) => (
                      <i key={k} data-g={k} style={{ flex: g[k], background: STAGE_COLOURS[GROUP_STAGE[k]].band }} />
                    ))}
                  </span>
                ) : null}
                <span className={`pk68-rl${st === "sent" ? "" : st === "needs" ? " is-need" : " is-wait"}`} data-pk63="tile-line">
                  {st === "sent" ? askedOfSent(i.counts.asked, i.counts.sent) : st === "needs" ? needsOf(p) : NOT_SENT}
                </span>
              </span>
            </span>
          </button>
        );
      })}
      {view === "live" ? (
        <button type="button" className="pk68-new" data-pk62="list-new" data-pk68="list-new" onClick={onNew}>
          <span aria-hidden="true">+</span>{NEW_BUTTON.replace(/^\+ /, "")}
        </button>
      ) : null}
    </div>
  </div>
);
