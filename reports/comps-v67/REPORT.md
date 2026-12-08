# Comparable titles v67 — the Materials layout rules (8 Dec)

Reference: `design-refs/comps-v67/comparable-titles-v67.html` (SHA-256 7010e4e8d7d0b1f0d5279bab0cdf05f1c6594af14da080239086d5a7c9c3c3bd, verified).
Worktree `ScriptAlly-cv67`, branch `comps-v67`, cut from the line dev served:
`dev/line-…-cv57-cv61-pk65-vv12-pk66-vv121` @ 5a727459d (`index-D4unyG1t.js`).

## False premises in the prompt

1. **The Show menu has five options, not four.** `lib/compsLibrary46.showOptions` is All, Recommended, Sent, **In a draft**,
   Not used. The four tabs are built as the brief names them; "In a draft" has no tab (its comps are under "All").
2. **Submission packages does not use `useHowItWorks`.** Only Versions does; Submission packages carries its own copy
   (`howOn`, `withHow`, its own layout effect, `ESC_LEVEL.pageMode`). This page uses the shared hook, as Versions does.
3. **There is no cut-out of the magnifying-glass hawk.** The reference itself embeds the explainer drawing (bookshelf,
   brush stroke, cut off at the waist). The title row and the hero use that drawing (`TITLE_HAWK67`, one constant).
4. **The reference's Group and Sort have fewer options than the app's.** The app's are kept, as the brief says.
5. **The reference wraps its tools row with a viewport media query**, at 1560. The brief asks for a container query:
   built on the row's own width (under 1210 wide: one line at 1680, two at 1440 and below).
