# Submission packages v66 — Step 0 (recon gate)

7 Dec 2026. Worktree `/Users/nickphysick/wt-submission-packages-v66`, branch `submission-packages-v66`, cut from the line dev serves:
`dev/line-…-pk64-cv57-cv61-pk65` at **3ad10bb73** (dev served `index-Bi0ZG1jT.js`; `submission-packages-v65` is an ancestor — checked
with `git merge-base --is-ancestor`). No STOP condition was met.

## False premises (first)

1. **N1 as written cannot pass on the pack's file.** `packages-hawk-standing-full.png` (364 × 480) ends on the shadow's fade:
   its last row's highest alpha is **1/255**, not 0 (rows 476–479 are all at 1/255; the shadow reaches alpha 3 at row ~472). It is
   invisible, and nothing visible is cropped, but the row is not "fully transparent". The file is the hashed reference, so it is
   used as given; N1 asserts ≤ 1/255 and that the visible shadow (alpha ≥ 3) ends ≥ 3 rows inside the file. This ties to Q2 (a clean
   export would settle it).
2. **No manuscript in the harness has exactly one package** (cv25-ms 4, msv12-ms 3, seed-ms-1 4; cv25-ms-empty 0). "One package" is
   measured as seed-ms-1's **Retired** view — one tile in the list and one package open.
3. **No package is in use on the harness** (seed-ms-1's `activePackageId` names a deleted package, as v64/v65 found), so the In use
   pills' sizes (list 20px / 12px, header 26px / 13px) are held by source locks, not measured.
4. **The reference switches the card's top margin on a viewport media query at 1400**, not on whether the buttons have dropped. The
   app does not share the reference's viewport-to-card arithmetic (sidebar, scrollbar), so the switch here is the card's own width
   (1000px — the reference's card at a 1400 viewport) through a container query, and below it the buttons are made to drop so the
   30px never meets a short card.
5. **The reference keeps the desk two columns at every width** (its `#page.v85 .dk` beats its own `≤1099` single-column rule). v65's
   single column at ≤1099 is layout, which this job does not change, so it stays; the 1400 step to 260px is gone as C asks.

## 1. Hashes and baseline

| | |
|---|---|
| `submission-packages-v66.html` | 2a878f14c100579762d2397c4cf2d4e62c7d4f02f015be313cd658387ccf34d1 ✓ |
| `packages-hawk-standing-full.png` | 12bd48dedbd09ae325105ea678663d0f11827a6bd16a04862d500251a2c8d372 ✓ |
| `SHA256SUMS` | `shasum -a 256 -c` OK for both |

The pack was in `~/Downloads/submission-packages-v66-pack.zip` (not in `design-refs/`).

Baseline on 3ad10bb73: **tsc** exit 0 · **build** clean (no error or warning line) · **Vitest** 2 failed / 14,676 passed / 3 skipped
(1,058 files): `todoNudgeClosePhase6` (known) and `todoWorkspaceSmoke` "no source file imports from the retired todo/v5 folder" (a
whole-`src` walk, 7.3s).

## 2. What v65 built that this job touches

- **The card**: `<ExplainerCard className="pk65-exh" label heading line art={{ src: HAWK_STANDING }} aside={…two buttons…} />` in
  `SubmissionPackages.tsx`, no close cross. ExplainerCard (dev-line version, with `aside`) already supports `art.mirrored`, which adds
  `.is-mirrored` → `transform: scaleX(-1)` (materialsPageHeader.css). **So the hawk needs no change to ExplainerCard.**
- **pk65.css** type and size rules: the card (`.pk65 .mex.pk65-exh …`, heading 25px, line 17.5px, buttons 45px / 18px), "Your
  packages" 26px, the desk 300px (260px at ≤1400), tiles 84px / 44px discs / 19px names, ghosts, the sand header 84px / 26px name,
  the body 26px 28px 24px, document tiles 20px names on #fbf9f5, What came back 46px figures / 34px bar, the chart's overrides.
- **Pk65List** (tiles, ghosts, In use pill), **Pk65Open** (header, body, What came back, the queries table — Query letters' `ql6-*`),
  **Pk65Pictures** / **Pk65Landing** (the four pictures, h1 and h2s), **Pk63Chart** (pk63.css plus pk65.css's overrides).

## 3. Users of HAWK_STANDING and of ExplainerCard's `art`

- `HAWK_STANDING`: **only** `SubmissionPackages.tsx` (and its definition in `lib/packagesV43.ts`). No other page draws it.
- ExplainerCard `art`: Submission packages, Query letters (`EXPLAINER_ART`, mirrored), Versions (`SCROLLS`), Comparable titles
  (`EXPLAINER_ART57`, twice). ExplainerCard is not edited, so none of them can change; `explainerCardStable` snapshots hold it.

## 4. Where the typewriter face is set on this page today (by selector)

pk65.css: `.pk65 .pk65-lp h1`, `.pk65 .pk65-lp h2` (landing h1, section and closing headlines), `.pk65-fd b`, `.pk65-f1-back b`,
`.pk65-f1-h b`, `.pk65-f1-n`, `.pk65-f1-n b`, `.pk65-f2-p b`, `.pk65-f3-n b`, `.pk65-f4-t b`, `.pk65-f4-n`, `.pk65-f4-n b` (the four
pictures), `.pk65-yp h2`, `.pk65-vr-n`, `.pk65-gh-t b`, `.pk65-dh .pk65-name`, `.pk65-ob h3`, `.pk65-dt > b`, `.pk65-xi`,
`.pk65-rh-f b`, `.pk65-sg b`, `.pk65-vd`, `.pk65 .pk63-sbs-h`.
materialsPageHeader.css: `.mex .mex-t > .mex-h` (the card's heading — stays).
pk63.css (the chart): `.pk63-vd`, `.pk63-vax`, `.pk63-cres b`, `.pk63-sg b`, `.pk63-vname` (and `.pk63-sbs-h`, overridden by pk65).
qlv6.css (the queries table): `.ql6p .ql6-qn b`.
Drawers and pickers (`pk26.css` `.p6 …`, `pk62.css` `--k62-type`, `.ql6-pop button`) are not the page and are not touched.

## 5. v65 locks and measures that assert a size, a font or the card's art

| Lock / measure | Asserts | v66 |
|---|---|---|
| `pk43.test` "the hawk in the explainer card" | `art={{ src: HAWK_STANDING }}` | **re-pointed** to `HAWK_STANDING_FULL, mirrored: true`; HAWK_STANDING's path still asserted |
| `pk65.test` M2 | heading/line nowrap, wrap at ≤1100 | **stays**; its planted break re-pointed (it replaced the old 17.5px rule text) |
| `pk65.test` others (margins, sticky, banned styles…) | no sizes C changes | stay |
| `explainerCardStable` | other pages' card markup | stays (ExplainerCard untouched) |
| `materialsPageSmoke` | structure, no sizes | stays |
| `pk63Chart.test` | plot height, column widths | stays |
| `pk65.measure` M2 (card words one line, buttons beside or beneath) | rendered | stays — re-run as N6 |
| `pk65.measure` M10 (the card's top the same in every populated state) | rendered | stays — re-run as N6 |
