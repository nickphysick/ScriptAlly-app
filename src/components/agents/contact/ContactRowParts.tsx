/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list rows v1.2 · Phase 2 — two of the row's own parts:
 *
 *   GenreLine    Contact list tidy v1 (design-refs/contact-list-tidy-v1) — Genres sought as small typewriter tags on ONE
 *                line: whole tags only, as many as the cell holds, MEASURED from the rendered cell (a ResizeObserver on the
 *                line and on every tag, re-run when fonts load), never a count per width; the rest fold into "+n" after the last tag. At least one tag
 *                always shows; a lone tag too long for the cell ends in "…". The book's genres first. "+n" is focusable and
 *                shows the hidden genres in a small tip on hover or focus, and names them in its aria-label.
 *                (Retires v1.2's GenreLines: lines of 2 or 3 by a `per` from the card's width, at most two lines.)
 *   PolicyMark   the Response policy's mark: a speech bubble, solid with a tick for "Always replies", a dashed outline
 *                for "No response means no"; nothing when no policy is recorded. Focusable; its words in a tip and its
 *                aria-label. `PolicyBubble` is the bare drawing (the filter panel's Replies pills carry it too).
 *   FitRater     an unrated agent's quiet dash, which becomes five faint stars on row hover or focus. A star sets the
 *                agent's Fit through the page's `onRate` — the agent card's own setter (its `edit.save({ rating })`) and its
 *                own toast. A radio group: ← → move between the stars, Enter or Space chooses.
 *
 * ⚠️ shared/agentRowParts' GenrePills is NOT changed: other surfaces (the card, Cards view) draw it as they do today.
 */
import React, { useLayoutEffect, useRef, useState } from "react";
import { FIT_WORDS } from "../card/agentPills";

/** the gap between tags, as contactListRows.css draws it */
const TAG_GAP = 6;

export const GenreLine: React.FC<{
  genres: readonly string[];
  hit: (raw: string) => boolean;
  word: (raw: string) => string;
}> = ({ genres, hit, word }) => {
  const ordered = [...genres.filter((g) => hit(g)), ...genres.filter((g) => !hit(g))];
  const total = ordered.length;
  const [shown, setShown] = useState(total);
  const lineRef = useRef<HTMLSpanElement>(null);
  const sig = ordered.join("\u0001");
  useLayoutEffect(() => {
    const line = lineRef.current;
    if (!line) return undefined;
    /* every tag measured at its natural width (a folded tag shown for the reading, in the same frame: nothing paints between), and
       "+n" by its widest form ("+{total}", the ghost): the most tags whose widths, gaps and "+n" fit the cell */
    const fit = () => {
      const room = line.clientWidth;
      if (room <= 0) return;
      const tags = [...line.querySelectorAll<HTMLElement>('[data-clr="tag"]')];
      /* at its NATURAL width: a lone tag may shrink to its "…" (flex 0 1 auto), and a reading of that shrunk width let a
         second tag back in, which pushed the first out again: an oscillation. `flex: none` for the reading only */
      for (const t of tags) { t.style.display = "inline-block"; t.style.flex = "none"; }
      const w = tags.map((t) => t.getBoundingClientRect().width);
      for (const t of tags) { t.style.display = ""; t.style.flex = ""; }
      const moreW = line.querySelector<HTMLElement>('[data-clr="more-ghost"]')?.getBoundingClientRect().width ?? 0;
      let n = w.length;
      const used = (k: number) => w.slice(0, k).reduce((s, x) => s + x, 0) + TAG_GAP * (k - 1) + (k < w.length ? TAG_GAP + moreW : 0);
      while (n > 1 && used(n) > room + 0.5) n -= 1;
      setShown((v) => (v === n ? v : n));
    };
    fit();
    /* the line's width AND every tag's own: a tag's drawn width can change with no change to the line (its face or sheet
       arriving after the first reading: on first load the fit ran against widths that then grew, and nothing re-ran it) */
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(fit);
      ro.observe(line);
      for (const t of line.querySelectorAll<HTMLElement>('[data-clr="tag"], [data-clr="more-ghost"]')) ro.observe(t);
    }
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    let live = true;
    fonts?.ready.then(() => { if (live) fit(); });
    fonts?.addEventListener?.("loadingdone", fit);
    return () => { live = false; ro?.disconnect(); fonts?.removeEventListener?.("loadingdone", fit); };
  }, [sig]);
  const n = Math.max(1, Math.min(shown, total));
  const rest = ordered.slice(n).map(word);
  return (
    <span ref={lineRef} className="clr-gline1" data-clr="gline" data-total={total} data-shown={n}>
      {ordered.map((g, i) => (
        <span key={g} className={`cl252-pill clr-tag${hit(g) ? " hit" : ""}`} data-clr="tag" data-cl252="pill" data-hit={hit(g) ? "" : undefined}
          data-off={i >= n ? "" : undefined} aria-hidden={i >= n ? true : undefined} title={word(g)}>
          {hit(g) ? "✓ " : null}{word(g)}
        </span>
      ))}
      {rest.length ? (
        <button type="button" className="cl252-more clr-more" data-clr="more" data-n={rest.length} aria-label={`and ${rest.join(", ")}`}>
          +{rest.length}<span className="clr-tip" aria-hidden="true">{rest.map((r, i) => <React.Fragment key={r}>{i ? <br /> : null}{r}</React.Fragment>)}</span>
        </button>
      ) : null}
      <span className="clr-more clr-ghost" data-clr="more-ghost" aria-hidden="true">+{total}</span>
    </span>
  );
};

