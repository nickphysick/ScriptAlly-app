/**
 * Comparable titles v46 — each lock's named mutation: the fault the lock exists to catch, applied to the rendered page
 * (or, for L9, to the browser's canvas). `CP46_PROVE=1` runs every lock a second time with its mutation and requires
 * it to go red (tests/e2e/comps46.measure.ts). L1 and L2 are unit locks; their mutations are in the report.
 */
export const MUTATIONS = {
  /* the header pushed down 24px */
  L3: { css: ".cp46 .wsnh.cp46-hdr > .qc1531-hd { margin-top: 24px !important; }" },
  /* the first two Recommended cards swapped */
  L4: { js: "(() => { const t = window.__q('[data-cp=\"tiles\"][data-group=\"rec\"]'); t.insertBefore(t.children[1], t.children[0]); })()" },
  /* a failing key check painted solid like a passing one */
  L5: { css: ".cp46 .cp46-chip.is-key.is-no { background: rgb(42, 58, 82) !important; box-shadow: none !important; }" },
  /* the toggle's handler lost: the button is replaced by a copy of itself */
  L6: { js: "(() => { const b = document.querySelector('[data-hdr=\"comp-detail\"] [data-cp=\"judge\"][data-k=\"tone\"]'); b.replaceWith(b.cloneNode(true)); })()" },
  /* a card's by-line set to one long unbreakable line */
  L7: { css: ".cp46 .cp46-ct-b { white-space: nowrap !important; width: 900px !important; }" },
  /* the title's hit area no longer covers the card */
  L8: { css: ".cp46 .cp46-open::after { display: none !important; }" },
  /* the thumbnail encoded as PNG at full quality: a 240px noise picture is then far over 100 KB and is refused */
  L9: { js: "(() => { const o = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb) { return o.call(this, cb, 'image/png'); }; })()" },
  /* "Later" stored for good: the reminder never comes back (simulated by hiding it after the reload) */
  L10: { css: ".cp46 [data-cp=\"reminder\"] { display: none !important; }" },
};
