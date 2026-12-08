# Comparable titles v67 — Step 0 (recon gate, 8 Dec)

Worktree `ScriptAlly-cv67`, branch `comps-v67`, cut from the line dev serves: `dev/line-…-cv57-cv61-pk65-vv12-pk66-vv121`
@ 5a727459d, bundle `index-D4unyG1t.js`.

1. **Reference**: `design-refs/comps-v67/comparable-titles-v67.html`, SHA-256 7010e4e8…c3c3bd, matches. Committed alone, 6b9508d7c.
2. **Baselines** (before any edit): `tsc --noEmit` (8 GB heap) exit 0, no output; `vite build` exit 0, no error or warning
   line; Vitest **1 failed | 1057 passed (1058 files); 1 failed | 14703 passed | 3 skipped (14707 tests)** — the one red is
   `src/lib/todoNudgeClosePhase6.test.ts › Phase 6 › Analytics reads the derived tasks…`, the known one. Gate: no worse.
3. **The page is v61**: `src/components/manuscripts/comps57/` with `CompsScout61`, rendered by `ComparableTitlesPage`; its
   last page commit is 4b3a103de (v61's Phase 3 fix). Nothing after v61 touched it (pk65, vv12, pk66, vv121 did not).
4. **No shared title row or tools row on this line.** Submission packages v65/v66 keep the explainer card as their header
   (`pk65-exh`); Versions v12 has none either. Both are built in this page's own folder (comps67/). (A Submission packages
   v67 worktree exists, but nothing of it is on this line.)
5. **`useHowItWorks`** (materials/useHowItWorks.ts, Versions v12) is used by Versions only: `?how=1` with one history entry,
   Escape at `ESC_LEVEL.page`, Back, scroll saved and restored on a scroller the page passes in, focus to `backRef` on the
   way in and `howRef` on the way out. Versions' V12Landing draws its own back button and its own stylesheet.
   **Submission packages does NOT use it**: SubmissionPackages.tsx carries its own copy of the same behaviour (`howOn`,
   `withHow`, its own layout effect, `ESC_LEVEL.pageMode`) and found `.wpg-scroll` does not scroll on its route, so it walks
   to the nearest scrolling ancestor. Nothing of either landing page (back button, scroll, stylesheet) is shared beyond the
   hook; this page uses the hook, with a nearest-scrolling-ancestor scroller.
6. **The Show menu** (`lib/compsLibrary46.showOptions`) has FIVE options, not four: All, Recommended, Sent, In a draft,
   Not used. Counts are taken from every item; the search does not change them (`filter46` applies search after).
7. **Hawk drawings under public/images/**: none is a cut-out of the magnifying-glass hawk. The ref's title-row and hero
   picture is the explainer drawing (`images/comps/comparable-titles-explainer.webp`, the same drawing at 400 px; the ref
   embeds a 420 px copy), with its bookshelf, brush stroke and waist cut-off. The Scout's is `images/contact/
   discover-binoculars-bird.webp` (the ref embeds a 420 px copy). `comparable-titles.png` and `curate-and-compare.png` are
   marketing composites (a kestrel on a post; a hawk carrying boxes), not this hawk.
8. **Shots**: Query letters, Versions and Submission packages at 1680/1440/1288/1100 (900 high), top and foot of each
   page's scroller, on the v46 fixture: this folder (`SHA256SUMS`), shooter `tests/e2e/comps67Shots.ts`, spec
   `comps67.step0.measure.ts`. Versions shows its day one for this fixture's manuscript; that is what R12 holds.
9. **Locks that read what v67 changes** — comps61.measure.ts: P1 (the opening card, the slim row, day one's card + steps),
   P4 (the typewriter on the opening heading and "The Scout"), P5 (one filled button in the top 600 px, the card's
   buttons), P6 (the slim row's line and its link), P9 (the Scout row and its example), P10 and P11 (the example open,
   the slim row's link); P2 (margins, 12.4vw) is re-stated as R6; P3 as R12. P7 (opaque cards, the dashed ring) and P8 (the
   add tile) still apply. comps57.measure.ts (v61's P12): N2–N6, N8, N11 read the toolbar's find box (P8, N11) but not the
   Show menu, explainer or Scout; they still apply. Unit: comps57.test.tsx (the slim line, the opening words, the Scout)
   and materialsPageSmoke.test.tsx (the opening card, the slim row, day one's card and steps) change with the phases.
