# Versions v15 — report (9 Dec 2026)

Branch `versions-v15`, cut from the line dev served when work started: `dev/line2-pk68-pk681` @ f61e2281a
(`index-C-RlOoZZ.js`). That line holds Versions v14 (6202bdf88) under Comparable titles v69 and Submission packages
v68 / v68.1. One commit; dev only. Design reference `design-refs/versions-v15`: `versions-v15.html` SHA256 matches the
brief (5a38d96b…), and all 31 SHA256SUMS lines verify.

## False premises
- **Repo fact 5.** Comparable titles' footer is the shell's full `AppFooter`: brand, tagline, three link columns, and a
  base row. It is not the slim footer in screen 19. So the Versions footer is **copied** from the reference (`.v8f`) into
  `v15/V15Foot.tsx`, with its links routed the way AppFooter routes them. No Comparable titles file is touched.
- **Repo fact 6.** Comparable titles has no slide-in "How it works": its link swaps the landing page in for the page,
  which is what Versions did. There was nothing to import or match, so the panel follows the reference (`.hwp`). It is
  built on the app's shared right-hand panel (`shell/SidePanel`, imported unchanged), which provides the dimmed page,
  focus in and back, and the closing press outside.
- **The dev line moved.** The brief describes the line as "Versions v14 on top of Comparable titles v69". Dev had since
  moved on to Packages v68.1 (`index-C-RlOoZZ.js`), which contains both. The branch is cut from that line.
