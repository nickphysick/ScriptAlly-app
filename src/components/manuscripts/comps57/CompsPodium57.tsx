/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57, Phase 4 (design-refs/comps-v57/comparable-titles-v57.html: `podium()`, `.pod`, `.pc`) — the
 * podium, below the library: "The podium" on the page at 40px, the line under it, then up to three plain cards in a row,
 * each a button that opens the comp: a numbered ring on the corner, the disc or the photo, title, author, the
 * percentage large at the right, a rule, and "x of y asked for more". First place is navy (both, when two share it).
 *
 * ⚠️ PLACES ARE `podiumOf`'s (lib/compsShelf): equal rates share a place, and the card's label says "equal". Percentages
 *    are `compRate`'s. Nothing here ranks or counts. With nothing ranked: the heading and the "Nothing to rank yet" line.
 * ⚠️ v46's tilted paper cards, the steps, the plinth and the postmarks are removed.
 */
import React from "react";
import { READY_AT, type PodiumPlace } from "../../../lib/compsShelf";
import { Disc57 } from "./marks57";

const ORD = ["1st", "2nd", "3rd"] as const;
export const PODIUM_HEAD57 = "The podium";
export const PODIUM_SUB57 = `Your top three, by the share of agents who asked for more. A comp is ranked once it has gone out with ${READY_AT} queries.`;
export const PODIUM_NONE57 = `Nothing to rank yet. Send ${READY_AT} queries with a letter that mentions comps and your top three will show here.`;

export const CompsPodium57: React.FC<{ places: PodiumPlace[]; onOpen: (key: string) => void }> = ({ places, onOpen }) => (
  <section className="cp57-sec" data-cp="podium-sec" aria-labelledby="cp57-podium-h">
    <h2 className="ql6-h cp57-sech" id="cp57-podium-h">{PODIUM_HEAD57}</h2>
    <p className="cp57-secp" data-cp="podium-sub">{places.length ? PODIUM_SUB57 : PODIUM_NONE57}</p>
    {places.length ? (
      <div className="cp57-pod" data-cp="podium">
        {places.map((p) => {
          const r = p.row;
          return (
            <button key={r.key} type="button" className={`cp57-pc${p.place === 1 ? " is-first" : ""}`} data-cp="podium-col" data-key={r.key}
              data-place={p.place} data-cx-key={`pod:${r.key}`}
              aria-label={`${ORD[p.place - 1]}${p.equal ? " equal" : ""}: ${r.comp.title}, ${p.pct}% asked for more`}
              onClick={() => onOpen(r.key)}>
              <span className="cp57-pc-n" aria-hidden="true" data-cp="podium-n">{p.place}</span>
              <Disc57 url={r.comp.coverUrl} kind={r.kind} />
              <b data-cp="podium-title">{r.comp.title}</b>
              <em data-cp="podium-by">{r.comp.author?.trim() ?? ""}</em>
              <span className="cp57-pc-p" data-cp="podium-pct">{p.pct}%</span>
              <span className="cp57-pc-s" data-cp="podium-res">{r.askedForMore} of {r.queries.length} asked for more</span>
            </button>
          );
        })}
      </div>
    ) : null}
  </section>
);
