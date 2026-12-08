/**
 * Comparable titles v67 — each lock's named mutation: the fault the lock exists to catch, applied to the rendered page
 * (a style or a script injected by the test; nothing in src/ changes). `CP67_PROVE=1` runs every lock a second time
 * with its mutation and requires it to go red (tests/e2e/comps67.measure.ts).
 */
export const MUTATIONS = {
  /* the title-row hawk shrunk to 90 */
  R1: { css: ".cp57 .cp67-tr-h { height: 90px !important; }" },
  /* "How it works" filled navy: two filled buttons in the title row */
  R2: { css: ".cp57 .cp67-tr-l { background: var(--sp-anthracite) !important; color: #fff !important; }" },
  /* the hairline 2px */
  R3: { css: ".cp57 .cp67-tl-t, .cp57 .cp67-tl-r { border-bottom-width: 2px !important; }" },
  /* a sent comp hidden from every tab */
  R4: { css: ".cp57 [data-cp=\"card\"][data-key=\"cmp_cp46salt\"] { display: none !important; }" },
  /* the workspace 40 under the tools row */
  R5: { css: ".cp57 .cp67-ws { margin-top: 40px !important; }" },
  /* the margins back at MATERIALS_MARGINS' 96 */
  R6: { css: ".cp57.mat-margins.mat-margins.mat-margins.mat-margins { padding-left: clamp(24px, 7.5vw, 96px) !important; padding-right: clamp(24px, 7.5vw, 96px) !important; }" },
  /* a card's title and the Scout's heading in the typewriter face */
  R7: { css: ".cp57 .cp57-cc-n b, .cp57.ql5p h2.cp67-s-t, .cp57 .cp67-lpd { font-family: var(--sp-type) !important; }" },
  /* a real, focusable button in the Scout's picture, which takes clicks again */
  R8: { js: "(() => { const p = window.__q('[data-cp=\"scout-picture\"]'); if (!p) return; p.removeAttribute('aria-hidden'); p.style.pointerEvents = 'auto'; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Add to my list'; p.querySelector('[data-cp=\"scout-find\"]')?.append(b); })()" },
  /* the way back hidden: nothing to press to return */
  R9: { css: ".cp57 .cp67-lp-back { display: none !important; }" },
  /* day one with the title row over the landing page */
  R10: { js: "(() => { const h = document.createElement('header'); h.className = 'cp67-tr'; h.setAttribute('data-cp', 'title-row'); h.innerHTML = '<h1>Your comparable titles</h1>'; window.__cp().prepend(h); })()" },
  /* the hero headline on one line, running out of its column */
  R11: { css: ".cp57.ql5p h1#cp67-lp-h { white-space: nowrap !important; }" },
  /* the other pages' titles moved one pixel right (applied on Query letters, Versions and Packages just before each shot) */
  R12: { css: "[data-ql=\"page\"] h1, [data-vv2=\"page\"] h1, [data-pk62=\"page\"] h1, [data-mph=\"title\"] { transform: translateX(1px) !important; }" },
  /* "How it works" and the way back shrunk under 24 high */
  R13: { css: ".cp57 .cp67-tr-l, .cp57 .cp67-lp-back > button { height: 16px !important; min-height: 0 !important; font-size: 10px !important; line-height: 1 !important; padding: 0 !important; }" },
};
