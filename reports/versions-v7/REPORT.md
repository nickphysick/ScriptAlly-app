# Versions v7 — the family tree (desktop) · report

Branch `versions-v7`, cut from the line dev served (`dev/line-tdv1-qlv5-tdv11` at fe7acb546, `index-BuojK-A_.js`,
its `release:"fe7acb546"` checked). Design authority `design-refs/versions-v7/versions-v7.html` + screens 01–12
(SHA256SUMS verified, enrolled in `design-refs/.refhashes.json`). Not merged to main; nothing deployed to prod.

## False premises (named before any fix)

1. **v6's header lock H1 does not hold at 1280.** It asserted the Versions header's height equals the Query Centre's.
   At 1280 the Query Centre's header is 242.7px (its own right block grows it); the shared `WorkspaceNavyHeader` with no
   right block is the specified 227, which Versions draws. The v6 baseline never read 1280 (see 4), so this was never
   seen. H1 is re-pointed: edges and top equal the Query Centre's (±1), height = the shared header's 227 (±1).
2. **"New queries use…" via the New version toggle cannot be a plain flag.** `saveNewVersion` (read-only here) always
   makes the new version in use. The toggle is applied after it with `keepInUse` (lib/versionsV7), which puts the
   previous in-use version back when the toggle is off. On the FIRST save the new version must be in use, so the toggle
   is hidden there, though the ref (screen 12) shows it switched on.
3. **"Save version" cannot save a version with no changes.** `saveNewVersion` and `editVersion` refuse an empty
   changes list. Save is enabled once the version is named and says "Add at least one change." if pressed without one.
4. **My own baselines were not clean.** The v6 e2e baseline was cut short by bundleGuard ("dist/ is STALE"), because I
   added v7 files mid-run: 3 passed, 1 refused by the guard, 8 not run (ledger kept in `baseline-v6-ledger/`). The
   Vitest red in `dates.test.ts` ("one month table") was caused by my Phase 1 and fixed in c55b89996 by reading
   `MONTHS_SHORT`. The one remaining Vitest red, `todoNudgeClosePhase6.test.ts`, is pre-existing and untouched.
