# Submission packages v68 — the page rebuilt clean (8–9 Dec 2026)

Ref design-refs/submission-packages-v68/submission-packages-v68.html (SHA256 70d311bd…401be6, matches), its `z-…` classes only. Branch `submission-packages-v68` from the dev line `…-pk66-vv121-pk67-cv67` (b02059f1f).

1. **False premises.**
   - A card's blush line is `needsOf`, which also says "Needs a manuscript version" and "Needs a version and a letter", not only "Needs a query letter".
   - The reference puts How it works inside the tablist. Here it sits at the tabs row's end, outside it: a tablist may hold only tabs.
   - The missing-letter row keeps today's words as its button ("Choose a query letter", "It can't go out without one"). The asks row keeps today's "+ Add". The bar floor stays 28px.
   - The hawk's "36px above / 22px in" are the reference's CSS offsets on the card (`.z-split>.z-hh{right:22px;top:-36px}`). They are measured from the card's inner edge, 1px inside its border.
   - `.ql5p :is(h1, h2, h3, h4, p):not(.qc1531-hd *) {margin:0}` (specificity 0,2,1) wraps this page and ate "My packages"' 34px. Every h2 or p in v68 that keeps a margin names its class twice.
2. **What changed.**
   - New `packages/v68/`: Pk68Head (h1, the line under it, + New package, "My packages", the tabs row with How it works), Pk68List (cards, the dashed + New package card), Pk68Open (the 96px sand header, sticky, with labelled buttons; What's in it; What came back with the ring, verdict chip and legend; the queries table) and pk68.css. Words are in `lib/packagesV68.ts`.
   - One workspace card holds the hawk, the list and the open package. Package performance is restyled (48px, 18px h2, a sand header row, 8px bars, verdict chips).
   - Every data hook is kept.
3. **What was deleted.** Pk65List.tsx, Pk65Open.tsx, Pk67Head.tsx; pk65.css from "Phase 3 · the list" onwards (only the landing rules and the eight `.pk65-sg` bar rules remain); pk67.css's title-row, hawk and tab rules and its old pill and disc rules; tests/e2e/pk66.measure.ts and pk67.measure.ts (their subjects are gone; succeeded by pk68.measure).
4. **Unmatched.**
   - The reference's New drawer and Make a copy panel (out of scope; v68.1 does New).
   - The reference's in-tablist How it works (see 1).
   - The queries table's initials disc is the app's AgentDisc (ql5-qi) at 28px, not a new blush fill.
5. **Tests re-pointed or retired, each with a reason in place:**
   - pk65.test: seven list and open locks retired, their successors in pk68.test.
   - pk66.test: B's plant re-anchored; two B and four C locks retired.
   - pk67.test: five title-row locks and the tab-CSS lock retired; the tablist, sticky, Retired-pill, verdict and Package performance size locks re-pointed.
   - pk43, materialsBand and the two packages smokes re-pointed.
   - pk63 and pk65 measures re-pointed.
   - New: pk68.test, 13 locks, each red on a planted break. Touched folders: 13 files, 180 tests, 0 failed. tsc clean; build clean.
6. **C1 — the hawk** (1288 and 1680; five live packages, including one not sent, one with no letter and one in use, plus the retired one): 36px above the card's inner edge, 22px in and 132px tall on every package. Its feet sit 0px from the header's lower edge. The header is 96px on every package, not flipped, `alt=""`, with no button over it.
7. **C2 — the heading:** one h1 "Submission packages", Special Elite 30px. The line under it is on one line, 6px under the h1. One filled button (+ New package, 38px, centred 0px off the pair). "My packages" and "Package performance" both compute to Source Serif 4, 600, 18px / 23.4px. "My packages" is 34px under the line and the tabs 4px under it (after the `.ql5p` fix; the first run measured 0).
8. **C3 — scrolled 600px with the long package open** (seed-pkg-1 plus 14 fixture queries): the open header's top is at 0 and the list's at 16. The heading ends at −480 and the tabs at −411, both out of view, at 1288 and 1680. **C4:** sideways overflow is 0/0 on Live, Retired and How it works; Back from How it works returns focus to its link; the dashed card opens the New package drawer; `?tab=tracking` scrolls to the page end with the whole section in view. Re-pointed older measures: pk63 6/6 and pk65 28/28 (with `PK65_BREAK=none` so every test ran; M3 sticky list, M4 In use with Undo, M5 order, M6 legend colours).
9. **S1–S4 went in as proposed — please confirm each:**
   - S1: the ghost slots are gone; one dashed "+ New package" card remains.
   - S2: "My packages" has no line under it.
   - S3: the open package's header sticks (C3: at 0).
   - S4: the header buttons lose their icons below 1400px.
10. **Branch** `submission-packages-v68` @ 68c43f01f. **Dev line** `dev/line2-vv14-pk68` @ d80ed96c8: v68 merged cleanly onto the line dev served (`dev/line-…-pk67-cv67-cv69-vv14` @ 56793977b, `index-DXdj3H9j.js`). The old naming scheme hit GitHub's 255-byte ref limit (GH005), so the line restarts as `dev/line2-…`.
    - On that line: tsc clean; 180/180; build clean; pk68.measure 9/9.
    - Dev serves `index-wX3W9U2k.js` at https://scriptally-dev.web.app/#/queries/packages. Checked signed out only (the landing page, no console errors).
    - NOT merged to main; nothing on prod.
