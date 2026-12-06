# Query letters v7: report (6 Dec)

Plain Materials header, the letter built from the Dashboard's parts, and the workspace no longer clipped.
Ref: `design-refs/query-letters-v7/query-letters-v7.html` (SHA256 76b8fc3e…388619, from `~/Downloads/query-letters-v7-pack.zip`).

- **Branch:** `query-letters-v7`, cut from `dev/line-…-vv10-qlv6` @ `c98113a7a` (the line dev served at the start: `index-IBXIaRtB.js`). No v6.1 was ever built (no branch, no commit).
- **Dev line:** `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9-vv10-qlv6-msf1-qlv7` @ `26c1433e0`.
  - While this ran, manuscript-foot-v1 deployed `index-D6QbK-jt.js` from `a6d43a2ec`, which sits on the qlv6 line. So this line is `origin/manuscript-foot-v1` with `query-letters-v7` merged in. The merge was clean and touched no shared files (manuscript-foot-v1 changes shell files, tests and reports).
- **Deployed to dev:** hosting only, `index-DnhE-JqG.js`, built from the pushed tip in a clean scratchpad checkout. The served hash matched the build.
- **Not touched:** main, prod, rules, `firebase.json`, `src/types.ts`, the Dashboard, the shared navy header, the shell, the other Materials pages, StatusDot, recomputeQuery and the phone page.

## False premises

1. **"How it works" opens the page guide.** Query letters has no page guide: PageChecklist covers Query Centre, Manuscripts, Versions and the Contact list only. As the brief allowed, both "How it works" buttons are left out, and the card closes with its cross.
2. **"The Manuscripts header's hawk with boxes."** The Manuscripts page header draws a placeholder ArtSlot, not this drawing. The drawing is `public/images/packages/packages-hero-boxes.png` (`?v=aee79d51`), which a MaterialsOverview comment calls "manuscripts_header.png". That file is used here, mirrored, at 150px.
3. **"Use the Dashboard card's frame."** The Dashboard's `Frame` (dashboard/v2/Frame.tsx) is styled only under `.d58.d2`, so it cannot be mounted elsewhere. The card uses the app's shared rim and panel (`.sp-rc` › `.sp-rc-in`, primitives.css), which is what the Dashboard frame paints with. QL7-K compares the computed values with the Dashboard's own elements, and they match.
4. **The segmented control is a component.** The chart card's `.d22-tog` is markup inside Dash2Active, so its values were copied into `qlv7.css`. QL7-K compares them with the live Dashboard.

## The clipping: its cause, before and after

Reproduced with real wheel events (`page.mouse.wheel`) on v6's built bundle, with Voice-led open:

