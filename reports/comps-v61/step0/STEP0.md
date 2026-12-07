# Comparable titles v61 — Step 0 (recon gate, 7 Dec)

Worktree `ScriptAlly-cv61`, branch `comps-v61`, cut from the line dev serves (`dev/line-…-qlv9-pk64-cv57` @ 2e8fde30b,
bundle `index-BXI2dLIA.js`).

1. **Reference**: `design-refs/comps-v61/comparable-titles-v61.html`, SHA-256 f020b548…c4b193, matches. Committed a8d224059.
2. **Baselines** (before any edit): `tsc --noEmit` (8 GB heap) exit 0; `vite build` exit 0, no error or warning
   besides the chunk-size note; Vitest **1 failed | 1055 passed (1056 files); 1 failed | 14640 passed | 3 skipped (14644 tests)**:
   the one red is `src/lib/todoNudgeClosePhase6.test.ts › Phase 6 › Analytics reads the derived tasks…`, the known
   pre-existing one. Gate: no worse than this.
3. **The page is v57**: `src/components/manuscripts/comps57/` present; tip 2e8fde30b "Merge Comparable titles v57 onto
   the dev line". (`comps-v57` itself is one docs-only commit ahead, 3ab20989c, the v57 report.)
4. **Shared parts**: the page renders `MaterialsPageHeader` (title, the count line, one "+ Add a comp"), then
   `ExplainerCard` (heading, line, drawing, a navy "How it works", a close cross), on a root carrying `MATERIALS_MARGINS`
   (`.mat-margins.mat-margins`, clamp(24px, 7.5vw, 96px) at ≥768). The closed state is `lib/explainerCard`
   (`localStorage` `sa.explainer.comps.<uid>` = "1", per writer per device). ExplainerCard has no slot for buttons
   under its text and always draws a close cross named "Close". **It can take v61's card through opt-in props that
   default to today**: `actions` (rendered in `.mex-a` inside `.mex-t`, only when given), `closeLabel` (default
   "Close"), `onClose: null` (no cross), `className` (added to `.mex`). QL, Versions and Packages pass none, so their
   markup is unchanged; P3 proves it in pixels. Reopening needs `openExplainer` (added to lib/explainerCard; removes the key).
5. **QL and Versions shots** at 1680/1440/1288/1100 (900 high), top and foot of each page's scroller, on the v46 fixture:
   this folder, `SHA256SUMS`. Taken twice from the same build: all 16 identical on the sheet; the rail (x 44–63, y
   256–333 at 1440) moved 41 px between runs, so P3 compares from the sheet's edge (x ≥ 80) and leaves the rail out.
   The shooter is `tests/e2e/comps61Shots.ts` (spec `comps61.step0.measure.ts`).
6. **v57 harness locks that read what v61 changes** (`tests/e2e/comps57.measure.ts`):
   - N1 reads `[data-mph="header"]`, the explainer, notice and library edges and asserts them EQUAL to Query letters'
     — the header goes and the margins become 160: retire.
   - N7 reads `scout-acts` / `scout-nav` and Tabs from the podium's last card — the podium goes, the arrows go: replaced by P9.
   - N9 / N10 name `podium-col`, `podium-n`, `scout`, `data-mph` roots — re-pointed in P10 / P11.
   - N11's day one asserts `data-mph` title / line / add — day one loses the header: replaced by the Phase 4 lock.
   - No v57 lock reads type sizes; N4 reads "Shares x of y" on a book and a film that are not needs-details (stays).
   - Unit: `comps57.test.tsx` (header line, podium, Scout N7) and `materialsPageSmoke.test.tsx` (the header, the
     explainer's words, "The podium", podium → scout order) change with the phases.