5. **Query letters v5's popover (`QlPop`) opens below its anchor and never flips.** Archive, near the foot of the
   screen, opened off-screen (VV7-12's first run timed out on it). letters/** is import-only, so the page scrolls just
   enough to give the popover room before opening it (`roomFor` in VersionsV2Page.tsx).
6. **The ref's first-save toast and the brief disagree.** The ref says "{name} saved. Your earlier queries are counted
   under Original."; the brief says the first save uses `firstSaveMessage` ("Saved {name}. Your {n} earlier queries
   count towards Original."). The brief's is used.

## Step 0 findings

- Dev line: `origin/dev/line-tdv1-qlv5-tdv11` at fe7acb546 (To-do desks v1.1 over Query letters v5).
- What survived from v6: the route and `VersionsV2Page.tsx` (rewritten), the data layer (lib/versionsV2,
  lib/bookVersions, untouched), `funnelGeometry` / `factsCounts` / `ofSent` (lib/versionsV6), v2's lock card, the
  Explainer and its modal shell, the founding band (copied unchanged as `V7Founding`), the guide.
- Query-version write path: `db.writeVersionChange(ms.id, null, { queries: [{ id, bookVersionId }] })`, one batch;
  Undo writes the before list (as v6's picker did). Pick them uses exactly this.
- V2Tree: no importer outside the page → deleted.
- Baselines: tsc 0 errors (8 GB heap); `vite build` clean; Vitest 1 failed (pre-existing, above) / 14322 passed /
  3 skipped; v6 e2e as in false premise 4.

## Commits (one per phase)

| Phase | Commit | What |
|---|---|---|
| P1 | 373793ffb, fix c55b89996 | lib/versionsV7.ts + 23 tests (red 23/23 against a stub first); the ref enrolled |
| P2 | 2c7ac8ca7 | V7Tree, V7Parts, versionsV7.css (unmounted) |
| P3 | 73e6edff3 | V7Open, V7Timeline (unmounted) |
| P4 | 6f88d8b7b | the page mounts everything; V7Journeys; v6 deleted; tests re-pointed |
| P5 | (this commit) | the popover-room fix, locks, fixture, retirements, decisions, this report |

P2–P4 were committed in sequence after the page was built, because the parts only render together; P2 and P3 were
unmounted when committed.

## Locks — tests/e2e/versionsV7.measure.ts (emulator; fixture tests/e2e/vv7Emu.mjs)

Fixture `vv7-ms`: five live versions (Original → Prologue cut → Fast-paced opening (in use) → Dual timeline (unsent);
Original → World-building first), Present tense archived with 5 queries, and 4 queries with no version. Populations are
asserted non-zero first. Green: the final run, 9 passed (2.2m). Red: three runs of named breaks, grouped so that no
two breaks in one page touch the same subject; every lock not broken in a run read green in it.

| Lock | Green (1512 · 1280) | Break (`VV7_MUTATE`) | Red reading |
|---|---|---|---|
| VV7-1 | 4/4 · 4/4 | Original's card moved right 380px | "Original is the top-left card — Original at 380,0"; "Prologue cut is on Original's row" |
| VV7-2 | 7/7 · 7/7 | one card 320 tall; another's footer pushed 90px down | "every card the same height — 278, 278, 320, …"; "nothing outside Prologue cut — span.v7-foot …" |
| VV7-3 | 6/6 · 6/6 | a change's text appended to Original's card | "no changes text in Original — Cut the prologue" |
| VV7-4 | 4/4 · 4/4 | the In use pill cloned into another card | "the In use pill only on the in-use card — bv-0:1 … bv-2:1" |
| VV7-5 | 10/10 · 10/10 | the changes popover hidden | six readings "no popover" (hover the link, hover the line, focus) |
| VV7-6 | 6/6 · 6/6 | the navy lines drawn grey at 2 | "drawn navy at 3 — …rgb(201, 192, 178)/2" at all three selections |
| VV7-7 | 4/4 · 4/4 | World-building first's funnel scaled ×2.4 | "first band shorter — 35.0 vs 34.0"; "in proportion — 1.029 vs 0.429" |
| VV7-8 | 5/5 · 5/5 | the timeline sheet 2400px wide | "no horizontal overflow in the scroller — 2432 vs 1424" |
| VV7-9 | 3/3 · 3/3 | the open sheet pushed 3000px down | "the open sheet's top is on screen — open 3416, bottom 892" |
| VV7-10 | 7/7 · 7/7 | arrow keys swallowed before React | six readings: selection stays on Fast-paced opening |
| VV7-11 | 7/7 · 7/7 | half of Original's timeline marks hidden | "Original: 14 marks — 7" |
| VV7-12 | 9/9 (1512) | Bring back hidden | "Bring back is there"; "the stored manuscript is as before" — then restored ("VV7-12 restore: restored") |
| VV7-13 | 5/5 (1512) | New version from this rerouted to the header's New version | "preselects Prologue cut — bv-2"; "stored with Prologue cut as its parent" |
| VV7-14 | 7/7 (1512) | the late line hidden | "Dual timeline (saved 2026-11-14) for a query sent 2026-08-10: the line — no line" |
| H1 | 5/5 · 5/5 | header pushed 50px down | "top — QC 38.0 · Versions 50.0" |
| H2 | 3/3 · 3/3 | the slim bar hidden | "past the header: shown — shown:false" |

VV7-2's first break (an over-wide name) was too weak: the name shrank in its flex row and the lock stayed green, so it
was replaced and re-proved alone (run C). The ledgers are in `ledger/` (`mut-<locks>-…` for the red runs).

## Retired and deleted

`tests/e2e/RETIRED-versions-v7.md` names every v6 lock (H1, H2 re-pointed; H3, L1, L2, O1–O3, C1–C3, S1, X1 retired
with where each now lives) and every deleted component: `versions/v6/` (V6List, V6Compare, V6Open, V6Parts,
versionsV6.css), `V2Tree.tsx`, `VersionForm` / `Picker` / `PickRow` / `Lineage` / `outcomeLine` from V2Overlays, and
the comparison and list helpers from lib/versionsV6. `versionsV6.measure.ts` and `vv6Emu.mjs` are deleted.

## Screenshots (`shots/`)

Every ref screen at 1512: `01-tree-1512` (+ `01-tree-full-1512`, `01b-timeline-1512`), `02-changes-on-hover`,
`03-in-use-popover`, `04-open-version`, `05-edit-changes`, `06-archive`, `07-new-version`, `08-saved`, `09-pick-them`,
`10-just-started`, `11-day-one`, `12-first-save`. The tree at 1280: `01-tree-1280`, `01-tree-full-1280`,
`01b-timeline-1280`, `02-changes-on-hover-1280`.

## Dev deploy

Dev had moved on since the branch was cut: it served `dev/line-tdv11-atf3-fd1` (b5c206ec9, `index-ePlY_frN.js`,
Dashboard first days v1 over After testing fixes v3). `versions-v7` (22c8f8434) merged onto it cleanly as
`dev/line-tdv11-atf3-fd1-vv7` (79f9d61dd). On the merged tree: tsc 0 errors, build:dev clean, the touched specs 85/85.
Deployed hosting only to scriptally-dev; served bundle **`index-CuSmYxVN.js`**, `release:"79f9d61dd"`, matching the
build. The e2e locks ran on `versions-v7` itself, not on the merged line.

## Round 2 — Nick's rulings (3 Dec)

### First: every lock on the merged line, as served

Run against `dev/line-tdv11-atf3-fd1-vv7` at 79f9d61dd (the tree behind `index-CuSmYxVN.js`), in a clean worktree, before
anything changed: **8 passed, 1 skipped (screens only), all 16 locks green at both widths** — H1 5/5 · H2 3/3 · VV7-1
4/4 · VV7-2 7/7 · VV7-3 6/6 · VV7-4 4/4 · VV7-5 10/10 · VV7-6 6/6 · VV7-7 4/4 · VV7-8 5/5 · VV7-9 3/3 · VV7-10 7/7 ·
VV7-11 7/7 at 1512 and 1280; VV7-12 9/9 · VV7-13 5/5 · VV7-14 7/7. Every ledger was byte-identical to the
`versions-v7` run's, except VV7-13's generated version id and today's date. Nothing read differently, so no STOP.

### False premises

1. **Ruling 3 was already true.** "Add at least one change." was already inline under the changes field (the New
   version panel's `need-change` line, and the open sheet's pencil `kv-err` line); neither ever toasted. The report's
   wording ("Save says…") did not say where. Nothing changed; VV7-13 now locks it (inline, under the field, no toast).
2. **"The existing Picker" no longer existed.** v7 P4 deleted v2's `Picker` / `PickRow` from V2Overlays. Its change
   mode is restored unchanged from 6f88d8b7b^ (the assign mode stays deleted: Pick them replaced it). v6 never opened
   change mode either; the per-query change had been unreachable since v6, not just since v7.
3. **The fixture had no Withdrawn query**, so ruling 8 could not be proved on it. Two are added (one each on Original
   and Prologue cut, the two versions with more than six sent), written after every other query so no earlier id or
   agent moves. VV7-11's expected marks are now sent + Withdrawn, because the timeline marks Withdrawn queries too.
4. **The first red run of VV7-17/18 read nothing**: both timed out (5 min) at a machine load of 107, on reads with no
   timeout under the break (the Picker stays open). Each read in the two locks now has a timeout; the next red run read.
   The first VV7-18 break's CSS half matched nothing (`:first-of-type` hit the header div), so only the three versions
   with more than six sent went red; the break was widened and re-proved alone.

### What changed

| Ruling | Change |
|---|---|
| 1, 2, 6, 9, 11 | none (agreed) |
| 3 | none in the page (false premise 1); VV7-13 gains the reading |
| 4 | swap button at each query row's right end of the open sheet (aria-label "Change the version for {agent}", title "Change version"); opens v2's Picker in change mode; v2's write (one batch; "Not sure yet" = `VERSION_NOT_SURE`), the "saved … after you sent" warning, toast "{agent} now counts towards {name}." + Undo; the rest of the row still opens the query card. Original's note ends "You can change the version on any query." (the ref's line) |
| 5 | "No word count yet" |
| 7 | the changes popover: "From Present tense (archived) to …" when the stored parent is archived |
| 8 | the open sheet lists, counts and links `facts.all.filter(counts)` — Withdrawn left out of the rows, "Latest 6 of {n}" and "See all {n}" |
| 10 | `axisFrom` (lib/versionsV7, 4 new test lines): the axis starts at the month of the earlier of the first query sent on the book (any version, archived or none) and the first version saved. On the fixture: March, not May |

### New locks

| Lock | Green (1512) | Break (`VV7_MUTATE`) | Red reading |
|---|---|---|---|
| VV7-17 | 13/13 | Save in the Picker swallowed before React | 6 red: "a toast with Undo — no toast"; "Prologue cut's card: 12 → 11 — 12"; "Original's card: 14 → 15 — 14"; "it left Prologue cut's list"; "stored: the query names Original — vv7-ms-bv-1"; "it joined Original's list — of 12" |
| VV7-18 | 6/6 | each sheet's {n} one too many, and its first row hidden | 4 red: Original, Prologue cut, Fast-paced opening ("Latest 6 of 10 … 5 rows"), World-building first ("rows 5"); Dual timeline (nothing sent) correctly green |

Red lines: `ledger/red-VV7-17-18.txt`. Final green on `versions-v7`: **11 passed (3.0m), all 18 locks** — every v7
lock as before, VV7-11 7/7 against the new expected marks, VV7-13 6/6, VV7-17 13/13, VV7-18 6/6. Gates: tsc 0 errors
(8 GB heap); `vite build` clean; the touched unit files 118/118. New screenshot `shots/13-change-version-1512`; the
timeline and open-sheet shots are refreshed.

### Round 2 dev deploy

Dev had moved again: it served `dev/line-vv7-atf31-cfp1` (cd3b96a78, `index-BnYbvoO2.js`: Dashboard chart first point
v1 over After testing fixes v3.1 over the round 1 vv7 line). `versions-v7` (fecc84686) merged onto it cleanly as
`dev/line-vv7-atf31-cfp1-vv7r` (87eaa7876), pushed. On the merged tree: tsc 0, `vite build` clean, the 11 Versions
unit files 247/247, and **every lock on the merged line: 10 passed, 1 skipped (screens), all 18 green** (the same
counts as on `versions-v7`). Hosting only to scriptally-dev from the clean pushed tip, guarded on dev still serving
`index-BnYbvoO2.js`; served bundle **`index-lRAb3TTy.js`**, `release:"87eaa7876"`, matching the build.

## Round 3 — three follow-ups (3 Dec)

1. **Change-version pop-up:** the italic "Now counted under …" line under its heading is gone (V2Overlays `Picker`).
2. **Withdrawn off the timeline:** `V7Timeline` filters each version's marks and the axis's days through v2's `counts`,
   so the timeline, the card's figure and the open sheet's list count the same queries. VV7-11 now expects each
   version's sent (Original 14, Prologue cut 12, Fast-paced opening 9, World-building first 6, Dual timeline 0).
   VV7-18 gains one check per live version: its timeline marks equal its card's sent.
   - **Red first, on the real page** (no `VV7_MUTATE`): the check ran against the unchanged timeline and read red
     exactly where Withdrawn sits — Original 15 marks vs card 14, Prologue cut 13 vs 12; the other three green.
     `ledger/red-VV7-18-timeline.txt`.
   - **Green after the fix:** VV7-18 11/11, VV7-11 7/7 at both widths.
3. **H2 at 1280 read red once** in the first green run ("past the header: shown" false; machine load 65): its read
   came at a fixed 700 ms after the scroll. It now waits up to 5 s for the bar to show (the bar must still show); the
   next run was green. Nothing in this round touches the header.

Final green on `versions-v7`: **10 passed, 1 skipped (screens), all 18 locks**. tsc 0 (8 GB heap); `versionsV7`
unit 24/24.

### Round 3 dev deploy

Dev had moved again: it served `dev/line-vv7-atf31-cfp1-vv7r-atf32` (1de42e1e2, `index-CEma2feP.js`: After testing
fixes v3.2 over the round 2 vv7 line). `versions-v7` (e389893a8) merged onto it cleanly as
`dev/line-vv7-atf31-cfp1-vv7r-atf32-vv7f` (dc0ae4b2f), pushed. On the merged tree: tsc 0, the Versions unit files
65/65, and **every lock on the merged line: 10 passed, 1 skipped (screens), all 18 green (188 checks)**. Hosting only
to scriptally-dev from the clean pushed tip, guarded on dev still serving `index-CEma2feP.js`; served bundle
**`index-DwH6uC_o.js`**, `release:"dc0ae4b2f"`, matching the build.

## For Nick (round 1 — every item is ruled; see Round 2)

Things the data can't supply, or copy that had to change:

1. **The disc.** The ref numbers Original "1" and the rest from 2. The app's disc (v2Bits `Num`) draws Original as a
   book and numbers the rest from 1 (their stored `num`). Kept the app's, as the brief says.
2. **First save toggle** (false premise 2): hidden on the first save; the ref shows it on.
3. **"Add at least one change."** (false premise 3): a version can't be saved without one; the ref lets Save stay
   pressable and doesn't say.
4. **Dropped** the ref's "You can change the version on any query" under Original's note: nothing in the app does that
   now (v6's per-query change went with the picker). Ask if a per-query change should come back.
5. **"Not noted yet"** for an empty word count on the open sheet is new copy; the ref always has a number.
6. **The guide's Add tip** said "A new version becomes the one in use." With the toggle that is a choice, so it now
   reads "You choose whether a new version is the one new queries use. You can change that any time."
7. **The changes popover names the stored parent**, even when that parent is archived (the tree joins the card to its
   nearest live ancestor instead). Say if it should name the line it hangs from.
8. **"Latest 6 of {n}" / "See all {n}"** count every query sent with the version, Withdrawn included.
9. **The first-save toast** is v2's `firstSaveMessage` (false premise 6), not the ref's wording.
10. **The timeline** starts at the first version's save month. Queries sent before Original was saved (counted by date,
    as v2 does) sit at the axis start; the ref's data has none.
11. **The header art** is still the ArtSlot placeholder (no cut-out supplied).