/** the policy's words, as the row's tip and the panel say them */
export const POLICY_WORDS = { always: "Always replies", nrmn: "No response means no" } as const;
/** the bare speech bubble, 19px: `always` solid with a tick (the tick takes `--tk`), `nrmn` a dashed outline */
export const PolicyBubble: React.FC<{ kind: "always" | "nrmn" }> = ({ kind }) => {
  switch (kind) {
    case "always":
      return (
        <svg width="19" height="19" viewBox="0 0 18 18" aria-hidden="true" data-pm="always">
          <path d="M3 3h12a1.6 1.6 0 0 1 1.6 1.6v6.3A1.6 1.6 0 0 1 15 12.5H8.6L5 15.6v-3.1H3a1.6 1.6 0 0 1-1.6-1.6V4.6A1.6 1.6 0 0 1 3 3z" fill="currentColor" />
          <path className="clr-pm-tk" d="M5.9 7.9l2.1 2 4-4.1" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "nrmn":
      return (
        <svg width="19" height="19" viewBox="0 0 18 18" aria-hidden="true" data-pm="nrmn">
          <path d="M3 3h12a1.6 1.6 0 0 1 1.6 1.6v6.3A1.6 1.6 0 0 1 15 12.5H8.6L5 15.6v-3.1H3a1.6 1.6 0 0 1-1.6-1.6V4.6A1.6 1.6 0 0 1 3 3z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2.3 1.9" strokeLinejoin="round" />
        </svg>
      );
    default: {
      const unhandled: never = kind;
      return unhandled;
    }
  }
};
/** the row's mark: nothing when no policy is recorded (`noResponseMeansNo` undefined) */
export const PolicyMark: React.FC<{ nrmn: boolean | undefined }> = ({ nrmn }) => {
  if (nrmn !== true && nrmn !== false) return null;
  const kind = nrmn ? "nrmn" : "always";
  const words = POLICY_WORDS[kind];
  return (
    <button type="button" className={`clr-pm${nrmn ? " n" : ""}`} data-clr="policy-mark" data-policy={kind} aria-label={words}>
      <PolicyBubble kind={kind} /><span className="clr-tip" aria-hidden="true">{words}</span>
    </button>
  );
};

export const FitRater: React.FC<{ name: string; onRate: (n: 1 | 2 | 3 | 4 | 5) => void }> = ({ name, onRate }) => {
  const [focus, setFocus] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => { const k = (i + 5) % 5; setFocus(k); refs.current[k]?.focus(); };
  return (
    <span className="clr-rate" data-clr="rate">
      <span className="clr-dash" data-clr="unrated" role="img" title="Not rated yet" aria-label="Not rated yet">–</span>
      <span className="clr-pick" role="radiogroup" aria-label={`Rate ${name}’s fit`}>
        {[1, 2, 3, 4, 5].map((n, i) => (
          <button key={n} type="button" role="radio" aria-checked="false" ref={(el) => { refs.current[i] = el; }}
            tabIndex={i === focus ? 0 : -1} data-clr="rate-star" data-n={n} title={FIT_WORDS[n]} aria-label={`${n} of 5, ${FIT_WORDS[n]}`}
            onClick={(e) => { e.stopPropagation(); onRate(n as 1 | 2 | 3 | 4 | 5); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); move(i + 1); }
              else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); move(i - 1); }
              else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onRate(n as 1 | 2 | 3 | 4 | 5); }
            }}>★</button>
        ))}
      </span>
    </span>
  );
};
