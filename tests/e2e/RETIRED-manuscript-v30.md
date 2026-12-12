# Retired: tests/e2e/manuscriptV30.measure.ts (MS30)

Retired 12 Dec 2026 by Manuscript v31 (branch `materials-fixes-v2`, report reports/materials-fixes-v2/REPORT.md).

Its subjects are gone:
- M1/M2: the navy header's box on both views, and against Materials overview's navy header. Manuscript has no navy
  header now; the plain header is measured against Submission packages' by MFX2 H.
- M1/M5: the segmented switch. It is now the tab bar, measured by MFX2 M (keyboard, address, header button).
- M3: the two banded cards ending level. They are now the two columns, measured by MFX2 M (the details panel's top or
  left edge on the Logline section's).
- The Versions heading row ("Versions 5 New version").
- M6: Edit details on the Versions view. That view's header button is "+ New version" now.

Carried into tests/e2e/materialsFixesV2.measure.ts:
- M4, the notice bar on the workspace's width;
- M7, the Versions lock under sa.dev.versionsFree, now on the tab;
- M8, the pinned Versions bar, shown once the plain header has gone.
