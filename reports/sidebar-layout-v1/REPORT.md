# Sidebar layout v1: report

Branch `sidebar-layout-v1`, cut from the line dev served at the start: `dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2` @ **48f2ce3ca** (`index-CUj838Y1.js`). Not merged to main. Nothing deployed to prod.

Ref: `design-refs/sidebar-layout-v1/`. All ten SHA256s matched the brief. The HTML is enrolled in `.refhashes.json`.

Commits: A `8936d2d06` · B `70cc9a55e` · C `864f6a81e` · D `e57e0d198` · E `f6faf92eb` · locks `1aca2d6cd` · refs + decisions `928984c25` · fixes from the first green run `449dd6203` · this report.

## False premises (none of them stopped the work)

1. **"Confirm nothing uses ⌘\ / Ctrl+\."** False. ⌘\ / Ctrl+\ (and bare `[`) already toggled the sidebar (`SHORTCUTS.sidebar`, bound in `useSidebarState.ts`), and the chord fired even while typing in a field. Part E kept the binding and changed its rules: it now stands down in fields and over a dialog, and does nothing while the sidebar is pinned.
2. **Part D's hover panels were new.** False. Shell rail menu v1 (14 Nov) already opened a section's pages on hover. It used 8px/8px offsets, 224px width, 36px rows, 120ms, no icons and no counts, and its ruling said it "must never grow icons or counts". Part D restyled and re-timed it, and added icons, counts and keyboard focus. The old ruling is superseded in the decisions file.
3. **A1 would go red on today's line.** False. The hawk was already level with Search (74.0 vs 74.0, shell tabs v2's fix), and nothing but the logo row sat in the strip. A1's red comes from its mutation (below).
4. **§0.6: one first-content offset.** False. There is no shared page-padding token. The Dashboard's band sits **28** px under the sheet's top (`dash2.css` hard-codes it); Queries and the Contact list sit at **38** (a 30px page padding + the navy header's 8px margin, `qcv156.css`). The nav aligns to 28, as the brief and the mock say. Queries and the Contact list sit 10px off it; I didn't move their content.
5. **"The top bar's height" is the strip from the window's top.** The beta strip (42px) sits above the bar on every page. The bar is 64px (42→106) and the sheet's top is 106, so the top strip is the bar's 64px, measured from the panel's top.
6. **The rail tile's click opens the menu "as the old selector's did".** On the rail, the spine opened the book's page when there was only one manuscript. The tile now opens the menu in both states, with one book too, as the expanded selector always did.

## §0 recon

1. **The shell.** `WorkspaceShell.tsx` mounts both layers in one `.ws-panel` (`#ws-sidebar`). The collapsed rail is `SidebarRail.tsx` (`.wsr`, `sidebarRail.css`). The expanded sidebar (float and pinned) is `.ws-pin`, styled across `workspaceShell.css` → `inkShell.css` → `sidebarRail.css`. The top bar is `.ws-pagebar` (`inkShell.css`, 64px) and the sheet is `.ws-winwrap > .ws-window > .ws-wbody`. State store: `useSidebarState.ts` (rail / float / pinned; `scriptally:sidebar-pinned`; holds in `sidebarForce`). Measured: rail 80px; expanded 248px; bar 64px tall (top 42, bottom 106).
2. **The manuscript.** Manuscript spine v1 was the rail's navy cloth spine (`BarSwitcher` `placement="rail"`, `manuscriptSpine.css`, with a hover tilt), its cloth label (`SpineLabel.tsx`, a portalled `role="tooltip"` with the facts line `spineFacts` and "Add a manuscript · coming soon"). Its locks: `manuscriptSpine.test.tsx` (MSP-U*), `tests/e2e/manuscriptSpine.measure.ts`, `spineFacts.test.ts`. The expanded top selector was `BarSwitcher placement="side"` under the logo row, wearing `railTileNode`'s `.wsr-init` tile. Its click menu is a portalled `role="menu"` (YOUR MANUSCRIPTS, SHELVED, Open this manuscript, Add a manuscript **SOON**).
3. **The foot.** Rail: a Feedback button (terracotta outlined 42×34 icon + label, a dot for unseen replies) and a 32px initials avatar. Expanded: the founding-member card (FOUNDING MEMBER · Shape QueryHawk · Give feedback · See your notes) at ≥967px of window height, the outlined Give feedback + BETA button below that, and an icon form. Account row: 32px avatar, the name over the plan line ("Founding writer", or "Pro trial · Upgrade" for the harness account), and a gear to `/account`. Clicking the avatar or the row opens `AccountMenu` (the ink account menu: Settings, Task settings, Your notes, Help centre, Sign out); that is unchanged.
4. **Rail click.** Each rail item navigates to its section (`railTargetFor`: the section's default page, or the first page not locked for the account). Nothing opens underneath on click. Unchanged.
5. **Shortcuts.** Global, from `lib/shortcuts.ts`: ⌘K (search), `?` (shortcuts sheet), `m` (switch manuscript), ⌘Z (undo while its note shows), ⌘\ / Ctrl+\ and `[` (sidebar). Page-scoped keys (j/k, /, n, s, d, f, h, l, a, Enter, Escape, 1–9, ← →) are listed in the registry by scope. **⌘\ was already in use** (premise 1).
6. **The first content edge.** Sheet top 106 on all three pages at both sizes. Dashboard: `header.d2-band` at 134 (+28). Queries: `header.qc1531-hd` at 144 (+38). Contact list: `header.qc1531-hd.clq-hd` at 144 (+38). Not one shared token (premise 4).
7. **Survivors.** Locks present at the start: sidebar rail v1 (`sidebarRail.measure.ts` SR*, `sidebarCollapse.test.tsx`, `useSidebarState.test.ts`), sidebar materials / short labels (`sidebarNav.measure.ts` SB*), shell rail menu v1 (`railMenu.test.ts` SRM-U*, `shellRailMenu.measure.ts` SRM-E*), shell tabs v2/v2.1 (`shellTabsV2/V21.measure.ts`), shell nav v3 (`shellNavV3.measure.ts`, `tabStrip.test.tsx`, `navProMarks.test.tsx`), manuscript spine v1 (above), plus `railCount.test.ts`, `betaChrome.test.tsx` and `workspaceShell.test.tsx` SB5. The following asserted things Parts A–E change:
   - railCount (the badge's position);
   - betaChrome (the card);
   - workspaceShell SB5 (the foot anchor);
   - sidebarCollapse (the chord in fields, `.wsr-tog`);
   - SRM-U3/U4 and SRM-E1/E2/E6 (panel values and labels);
   - SR2.6, SR3.8, SR5 and SR6.1 (the toggle, the card, the separator);
   - SB3's "11px under the selector" and SB4's "the full card shows ≥967";
   - ST2-A3's mutation (the old `top:-4px` nudge);
   - qcV1385 ("Expand sidebar");
   - INK13 (the card);
   - all of manuscript spine v1.

## What was built

- **A · Alignment.** One grid on `.ws-panel`: `--sbl-top-h` 64, `--sbl-nav-top` 64 + 28, icon axis 40.
  - Rail: hawk 36px centred in the strip; items 52px, 6px apart; a 48×28 radius-9 pill and an 11.5/600 label 5px under it; the badge at (−7, −7) on the pill's corner, ringed 2px in the rail's ink. The Dashboard separator and the short-window shrink are gone.
  - Expanded: the same strip; rows 32px, 1px apart, radius 8, each icon's 18px box on the axis; labels and headings at x = 68; headings 14 above, 4 below, mono type kept.
- **B · One order.** Hawk, pages, space, hairline, then manuscript 52, Feedback 58, account 48, 14px under them.
  - The foot is identical in both layers. The top selector is removed.
  - Expanded Feedback is the outlined Give feedback + BETA button, 40px, at every height. The founding card, its "See your notes" link and the icon form are retired; Your notes stays in the account menu.
  - Avatar 30px on the axis; name 14.5/600 over the plan line at 12.5; the gear kept.
  - The list scrolls under a 24px fade.
- **C · The tile.** The spine, its tilt, its label, `spineFacts` and their locks are deleted (`manuscriptTile.css` replaces `manuscriptSpine.css`).
  - Rail tile: 30×30, radius 7, initials in serif 700 11.5 nudged up 2px, the rule at 35% ink inset 8/8/5, "Manuscript" beneath.
  - Hover ring: 1.5px rail ink, then cream 45%.
  - Upward hover panel: title in Special Elite 16, the status line at 13, a hairline, "Add a manuscript · coming soon".
  - Expanded row: 52px, tile 36 radius 8 on the axis, title in Special Elite 14 truncated, status 12.5, chevron.
  - Both states click open the existing menu, which now opens upwards from the foot.
- **D · Rail hover pages.** Rows are the expanded group's own: `children`, `sidebarLabel`, the icon map and `inkCount` (moved to `lib/workspaceShell`).
  - Placement: 4px from the rail, top 6px above the item, kept inside the window.
  - Panel: ≥214 wide, 6px padding, radius 12, a 1px hairline border, a soft shadow.
  - Rows: 32px, radius 8, serif 14.5; the current page in the active wash.
  - Timing: 80ms in, 220ms out; the bridge covers the 4px gap plus the border.
  - Keyboard: focus opens the panel (a pointer press doesn't); ArrowDown/Right go in; Enter goes; Esc refocuses the item without reopening the panel.
  - Click: unchanged. No panels while the sidebar is expanded or pinned.
- **E · Opening.** The hawk is the rail's only open control.
  - Hover/focus crossfades it (120ms) to the panel icon on the hover ground, in the same 40×40 radius-10 box. Tip: "Open sidebar ⌘\" (Ctrl+\ off a Mac). Click opens the float. The `.wsr-tog` control is removed, and the hawk no longer navigates to the Dashboard.
  - Expanded header: "QueryHawk" in Special Elite 19, 10px right of the hawk; pin and close as 28px ghost buttons; close's tip is "Close sidebar ⌘\".
  - ⌘\ / Ctrl+\ / `[` go through `shortcutBlocked` (never in a field, never over a dialog) and do nothing while pinned.

## Locks — SBL1 (`tests/e2e/sidebarLayoutV1.measure.ts`)

**Red, on the pre-change line** (48f2ce3ca; run of 28 Nov, 18 failed / 5 passed):

| Lock | Red reading |
|---|---|
| A1 | **green before** (hawk 74.0 = search 74.0, no intruders): premise 3. Red by mutation, below |
| A2 | Dashboard row top: rail 104 (1512) / 100 (1280), expanded 178; wanted 134 |
| A3 | expanded: hawk centre 33, every nav icon 29.5; axis 40 |
| A4 | headings at x 22, labels at 48 |
| A5 | dash 104→178, ms 413→108, fb 871→751, me 926→918; hawk moves 7px sideways |
| B1 | rail order nav,ms,fb,me (no hairline); expanded ms,nav,fb,me — "a manuscript control sits above the nav" |
| B2 | no hairline in either state; expanded at 1280 cut with no fade |
| C1 | spine renders, no tile (a timeout on the missing node: the lock was then fixed to report rather than wait) |
| D1 | "focusing Agents opened no panel" |
| D2 | left 88 (rail + 8), top 2px off; the manuscript hover was the cloth label, not the panel |
| E1 | no tip, then a timeout on the hawk click (the old hawk navigated); the chord fires in fields on that line |

**Green, on `449dd6203`** (28 Nov, all 23 SBL1 tests pass at 1512×982 and 1280×800):

| Lock | Reading |
|---|---|
| A1 | hawk centre 74.0 = search 74.0, both states, both sizes; nothing else in the strip |
| A2 | Dashboard row top 134 = sheet 106 + 28, rail and expanded, on /dashboard and /queries |
| A3 | every centre 40.0 on axis 40: hawk, 5 rail icons / 13 expanded icons, tile, Feedback icon, avatar |
| A4 | 17 labels and headings, every one at x 68.0 |
| A5 | 1512: hawk 56/56, dash 134/134, ms 810/810, fb 862/862, me 920/920 · 1280: 56, 134, 628, 680, 738 both states |
| B1 | nav 126/134, rule 797, ms 810, fb 862, me 920 (1512), in DOM and visual order; nothing above the nav |
| B2 | 1512: neither state scrolls; every row clear of the foot (797). 1280: rail fits (list ends 418, foot 615); **expanded scrolls** (list clipped at 615) and the fade shows |
| C1 | no spine; rail tile 30×30 with "Manuscript" beneath; expanded tile 36×36; each opens the menu |
| D1 | panels equal their groups: Queries/Responses/Analytics · Contact list/Discover · the five Materials pages · To-do list/Corkboard; Dashboard none; straight-line travel keeps it open; Esc closes and refocuses Agents |
| D2 | left 84 = 80 + 4; top 186 = item 192 − 6; width 214 (Queries), 220 (Materials); manuscript panel 758→868 over a slot 810→862 (upwards, foot +6), inside the window |
| E1 | hover: panel icon opacity 1, tip "Open sidebar⌘\"; click → float; ⌘\ → rail → float → rail; in Search it does nothing; pin unchanged |

**Mutation proofs** (`SBL1_MUTATE=all`, in-page CSS or DOM on the built branch; 12 red, 2 passing as expected):

| Lock | Mutation | Red reading |
|---|---|---|
| A1 | the nav back at 2px from the top | rail: `span.wsr-lbl` at 85 in the strip; expanded: `ws-lbl` at 49, `ws-glabel` at 90 (both sizes) |
| A2 | 28 off the nav's top margin | Dashboard row top 106, want 134 (rail and expanded, both sizes) |
| A3 | expanded rows at 8px left padding | every expanded nav icon centre 29.0, axis 40 |
| A4 | headings 9px left | Queries / Agents / Materials / Tasks at 59, not 68 |
| B2 | the list's overflow removed | 1280: "2 row(s) reach past the list unclipped, over the foot". 1512 stays green, correctly: nothing is cut there |
| D1 | Versions dropped from the Materials panel | panel [Query letters, Submission packages, Comparable titles, Manuscripts] ≠ group |
| D2 | the panel 4px off its anchor | left 88, want 84 (both sizes) |

D2's brief mutation ("anchor to the item's own width") can't show here, because the rail's items are the rail's full 80px width. An equivalent 4px displacement was used. A5, B1 and C1 (restore the top selector / re-render the spine) and E1 (fire the shortcut in inputs) need code changes; their red is the pre-change line above, where exactly those things were true.

**L1, no regression.** These pass on `449dd6203`:
- shell tabs v2 ST2-A1..A3 (with the mutation updated) and the folder-tab locks;
- shell rail menu SRM-E1..E7 (with SRM-E1/E2/E6 updated);
- sidebar rail SR1.1, SR1.2, SR2.1, SR2.2, SR2.6, SR3.1–SR3.10, SR5, SR6.1–SR6.3;
- sidebar nav SB4 at all five sizes.

Retired, each with a note: manuscript spine v1's locks (MSP-U1..U10, `manuscriptSpine.measure.ts`, four `spineFacts` cases); INK13 (the card); SB3's "11px under the selector" reading.

**Twelve L1-set tests are red on this branch for reasons this branch doesn't touch.** Provenance is by reading, not by a re-run on the old line: the disk was at 22 GB with six worktrees, so I didn't add a base worktree. Each failure message is identical in both runs on this branch.
- **SR2.4:** expects the settings sections Profile/Security/Alerts/Settings/Tasks. They have been You/Preferences/Emails/Plan/Your data since non-workspace v1.
- **SR2.5:** expects "99+". The rail badge caps at "99" since consolidate-and-finish B3.
- **SR1.3:** a phone (<768) probe for `[data-pa="band-title"]`. The phone shell is out of scope and untouched.
- **SB1, SB2 ×2, SB3 (headings):** expect sidebar short labels, PRO tags and a "YOUR BOOK" heading that shell nav v3 replaced.
- **ST2-B4** (the fill under the bar on /queries/packages), **ST2.1-F1/F4** (the guide pill's fold at 1100) and **SNV3-F1/F2** (the tab strip's mutation not seen / an unexercised fit branch): bar and tab-strip measurements. This branch changes neither the bar nor the panel's 80px footprint. **Not proven pre-existing.** A run of these five on 48f2ce3ca would settle it.

## Shots (`reports/sidebar-layout-v1/shots/`)

`02-rail-{1512,1280}`, `03-rail-hover-{queries,materials}-{1512,1280}`, `04-rail-hover-manuscript-{1512,1280}`, `05-rail-hover-hawk-1512`, `07-expanded-{1512,1280}`. The `07-expanded-1280` shot shows the list scrolling: Corkboard is cut at the foot and the fade shows. Before: `shots-before/02-rail-1512.png`, `07-expanded-1512.png`.

Shots of 01/06/08/09 aren't made: those refs are guide and Today overlays, which are review-only.

## Where the app differs from the mock (the app's values were kept)

- Expanded width **248** (mock 250). Rows run 12→236, and the pin/close end at 236.
- Hover panels sit **4px** from the rail as the brief says; the mock's panel is flush (0px) with its rail.
- Group headings sit on the **68px label edge** as the brief says; the mock draws them at x 31.
- Colours are the app's: the active pill and row (terracotta wash), the hover (cream 6–8%), the count badge (terracotta), Feedback (terracotta outline, not peach), the panel ground (#1f2a3b, the retired More panel's), and the hairline (cream 14%, the rail's existing rule).
- The rail Feedback icon box is the app's **42×34** radius 10 (mock 32×30 radius 9). The avatar initials are Inter 600 12 (mock mono 11).
- The account row keeps the app's **gear** at the right (the mock draws "⋯"). The plan line shows the account's own plan ("Pro trial · Upgrade" for the harness account, "Founding writer" for a founder).
- Rail labels are the serif in the app's cream tints, all 600 as the brief says.
- The expanded tile's initials are 13px (the brief gives no size; the mock's is 13).
- The manuscript panel's status line is the app's `switcherStanding` ("Querying · 3 with you"), as the brief asked.

## Deploy

- Dev had moved during the work: it served **`index-BWytkkWY.js`**, another session's Desktop Birds-eye world v1 merged onto my base (`dev/…-tnd2-dbw1` @ `ec741d647`, which contains 48f2ce3ca). That was proven by a clean rebuild of ec741d647: the rebuild is byte-identical once the build date, chunk names and the Sentry release are normalised, and the served bundle names `release:"ec741d647"` itself.
- Merged `sidebar-layout-v1` onto it as **`dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2-dbw1-sbl1` @ `5013d4dbe`**. The only conflict was `design-refs/.refhashes.json` (union; 1310 refs check). No other file is touched by both lines.
- Gates on the merged tree: `tsc` 0 errors; Vitest 990 files / 13,973 tests passed, 4 skipped (the baseline was 13,974: the spine's cases went, the tile's came); `build:dev` clean.
- **Dev serves `index-DtW6040b.js`** (release `5013d4dbe`), built from a clean checkout of the pushed tip. Its `AppRoot` chunk carries "Open sidebar" and its CSS carries `.sbl-mstile--rail`.
- Not merged to main. Nothing deployed to prod. The next dev deploy must build on `…-dbw1-sbl1`.

## For Nick

1. **Should a rail item's panel also open on click when that item is the current section?** Today a click always goes to the section's first page and closes any panel; the panel opens only on hover or keyboard focus.
2. **Should the account menu gain Settings, Plan and Sign out?** Settings and Sign out are already in it today (with Task settings, Your notes and Help centre); Plan is not. The expanded foot still has its gear, which goes to Settings. Nothing was added here.
3. **⌘\ on a pinned sidebar does nothing**, so it never changes the pinned setting, as asked. If you'd rather it hide a pinned sidebar for the moment without unpinning, that needs a small transient state.
4. "See your notes" left with the founding-member card. Your notes is still in the account menu. If you want it at the foot again, it needs a slot.
