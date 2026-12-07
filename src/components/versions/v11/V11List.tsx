/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 (6 Dec; design-refs/versions-v11, screens 01, 04, 07) — THE LIST, on the left. Query letters' list tile
 * (`.ql6-vr`: the disc, the name in the typewriter face with the "In use" pill beside it, the figure under it) with the
 * version's number in the disc. It replaces Versions v8–v10's rail, manuscript card and columns, and v7's tree section:
 * "Show how they connect" reorders the same tiles into the tree (lib/versionsV11 `treeOrder`), drawn with the
 * reference's guide cells (`.v11-g`, 30px each).
 *
 * ⚠️ THE TOGGLE IS NOT SAVED: it starts off on every visit (VV11-4). The page owns it in plain state.
 * ⚠️ NOTHING HERE WRITES. Selecting a tile only selects it (VV11-3).
 * ⚠️ THE TILE TAKES QUERY LETTERS' ROW EXACTLY (v11.1 ruling 6): selected = the navy row and its pointer; the navy disc
 *    (`.on`) and the pill mean in use, as on Query letters.
 */
import React from "react";
import type { V2Version } from "../../../lib/bookVersions";
import { V11, askedFor, plural, type ListRow } from "../../../lib/versionsV11";
import { I6, UsePill } from "../../letters/v6/LettersV6";

export interface V11ListProps {
  rows: readonly ListRow[];
  /** every live version's number as the page draws it */
  nums: ReadonlyMap<string, number>;
  counts: ReadonlyMap<string, { more: number; sent: number }>;
  inUse: string | null;
  sel: string | null;
  connect: boolean;
  onConnect?: () => void;
  onSelect?: (id: string) => void;
  onNew?: () => void;
  /** day one's pictures: no header row, no "+ New version" */
  picture?: boolean;
}

/** a version's numbered disc: blush; `.on` navy with a cream numeral (Query letters' `.ql6-li`, `.on`) */
export const NumDisc: React.FC<{ n: number; on?: boolean }> = ({ n, on }) => (
  <span className={`ql6-li v11-no${on ? " on" : ""}`} aria-hidden="true" data-vv11="disc">{n}</span>
);

export const V11Tile: React.FC<{ v: V2Version; n: number; more: number; sent: number; inUse: boolean; selected: boolean; onSelect?: () => void }> = ({ v, n, more, sent, inUse, selected, onSelect }) => (
  <button type="button" className="ql6-vr v11-vr" data-vv11="tile" data-id={v.id} aria-pressed={selected} onClick={onSelect}>
    <NumDisc n={n} on={inUse} />
    <span className="ql6-vr-n"><span data-vv11="tile-name">{v.name}</span>{inUse ? <UsePill /> : null}</span>
    <span className="ql6-vr-s" data-vv11="tile-line">{askedFor(more, sent)}</span>
  </button>
);

export const V11List: React.FC<V11ListProps> = (p) => (
  <div className="v11-list" data-vv11="list" data-order={p.connect ? "tree" : "plain"}>
    {!p.picture && p.rows.length > 1 ? (
      <div className="v11-lh" data-vv11="list-head">
        <b data-vv11="count">{plural(p.rows.length, "version", "versions")}</b>
        <button type="button" className="ql6-lnk v11-lnk" data-vv11="connect" aria-pressed={p.connect} onClick={p.onConnect}>
          {p.connect ? V11.plain : V11.connect}
        </button>
      </div>
    ) : null}
    <div className="ql6-tray v11-tray" role="group" aria-label="Your versions">
      {p.rows.map(({ v, depth, gut }) => {
        const c = p.counts.get(v.id) ?? { more: 0, sent: 0 };
        return (
          <div key={v.id} className="v11-row" data-vv11="row" data-id={v.id} data-depth={depth}>
            {gut.map((g, i) => <span key={i} className={`v11-g${g ? ` ${g}` : ""}`} aria-hidden="true" />)}
            <V11Tile v={v} n={p.nums.get(v.id) ?? 0} more={c.more} sent={c.sent} inUse={v.id === p.inUse} selected={v.id === p.sel}
              onSelect={p.onSelect ? () => p.onSelect?.(v.id) : undefined} />
          </div>
        );
      })}
      {p.picture ? null : (
        <button type="button" className="v11-add" data-vv11="new" aria-label="+ New version" onClick={p.onNew}>
          <span className="v11-add-i" aria-hidden="true">{I6.plus}</span><span>New version</span>
        </button>
      )}
    </div>
  </div>
);
