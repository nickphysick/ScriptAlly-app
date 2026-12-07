# Versions v12 — no page header, 160px margins, a white header, a list that stays put, and a day one that is also "How it works"

Branch `versions-v12`, cut from the dev line `dev/line-…-qlv9-pk64-cv57-cv61` at `21eac55d2`. On 7 Dec dev served
`index-gbcCroOv.js`, which the Comparable titles v61 report and memory both name as that line's build (42eaa6189's code;
21eac55d2 adds only the report). The line contains Versions v11 (`fae634250`) and the v11.1 follow-ups (`526fcdd1a`,
`26c682e43`), so the brief's gate holds.

## Step 0 — recon (written before any code)

### False or partly false premises, and what I did

1. **The pack was not unzipped in the repo.** `design-refs/versions-v12/` did not exist in the repo root or the line; the
   pack was `~/Downloads/versions-v12-pack.zip` (7 Dec 20:03). I unzipped only `design-refs/versions-v12/*` into the
   worktree. `shasum -a 256 -c SHA256SUMS`: 22/22 OK. The HTML and the 20 screens are enrolled in
   `design-refs/.refhashes.json` (21 keys, as v11 enrolled its HTML and screens; the asset png is not watched, as v11's
   was not).
2. **Packages v65 is not on this line.** It is still being built in another session's worktree
   (`wt-submission-packages-v65`, branch `submission-packages-v65`, not on any dev line). So there is no shared "landing
   page in place of the workspace" part, no shared "Back to…" pill and no shared `?how=1` handling to reuse. I build them
   for Versions as one small part (`materials/useHowItWorks` — the swap state, `?how=1`, Escape, Back, scroll and focus
   restore) that knows nothing about Versions, so Packages can adopt it later. Packages is not touched.
3. **Comparable titles v61 is on this line**, and two of its parts are reused as they are:
   - (i) the explainer card that leads the page: `ExplainerCard` (`materials/ExplainerCard.tsx:9-12, 37-56`) with v61's
     opt-in props `actions` (buttons under the line), `onClose: null` (no close cross) and `className`. The component is
     not changed.
   - (ii) the 160px margins: v61 did **not** make them shared. They are one page-local rule,
     `comps57.css:179-182`: `.cp57.mat-margins.mat-margins { padding-inline: clamp(24px, 12.4vw, 160px) }` at ≥768px,
     over `MATERIALS_MARGINS` (`materials/materialsMargins.ts`, `materialsMargins.css`: `clamp(24px, 7.5vw, 96px)`).
     I add the same rule as a second opt-in switch beside `MATERIALS_MARGINS` (`MATERIALS_MARGINS_WIDE`, same file, same
     doubled-class pattern) and use it on Versions only. Comparable titles keeps its own rule, so it renders exactly as
     now; it can adopt the switch later. The eased values are therefore v61's: 160 from 1291px wide up, 158.7 at 1280,
     136.4 at 1100. The brief's fallback ladder (96 / 32) is not used, because v61's easing exists.
4. **"Selected tile: white with a 2px navy outline and a navy disc (unchanged)" — it is not unchanged.** On this line
   the selected tile is Query letters' navy row (Versions v11.1 ruling 6, `230fdbbcd`), and the navy disc marks the
   version *in use*, not the selected one (`V11List.tsx:38-46`). The brief's values and the reference (screens 01, 07)
   both draw the white tile with a navy outline and a navy disc on the selected tile. I follow the brief and the
   reference, which reverses ruling 6 on this page; VV11-3's ruling-6 half (`VV11-3s`) is retired. This is question 1.
5. **The open version's disc.** In the reference the open version's disc is always navy (screens 01, 05, 07). In v11 it
   is the plain blush disc on a navy bar. v12 draws it navy, as the brief says (decision 4).
6. **The page has no `h1` today.** `MaterialsPageHeader`'s title is an `h1`
   (`materials/MaterialsPageHeader.tsx`), and day one's headline is the page's only other `h1`
   (`V11DayOne.tsx:85`). With the header gone, the hidden `h1` "Versions" is the page's only `h1` in every state; the
   day-one / How it works headline becomes an `h2` (same look).