6. **The reference's notice-to-heading gap renders 16, not 18.** Built at the brief's 18.
7. **The match function's key-check labels equal the brief's five labels** (no difference to report). They are read from
   `matchComp`, never typed (`KEY_LABELS67`; a unit test holds them equal to the brief's).

## Baseline vs final

| Gate | Baseline (Step 0, before any edit) | Final (clean tree, after Phase 5) |
|---|---|---|
| `tsc --noEmit` (8 GB heap) | exit 0, no output | exit 0, no output |
| `vite build` | exit 0, no error or warning line | exit 0, no error or warning line |
| Vitest | 1 failed, 1057 passed (1058 files); 1 failed, 14703 passed, 3 skipped (14707) | 1 failed, 1058 passed (1059 files); 1 failed, 14713 passed, 3 skipped (14717) |

The one red in both is the known `src/lib/todoNudgeClosePhase6.test.ts › Phase 6 › Analytics reads the derived tasks…`.

## Phases

| Phase | Commit | What |
|---|---|---|
| Step 0 | 6b9508d7c, f3fe12c40 | The reference alone; Query letters, Versions and Submission packages shot at 1680/1440/1288/1100 (reports/comps-v67/step0/, `SHA256SUMS`, STEP0.md) |
| 1 · title row | 72aaec4aa | `comps67/CompsTitleRow67` (hawk 104, h1 "Your comparable titles" typewriter 30, "How it works" quiet link, "+ Add a comp"); explainer card, "Hide this", slim row and stored closed state removed; margins clamp(24px, 12.5vw, 160px) |
| 2 · tools row | 59e62c973 | `comps67/CompsTools67` + `compsTabs67` (four tabs with search-blind counts on a 1px #e3dcd0 hairline, ARIA tabs, arrow keys; Find 190, Group, Sort; container-query wrap); workspace 28 under it, notice then groups (34/12/14); `CompsLibrary57` is the groups only |
| 3 · Scout | 69f8c6e29 | `comps67/CompsScout67` (the second section, 64 under the last card; serif 24 heading, "Coming soon", line, white card 40/60 with the "pile" picture, aria-hidden); `CompsScout61` and "See an example" deleted |
| 4 · landing page | fc8c5be55 | `comps67/CompsLanding67` for day one and How it works (`useHowItWorks`, `?how=1`); `CompsHow30` and `CompsFirst46` deleted |
| 5 · measure | 049002ded, 12287043b | `tests/e2e/comps67.measure.ts`, `comps67Mutate.mjs`, `RETIRED-comps-v67.md`, readings and shots; docs/decisions/comps.md |

Paths: `src/components/manuscripts/ComparableTitlesPage.tsx`, `src/components/manuscripts/comps67/*`,
`comps57/{CompsLibrary57.tsx,comps57.css,compsCopy57.ts,comps57.test.tsx}`, `comps30/comps30.css`, `comps46/comps46.css`,
`src/lib/explainerCard.ts`, `src/components/materialsPageSmoke.test.tsx`.

The first final Vitest run had a second red, made by this build: `src/lib/compsInQueryRetired.test.ts` sweeps the
comps page's folders and requires more than 10 files; deleting `CompsHow30` and `CompsFirst46` left exactly 10. Its folder
list stopped at comps46/, so comps57/ and comps67/ (both part of the page) join the sweep (12287043b): it reads more of
the page, and its assertion is unchanged. The rerun is the row above.

## Locks R1–R14

`tests/e2e/comps67.measure.ts` on the emulator, v46's seed (`seedComps46.mjs`), 1680/1440/1288/1100 × 900.
**Red-before:** `CP67_PROVE=1`, one width per run (a long run slowed the emulator until a seed call timed out at 1440 —
see Deferrals): every lock went green, then red under its own mutation (`comps67Mutate.mjs`), at every width —
13 × 4 proofs, 0 unproved, 158 readings per width (reports/comps-v67/readings-prove-w{1680,1440,1288,1100}.json).
**Final run, all widths in one:** 316 readings, 0 failed (reports/comps-v67/readings.json); shots in reports/comps-v67/shots/.

| Lock | Holds | Mutation that reddens it |
|---|---|---|
| R1 | The title row first under the app's tabs; hawk 104; h1 "Your comparable titles", Special Elite 30, the only h1; hawk ≥16 under the sheet (46); no explainer card, slim row or page header | the hawk at 90 |
| R2 | One filled button in the title row ("+ Add a comp"); "How it works" no border, fill or ring; nothing overlaps the title, not cut off | the link filled navy |
| R3 | Hairline 1px #e3dcd0, the content's width; the selected tab's underline on it; each tab's count = the cards it shows; typing a search moves no count; one unsent comp: no "Sent with queries" tab | the hairline 2px |
| R4 | All / Recommended / Sent / Not used yet show the comps the Show menu did (fixture facts from the seeder); no Show menu; Find, Group and Sort still work | a sent comp hidden |
| R5 | Workspace 28 under the tools row; the Scout's heading 64 under the last card | workspace 40 |
| R6 | Title row, tools row, workspace and Scout 160 from the sheet (1680/1440/1288), 137.5 (12.5vw) at 1100 | MATERIALS_MARGINS' 96 back |
| R7 | Typewriter only on "Your comparable titles"; on the landing page only on its h1 and three h2s; the serif on "The Scout", a group heading, a card title, a number disc | card title, Scout heading, disc in the typewriter |
| R8 | Scout heading 24, its line one line, the card white at 14px corners; picture aria-hidden, no Tab stop, takes no click, absent from the a11y tree; "Tell me when it's ready" → "We'll let you know" + snackbar, and back; no "See an example" | a real button in the picture |
| R9 | "How it works" → `?how=1`, landing page alone at the top; the way back, Escape and Back each return to the scroll position (200) with focus on "How it works"; the way back stays 16 under the scroller's top at the foot; the landing page's "+ Add a comp" returns and opens the drawer | the way back hidden |
| R10 | Day one: the landing page first and alone (no title row, tools, Scout, way back, header), "+ Add your first comp" and "How it works"; the same with `?how=1`; "How it works" scrolls to the first section | a title row prepended |
| R11 | The hero h1 two lines (34 at 1680/1440, 30 at 1288, 26 at 1100); nothing outside, no clipped text, no sideways scroll: populated, panel (both tabs), landing page, one comp, day one | the h1 nowrap |
| R12 | Query letters, Versions, Submission packages pixel-identical to Step 0 (top and foot, right of the rail, under the beta banner) | their titles moved 1px |
| R13 | Every clickable ≥ 24 × 24: the page, the panel (both tabs), the landing page, day one | link and way back 16 high |
| R14 | v61's P7 (opaque cards, the dashed ring) and P8 (the add tile): green, proved at all four widths, 128 readings (reports/comps-v67/r14/v61-readings-prove-P7-P8.json). v57's N2–N6, N8, N11 (`comps57.measure.ts`, `CP57_PROVE=1`): green, proved at all four widths, 272 readings, 0 failed (reports/comps-v67/r14/v57-readings-prove.json) | their own mutations |

Two locks were loosened while writing them, not the page: R3's underline is declared 2.5px and computes 2px at 1×
(Chrome rounds a border to device pixels), so 2px or 2.5px passes; R10's "How it works" lands the section 52 under the
scroller's top (the brief says only "scrolls to the first section"), so 0–64 passes.

**Retired** (tests/e2e/RETIRED-comps-v67.md): v61's P1, P2 (→R6), P3 (→R12), P4 (→R7), P5 (→R2/R10), P6 (nothing:
no closed state), P9 (→R8), P10 (→R11), P11 (→R13), because their subjects (the opening card, the slim row, v61's Scout
row and example, day one's steps) were deleted.

## Deleted

- `comps57/CompsScout61.tsx` and the v61 Scout CSS; `compsLine61`, `EXPLAINER_CARD57`, `EXPLAINER_ART57`, the v61 copy block,
  `OPEN_HEADING61`/`OPEN_LINE61` (now `HERO_H67`/`HERO_LINE67`).
- `lib/explainerCard.openExplainer` (no other caller).
- The explainer card, slim row and stored closed state on this page; the explainer-art, cp61-hero, slim row, cp61-b,
  cp61-lnk, cp57-bar rules in comps57.css.
- `CompsLibrary57`'s toolbar, Show select and "Showing x of y".
- `comps30/CompsHow30.tsx` (the How it works pop-up) and its comps30.css rules; `comps46/CompsFirst46.tsx` (day one's steps)
  and its comps46.css rules (rc, slot, first, steps). Nothing else imported either.
- The shared `ExplainerCard`'s `closeLabel` prop now has no caller (left in place: shared part, other pages untouched).

## Un-ruled decisions for Nick (built as written)

1. The Show menu as tabs (the rules list only Search, Group and Sort), and the tools dropping to their own line when they
   don't fit beside the tabs.
2. The blush notice kept as the first thing inside the workspace.
3. The Scout's picture: "picked out of the pile".
4. The Scout's filled navy button — a second filled button on the page, outside the title row.
5. The landing page's middle: a checks diagram and three step cards, not "three short sections with a picture each".
6. All the landing page's wording below the hero, and the one-line reasons under each check.
7. The title-row hawk is the old drawing (bookshelf, brush stroke, cut off at the waist): it needs a cut-out file.

## Deferrals

- **A cut-out of the hawk** — Nick (then one constant, `TITLE_HAWK67`, changes).
- **The long one-run proof batch slows the emulator** until `seedComps46.mjs` times out (120 s) — seen at 1440 in the first
  full run; proofs run per width (`CP67_WIDTHS`). Owner: whoever next touches the comps harness.
- **`ExplainerCard`'s unused `closeLabel` prop** — whoever next touches the shared explainer card.

## Dev

https://scriptally-dev.web.app/manuscripts/comps — bundle **`index-DA6JzFwm.js`**, built from `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9-vv10-qlv6-msf1-qlv7-qlv71-vv11-qlv72-vv111-pk63-qlv9-pk64-cv57-cv61-pk65-vv12-pk66-vv121-pk67-cv67`
@ b8371e4a5 (hosting only). Dev had moved on while this was built: it served `index-C6dGzNoI.js` from the `…-vv121-pk67` line
(Submission packages v67), so comps-v67 was merged onto that line as a new branch (clean merge; tsc and the shared tests
green on the merged tree) and deployed from a clean scratch checkout, the served hash checked after.
On the merged line, R12's Packages shots no longer match this build's Step 0: Submission packages v67 changed that page.
R12 holds on `comps-v67` itself, where it was measured.
