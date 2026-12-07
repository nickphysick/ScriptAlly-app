/**
 * Comparable titles v57 — each lock's named mutation: the fault the lock exists to catch, applied to the rendered page
 * (a style or a script injected by the test; nothing in src/ changes). `CP57_PROVE=1` runs every lock a second time
 * with its mutation and requires it to go red (tests/e2e/comps57.measure.ts). N4's and N7's unit halves are in
 * src/components/manuscripts/comps57/comps57.test.tsx.
 */
export const MUTATIONS = {
  /* the page's own side margins, wider than Query letters' */
  N1: { css: ".cp57.ql5p { padding-left: 56px !important; padding-right: 56px !important; }" },
  /* the active tab keeps the warm page colour over the cool sheet */
  N2: { css: ".ws-app:has(.cp57) .ws-main { --ink-tab: var(--ws-page) !important; }" },
  /* a v46 postmark back on a card */
  N3: { js: "(() => { const s = document.createElement('span'); s.setAttribute('data-cp', 'postmark'); s.textContent = '36%'; window.__card('cmp_cp46tide').append(s); })()" },
  /* the Tidewater ring drawn one short of its line */
  N4: { js: "(() => { const r = window.__card('cmp_cp46tide').querySelector('[data-cp=\"ring\"]'); r.querySelector('b').textContent = '8'; r.setAttribute('data-n', '8'); r.setAttribute('aria-label', 'Shares 8 of 10'); })()" },
  /* nothing can take focus back: the page's refocus after the panel closes does nothing (focus is left behind) */
  N5: { js: "(() => { HTMLElement.prototype.focus = function () {}; })()" },
  /* one row missing from the Results table */
  N6: { js: "(() => { document.querySelector('[data-hdr=\"comp-detail\"] [data-cp=\"result-row\"]').remove(); })()" },
  /* "Add to my list" made a real, focusable button the accessibility tree can see */
  N7: { js: "(() => { const a = window.__q('[data-cp=\"scout-acts\"]'); a.removeAttribute('aria-hidden'); const s = a.querySelector('.cp57-sb-b.is-p'); const b = document.createElement('button'); b.type = 'button'; b.className = s.className; b.textContent = s.textContent; s.replaceWith(b); })()" },
  /* the notice hidden */
  N8: { css: ".cp57 [data-cp=\"notice\"] { display: none !important; }" },
  /* a card's title set to one long unbreakable line */
  N9: { css: ".cp57 .cp57-cc [data-cp=\"card-title\"] { display: inline-block !important; white-space: nowrap !important; width: 900px !important; }" },
  /* "Tell me when it's ready" shrunk under 24 high */
  N10: { css: ".cp57 [data-cp=\"scout-btn\"] { height: 18px !important; min-height: 0 !important; padding: 0 4px !important; font-size: 10px !important; }" },
  /* a Recommended comp shown under Not recommended */
  N11: { js: "(() => { const t = window.__q('[data-cp=\"tiles\"][data-group=\"miss\"]'); t.prepend(window.__card('cmp_cp46tide')); })()" },
};
