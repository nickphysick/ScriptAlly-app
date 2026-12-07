# Submission packages v64 — Step 0 (7 Dec 2026)

## False premises and conflicts, first

1. **The design reference was not in the repo.** It came as `~/Downloads/submission-packages-v64-pack.zip`. `submission-packages-v64.html` hashes to `c19a5635…ca28` (matches), and it is copied into `design-refs/submission-packages-v64/`.
2. **There is no Submission packages v63.1.** No branch or commit by that name exists locally or on origin. Dev serves v63 itself, so there are no v63.1 fixes to build on or to avoid.
3. **"In use first" on the Retired list.** A retired package is never in use (`inUse` requires `!retired`, usePk62), so on Retired this order is just the built order.
4. **The brief's v63 premise "v62 has no Bring back" stood for v63's page, but the model can bring one back** (item 2). Per this brief's rule, the band therefore gets "Bring back".

## Answers

1. **Dev serves** `index-7v0px1-s.js` (curl, 7 Dec), built from b6ffb6cec on `dev/line-…-qlv72-vv111-pk63` (tip c242c8af2, docs only on top). v63 is on it, all three phases (1d6727187, a4a797e14, f072fe4c2). There is no v63.1. Branch `submission-packages-v64` is cut from c242c8af2.
2. **Retired packages today** (Pk63List): under the list, after the round plus, a link "{n} retired package(s)" (`retiredLink`) toggles a list of `.ql6-rt` rows (name, "{a} of {s} asked for more" / "Not sent"). Choosing one runs the page's `open(p)`: it turns the retired list on and opens the package read-only (a Retired pill in the band, no Use, the lock line). `?pkg=` for a retired one does the same. **A retired package can be brought back:** `model.restorePkg(p)` (components/packages/v4/usePackagesModel, spread into Pk26Model). It writes `status: "Active"` and deletes `retiredAt` through `db.restorePackage`, and shows "Restored {name}." with Undo (which retires it again). Today only Retire's Undo reaches it.
3. **Created date:** yes, `SubmissionPackage.createdDate` (ISO; v63's "Made from scratch on {date}" reads it). "Newest first" is drawable.
4. **The small menu:** Query letters' `.ql6-pop` (letters/v6/qlv6.css; used by LettersV7's comp picker): a white 14px-radius card, a `<p>` title, `<button>` rows. It is the reference's `.pop` (same values). Escape goes through lib/escapeStack's `useEscapeLayer` (the page's layer, `ESC_LEVEL.page`), as the app's other page popovers do.
5. **Clipping:** in the page's natural-height desk (`.ql6-dk.ql7-nat`) neither the tray (`.ql6-tray`: grid, no overflow) nor the desk sets `overflow`. Only Query letters' fixed-height mode (`.ql7-sized .ql6-tray { overflow-y: auto }`) scrolls, and this page does not use it. A tab drawn 11px above the first tile is not clipped by its container (to be measured in Phase 2).

No STOP condition: v63 is on the line.
