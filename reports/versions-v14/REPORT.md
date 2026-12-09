# Versions v14 — report (8–9 Dec 2026)

Branch `versions-v14`, cut from the dev line `…-pk66-vv121-pk67-cv67` @ b02059f1f (what dev served: `index-DA6JzFwm.js`).
One commit; dev only. Design reference `design-refs/versions-v14` (SHA256SUMS verified; 25 files added to `.refhashes.json`).

## False premises
- The brief names Versions v12 at 28eb56702 and `index-C4sJSdSp.js`. The line now carries v12.1, Packages v66 and v67, and Comparable titles v67 on top of it; dev served `index-DA6JzFwm.js`.
- "The verdict chip: the same rule as Packages." Packages v68 is not on the line, and Packages v67's verdict has five rules. Versions has its own `verdictOf14`, built to the brief's four rules on Packages' own thresholds (`VERDICT_MIN_REPLIES` = 4, `isWorking` ≥ ½ from `lib/packagesV62`).

## On the line, and reused
- v12.1 is on the line. Its landing page, How it works and the lock card are kept as they are; the trigger is now the tabs row's "How it works".
- Packages v68 is not on the line, so the verdict, the performance table and the sort were built for Versions from the reference. Reused shared parts, none of them edited:
  - `UsePill`, `StagePill`, `Postmark`;
  - `V9Steps` (the three steps);
  - Query letters' result groups and `STAGE_COLOURS` (the bars);
  - the swap popover, "Which version went?", the new-version panel and the query card.

## Hawk
- The app has no real cut-out: `versions-scrolls-hawk.webp` has a sand splash behind the bird.
- So the page uses the reference's stand-in, `assets/hawk-with-scrolls-cutout-standin.png`, converted to `public/images/versions/versions-hawk-scrolls-cutout.webp` (264px tall, 17 KB). It is flipped in CSS with `scaleX(-1)` and has a soft CSS drop shadow.

## What changed
- **Page heading:** a visible h1 "Versions" (the only h1), its one-line subheading and a filled "+ New version". Then "My versions" and a real tablist: Live and Archived with counts. Archived is hidden when nothing is archived, and the page opens on Live every visit.
- **The tabs row's right end:** the connect toggle (Live, two or more versions) and "How it works".
- **List pane (316px):**
  - the no-version line and "Pick them";
  - cards with a disc, the "{n} changes from" line and a 6px bar;
  - the tree at 14px a level, with connector lines;
  - a dashed "+ New version" card.
  It stays put and scrolls inside itself from 1100px.
- **Open version:**
  - a 96px sticky sand header with labelled buttons: Edit, New version from this (New from this below 1400px), Archive, Use for new queries;
  - an Edit row with the name, word count and "words", a tick and a cross;
  - four sections: What changed, Samples sent, What came back, Queries it's gone with (eight rows, then "See all {n}").
- **Archived tab:** read-only, with "Bring back" as the only button. Bringing back the last one returns to Live with it open.
- **Version performance:** sortable by Sent, Replied and Asked for more, with `aria-sort`.
- **Batch tracking:** quiet months merge into 64px columns. A block opens a panel under its row; one is open at a time, and Escape closes it.
- **Removed:**
  - the explainer card, "Your versions" and its count line, and the band;
  - the Archived section at the foot, and the hidden h1;
  - `V11List`, `V11Open`, `V11Batches`, `V11Archived`, `versionsV11.css`, and 108 dead rules in `versionsV12.css`.

## Could not be done, or decided here
- The brief gives no line for Batch tracking when nothing has been sent, so it shows no line then.
- Samples sent lists every sample. The old "and {n} more" fold had no place in the brief.
- "See all {n} in the Query Centre" shows whenever a version has queries, as it did before, not only past eight.
- "+ Add a change" reveals the existing field.
- While the landing page is up there is no h1: the brief hides the heading, and the landing's headline is an h2.
- A bug found and fixed on the way: on the locked page, the inert heading's "How it works" took the focus ref from the lock card's button (VV12-14).

## Locks
The full list is in `tests/e2e/RETIRED-versions-v14.md`.
- **Retired:**
  - VV12-1 to 8 and VV12-12 (the 36px floor: the brief sets 32px buttons);
  - VV12 screens;
  - VV11-6 (tabs);
  - VV11-11 (a block selecting its version).
- **Re-pointed:**
  - VV11-4: 14px a level, with `data-depth` back on the rows;
  - VV11-7, 8, 9, 10, 12, 14 and 18;
  - VV12-10;
  - VV8-11: eight rows, no tabs.
- **New:** `tests/e2e/versionsV14.measure.ts` (VV14-1 … 4), the page smoke rewritten for v14, and `src/lib/versionsV14.test.ts`.

## Checks (emulator, `vv7-ms`; 1288 and 1680, check 1 also at 1100 and 1040)
1. **VV14-1, 23/23:** no sideways scroll; the subheading is one line from 1100px; the heading and the card sit clamp(24px, 12.5vw, 160px) inside the sheet; below 1100px one column and no hawk.
2. **VV14-2, 12/12:** Prologue cut open with four buttons; the last button ends 16px or more left of the hawk; the header is 96px; the hawk's feet are on the header's edge, it rises 36px above the card, and it is flipped.
3. **VV14-3, 14/14:** scrolled 800px with the version in use open, the first list card and the sand header are in view; the heading, the tabs row and the hawk are not.
4. **VV14-4, 80/80:**
   - every version's list card, What came back, "{n} agents" and performance row equal the fixture's own figures;
   - the blocks drawn and their "still to come" count equal Batch tracking's line, and each row's blocks hold its sent;
   - pressing a block makes no Firestore write and leaves the open version unchanged; Escape closes the panel.

Other runs:
- Older locks, green against v14:
  - VV7-14;
  - VV8-5, 11, 13;
  - VV9-2, 3, 4, 5, 11;
  - VV11-2, 3, 4, 5, 7, 8, 9, 10, 12, 14, 18;
  - VV12-9, 10, 11, 14.
- VV12-13 is skipped: it needs `VV12_BASE`.
- Unit tests: the versions folder, `versionsV14.test.ts` and `phoneV5.test.ts` pass. Typecheck and build are clean.
- In two long runs, `vv7Emu.mjs seed` failed with a gRPC "2 UNKNOWN" from the emulator for the specs late in the run. The same specs passed on re-run.

Main and prod untouched.
