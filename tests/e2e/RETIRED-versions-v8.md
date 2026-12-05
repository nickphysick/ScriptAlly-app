# Retired by Versions v8 (5 Dec 2026)

Versions v8 rebuilt `/manuscripts/versions` as a workspace (design-refs/versions-v8): the Making changes card, one
column per live version, then the tree and the timeline, each with its own heading. The v7 surfaces below are deleted,
so the locks that asserted them are retired by name. The replacements are `tests/e2e/versionsV8.measure.ts`
(VV8-1 … VV8-16) over `tests/e2e/vv7Emu.mjs` (v7's fixture, extended with each query's sample and a partial and full
sent after a request), and the re-pointed `src/components/versions/versionsPageSmoke.test.tsx` and
`firstSave.test.tsx`.

## Components deleted

- `src/components/versions/v7/V7Open.tsx` — the open version's sheet (its pencils, its "Latest 6 of {n}" list and the
  swap button). Replaced by `v8/V8Columns.tsx`: every live version is open, in its own column.
- `src/components/versions/v7/V7Journeys.tsx` `NewVersionPanel` — the slide-in New version panel. Replaced by
  `v8/V8Composer.tsx`, the Making changes card on the page. (`Shell`, `useLeave`, `PickThemPanel` stay.)
- `src/components/versions/V2Overlays.tsx` `Picker` / `PickRow` — "Which version went to {agent}?" in a dialog.
  Replaced by the page's swap popover (QlPop, `data-ql5="swap-pop"`). `Layer`, `ModalShell`, `Explainer` stay.
- `src/components/versions/v7/V7Parts.tsx` `V7Founding` (the founding band: this page has none now) and `V7Notice`
  (→ `v8/V8Parts.tsx` `V8Notice`, a white bar; no hatched pink on this page).
- `src/components/versions/v2Bits.tsx` `Chevron` and `longDay` — only the Picker and V7Open used them.
- `src/components/versions/v7/versionsV7.css` — the open sheet's rules (`.v7-open`, `.v7-qrow`, `.v7-qopen`,
  `.v7-qswap`, `.v7-nm-ed`, `.v7-fun-l`, `.v7-flow`, `.v7-fl`, `.v7-gp`, `.v7-addrow`, `.v7-w`, the `.ql5-kv` pencil
  layout), the founding band's (`.v7-fb*`) and `.v7-notice`.

## Locks retired or re-pointed (tests/e2e/versionsV7.measure.ts, VV7)

| Lock | What it asserted | Now |
|---|---|---|
| VV7-1, 2, 3, 4 | the tree's layout, equal card heights, no changes text on a card, the In use pill | **kept** (the tree is unchanged) |
| VV7-5, 6 | the changes popover three ways in; the navy path follows the selection | **kept** |
| VV7-7, 8 | one funnel scale across the cards; no page overflow, the tree box scrolls only under 216 | **kept** |
| VV7-9 | selecting a card shows the open sheet and the card stays in view | retired (no open sheet) → VV8-14 (a tree card selects its column and scrolls the page up to it) |
| VV7-10 | arrow keys move the selection through the tree | **kept** |
| VV7-11 | timeline rows = live versions; marks = sent (Withdrawn left off) | **kept** |
| VV7-12 | Archive → Bring back → Undo | **re-pointed**: Archive is the column's icon button (`data-vv8="ia-arch"`) |
| VV7-13 | New version from this preselects its parent; the saved version opens | retired (no panel) → VV8-6 (a saved version gets its column, selected, cursor in its add box); VV8-4, 5 (the card) |
| VV7-14 | Pick them: the "saved … after you sent" line | **re-pointed**: "Pick them" is on the v8 notice (`data-vv8="pick"`) |
| VV7-17 | the swap button changes a sent query's version, through the Picker | retired (no Picker) → VV8-11 (the swap popover) |
| VV7-18 | the open sheet's {n} = the card's sent; timeline marks = sent | retired (no open sheet) → VV8-10 (each column's "{n} queries" = its figure's sent); the timeline half is VV7-11 |
| screens test | v7's screens 03, 05, 10, 11, 12 | retired → VV8's screenshots (`VV8_SHOTS=1`) |
| H1, H2 | the navy header's geometry; the slim bar | **kept** |