- I asked the parent session about facts 5 and 6 and had no answer by the time the work was done. The two calls above
  were my stated defaults (one change: the panel is SidePanel itself rather than the query-letters JourneyPanel wrapper,
  so it takes the reference's look).

## v15.2 — two display fixes (9 Dec)
Branch `versions-v15-2`, cut from what dev served: `dev/line2-vv151-cv78` @ 41fea4aa0 (`index-BGYv_FRQ.js`;
Comparable titles v78 over v15.1). The brief named `dev/line2-vv15-pk69-vv151`, which had been replaced.
- **Why the bar was missing.** The total was the version's own word count only. A version saved with a blank word
  count takes the count of the version it started from; when that one had none, nothing is stored. With no total,
  v15 left out the bar and "of N" (my own call in v15).
- **Fix 1.**
  - The total is now the version's word count, else the manuscript's (`seenTotal`).
  - The section always has three parts: the sentence, the bar, the rows. The shading is capped at the bar's end.
  - With no total anywhere: the sentence has no "of N", the bar is an empty track, and under it is "Add a word count
    to see how much of the manuscript that is." The link opens this version's Edit, focused on the word count.
    Original has no Edit (its count is the manuscript's), so it shows the line without a link.
  - The rows are unchanged.
- **Fix 2.** Comparable titles v78 has the pinned bar (`comps78/CompsSlim78`). It is Comps' own component (its title,
  classes and probes), so its behaviour is **copied**, not imported:
  - the shared reader `shell/slimReveal` (imported, unchanged);
  - a ground measured out to the sheet's edges on a `::before`, in place of v15's box-shadow;
  - the same height-0 sticky box, the 160ms fade with an 8px slide, none under reduced motion.
  Sizes are the brief's: 52px, "Versions" 20px, the button 34px with 14px text.
  - The emulator did not show the gap: v15 already measured flush there. The one failure on this line before the fix
    was that the box-shadow ground could not be hit-tested at the sheet's edge.
- **Checks.**
  - VV15-f 44/44, at 1680 and 1288, after scrolling to 300, 800 and the bottom: the bar's top equals the sheet's
    visible top (0px); it is 52px; the button is 34px, 14px text, inside it; the pixel row above is not page content;
    the ground reaches the sheet's edge. At 0 it is not visible and not clickable.
  - Check c:
    - the fixture's version shows "of N" and both end labels;
    - the version-without-a-count and neither-has-one cases are covered by the page smoke test (the fixture has no
      such version).
  - VV15-a–e all green.

## v15.1 — Nick's rulings on facts 5 and 6 (9 Dec)
- Both facts were false premises: the slim footer and the slide-in panel are in the latest Comparable titles mock, not
  in the built page. No Comparable titles file is touched.
- **How it works:** the slide-in now uses the very drawer the New version panel uses (letters v5's `JourneyPanel`,
  imported unchanged; `SidePanel` underneath), at that drawer's width. With versions, `?how=1` opens the panel, and the
  parameter is dropped from the address. Day one ignores it, and the locked card opens the landing page, exactly as at
  the base (`allowed: locked || !fresh`, restored).
- **Footer:** the large shared footer (`shell/AppFooter`) is rendered page by page, never by the shell or a shared
  layout, and the Versions page has never rendered it. So the slim footer is the page's only footer; nothing shared was
  edited. Its links go where AppFooter's go (`help`, `privacy`, `terms`).

## What changed
1. **Sticky behaviour.**
   - The open version's sand header no longer sticks; it scrolls away.
   - The list still sticks from 1100px, now 12px under the slim header.
   - New slim page header (`v15/V15Slim`): 52px, flush under the stuck bar, the sheet's full width, a hairline under
     it. It holds "Versions" in Special Elite 20px and "+ New version" (34px).
   - It appears once the title row has gone above the top of the scrolling area and hides when the title row is back.
     While hidden it is inert. With reduced motion it does not slide or fade.
2. **Version name.**
   - Special Elite at 25px (22px under 1400px, as in the reference).
   - The pill and "Version n · words · saved" sit on the name's line; the buttons are on their own row under it.
   - "New from this" below 1400px.
3. **What agents have seen** (`v15/V15Seen`, `lib/versionsV15` `seenOf`) replaces "Samples sent". It has:
   - the sentence;
   - the whole-manuscript bar, with four shades by share of agents who read that far;
   - "Page 1" and "The end · n words" under the bar;
   - one row per sample, shortest first, with the full manuscript last (a slanted break, full width).
   Lengths:
   - Words as recorded, pages × 250, chapters × 3,200. The two estimates are constants in `lib/versionsV15`.
   - The full manuscript is the version's word count.
   - Lengths are read from the stored type and amount only. A legacy text sample, "other", and a sample not from the
     opening get a row with no bar, and are left out of the sentence and the top bar.
   - Reach per query is the larger of the opening sample and anything sent later. A partial counts only when the query
     records its type and amount and the Partial Sent rung exists; the full counts when it was sent.
   - Every pages or chapters figure says "about". In the sentence this reads **"About the first 12,500 words"**: the
     rule says "about" goes in front of the figure, and "The first about…" does not read.
   - Nothing sent: "Nothing sent yet. Once {name} goes out with a query, this shows how much of it agents have seen."
4. **Batch tracking as a timeline** (`v15/V15Timeline`) replaces the month grid (V14Batches, deleted).
   - A sand head row, then the months on one line, with a dashed Today ("Today, 9 Dec" in the first ten days).
   - One slim row per live version, each with a hollow saved dot ("Saved 2 Oct" on hover) and a line from it to today.
   - Each batch is a stack, one square per query, three across, in the app's status colours (`STAGE_COLOURS` through
     Packages' `GROUP_STAGE`), ordered full, partial, still to reply, passed. The count sits on top and the hover reads
     "14 sent 1 Mar – 9 Apr".
   - Overlapping stacks are nudged right, measured after render and on resize. Squares are 9px below 1180px.
   - Pressing a stack opens v14's batch panel under the row; the link reads "See all results for {name}"; Escape closes.
   - The key runs along the bottom, and the selected row keeps the navy edge.
   - The batch grouping (`batchesOf`) is untouched.
5. **How it works** (with at least one version): a slide-in from the right over a dimmed page (`v15/V15How`) with the
   brief's words. The cross, a press outside and Escape close it, and focus returns to "How it works". "Read the full
   guide in the Help centre" opens the Help centre.
   - With a version saved, `?how=1` no longer swaps the landing page in.
   - Day one and the Free lock card's "How it works" are unchanged.
6. **New-version panel:** one heading line, "Create a new version of your manuscript" (day one: "Create your first
   version"). The blush line is gone. Nothing else in the panel changed. The shared Shell (`v7/V7Journeys`, Versions'
   own) takes an optional second line; "Which version went?" still passes one.
7. **Page footer** in all three states: a hairline, "© 2026 QueryHawk"; Help centre, Privacy and Terms; 56px above it.
   This is copied (see the false premises above).

## Removed in the same commit (replaced)
- `v14/V14Batches.tsx` and its CSS (46 rules).
- "Samples sent" CSS, and `lib/versionsV8` `samplesSent` / `NO_SAMPLE` / `SampleRow` (its live cases moved to
  `lib/versionsV15.test.ts`).
- `lib/versionsV11` `monthColumns` / `MonthCol` / `monthKey`.
- `lib/versionsV14` `batchColumns`, `blockMore`, `blockWait`, `seeResultsLine`, and the `samples` and `thisMonth` copy.

## Locks
See `tests/e2e/RETIRED-versions-v15.md`.
- **Retired:**
  - VV14-3 (the sticky sand header);
  - VV11-10, 10a, 10b (the month columns);
  - VV12-10, 11 (How it works as the landing page, with versions).
- **Re-pointed:** VV8-11's samples (the count from `data-n`; no "No sample recorded" row).
- **Unit and smoke:**
  - the page smoke test lists sections `changes, seen, replies, queries`, and asserts the timeline, its key, the hidden
    slim header, the footer in two states, and that `?how=1` is ignored with versions;
  - firstSave C4: one heading line.
- **New:** `tests/e2e/versionsV15.measure.ts` (VV15-a–e) and `src/lib/versionsV15.test.ts`.

## Checks (emulator, vv7 fixture)
- VV15-a, scrolled 800px at 1288 and 1680: **20/20**. The slim header is flush, 52px, at the top with no gap. The list
  is in view 12px under it, and the sand header has gone. At the top the slim header hides.
- VV15-b at 1680, 1288 and 1100: **15/15**. No sideways scroll, no stacks overlap, none leave the card, and the squares
  are 12px (9px at 1100).
- VV15-c: **34/34**. For each version sent, the rows equal the different samples sent (the fixture's own counts), and
  the sentence's figure equals its longest partial.
- VV15-d: **16/16**. A batch opens under its own row, the link reads "See all results for …", and Escape closes it.
- VV15-e: **27/27**. The panel's words; the cross, a press outside and Escape all close it; focus comes back; nothing
  is written.
- The older Versions specs, on the same build: VV8 (8 incl. VV8-11 13/13), VV11 (all), VV12-9 and VV12-14, VV14-1/2/4 (VV14-4 80/80) — all green.
- Unit: the Versions component and lib tests, 48/48 (7 files).

## Shots
`shots/` at 1680 and 1288: top, scrolled, What agents have seen, timeline, an open batch, and the footer; plus the
timeline at 1100.
