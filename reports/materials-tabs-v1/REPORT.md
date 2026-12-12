# Materials tabs v1 and Overview v5.1 (12 Dec 2026)

Branch `materials-tabs-v1`, cut from the served dev line `…-mbg1-tw2-mov5-tdl1` (1633935fe, `index-Cx2Mh9ok.js`),
which carries materials-overview-v5. Nothing went to main or prod.

## False premises
- **materialsOverview.measure.ts was not only tiles and cards.** Most of it measured the live "How everything comes
  together" journey: the wires and trunk to 1px, the motion timing, the navigator and the skeleton. It was deleted as
  asked, so those parts of the journey are no longer measured. Recover it from git history before changing the journey.

## Commits
- **A: Materials tabs.**
  - The tab bar is built from the ref. Manuscript's `MsTabs` is hard-wired to its two views and is out of bounds, so it
    was not reused.
  - The panels are the shelves, kept mounted.
  - The hash is the tab, replaced on each choice.
  - The fold was removed.
- **B: Overview v5.1.**
  - The new sentence.
  - The stale scripts deleted or trimmed (see docs/decisions/packages-materials.md).
  - MTB1.
  - This report.

## Checks
- **MTB1:** 58 of 58 green, including 9 shams that each read red.
  - The 1100 test was re-run alone after its forcing step was fixed.
- **MOV5:** 51 of 51 green after its landing check moved from the fold to the tab.
- **Gates:** tsc and build are clean; Vitest passes 743 of 743 in the touched folders.
- **No manuscript:** no-manuscript-1288.png shows "+ Add your manuscript" on the Manuscript row and the six other rows
  dimmed with "Once your manuscript is in". Nothing was broken.
