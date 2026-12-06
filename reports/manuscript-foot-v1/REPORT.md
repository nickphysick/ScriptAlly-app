# Manuscript foot v1 — report

Branch `manuscript-foot-v1` (pushed, **not merged to main**). Deployed to dev only.

## 1. False premises

1. **"by {author}" has no ready source.** `bylineFor` returns a sentence and nothing calls it. The band's "by {name}" uses `currentUser.name`, the same source the Dashboard greets with. WorkspaceShell passes it to both BarSwitcher mounts as `author`. An account with no name shows no byline; it never shows a placeholder.
2. **The rail's Feedback box didn't fit the 46px slot.** The app's box was 42×34 and, with its label, 50.5px tall. It is now the ref's 32×30, radius 9, with a 16px icon and a 4px gap.
3. **The ink harness has been stale since the rail became the default.** `inkOpen` needs the expanded sidebar as its starting point, and that state is no longer reachable. So `inkShell` INK10/INK18, `inkShots` and `shellMenus` MS* hang until the 7-minute timeout. This was true on the base too. Their assertions were rewritten for the new card, but they **were not run**.
4. **The harness account has no shelved book.** The "· Shelved" row and its last-place ordering are covered only by the unit test (`manuscriptCard.test.tsx`), not by a rendered measurement.
5. **The band line can't always stay on one line.** The ref keeps genre · words · "Querying since" on one line. A long genre plus a word count would be cut there. Instead, "Querying since" wraps under the line, right-aligned, and nothing is cut.

## 2. Base and gates

- **Base:** `origin/dev/line-vv7-…-vv10-qlv6` @ `c98113a7a`. That is the newest dev line, and it contains `d2a28dc86`, which built the bundle dev was serving (`index-IBXIaRtB.js`).
- **Typecheck:** baseline 0 errors; final 0 errors. Both were run with `NODE_OPTIONS=--max-old-space-size=8192`, since the default heap OOMs.
- **Build:** clean before and after; the only match is the expected chunk-size note.
- **Vitest:** baseline 1 failed / 14,551 passed; final 1 failed / 14,560 passed (1,048 files). The one red is the same in both, `todoNudgeClosePhase6`, and comes from the base. Nine tests were added.

The gate was "no worse than baseline", and it holds.

## 3. Phases

### Phase A — `c15973986`: the foot reordered and respaced

**Change:** the foot is now Feedback 46 · 16 · hairline · 16 · manuscript 54 · 8 · account 48 · 8 padding, in both states. The DOM order is the visual order:
- rail: `.wsr-footer[data-sbl=foot]` > fb, `.wsr-rule`, ms, me
- full sidebar: `.ws-sfoot` > fb, `.ws-srule`, ms, me

**Deleted:** the old order (rule above the manuscript, Feedback below it), the old rail Feedback box size and the old slot margins. The reference is enrolled at `design-refs/manuscript-foot-v1/` (sha256 771dc7f9…8597).

**Locks** (`tests/e2e/manuscriptFootV1.measure.ts`):

| Lock | Checks | Mutation | Result |
|---|---|---|---|
| MF-A1 | slot order equals DOM order, both states | swap the fb and ms nodes in page | red |
| MF-A2 | slot heights 46/1/54/48 and gaps 16/16/8/8 | change a slot's height in page | red |
| MF-A3 | the rail and the full sidebar have identical slot geometry | change one state's gap in page | red |

