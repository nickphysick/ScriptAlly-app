# Submission packages v65 — e2e locks retired and re-pointed (7 Dec)

v65 (design-refs/submission-packages-v65/) recomposes the page: no MaterialsPageHeader (the explainer card is the
header), 160px margins, "Your packages" with "{n} live" / "{n} retired" links and no order menu, the In use pill beside
the tile's line (no corner tab), the open package as one view (no tabs), a landing-page day one, and How it works as a
page at `?how=1`. The new e2e lock is tests/e2e/pk65.measure.ts (M1–M10, D).

## Deleted

| File | Measured | Now held by |
|---|---|---|
| pk64.measure.ts | PK64-G the toolbar's place | pk65 M1, M10 (the toolbar is gone; "Your packages" sits in its place) |
| | PK64-L Live / Retired lists | pk65 M10 (the retired link), materialsPageSmoke (live and retired counts) |
| | PK64-O the three orders | retired: v65 drops the order menu (P6); the list is always In use first (packagesV64.test) |
| | PK64-D ?pkg= a retired package | pk65 D |
| | PK64-K the order menu's Escape | retired with the menu |
| | PK64-B Bring back and its Undo | not carried: the button and its action are v64's, unchanged (`data-pk64="bring-back"`); a write-and-undo measure is owed if the action changes |
| | PK64-U the corner tab | pk65 M4 (one In use pill in the list, one on the header; no tab) |
| | PK64-P Query letters' and Versions' pills | not carried: v65 leaves those pages untouched |

## Cut from pk63.measure.ts (the rest of it stands)

| Case | Measured | Now held by |
|---|---|---|
| PK63-H | MaterialsPageHeader drawn | retired: v65 draws no page header; pk65.test (no `<MaterialsPageHeader`) |
| PK63-M | 96px margins; header top against Query letters' | pk65 M1 (160px), M10 (the card's top) |
| PK63-T | the tab strip's paint | retired: no page header, no tabs on this page |
| PK63-D | the v62 deep links | pk65 D |
| PK63-F | How it works as a dialog; New package focus | pk65 M8 (How it works is a page) |

PK63-C's plot height now follows the data (`plotHeight`: 40px a query, 120–220) in place of a fixed 240px.