7. **Other doors keep working through probe names, not new ones.** VV8-5/13 and VV9-2/3/4 and the guide's "add" target
   press `[data-vv2="header"] [data-mph="new"]` (`versionsV8.measure.ts:190, 215`; `versionsV9.measure.ts:75, 131`;
   `VersionsV2Page.tsx:191`). With no header, the explainer card carries `data-vv2="header"` and its "+ New version"
   carries `data-mph="new"`, so those locks and the guide find the button that now does the job.
8. **The Free lock card has its own "How it works"** (`VersionsV2Page.tsx:409`), which opens v2's modal (`V2Overlays`
   `Explainer` in `ModalShell`). The brief does not mention the lock. The landing page needs the "+ New version" /
   "+ Create your first version" buttons that a Free writer cannot use, so the lock keeps the v2 modal and
   `V2Overlays.tsx` stays (its only remaining caller). Question 2.
9. **Two other suites read Versions' look and will change by design:** `queryLettersV71.measure.ts` QL71-M2's `versions`
   case compares Versions to a committed v11 baseline (`tests/e2e/fixtures/ql71-versions-v11`), and
   `comps61.measure.ts` P3 compares Versions to `reports/comps-v61/step0` (`comps61Shots.ts:20`). Both are
   Versions-is-unchanged checks for other pages' builds; both have to be retired or re-pointed for Versions (listed in
   the report's lock section). Query letters' and Comparable titles' own halves are untouched.

### a. What the Versions page renders today, in order

All in `src/components/versions/VersionsV2Page.tsx` (498 lines) unless named:

| # | Part | Component / file | Notes |
|---|---|---|---|
| 1 | The guide | `PageChecklist` (`:367-373`) | the page's "Versions guide" chip; targets via `targetFor` (`:183-196`) |
| 2 | Page header | `MaterialsPageHeader` (`:375-380`): `h1` "Versions", `versionsLine` "{n} versions of {title}", "+ New version" (`data-mph="new"`), "How it works" (`secondary`, only when the card is closed or locked) | shared with Query letters |
| 3 | Explainer card | `ExplainerCard` (`:381-384`), heading/line `V11.explainerHeading/Line` (`lib/versionsV11.ts:38-39`), the hawk `versions-scrolls-hawk.webp`, `onHow`, `onClose` | close remembered by `closeExplainer("versions", uid)` → localStorage `sa.explainer.versions.<uid>` = "1", read by `explainerClosed` (`lib/explainerCard.ts`), state `cardClosed` (`:147-149`) |
| 4 | Warning band | inline `div.ql7-nq[data-vv8="notice"]` + `button.ql7-b2` "Pick them" (`:385-390`) | Query letters' classes |
| 5 | Lock (Free) | `.v7-lockwrap` › v2 lock card (`:392-415`) | |
| 6 | List header row | inside `V11List` (`v11/V11List.tsx:52-59`): `b[data-vv11="count"]` "{n} versions", `button[data-vv11="connect"]` | only with two or more |
| 7 | List tiles | `V11Tile` (`V11List.tsx:41-47`) on `.ql6-vr`, `NumDisc` (`:36-38`), the tree guides `.v11-g`, the dashed `.v11-add` | `.ql6-tray` |
| 8 | Open version | `V11Open` (`v11/V11Open.tsx`): `section.ql7-desk.sp-rc` › `.ql7-band.v11-band` (the navy bar: disc, `h2.ql7-name`, meta, `UsePill` or `button.ql7-b1` "Use for new queries", `Tabs` `.ql7-tog` with arrow keys, the `.ql7-ia` round buttons edit / new from / archive) › `.ql7-dab` boxes `.ql6-pn > .ql6-ph > h3.ql6-h` (blue band, `versionsV11.css:74`) | |
| 9 | "When they went and where they're at" | `V11Batches` (`v11/V11Batches.tsx`), `SectionHead` (`v8/V8Parts.tsx:54-63`) with the `versions-batches` art slot | two or more live |
| 10 | Archived | `V11Archived` (`v11/V11Archived.tsx`) on `.ql5-shelf` / `.ql5-rt` | when any |
| 11 | Day one | `V11DayOne` (`v11/V11DayOne.tsx`): the landing page; pictures are the real `V11List`/`V11Open`/`V11Batches` drawing `v9/versionsExample` | no versions |
| 12 | Overlays | `QlPop` archive and swap pop-ups, `JourneyPanel` › `V9NewVersion` / `PickThemPanel`, the "How it works" modal (`Layer` › `ModalShell` › `Explainer`, `:490-494`) | |

