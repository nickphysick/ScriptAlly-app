/**
 * Comparable titles v61 — each lock's named mutation: the fault the lock exists to catch, applied to the rendered page
 * (a style or a script injected by the test; nothing in src/ changes). `CP61_PROVE=1` runs every lock a second time
 * with its mutation and requires it to go red (tests/e2e/comps61.measure.ts).
 */
export const MUTATIONS = {
  /* the plain Materials header back above the opening card */
  P1: { js: "(() => { const h = document.createElement('header'); h.className = 'mph'; h.setAttribute('data-mph', 'header'); h.innerHTML = '<h1>Comparable titles</h1>'; window.__cp().prepend(h); })()" },
  /* the margins back at MATERIALS_MARGINS' 96 */
  P2: { css: ".cp57.mat-margins.mat-margins.mat-margins.mat-margins { padding-left: clamp(24px, 7.5vw, 96px) !important; padding-right: clamp(24px, 7.5vw, 96px) !important; }" },
  /* the Materials title and the explainer's heading moved one pixel right (P3 applies this on QL and Versions just before
     it shoots; a transform, because the header's own `letter-spacing: 0 !important` outranks a letter-spacing change) */
  P3: { css: ".ql5p [data-mph=\"title\"], .ql5p [data-mex=\"heading\"] { transform: translateX(1px) !important; }" },
  /* a card's title back in the typewriter face */
  P4: { css: ".cp57 .cp57-cc-n b { font-family: var(--sp-type) !important; }" },
  /* "How it works" filled navy too: two filled buttons in the top of the page */
  P5: { css: ".cp57 .cp61-b.is-o { background: var(--sp-anthracite) !important; color: #fff !important; }" },
  /* closing the card is not remembered: the page's write to localStorage is dropped */
  P6: { js: "(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^sa\\.explainer\\./.test(k)) return; return s.call(this, k, v); }; })()" },
  /* the cards back to v57's 70% white */
  P7: { css: ".cp57 .cp57-cc { background: rgba(255, 255, 255, .7) !important; }" },
  /* the add tile gone */
  P8: { css: ".cp57 [data-cp=\"add-tile\"] { display: none !important; }" },
  /* "Add to my list" a real, focusable button the accessibility tree can see */
  P9: { js: "(() => { const x = window.__q('[data-cp=\"scout-example\"]'); if (!x) return; x.removeAttribute('role'); x.removeAttribute('aria-label'); x.style.pointerEvents = 'auto'; const s = x.querySelector('.cp61-sb.is-p'); const b = document.createElement('button'); b.type = 'button'; b.className = s.className; b.style.pointerEvents = 'auto'; b.textContent = s.textContent; s.replaceWith(b); })()" },
  /* the example's title cut to one short, clipped line */
  P10: { css: ".cp57 [data-cp=\"scout-example-title\"] { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; max-width: 60px !important; }" },
  /* the slim row's and the Scout's links shrunk under 24 high */
  P11: { css: ".cp57 .cp61-lnk { min-height: 0 !important; font-size: 10px !important; line-height: 1 !important; }" },
};
