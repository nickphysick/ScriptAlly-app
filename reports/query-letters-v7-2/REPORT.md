# Query letters v7.2: no colour step at the top of the sheet

- **Branch:** `query-letters-v7-2`, cut from the line dev was serving, `dev/line-…-qlv7-qlv71-vv11` @ `6af38994e` (`index-aQO6camF.js`).
- **Merged line:** `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9-vv10-qlv6-msf1-qlv7-qlv71-vv11-qlv72`. It is a fast-forward of the served line to `851b2dad9`, plus this report.
- **Deployed to dev:** hosting only, **`index-DycXWhFz.js`**.
  - Built from a clean scratchpad checkout of the pushed tip, with no `demo-scriptally` in the bundle.
  - Dev was still serving `index-aQO6camF.js` just before the deploy, and the served hash matched the build afterwards.
- **Not touched:** main, prod, `firebase.json`, rules, `src/types.ts`, the shell, the sheet, the tab bar, the navy header, every other page, everything on Query letters below the title, and the phone page.

## False premises

1. **"The line dev is serving today ends -qlv7-qlv71."** It doesn't any more. Versions v11 was deployed on top of it overnight as `…-qlv7-qlv71-vv11` (`index-aQO6camF.js`), so this work is cut from that line. That line also turns the v7.1 margin switch on for Versions, and gives Versions the Query letters layout (the same `.ql5p` paper and `.mph` header).
2. **"Comparable titles shows the same top as Versions."** On dev it doesn't. The test account has no comps there, so the page is its empty state: the plain sheet colour with no paper pattern, and the navy hero starting between 24 and 48px down. It has no step either, so Step 0.4 did not stop the work. But it can't serve as a model of "patterned paper from the tab bar down". Versions is the target the locks use.
3. **"The margins switch might be the cause."** It isn't. The fault was already there in v7 (see the cause below), and the switch only sets left and right padding.

## The cause

The header's `margin-top: 28px` (`.ql7p > .mph`, added in v7 at `bc05510bd`) collapsed through the page root `.ql5p`. The root has no top padding and is not a formatting-context root, so the root and its patterned paper began 28px down the sheet. The bare sheet colour (`.ws-window`, rgb 242,238,232) showed through above it, as a flat strip from y 106 to 133 with a straight edge at 133.

**It arrived with v7, not v7.1.** v7's own 1288 shot (`reports/query-letters-v7/shots/10-load-1288x650.png`) shows the same strip.

Versions has no strip because its root (`.vv7`) is a grid item of `.wpg-scroll`, and a grid item holds its first child's margin.

**The fix** (`qlv7.css`): `@media (min-width: 768px) { .ql5p.ql7p { display: flow-root; } }`. The root now holds the margin itself. Because the margin used to collapse outside the root and now sits inside it, the title stays at the same distance under the tab bar (40px, as on Versions). The phone page is outside the media query and unchanged.

## Step 0: the colour table, before

Read on deployed dev (`index-aQO6camF.js`). Depth is measured below the bottom of the tab bar, which is the sheet's top (y 106). The left and right points are 24px inside the sheet's edges.

| page, size | 8px | 24px | 48px | 80px | step? |
|---|---|---|---|---|---|
| Query letters 1288 | 242,238,232 ×3 | 242,238,232 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | **yes, at 27px** (y 133) |
| Versions 1288 | 245,245,242 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | no |
| Comparable titles 1288 | 242,238,232 ×3 | 242,238,232 ×3 | 242,238,232 · navy · 242,238,232 | 240,236,230 · navy · 240,236,230 | no (plain sheet, then the hero card) |
| Query letters 1440 | 242,238,232 ×3 | 242,238,232 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | **yes, at 27px** (y 133) |
| Versions 1440 | 245,245,243 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | no |
| Comparable titles 1440 | 242,238,232 ×3 | 242,238,232 ×3 | 242,238,232 · navy · 242,238,232 | 240,236,230 · navy · 240,236,230 | no |

"×3" means left, centre and right all read the same.

The darker strip is the stage window `.ws-window` (rgb 242,238,232) showing through, because nothing covers it. The patterned paper is the page root `.ql5p.ql5s.ql6p.ql7p` (`--ws-ground-cool` plus a 45% wash over `doodle-tile.svg`).

## After

Read on deployed dev (`index-DycXWhFz.js`), and identically on the emulator.

| page, size | 8px | 24px | 48px | 80px | step? |
|---|---|---|---|---|---|
| Query letters 1288 | 245,245,242 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | no |
| Versions 1288 | 245,245,242 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | 245,245,242 ×3 | no |
| Query letters 1440 | 245,245,243 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | no |
| Versions 1440 | 245,245,243 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | 245,245,243 ×3 | no |

