# Retired by Versions v9 (5 Dec 2026)

Versions v9 (design-refs/versions-v9) made four changes:

- New versions start in a slide-in panel, and the always-on Making changes card is gone.
- The columns' heading is gone; the rail opens with the manuscript card.
- Three steps replace the bands funnel.
- Day one gains a first card and a working example.

The locks below asserted the card, the heading or the funnel, so each is listed by name. The replacements are in
`tests/e2e/versionsV9.measure.ts` (VV9-1 … VV9-11), over the same fixture (`tests/e2e/vv7Emu.mjs`).

## Components deleted

- `src/components/versions/v8/V8Composer.tsx`: the Making changes card. Its draft type, error type, tips and
  `fromOf` moved, not forked, to `v9/V9NewVersion.tsx`, the panel.
- `src/components/versions/v7/V7Parts.tsx` `VFunnel` and `FUNNEL_FILLS`, replaced by `v9/V9Steps.tsx`. No other
  callers. lib/versionsV6 `funnelGeometry` stays, with its own unit tests; nothing on the page draws it now.
- CSS:
  - the card's rules (`.v8-cmp*`, `.v8-cf*`, `.v8-cl`, `.v8-cch`, `.v8-tg`);
  - the navy rail chip (`.v8-bk`);
  - the funnel's rules (`.v7-face`, `.v7-fun`, `.v7-fz`, `.v8-vfig .v7-fun`).

## Locks retired or re-pointed

| Lock | What it asserted | Now |
|---|---|---|
| VV8-1 | card → columns → tree → timeline → shelf; no hatched pink | **re-pointed**: columns → tree → timeline → shelf, plus "no Making changes card". Its pink break moved to the manuscript card (`.v9-msc`) |
| VV8-4 | Enter, paste and Backspace in the card's change field | retired → **VV9-3** (the same three, in the panel) |
| VV8-5 | Save with no name / no change shows the card's inline error, writes nothing | **re-pointed**: the panel's footer error, plus focus moving to the field |
| VV8-6 | a saved version gets its column, selected, in view, cursor in its add box | retired → **VV9-4** (adds: the panel closes, the SAVED postmark, Undo removes it) |
| VV8-7 | the card's typed values survive selecting another column | retired: the panel is modal, so no column can be selected while a draft is open. Its draft is cleared on every open (VV9-5 "reopened on a clean draft") |
| VV8-12 | no `title` in the card or the columns | **re-pointed**: the columns (the card is gone) |
| VV8-13 | the card's two "i" buttons show the ref's text | **re-pointed**: the same two buttons, in the panel |
| VV8-15 | three 32px section headings; gaps ≥ 80 from the card down | **re-pointed**: two headings (tree, timeline), with no "side by side"; gaps from the columns down |
| VV8-16 | the notice between the columns' heading and the columns | **re-pointed**: notice → manuscript card → columns, the notice opening the section |
| VV8-17 | the card's fields at least 44px tall | retired → **VV9-11** (the panel's Name, change field and Word count) |
| VV8 screens test | screens 02 (card) and 04 (saved) | taken by VV9's screenshots (`VV9_SHOTS=1`) |
| VV7-7 | one funnel scale across the tree's cards | retired → **VV9-7** (each bar is its own version's share, count ÷ sent; no funnel svg) |
| VV7-2 | every tree card one height, nothing outside its box | **kept**. It now also holds the three steps; VV9-8 adds that they sit above the foot on one line each |

Every other VV7 and VV8 lock is unchanged.