| v6 (`c98113a7a`) | 1288x650 | 1440x900 |
|---|---|---|
| Page scroller | `#app-stage-scroll`, 536 tall, scrolls 337 | the same, 786 tall, scrolls 44 |
| Workspace height (v6's fit rule) | 504 | 461 |
| Left column (shown / content) | 420 / 464 | 377 / 421 |
| Table body, Comps-forward (33 rows) | **102px, under 2 rows** | **94px, under 2 rows** |
| Last left section | cut off below the window (507–646 against a bottom of 642) until the wheel was over the column itself | in view |
| Wheel at the end of the table body | the page did not move (`scrollTop` stayed at 289) | the page did not move |

**Cause.** There were two:
- v6's fit rule sized the workspace to the room left under the header at the top of the page, not to the window. That left the table body under two rows tall.
- `overscroll-behavior: contain` on the list, the left column and the table body kept the wheel in each inner area at its end, so the page never moved while the pointer was over them.

The shell's scroller was never at fault, and nothing on the shell changed.

**After (v7, emulator, QL7-R):**
- The workspace is the scroller's height less 32px and any sticky chrome, never under 640: 640 at 1288x650, 754 at 1440x900, 934 at 1920x1080 and 640 at 1100x760.
- On Results it grows to show at least four full rows (61px each): the table body is 259px at 1288 and 1100, 338 at 1440 and 574 at 1920.
- Every inner area scrolls, and at its end the wheel carries on to the page.
- With the card and notice both shown and hidden, on both tabs, at every size, the wheel alone reaches the header, the last letter, the plus, Attachments, the last table row, the whole workspace and the page's very end.
- **Red proof:** with v6's `contain` put back (`QL7_BREAK=contain`), the last letter and Attachments can't be reached at 1288x650. The lock fails, which proves the cause.

## The Dashboard parts

| Part | Reused or copied | From |
|---|---|---|
| Card frame | **reused** `.sp-rc` / `.sp-rc-in` | primitives.css: pad 8px, radius 20px, inner radius 13px, the hairline edge |
| Navy band | copied | dash2Active.css: `var(--sp-anthracite)`, 12px 18px padding (rgb 42,58,82 on both pages) |
| Segmented control | copied | `.d22-tog`: 3px padding, radius `--sp-vsw-r` 12px, rgba(255,255,255,.1); options `--sp-vsw-opt-h` 34px, radius 9px; selected #fffaf3 |
| Blue-grey band (What it includes) | token | `STAGE_COLOURS.full.bandRequested` (the "With you" band) |
| Sand bands | token | `STAGE_COLOURS.queried.band` #efe6d6 (the "Expected back" band) |
| Hero card | token | `STAGE_COLOURS.full.tint` #eff3f7, radius 12px (the lead card `.d2-nup.nu-lead`) |
| Four counts | copied | `.d3-marks`: `StatusDot` 20px, 22px typewriter number, 14px label; `MARK_STATUS` for the marks |

QL7-K reads the computed styles of the live Dashboard and of this page in the same run and checks they match. The bands' colours come from `STAGE_COLOURS`, never typed as hex in the component.

## Gates (baseline recorded before any edit, at `c98113a7a`)

| Gate | Baseline | Final (`bc05510bd`) |
|---|---|---|
| tsc (4 GB heap) | 0 errors | 0 errors (and 0 on the merged dev line) |
| build | clean | clean (no errors or warnings) |
| Vitest | 1 failed / 14551 passed / 3 skipped (1047 files) | 1 failed / 14555 passed / 3 skipped (1048 files) |

The one red both times is the inherited `todoNudgeClosePhase6`, which is not on this page.

## Commits (`query-letters-v7`)

1. **`fad90f91b` — phase 1: plain Materials header, explainer card, notice.** The ref and its SHA256, `lib/queryLetters.ts` (`lettersHeaderLine`, `noLetterNotice`), `lib/queryLettersV7.test.ts`, `lib/explainerCard.ts`, `materials/MaterialsPageHeader.tsx`, `materials/ExplainerCard.tsx` and `materials/materialsPageHeader.css`.
2. **`fd3d09ba2` — phase 2: banded letter card and The letter tab.** `letters/v7/LettersV7.tsx`.
3. **`4ab939cd6` — phase 3: Results tab.** `letters/v7/ResultsV7.tsx` and `letters/v7/workspaceSize.ts`.
4. **`bc05510bd` — phase 4: workspace one window tall, page always scrolls, locks.**
   - The page (`QueryLettersPage.tsx`), the v6 edits and deletions, `qlv7.css`, the unit tests, the smoke test, `queryLettersV7.measure.ts`, the retired v6 measure and `pageWidth.measure.ts` re-pointed at `.mph`.

The page was built as one piece, so phases 1–3 are additive modules that are not mounted until Phase 4. Their messages describe each phase as a whole; the Phase 4 message says which wiring and deletions actually land in it, since history is never amended. Only the tip was gated.

## Deleted

- From v6: `DeskHead`, `CompsBlock`, `LetterFileBlock` and the dashed new-row and its list note (`LettersV6.tsx`); `ResultsBlock` (`DeskResults.tsx`); `deskFit.ts`, `qlv6Fit.test.ts` and `qlv6Desk.test.tsx`.
- From the CSS: the desk, results and fit rules in `qlv6.css`, including all three `overscroll-behavior: contain` rules.
- From the page: `OpenHeader` (the navy header leaves this page only; its component and CSS are untouched).
- `tests/e2e/queryLettersV6.measure.ts` is retired: every test is skipped, with a RETIRED note.

## Locks

There are 32 measured locks on the built bundle (`tests/e2e/queryLettersV7.measure.ts`), and all pass on the emulator (31 in the full run; the 1100x760 reach lock passed on rerun after its harness fix). Below them are the unit locks (99 tests across the letters files).

| Lock | What it holds | Red proof |
|---|---|---|
| QL7-R | Reach by real wheel input at 1288x650, 1440x900, 1920x1080 and 1100x760, with the card and notice shown and hidden, on both tabs. The scroller scrolls; the workspace is ≥640 and shows ≥4 rows (24+ rows in the population). | red under `all`, and under `contain` alone |
| QL7-O | No sideways overflow at 1920, 1440, 1288, 1100 and 900, on both tabs (98 and 657 elements checked) | red |
| QL7-1 | The header's place on the sheet against the ref, at 1440 and 1920: h1 at y 40, line at 110.8, header height 137.8 and the button's right edge, all equal to the ref. No navy header on this page. | red |
| QL7-1b | The Versions navy header is unchanged from the v6 baseline (screenshot diff): 0 px at 1440, 1 px at 1920 (Δ29, antialiasing in the shell's bar, allowed ≤4 faint pixels) | not run under BREAK (it compares a page v7 doesn't render) |
| QL7-L / L2 | The four line wordings on the harness book, by retiring and bringing back letters (every change undone; the in-use letter restored) | unit (`queryLettersV7.test.ts`) |
| QL7-C | Closing the card survives a reload; no "How it works"; the notice is plural at 11 with "Pick them" and blush #f6e5dc with no hatching (singular in unit) | unit |
| QL7-T | Opens on The letter; Results is kept while moving between letters; a fresh visit returns to The letter | — (behaviour) |
| QL7-K | The Dashboard token comparison | red |
| QL7-B | The groups sum to the queries sent (33); full + partial = asked for more (17); the bar's parts are in proportion within 1px; a query rejected after a request counts as asked for more (8 closed now, 6 closed with no request) | red |
| QL7-HD | The head at every width; at a 380px results column the head is Agent and Status, and both sorts work | red |
| QL7-M | The comps multi-select on a sent letter with none recorded (population: `cv25-ms` / `cv25-let-1`). Ticks write nothing; Escape discards; Save writes once; afterwards the chips have no crosses and the fixed line shows. The tick shows only on a ticked box. | — (journey) |
| QL7-J1…J5 | Attachments attach, replace and remove, each undone; New letter from the header and from the plus (48px round), undone; includes add and remove, undone; rename (empty refused, Escape, Enter, Undo); Use for new queries, undone | — (journeys) |
| QL7-P | The phone page at 390 is pixel-identical to the v6 baseline (0 of 329,160 px) | — |

**Red proof:** `QL7_BREAK=all` turned 15 locks red, and `QL7_BREAK=contain` turned QL7-R red on its own. The journeys skip under BREAK.

**A bug the screenshots caught and fixed:** the multi-select's ticks were inverted. Empty boxes showed a tick, because the list's own icon colour painted it. The tick now shows only on a ticked box, and QL7-M locks it.

## Screenshots

- `shots/`: emulator screenshots at 1288x650, 1440x900 and 1920x1080 (on load, the workspace on each tab, the bottom, the card and notice, the comps multi-select, the narrow table and the phone).
- `ref/`: the ref at the same sizes.
- `shots/v6-clipped-*.png`: v6 before the fix.
- `shots-dev/`: deployed dev.

## Checked on deployed dev

Run on `https://scriptally-dev.web.app` (`index-DnhE-JqG.js`) with the harness login (`ALLOW_LIVE_FIRESTORE=1`), read-only locks only, at 1288x650 and 1440x900. Every check passed:

- **QL7-R:** reach by wheel at both sizes, all eight states. The figures match the emulator: workspace 640 and 754, table body 259 and 338.
- **QL7-O:** no sideways overflow at both sizes.
- **QL7-1:** the header at 1440 equals the ref.
- **QL7-L:** the header's line.
- **QL7-K:** the Dashboard tokens.
- **QL7-B:** the groups and bar at 1288.
- **Screenshots** at both sizes.

The first run passed 10 of 11. QL7-O at 1440 hit the e2e sign-in throttle (the shell never rendered) and passed on a rerun of that one test. Screenshots: `shots-dev/`.

## Prod owed (Nick)

- The rules for `includes`, `letterFile` and `letterFileAt` on versions, and `Query.sentLetterFile` (carried from v6: the dev rules have them, prod's don't).
- Nothing new in v7 needs a rules change. The comps save is the existing `compIds` write, under the existing once-only guard.

## Questions for Nick

1. **The counts' sizes.** The four counts use the Dashboard header's sizes (22px number, 14px label) in the ref's grid. The ref draws them larger (26px and 16px). *Recommendation:* keep the Dashboard's sizes, so the two pages read as one system.
2. **The band's height.** The navy band uses the Dashboard chart band's padding (68px tall here); the ref's is 76px. *Recommendation:* keep the Dashboard's.
3. **At 1100x760** the 640 floor is only 6px under the window's 646px, so the whole workspace fits in view only in a 6px scroll range. Choosing a letter scrolls it into view. *Recommendation:* keep the floor as briefed.
4. **The in-use pill in the list** stays under the name, as in v6, not beside it as in the ref; the brief kept the list as in v6. Say if you want it moved.