From the tab bar to the top of the title is 40px on both pages, at both sizes, before and after.

## Gates: baseline (`6af38994e`) against final (`851b2dad9`)

- **tsc:** exit 0 in both.
- **build:** exit 0 in both, with no error or `[WARNING]` lines.
- **Vitest baseline:**
  - ` Test Files  1 failed | 1049 passed (1050)`
  - `      Tests  1 failed | 14582 passed | 3 skipped (14586)`
- **Vitest final:**
  - ` Test Files  1 failed | 1049 passed (1050)`
  - `      Tests  1 failed | 14582 passed | 3 skipped (14586)`
- **Inherited failure:** both times the failure is `todoNudgeClosePhase6.test.ts > Phase 6 > Analytics reads the derived tasks before any stance`, which was already failing.

## The commit

**`851b2dad9`** "Query letters v7.2 — no colour step under the tabs":
- `src/components/letters/v7/qlv7.css`: 5 lines, the fix and its comment.
- `tests/e2e/queryLettersV72.measure.ts`: new, the locks.

The report commit follows it.

## Locks and their red proofs

All in `tests/e2e/queryLettersV72.measure.ts`, measured on the rendered page at 1288x650 and 1440x900. None of them writes to the database.

| lock | what it holds | red proof |
|---|---|---|
| QL72-S | the background at 8/24/48/80px × left/centre/right equals Versions' (max channel difference ≤ 2), and the sheet tops are equal | **red on the real pre-fix bundle** at both sizes (242,238,232 against 245,245,242/243), and red again under `QL72_BREAK=strip` |
| QL72-E | a one-pixel column down the centre, from the tab bar to the title, has no colour change that Versions' column lacks at the same row | **red on the real pre-fix bundle** at both sizes: an edge at y 133. Under `QL72_BREAK=all` it stayed green, because the title break also lengthens the strip until it fills the scanned range. S catches that case. |
| QL72-T | tab bar to the title's top within 2px of Versions' | red under `QL72_BREAK=title`: 52 against 40, at both sizes |
| QL72-O | Versions, Comparable titles and the Query Centre equal their pre-fix baselines, sheet only, at both sizes (6 cases) | red under `QL72_BREAK=others`: 42,960–105,604 differing pixels each |
| QL72-P | the 390 phone page equals its pre-fix baseline | red under `QL72_BREAK=others`: 2,771 pixels |

Runs on the emulator:
- **Pre-fix run** (captures the baselines): S/E/T 2 failed, the 7 O/P baselines written.
- **Fixed run:** 10 of 10 passed. O and P differed by 0 pixels, faint ones included.
- **Break run:** 9 failed and 1 passed (the setup).
- **v7.1 checks with the fix:** QL71-M at all five widths, N, R and B all passed. QL71-M2 and QL71-P skip without `QL71_BASE`, and are covered here by QL72-O and QL72-P.

**About the "pixel for pixel" check.** On the first fixed run, Versions and the Query Centre showed 6–42 pixels with channel differences of 1–3, partly in the sidebar left of the sheet. The fix can't reach those pages (they have no `.ql7p`), and the next run showed 0. So QL72-O now compares the sheet only, and counts a pixel only above Δ24, the threshold QL71-M2 uses. Fainter differences are logged as `faint`, and it was 0 on the final run.

**On deployed dev** (`ALLOW_LIVE_FIRESTORE=1`, read-only): QL72-S/E/T and QL71-M/N/R/B at 1288 and 1440, **11 passed**. O and P are emulator-only, because their baselines come from the emulator's data.

## Screenshots

The top 300px, with Query letters on the left and Versions on the right (red divider), in `shots/`:

- `before-1288x650.png`, `before-1440x900.png`: emulator, pre-fix. The strip runs under the tabs.
- `after-1288x650.png`, `after-1440x900.png`: emulator, fixed.
- `dev-1288x650.png`, `dev-1440x900.png`: deployed dev, fixed.

## Decisions for Nick

1. **Does the phone page have the same strip?** Below 768 the root is unchanged, as the brief required. The same margin may collapse there too. *Recommend:* check it on a phone, and if the strip shows, apply the same one-line fix without the media query in a follow-up, with its own phone baseline.
2. **Comparable titles has no paper pattern on dev** (its empty state sits on the plain sheet colour), unlike Versions and Query letters. *Recommend:* look at it once with comps present before deciding whether it should match. It is outside this brief.
3. **On Versions at 1288, the "Versions guide" chip overlaps the Packages tab** (visible in the screenshots). It isn't from this change. *Recommend:* a small shell-bar fix in its own brief.
4. **Below the title, the subtitles sit at different heights** (Query letters' 12px lower than Versions'). The brief kept everything below the title as it is. *Recommend:* leave it unless you want the two headers identical. If so, align the whole header in one pass.