`sidebarLayoutV1.measure.ts` B1 and B2 were rewritten for the new order (nav, fb, rule, ms, me; the foot's top is its first slot). Both are green.

### Phase B — `c04676b4f`: the navy tile

**Change:** `MsTile` is 36×36, radius 9, on `--ink-band`, with an inset cream ring at 16% that lifts to 50% on hover, focus-visible and menu-open. Initials are typewriter 15px cream. The tile is the same in both states, and the rail keeps its "Manuscript" label.

**Deleted:** the cream title-page tile, its `::after` rule, and its `--rail`/`--side` modifiers.

**Locks:**

| Lock | Checks | Mutation | Result |
|---|---|---|---|
| MF-B1 | the tile is 36, r9, navy fill, cream 15px typewriter initials, no `::after`, same in both states | the base itself (cream tile, 30 and 36); in page, swap the fill | red on both |
| MF-B2 | the ring is 0.16 at rest and 0.5 on hover, focus and open | pin the ring in page | red |

`sidebarLayoutV1` C1 was rewritten (tile 36 in both states) and is green.

### Phase C — `a6d43a2ec`: the pop-up is a book card

**Change:** the rail/side menu is a book card in the Quick actions frame:
- a navy band: 46px tile, title, by {name}, `switcherMeta`, Querying since
- three numbers, or "No queries yet"
- a Switch row per other book, shelved books last
- Open this manuscript
- the Add a manuscript soon row (`aria-disabled`, not a menu item)

**Position:** 8px right of the sidebar's edge. The card's foot sits 6px under the manuscript slot's foot, and the card grows upwards, staying at least 8px from the window's top.

**Keyboard:** M opens it; focus goes to the first choosable row. Arrows, Home and End move through rows (`menuRows`). Escape returns focus to the tile, and Tab doesn't trap.

**Shared frame:** the `.mn` frame moved out of `quickActions.css` into a new `menuFrame.css`, unchanged, and both menus import it. `QuickActions.tsx`'s only change is that import.

**Deleted:**
- the old menu language in this menu: "YOUR MANUSCRIPTS", "SHELVED", the hint, the checkmarks, `aria-checked` and SOON
- `TitlePageCover` and `Cover`'s `titlePage` prop
- the `.ws-tp*` block, `.ws-ms--side .ws-ms-cov*`, the old `--port[data-open]` rule, and `--ink-tp-paper`/`--ink-tp-clip` in `index.css`

The `"bar"` placement keeps its old menu: no app mount uses it, and only `barSwitcher.test.tsx` renders it.

**Locks:**

| Lock | Checks | Mutation | Result |
|---|---|---|---|
| MF-C0 | Quick actions renders identically: 30 elements × 480 computed properties against `qa-menu-baseline.json` | swap the shared frame for `sa-pop` | red (C0, C1, C2) |
| MF-C1 | the card wears `.mn`/`.mn-in`, not `sa-*` | swap the class in page | red |
| MF-C2 | position: edge + 8; foot = slot bottom + 6; ≥ 8 from the top | the `sa-pop` swap | red |
| MF-C3 | the numbers match their derivations | point active at the total | red (52 vs 39) |
| MF-C4–C6 | content, row order, keyboard (M, arrows, Home/End, Escape back to the tile, Tab) | — | green |
| MF-C7 | no uppercase mono anywhere in the card | uppercase mono in page | red |
| unit | `manuscriptCard.test.tsx`, 9 tests: shelved row, live-but-undated query (6/4/2 population), no name, no queries, with you at 0 | active → total | red |

MF-C0 now shows 0 differences. Every population was proved non-zero, for example 52 queries, 39 active and 9 with you on The Smoke Test.

## 4. The measured foot

Both states measure identically.

| Viewport | Foot top | Feedback (top/h) | Hairline | Manuscript (top/h) | Account (top/h) | Foot height |
|---|---|---|---|---|---|---|
| 1512×982 | 785 | 785 / 46 | 847 | 864 / 54 | 926 / 48 | 197 |
| 1280×800 | 603 | 603 / 46 | 665 | 682 / 54 | 744 / 48 | 197 |

At 1280, only the foot's top and height were read off the run. The slot tops in that row are worked out from those two figures, using the slot heights and gaps that MF-A2 locks.

Before, at 1512: rule 797, manuscript 810/52, Feedback 862/58, account 920/48, foot 185.

**Card placement:**
- The card's left edge is at 88 on the rail and 256 in the full sidebar.
- At 1512 the card's foot is at 923.8, which is the slot bottom (918) plus 6.
- At 1280 the card's top is at 27, which clears the 8px minimum.
- With 6 other books the card is 715 tall.

## 5. Which "active"

The card uses `liveCount` (`src/lib/dashBreakdown.ts:55`), which is `liveQueries().length`. A query counts when it has a `LIVE_STATUSES` status **and** a sent date.

- **The Dashboard** calls it at `src/components/dashboard/v58/Dash58.tsx:250` as `liveCount(scopedQueries)` for its "{n} active queries".
- **The card** calls it at `src/components/shell/BarSwitcher.tsx:423` as `liveCount(activeQueries)`, where `activeQueries = scopeQueries(queries, activeId)`, the same scoping.

On the harness both read 39 for The Smoke Test. "Queries" is the scoped count, and "with you" is `switcherStanding(...).withYou`, or 0 when no query is live.

## 6. Tests rewritten, goldens retired

**Rewritten:**
- `sidebarLayoutV1.measure.ts`: B1, B2, C1.
- `switcherV2.measure.ts`:
  - `menuOpen` and `focused` now read `.ws-ms-menu--port` and `data-ms`.
  - S4 and S5 now expect focus on the first "other" row.
  - S6's second half now clicks the band and expects the menu to stay open with no toast.
  - S8's transition regex is now `^0\.16s, 0\.2s`.
- `sidebarRail.measure.ts`: SR3.4 now clicks `[data-ms="band"]`.
- `pageHeaderV2.measure.ts` §4.5 and `pageHeaderV2Lib.ts`.
- `inkShell.measure.ts` INK10 and INK18; `inkShots.measure.ts`; inkLib's `ink10-tile` mutation (now the cream background on the tile).
- `shellMenus.measure.ts`: the selector was removed from `eachMenu` and the MS6 control map, and the MS4 check now takes a `tag` (`["i","coming soon"]` for the selector's soon row).

**Green:** MF-*, SBL1, quickActions QA1–QA4 (untouched), SR3.4, and switcherV2 S4, S6 and S8.

**Red before this pack, not from it:**
- switcherV2 S5 passes its M-key checks, then fails on the "+ Add an agent" header button, which Add an agent v2 retired.
- sidebarRail SR1.3, SR2.4 and SR2.5 are stale: the phone band, renamed settings labels, and a badge that `railCount` caps at "99".
- pageHeaderV2 §4.5 (×2) fails only its "page changed" row. The first other book is `cv25-ms-empty`, a twin "Murphy's Day Out". This is inferred, not run on the base.

**Not run:** the ink suites, for the reason in false premise 3.

**Goldens retired:** none were image goldens. The cream title-page tile assertions and the old selector-menu entries in the ink and shellMenus suites are gone. `qa-menu-baseline.json` (written once with `MF_QA_BASELINE=write`, before the frame moved) is the new golden for MF-C0. Screenshots are behind `MF_SHOTS` and were not committed.

## 7. What couldn't be built as drawn

- The band line wraps rather than cutting (false premise 5).
- The rail Feedback box was shrunk to the ref's 32×30 so the 46 slot holds it (false premise 2).
- Card rows are `width: calc(100% - 12px)`. The ref's `width: auto` doesn't stretch a `<button>`, so the rows shrank to their content.
- The shelved row is proved in a unit test only (false premise 4).

## 8. Dev

- **URL:** https://scriptally-dev.web.app
- **Bundle:** `index-D6QbK-jt.js`, built from `a6d43a2ec` (the pushed tip) in a clean scratchpad checkout. The served hash was checked against the build.
- **Previously served:** `index-IBXIaRtB.js` (qlv6 line, `d2a28dc86`), which this branch contains.
- **Not deployed:** prod, and no merge to main.
