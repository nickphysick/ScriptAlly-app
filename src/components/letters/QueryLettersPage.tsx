/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * QueryLettersPage — `/materials/letters`, Query letters v5 (2 Dec; design-refs/query-letters-v5): LETTERS YOU TRACK, NOT
 * WRITE. Each letter is a way of structuring a query letter ("Hook-first"); every letter a writer sends is tailored to its
 * agent, and every query that used the structure counts towards it. The page shows which letter is landing.
 *
 * The Query Centre's navy header (`shell/OpenHeader` in `.qc151.qc153`), then one framed workspace whose layout follows
 * the data: no live letters → "How it works"; one → "Your query letter"; two or more → "Which letter is landing".
 * Desktop only: below 768px App.tsx sends the route to Materials on the phone.
 *
 * ⚠️ EVERY FIGURE IS `lib/queryLetters`. "In use" is `inUseLetter`; a query's letter is `resolveLetters`; sent and
 *    asked-for-more are `letterFacts`; the band is `unpickedQueries`. Nothing on this page derives them a second way.
 * ⚠️ NO LETTER TEXT IS READ OR WRITTEN. A stored `contentDraft` stays in the database, untouched and unshown.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useScriptAllyDb } from "../../lib/db";
import type { Agent, Query } from "../../types";
import { scopedManuscript } from "../../lib/manuscriptSummary";
import { buildRows } from "../../lib/analytics";
import { manuscriptComps } from "../../lib/comps";
import {
  inUseLetter, isLiveLetter, letterFacts, lettersFor, lettersTitle, pageOrder, resolveLetters, unpickedQueries, type LetterFacts,
} from "../../lib/queryLetters";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { OpenHeader } from "../shell/OpenHeader";
import {
  CompChips, DayOne, Ghost, KvRest, LetterCard, LettersSkeleton, OpenLetter, RetiredShelf, TryAnother, UnpickedBand,
} from "./v5/LettersV5";
/* the Query Centre's navy header, reused: `shell/OpenHeader` in a `.qc151.qc153` wrapper, dressed by its own sheets */
import "../queries/centre/qcv1531.css";
import "../queries/centre/qcv1534.css";
import "../queries/centre/qcv154.css";
import "../queries/centre/qcv156.css";
import "./v5/qlv5.css";

/** The navy header's drawing: the hawk at the writing desk (v2's; swap the file and bump `?v=` to change it). */
export const QL_HEADER_ART = "/images/letters/query-letters-header.webp?v=ebdfd65b";
export const QUERY_LETTERS_TITLE = "Query letters";
export const NO_LETTERS_TITLE = "No query letters yet";
export const LANDING_SUB = "Every letter you send is tailored to its agent, so no two are identical. Each one here is a way of structuring them, and every query that used it counts towards it.";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

