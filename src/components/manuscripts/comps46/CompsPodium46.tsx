/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §6: the podium, below the library — the top three comps (`podiumOf`) as tilted paper cards on
 * three typewriter-numbered steps (2nd · 1st · 3rd), the navy postmark with the percentage, the heading "The podium"
 * on the navy base, and the line under it. v46 adds each card's cover (v51: or the typed jacket) and its verdict line.
 * Ported from v32's podium (retired with comps32/).
 *
 * ⚠️ PLACES ARE `podiumOf`'s (lib/compsShelf): equal percentages share a place and say "equal". Percentages are
 *    `compRate`'s, verdicts compMatch's. Nothing here ranks or counts.
 * ⚠️ WITH NOTHING RANKED: the bare podium (no cards) and the "Nothing to rank yet…" line.
 */
import React from "react";
import { READY_AT, type PodiumPlace } from "../../../lib/compsShelf";
import type { CompMatch } from "../../../lib/compMatch";
import { Verdict46 } from "./CompCard46";
import { Cover46, Postmark46 } from "./marks46";

const ORD = ["1st", "2nd", "3rd"] as const;
/** the columns' order on screen: 2nd, 1st, 3rd (indices into `podiumOf`'s list) */
const COLUMNS = [1, 0, 2] as const;
export const PODIUM_SUB46 = `Your top three, by the share of agents who asked for more. A comp is ranked once it has gone out with ${READY_AT} queries.`;
export const PODIUM_NONE46 = `Nothing to rank yet. Send ${READY_AT} queries with a letter that mentions comps and your top three will show here.`;
export const PODIUM_SPARE46 = `No comp here yet. A comp needs ${READY_AT} queries to be ranked.`;

export const CompsPodium46: React.FC<{
  places: PodiumPlace[];
  matchOf: (key: string) => CompMatch | null;
  /** the letter name each comp was sent in, or how many letters */
  sentIn: (key: string) => string;
  onOpen: (key: string) => void;
}> = ({ places, matchOf, sentIn, onOpen }) => {
  const bare = places.length === 0;
  return (
    <section className={`cp46-res${bare ? " is-bare" : ""}`} data-cp="podium-sec" aria-labelledby="cp46-podium-h">
      <div className={`cp46-pod${bare ? " is-bare" : ""}`} data-cp="podium">
        {COLUMNS.map((i) => {
          const p = places[i];
          if (!p) {
            return (
              <div key={`spare-${i}`} className={`cp46-podc is-p${i + 1} is-off`} data-cp="podium-spare" data-slot={i + 1}>
                {bare ? null : <span className="cp46-pcard" data-cp="podium-spare-line">{PODIUM_SPARE46}</span>}
                <span className="cp46-pstep" data-cp="podium-step">{i + 1}</span>
              </div>
            );
          }
          const r = p.row;
          const m = matchOf(r.key);
          return (
            <button key={r.key} type="button" className={`cp46-podc is-p${p.place}`} data-cp="podium-col" data-key={r.key}
              data-place={p.place} data-slot={i + 1} data-cx-key={`pod:${r.key}`}
              aria-label={`${ORD[p.place - 1]}${p.equal ? " equal" : ""}: ${r.comp.title}, ${p.pct}% asked for more`}
              onClick={() => onOpen(r.key)}>
              <span className="cp46-pcard">
                <Postmark46 pct={p.pct} />
                <Cover46 url={r.comp.coverUrl} kind={r.kind} title={r.comp.title} author={r.comp.author} className="is-pod" />
                <b data-cp="podium-title">{r.comp.title}</b>
                <span>{[r.comp.author?.trim(), r.comp.year ? String(r.comp.year) : ""].filter(Boolean).join(" · ")}</span>
                <span className="cp46-pres" data-cp="podium-res">{r.askedForMore} of {r.queries.length} agents asked for more</span>
                <span data-cp="podium-letters">{sentIn(r.key)}</span>
                {m ? <span className="cp46-podv" data-cp="podium-verdict"><Verdict46 m={m} /></span> : null}
              </span>
              <span className="cp46-pstep" data-cp="podium-step">{p.place}{p.equal ? <small data-cp="podium-equal">equal</small> : null}</span>
            </button>
          );
        })}
      </div>
      <div className="cp46-plinth" data-cp="plinth"><h2 className="cp46-plh" id="cp46-podium-h">The podium</h2></div>
      <p className="cp46-plinth-s" data-cp="podium-sub">{bare ? PODIUM_NONE46 : PODIUM_SUB46}</p>
    </section>
  );
};
