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
   for Versions as one small part (`materials/HowItWorksSwap` — the swap state, `?how=1`, Escape, Back, scroll and focus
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
