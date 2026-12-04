/**
 * Comparable titles v51 — each lock's named mutation: the fault the lock exists to catch, applied to the rendered page.
 * `CP51_PROVE=1` runs every lock a second time with its mutation and requires it to go red
 * (tests/e2e/comps51.measure.ts). M2's unit half, M3's and M6's unit halves are in comps51.test.tsx with their own
 * faults (named in reports/comps-v51/REPORT.md).
 */
export const MUTATIONS = {
  /* the v46 tilt back on a card's cover */
  M1: { css: ".cp46 .cp46-ct .cp46-cvi { transform: rotate(-3deg) !important; }" },
  /* the typed jacket gone: the cover panel is blank again */
  M2: { css: ".cp51-jk { display: none !important; }" },
  /* one segment dropped from the Tidewater card's meter */
  M3: { js: "(() => { window.__card('cmp_cp46tide').querySelector('[data-cp=\"meter\"] i').remove(); })()" },
  /* the wash takes clicks, above the card's content */
  M4: { css: ".cp46 .cp51-wash { pointer-events: auto !important; z-index: 5 !important; }" },
  /* "Add details" shrunk under 24 high */
  M5: { css: ".cp46 .cp46-ct .cp46-fix { height: 18px !important; min-height: 0 !important; padding: 0 4px !important; font-size: 10px !important; }" },
  /* "Add to my library" made a real, focusable button the accessibility tree can see */
  M6: { js: "(() => { const a = window.__q('[data-cp=\"scout-acts\"]'); a.removeAttribute('aria-hidden'); const s = a.querySelector('.cp51-sw-add'); const b = document.createElement('button'); b.type = 'button'; b.className = s.className; b.textContent = s.textContent; s.replaceWith(b); })()" },
  /* a card's by-line set to one long unbreakable line */
  M7: { css: ".cp46 .cp46-ct-b { white-space: nowrap !important; width: 900px !important; }" },
  /* the pin read backwards: pinned when it does not fit, left to scroll when it does; and pinned under the library below 1160 */
  M8: { css: ".cp46 .cp46-side[data-pin=\"0\"] { position: sticky !important; } .cp46 .cp46-side[data-pin=\"1\"] { position: static !important; } @media (max-width: 1160px) { .cp46 .cp46-side { position: sticky !important; } }" },
};