/** the nearest scrolling ancestor's height, published as `--qlp-port-h` so the ground fills it on a short page */
function usePortHeight(el: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useEffect(() => {
    const node = el.current;
    if (!node || !active || typeof ResizeObserver === "undefined") return undefined;
    let port: HTMLElement | null = node.parentElement;
    while (port && !/(auto|scroll)/.test(getComputedStyle(port).overflowY)) port = port.parentElement;
    const target = port ?? document.documentElement;
    const set = () => node.style.setProperty("--qlp-port-h", `${target.clientHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(target);
    return () => ro.disconnect();
  }, [el, active]);
}

export const QueryLettersPage: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const db = useScriptAllyDb();
  const { manuscripts, packages, queries, activities, agents, versions, collectionsReady } = db;
  const location = useLocation();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);

  const msQueries = useMemo(() => (ms ? (queries as Query[]).filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const rows = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const letters = useMemo(() => (ms ? lettersFor(ms.id, versions) : []), [ms, versions]);
  const live = useMemo(() => letters.filter(isLiveLetter), [letters]);
  const retired = useMemo(() => letters.filter((v) => !isLiveLetter(v)), [letters]);
  const use = useMemo(() => inUseLetter(ms, versions, packages), [ms, versions, packages]);
  const resolved = useMemo(() => (ms ? resolveLetters(ms.id, msQueries, versions, packages) : new Map()), [ms, msQueries, versions, packages]);
  const facts = useMemo(() => new Map<string, LetterFacts>(letters.map((v) => [v.id, letterFacts(v, msQueries, resolved, rows)])), [letters, msQueries, resolved, rows]);
  const unpicked = useMemo(() => (ms ? unpickedQueries(ms.id, msQueries, versions, packages) : []), [ms, msQueries, versions, packages]);
  const ordered = useMemo(() => pageOrder(live, use?.id ?? null), [live, use]);
  const comps = useMemo(() => (ms ? manuscriptComps(ms) : []), [ms]);
  const namedOf = (ids: readonly string[] | undefined) => (ids ?? []).map((id) => comps.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c);

  const pageRef = useRef<HTMLDivElement>(null);
  usePortHeight(pageRef, active);

  /* selection: the in-use letter by default, and back to it when the selected letter goes */
  const [selId, setSelId] = useState<string | null>(null);
  const liveIds = useMemo(() => new Set(live.map((v) => v.id)), [live]);
  const sel = selId && liveIds.has(selId) ? selId : use?.id ?? ordered[0]?.id ?? null;
  const selLetter = live.find((v) => v.id === sel) ?? null;

  const loading = !collectionsReady;
  const n = live.length;
  const title = loading ? " " : n === 0 ? NO_LETTERS_TITLE : lettersTitle(n);
  const multi = n > 1;

  const card = (id: string) => {
    const l = live.find((v) => v.id === id)!;
    return (
      <LetterCard key={l.id} letter={l} facts={facts.get(l.id)!} rows={rows} comps={namedOf(l.compIds).length}
        inUse={l.id === use?.id} selected={l.id === sel} multi={multi}
        onSelect={() => setSelId(l.id)} />
    );
  };

  const open = selLetter ? (
    <OpenLetter letter={selLetter} facts={facts.get(selLetter.id)!} agents={agents as Agent[]} named={namedOf(selLetter.compIds)}
      inUse={selLetter.id === use?.id} solo={n === 1}
      onOpenQuery={(q) => openQueryPanel(q.id, "other")}
      structured={<KvRest k="desc" title="How it's structured" label="Edit how it's structured">{selLetter.notes?.trim() ? <p>{selLetter.notes.trim()}</p> : <Ghost />}</KvRest>}
      compsSection={<KvRest k="comps" title="Comps it names" label="Edit the comps it names"><CompChips named={namedOf(selLetter.compIds)} /></KvRest>}
    />
  ) : null;

  const shelf = retired.length
    ? <RetiredShelf letters={retired.map((r) => ({ letter: r, facts: facts.get(r.id)! }))} />
    : null;
  const band = n && unpicked.length ? <UnpickedBand n={unpicked.length} /> : null;

  return (
    <div ref={pageRef} className="qlp" data-ql="page" data-ql5-state={loading ? "loading" : n === 0 ? "day-one" : n === 1 ? "one" : "many"}>
      <div className="qc151 qc153 qlp-hdw">
        <OpenHeader
          className="qlp-hd"
          attrs={{ "data-ql": "header", "data-own-header": "" }}
          art={<img src={QL_HEADER_ART} alt="" width={190} height={175} draggable={false} data-ql="art" />}
          artClassName="qlp-art"
          title={title}
          titleAttrs={{ "data-ql": "title", tabIndex: "-1" }}
          forLine={ms ? { lead: "for", text: ms.title, attrs: { "data-ql": "for" } } : null}
          actions={loading ? null : <button type="button" className="qc1531-b qc1531-b--n" data-ql="new">+ New letter</button>}
        />
      </div>

      {loading ? <LettersSkeleton /> : (
        <div className="ql5-frame" data-ql5="frame">
          <div className="ql5-fin">
            {n === 0 ? (<><DayOne />{shelf}</>) : n === 1 ? (<>
              {band}
              <div className="ql5-sec"><h2 className="ql5-h ql5-sec-t">Your query letter</h2></div>
              <div className="ql5-cards">{card(live[0].id)}<TryAnother /></div>
              {open}
              {shelf}
            </>) : (<>
              {band}
              <div className="ql5-sec"><div><h2 className="ql5-h ql5-sec-t">Which letter is landing</h2><p data-ql5="sub">{LANDING_SUB}</p></div></div>
              <div className="ql5-cards" data-ql5="cards">{ordered.map((l) => card(l.id))}</div>
              {open}
              {shelf}
            </>)}
          </div>
        </div>
      )}
    </div>
  );
};