### b. Comparable titles v61 and Packages v65 on this line

See premises 2 and 3. Comparable titles v61: on the line (`ae2c90a9d`, `42eaa6189`). Packages v65: not on the line.

### c. "How it works" on Versions today, and every trigger

It opens v2's modal (`V2Overlays.tsx:61-79`, "How version tracking works", three steps, "Save a version"), via `how`
state (`VersionsV2Page.tsx:144`). Triggers:
- the header's "How it works" (`:379`), shown only once the card is closed or on the lock;
- the explainer card's own "How it works" (`onHow`, `:383`);
- day one's "How it works" (`V11DayOne` `onHow`, `:419`);
- the Free lock card's "How it works" (`:409`).
None from the help menu: `lib/searchPalette.ts:528` registers the page only. No deep link: nothing in `src/` reads
`?how` (grep `how=1` / `[?&]how` finds nothing).

### d. The typewriter face on this page today

Versions' own rules (`v11/versionsV11.css`): `.v11-lh b` (the count), `.v11-no` (disc numerals), `.v11-add` (dashed
tile), `.v11-most` (tag), `.v11-fig b` (figure numerals), `.v11-bg-h` (grid header row), `.v11-bg-v b` (grid version
name), `.v11-bg-b b` ("{n} sent"), `.v11-lp h1`, `.v11-lp h2` (day one). Older Versions sheets still applied:
`v8/versionsV8.css:61` `.v8-sec .v8-h` (SectionHead's heading), `:147` `.v8-sml b` (sample counts), `:154` `.v8-qn b`
(query names in Results), `v9/versionsV9.css:31` `.v9-stg > b` (the three steps' figures), `v10/versionsV10.css:65-66`
`.v10-slips > li > i` and `> span` (the change numbers **and the change text**).

Shared with Query letters (their files, not to be edited): `materialsPageHeader.css` `.mph-h`, `.mex-h` (explainer
heading — keep); `qlv6.css:21` `.ql6p .ql6-h` (box headings), `:35` `.ql6p .ql6-vr-n` (tile name), `qlv7.css:61`
`.ql7p .ql7-band .ql7-name` (bar name), `qlv5.css:50` `.ql5s .ql5-h` (Archived heading), `:183` `.ql5s .ql5-rt b`
(archived strip name). Each is overridden for Versions only under a two-class Versions prefix with `!important` (the
shared rules are `!important`, and `lib/brand.tsx` forces `h1–h3` to the brand face with `!important`).

### e. VV11 / VV11.1 locks that assert what v12 changes

- **The page header:** VV11-1 (edges read from `[data-mph="header"]` and compared to Query letters'), VV11-15 (header
  "How it works" once closed), VV11-16 sweep includes it.
- **The explainer's close button:** VV11-15 (close, its own key, stays closed after reload).
- **The "{n} versions" row:** VV11-14 (`[data-vv11="list-head"]` / `count` "2 versions" after the first save; absent at
  one version), VV11-4 (its link; plus "each level indents 30px").
- **The navy bar:** no lock reads its colour; VV11-5 reads the pill/use button inside `[data-vv11="bar"]` (kept as a
  probe on the new white header). VV11-3s reads the selected tile's paint against Query letters' (premise 4).
- **The pale blue heading band:** no lock reads it.
- **The Query letters margin match:** VV11-1; QL71-M2 `versions` (premise 9); comps61 P3's Versions half.
- **The v11 day one:** VV11-13 (`[data-vv11="day-one"] h1`, the pictures `[data-vv11="picture"]`, `first-new`,
  `end-new`, the `data-example` title), VV11-14 (`first-new` and the panel).
- **44px:** VV11-16.

### f. The scroll container and the sticky offset

Versions renders inside `WorkspacePageGrid` with `masthead={null}` (`VersionsV2Page.tsx:364`); its scroller is
`.wpg-scroll` (`shell/WorkspacePageGrid.tsx`; `workspacePageGrid.css:157` `overflow-y: auto`). The grid publishes the
height of whatever is stuck at the top of that scroller as `--wpg-stuck-h` on `.wpg` (`WorkspacePageGrid.tsx:585`);
`v8/V8Parts.tsx:23-29` (`scrollerOf`) already reads it. With no masthead nothing is stuck, so it is 0 on this page; the
sticky rule is written as `top: calc(var(--wpg-stuck-h, 0px) + 16px)` so it stays right if a bar ever sticks. The page's
"window" in the brief is this scroller (the document itself does not scroll). Sticky works only if no ancestor between
the list and `.wpg-scroll` clips (`.ql5p` and `.ql6-dk` set no overflow) and the list column is `align-self: start`
(the `.ql6-dk` grid stretches its items).

---

# The report

## 1. False premises (first), and what I did

Step 0's nine premises stand (above). Found during the build:

10. **VV12-8's "after scrolling 900px".** A sticky list can only stay in view while its own row (the list beside the
    open version) is on screen. On the fixture (vv7-ms) the tallest the row gets is 808px (Original, Results tab), so at
    900px no layout could keep the first tile in view. The lock reads at 900px or the deepest scroll the row allows,
    whichever is less (773px here), and still requires the explainer and the open version's header to have scrolled
    away first. On real books with a taller open version it reads at 900. The 8-version half adds three tiles to the
    list in the page (clones of a real tile; nothing written), because the fixture has five live versions.
11. **Dev no longer serves the line I cut from.** At deploy time dev served `index-Bi0ZG1jT.js`, the `…-cv61-pk65` line
    (Packages v65, merged onto the same base `21eac55d2` by another session at 20:44). Following the dev-line rule, v12
    is merged onto that line as `…-cv61-pk65-vv12` (§7). The two branches touch no file in common.
12. **VV12-13's "pixel-identical"** compares the sheet only (from x 80 and y 42 down), as Comparable titles v61's
    `sheetDiff` does: the shell's left rail differed by 41–45 px between two runs of identical pages (its icons), and the
    beta banner is the shell's. The pages themselves: 0 px different.
13. **Packages v65 and Comparable titles v61:** Comps v61 is on the line and its `ExplainerCard` opt-ins are reused
    (premise 3). Packages v65 is not on my branch (premise 2); it is on the deployed line, so the shared "How it works in
    place of the workspace" part is mine (`materials/useHowItWorks.ts`) and Packages' own is separate — the two could be
    unified later (question 3).

## 2. What changed, by phase

| Phase | Commit | What |
|---|---|---|
| 1 | `fec0b2eca` | The reference pack (22/22 hashes OK, 21 keys enrolled in `design-refs/.refhashes.json`) and Step 0 |
| 2 | `5e76c7839` | The page shell: no page header (one visually hidden `h1` "Versions"); the explainer card leads with no close and v11's stored closed key cleared, never read; the warning band 16px under it; "Your versions", "{n} live" and the "{m} archived" link; the tree toggle beside it; 160px margins (`MATERIALS_MARGINS_WIDE`, eased as Comps) |
| 3 | `045c3a2a3` | Type and sizes: Special Elite only on the explainer heading, the version discs and the change-number discs; Source Serif 4 everywhere else at the brief's sizes; tiles 68px, list 340/24 (290/20 at ≤1320); the selected tile white with a 2px navy outline and a navy disc |
| 4 | `546be02d5` | The open version: white header in two rows (disc, name, meta, In use / Use for new queries, 36px icon buttons; then the tabs as plain words with a 3px navy underline); plain white boxes; controls 36–40px; Versions' own classes, so Query letters' sheets are untouched |
| 5 | `b7abb3d43` | The list sticky at the stuck bar + 16px, scrolling inside when taller than the window (`--wpg-port-h`); nothing else sticky |
| 6 | `c886d7da6` | One landing page for day one and "How it works" (`v12/V12Landing.tsx`, four static inert pictures on The Glass Orchard); `materials/useHowItWorks.ts` (`?how=1`, one history entry, pill / Escape / Back, scroll and focus restored); a save from it returns with the new version selected |
| 7 | this commit | The locks (`tests/e2e/versionsV12.measure.ts`), re-pointed and retired older locks, screenshots, this report |

## 3. Locks

Each proved red under its named break (`VV12_MUTATE=ALL`, one run, every lock red; ledgers `reports/versions-v12/ledger/mut-ALL-*.json`)
and green on the build (ledgers `reports/versions-v12/ledger/VV12-*.json`).

| Lock | Green | Break → red |
|---|---|---|
| VV12-1 no visible header, one hidden h1 | 8/8 | v11's header rendered → 2/8 |
| VV12-2 160px at 1512, eased at 1280, no sideways scroll at 1512/1280/1100 | 9/9 | v11's padding (56px) → 5/9 |
| VV12-3 the explainer's words, one line each, both buttons, no close, old key ignored | 7/7 | old closed key honoured → 0/7 |
| VV12-4 Your versions, "5 live", "1 archived" → Archived in view; none at zero archived | 7/7 | a link at zero archived → 6/7 |
| VV12-5 faces (5 typewriter, 9 serif readings) | 14/14 | typewriter on the open name → 13/14 |
| VV12-6 white header, tabs beneath at inner width, 3px underline, arrows, Results kept | 9/9 | navy bar restored → 8/9 |
| VV12-7 no box heading fill | 8/8 | pale blue band → 4/8 |
| VV12-8 sticky list, scrolls inside at 8 tiles / 700px, nothing else sticky | 9/9 | sticky open version → 8/9 |
| VV12-9 day one (copy, example, 24 picture strings, inert, Tab, clicks, "How it works" scroll, both create buttons) | 41/41 | `inert` removed, pointer events on → 39/41 |
| VV12-10 round trip by pill, Escape and Back (version 2, Results, tree, 500px) | 28/28 | scroll reset on return → 25/28 |
| VV12-11 `?how=1` on load; ignored on day one; a save returns selected; Undo restores | 9/9 | `?how=1` honoured on day one → 7/9 |
| VV12-12 ≥36px tall, icon buttons ≥36px square (five states) | 10/10 | 28px icon buttons → 4/10 |
| VV12-13 Query letters, Comps, Packages sheets at 1512 = base line's | 3/3 (0 px) | shared tile-name and explainer-heading face changed → 1/3 |

**Re-pointed or retired** (`versionsV11.measure.ts` header lists them):
- Retired: VV11-1 → VV12-2; VV11-3s (ruling 6's navy selected row) — reversed by v12; VV11-13 → VV12-9; VV11-15 → VV12-3;
  VV11-16 → VV12-12; "VV11 screens" → "VV12 screens".
- Re-pointed: VV11-4 (indent 24px a level); VV11-14 / 14b (the day one is the landing page; "2 live" / "1 live"); the
  `openBook` helper waits for the landing page.
- Other suites: QL71-M2's `versions` case skipped with its reason (Versions' margins are 160px on purpose; VV12-2 holds
  them); comps61's P3 drops its Versions half (`comps61Shots.ts`); their Query letters / Query Centre halves unchanged.

## 4. Screenshots

`reports/versions-v12/shots/` at 1512 and 1280: `everyday`, `scrolled` (the list in view), `results`, `batches`,
`archived`, `how`, `how-2…4` (Tweak it., Save it., See what lands.), `day-one`. Beside the reference
(`design-refs/versions-v12/screens/01, 02, 03, 08, 09, 11, 13–16`):
- Everyday (01): the same structure and sizes; the card sits 64px under the sheet; "5 live · 1 archived" and "Show how
  they connect" on the same line; the selected tile white with the navy outline and disc.
- The reference's shell is a mock (its own tab strip and a top bar); ours is the app's shell — not compared.
- The "When they went" art slot remains a placeholder, as on v11 (the brief keeps the slot).
- How it works and day one match the reference's layout and copy; pictures C and D are drawn at the reference's sizes.
- The Query letters / Comps / Packages sheets: 0 px different from the base line at 1512 (VV12-13; after-shots
  `*-1512-after.png`).

## 5. Deletions

- `src/components/versions/v11/V11DayOne.tsx` (v11's day one; replaced by `V12Landing`).
- `src/components/versions/v9/versionsExample.ts` and its test (the old day one's example model; nothing else read it).
- `versionsV11.css`'s day-one block; `V11Open`'s `tweak` / `idBase` props; `V11List`'s and `V11Batches`' `picture` props.
- From the page: `MaterialsPageHeader` and the card's stored closed state (the key is now cleared on load).
- Kept on purpose: v2's "How it works" modal (`V2Overlays` `Explainer`), still opened by the Free lock card (question 2).

## 6. Tests

- Vitest, the full suite once: **1 failed | 14,642 passed | 3 skipped** (1,055 files). The one failure is the known,
  unrelated `src/lib/todoNudgeClosePhase6.test.ts` — left alone.
- `tsc --noEmit` clean after every phase; `vite build` clean (the chunk-size note only).
- Measure files on the emulator (one worker): `versionsV12` 13/13 green (+ the mutation run, 13/13 red);
  `versionsV11` all green (VV11-14 was red once in a 14-minute combined run — the page had drawn the save but the emulator
  had not acknowledged it within the fixed 2s wait; green alone, and both save checks now wait for the panel to close);
  `versionsV7` (VV7-14), `versionsV8`, `versionsV9` green.
- No test, eval or script that spends API money was run.

## 7. Dev deploy (dev only; main and prod untouched)

- Dev line: `dev/line-…-pk64-cv57-cv61-pk65-vv12` @ `f325981f8` — `versions-v12` (`0a3c59cec`) merged with `--no-ff`
  onto `…-cv61-pk65` @ `3ad10bb73`, the line dev was serving (premise 11). Gated on the merged tree: tsc clean; Vitest
  versions, materials and packages 11 files / 136 tests passed.
- Built from a clean scratch checkout of the pushed line tip (`npm run build:dev`), deployed with
  `firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`, behind a served-hash guard
  (dev had to be serving `index-Bi0ZG1jT.js`, or stop).
- **Dev now serves `index-C4sJSdSp.js`**, the bundle built (checked after the release). The served `AppRoot-BczQ9dN4.js`
  carries "Back to your versions".
- Hosting only: no rules, functions or Firestore changes (`src/types.ts` and `firestore.rules` untouched). `main`
  untouched; nothing deployed to prod; nothing merged to `main`.

## 8. Not done, and questions for Nick

Not done (out of scope or not mine): phone layouts (untouched, as briefed); Comparable titles adopting the shared
`MATERIALS_MARGINS_WIDE` switch (it keeps its own identical rule); the "When they went" illustration (slot kept); a
signed-in look at the deployed dev page by a person (the measurements ran on the emulator build).

1. **The selected tile** now follows the brief and the reference (white, 2px navy outline, navy disc), which reverses
   v11.1 ruling 6 (Query letters' navy row) on Versions only. Keep it?
2. **The Free lock card's "How it works"** still opens v2's modal, because the landing page's buttons create versions a
   Free writer cannot make. Keep the modal there, or send the lock to the landing page with its buttons hidden?
3. **Packages v65 built its own "How it works in place of the workspace".** Versions' is `materials/useHowItWorks.ts`
   (page-agnostic). Should one of them become the shared part in a later pass?
4. **VV12-8 reads at the deepest scroll the fixture allows (773px), not 900px** (premise 10). Fine, or should the
   fixture grow a longer open version so the lock reads at 900?

---

# Versions v12.1 — rulings on the four questions (7 Dec)

Branch `versions-v12`; code tip `58d0f080b`, then this report's commit. Dev only; nothing merged to `main`; nothing deployed to prod.

## What changed

| Commit | What |
|---|---|
| `2d76b9ece` | **Ruling 2.** On the Free plan, the lock card's "How it works" opens the landing page. The old pop-up is deleted. |
| `d13fbc903` | **Rulings 2 and 4.** New lock VV12-14. VV12-8 now says and reads 773px. `LOCKS` covers 14. |
| `58d0f080b` | **Ruling 2, a fix found by VV12-14's first run.** While the Free landing page is open, the lock wrap is not rendered at all (it was only `hidden`). |
| (this commit) | This report and the ledgers. |

### 1. Selected tile — kept (no code)

Versions keeps the white tile with the 2px navy outline and the navy disc, as the v12 reference shows. This supersedes the v11.1 navy-row ruling **for Versions only**. Query letters is untouched and keeps its navy row.

**The two pages now differ here on purpose.**

### 2. Free plan — "How it works" opens the landing page

**The hook.** `useHowItWorks` is now `allowed` when `ms && collectionsReady && (locked || !fresh)`. Free writers therefore get the same in-place swap as everyone else: `?how=1` as one history entry, the "Back to your versions" pill, Escape, browser Back, scroll restored and focus restored. This also works on Free day one.

**The lock card.**
- Its "How it works" (`data-vv12="lock-how"`) carries the page's `howBtn` ref, so focus returns to it on the way out.
- Its words and its "See plans" button are unchanged.
- No new copy and no upgrade button were added to the landing page. The pill keeps its existing words.

**While the Free landing page is open:**
- `V12Landing` renders with `canCreate={false}`. This is a new prop, true by default.
- There is no "+ New version" or "+ Create your first version" button anywhere, so the hero's button row is not rendered.
- The sand closing band (`section.v12-lp-end`) is not rendered at all.
- The four sections and the four pictures are unchanged.
- The lock wrap (the lock card and the inert workspace under it) is not rendered, and comes back on the way out. The first version only hid it. That left day one's disabled create buttons and its closing band hidden in the page, which VV12-14 caught (below).

**The old pop-up is deleted.** It was only opened from here; I grepped `src`, `tests`, `scripts` and `public` for every name, and the only other hits were the RETIRED-*.md notes. Removed:
- `src/components/versions/V2Overlays.tsx` (`Layer`, `ModalShell`, `Explainer`)
- `v2Bits`' `XMark`
- `public/images/versions/explainer-hawk.webp`
- Its CSS in `versionsV2.css`: `.cx-lnk`, `.cx-x`, `.cx-explain`, `.cx-mdim`, `.cx-modal`
- The portal-layer rule in `versionsV2.app.css`

**Smoke tests.** `versionsPageSmoke` now asserts the lock card's "How it works" and that there is no layer. Two new cases render Free with `?how=1` (with versions, and on day one) and find no create button, no closing band and no lock wrap.

### 3. Two landing pages — nothing done (as ruled)

For the later shared-shell prompt, the Versions shell is **`src/components/materials/useHowItWorks.ts`**. It is page-agnostic.

**Exports:**
- `HOW_PARAM = "how"`
- `wantsHow(pathname, search, path)`
- `useHowItWorks(o)`

**Its options (`o`):**
- `path: string` — the page's route, e.g. `"/manuscripts/versions"`.
- `active: boolean` — the page is the visible one. Every workspace page stays mounted.
- `allowed: boolean` — when false, `?how=1` is ignored.
- `scroller: () => HTMLElement | null` — the element whose `scrollTop` is saved and restored (`.wpg-scroll`).
- `howRef: RefObject<HTMLElement | null>` — focus returns here on the way out.
- `backRef: RefObject<HTMLElement | null>` — the pill; focus goes here on the way in.

**It returns `{ open, show, close(mode?: "restore" | "none") }`:**
- `show` pushes `?how=1` as one history entry.
- `close` goes `navigate(-1)` if the hook pushed that entry, otherwise it replaces the URL.
- Escape is one `useEscapeLayer` at `ESC_LEVEL.page`.
- A layout effect scrolls to the top and focuses the pill on open. On close it restores `scrollTop` and focuses `howRef`, unless the mode is `"none"` (a save from How it works).

The page's own content is `src/components/versions/v12/V12Landing.tsx`. Its props are `mode`, `onNew`, `onBack`, `backRef`, `disabled` and `canCreate`. Headlines, paragraphs and pictures are this page's own.

### 4. Sticky-list lock — 773px

- The test data is unchanged.
- VV12-8's title, header line and comment now say 773px, and the lock reads at exactly 773px. A premise check fails if the fixture's row ever stops reaching 773px.
- All three things are still asserted at that position:
  - the first list tile is fully in view below the stuck bar (16px under it);
  - the explainer card has scrolled out of view;
  - the open version's header has scrolled away.

## VV12-14 — red, then green

The lock: with the dev Free switch on (`sessionStorage["sa.dev.versionsFree"]="1"`; the emulator build is not production), on vv7-ms:
1. The lock card's "How it works" opens the landing page in how mode, with `?how=1` and focus on the pill.
2. The lock card is out of view.
3. The page's only button is the pill: no "+ New version" or "+ Create your first version" text.
4. There is no closing band.
5. The four sections and four pictures are present.
6. The pill, Escape and browser Back each return to the lock card, with focus on its "How it works" and no `?how=1`.
7. No new-version panel opens.

It also checks that `?how=1` on load and Free day one (vv7-pre) open the same page with no create button, and that nothing is written (`vv7Emu ms` is unchanged).

| Run | Result |
|---|---|
| Its first run on the real code (`d13fbc903`) | **37/38, red.** On Free day one, the hidden lock wrap still held day one's create buttons. Fixed in `58d0f080b`. |
| Under its break, `VV12_MUTATE=VV12-14`: a "+ New version" button rendered into the Free landing page | **33/38, red.** The pill, Escape and browser Back each read `["back","lp-new"]`, and the `?how=1` and day-one readings are red too. |
| On the tip | **38/38 green.** |

## All VV12 locks re-run on the branch tip (`58d0f080b`), emulator build

| Lock | Result |
|---|---|
| VV12-1 | 8/8 |
| VV12-2 | 9/9 |
| VV12-3 | 7/7 |
| VV12-4 | 7/7 |
| VV12-5 | 14/14 |
| VV12-6 | 9/9 |
| VV12-7 | 8/8 |
| VV12-8 | 10/10 (at 773px) |
| VV12-9 | 41/41 |
| VV12-10 | 28/28 |
| VV12-11 | 9/9 |
| VV12-12 | 10/10 |
| VV12-13 | 3/3 |
| VV12-14 | 38/38 |

**VV12-13 needed a second run.** In the full run it read 0/3: exactly 24 pixels differed on each of the three pages, all in the same place. That place is the shell's ⌘K search badge (the "K" glyph, x 1251–1256, y 69–77), not any of the pages, and nothing in this pass touches the shell. Serial mode then skipped VV12-14.
- Re-run of VV12-13 and VV12-14 alone: **3/3 and 38/38**.
- Pages differing only in a shell glyph between runs is a known risk for this lock. The sheet crop starts at y 42, which still includes the top bar.

**Under breaks:** VV12-8 is red under its own (9/10: the open version also sticks), and VV12-14 as above.

**Unit tests and typecheck:**
- `versionsPageSmoke`: 8/8. Versions unit specs plus `V9Steps`, `phoneV5` and `pageWidth`: green.
- tsc clean on the branch tip.
- On the merged dev line: tsc clean; Vitest for versions, materials and packages 12 files / 165 tests passed.

No test, eval or script that spends API money was run.

## Dev deploy (dev only)

- Dev was serving `index-K3Cm51Ft.js`, from `dev/line-…-pk65-vv12-pk66` @ `fd75484c6` (Packages v66, over Versions v12).
- `versions-v12` @ `58d0f080b` was merged `--no-ff` onto that line as **``dev/line-…-cv61-pk65-vv12-pk66-vv121``** @ `64adad1dc`, then pushed. The report merge followed.
- I built from a clean scratch checkout of the pushed tip (`npm run build:dev`). I deployed with `firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`, behind a served-hash guard: dev had to be serving `index-K3Cm51Ft.js`, or the deploy would stop.
- **Dev now serves ``index-D4unyG1t.js``**, the bundle that was built.

**`main` and prod are untouched.** Nothing was merged to `main`. Nothing was deployed to prod. No rules, functions or Firestore changes; `src/types.ts` and `firestore.rules` are untouched.
