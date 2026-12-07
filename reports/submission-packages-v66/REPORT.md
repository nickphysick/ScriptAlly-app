# Submission packages v66 — the hawk breaks out of the header card, and the page takes the simpler type scale

7 Dec 2026 · branch `submission-packages-v66` (pushed, NOT merged to main) · reference `design-refs/submission-packages-v66/`
(html SHA256 2a878f14…cf34d1, art 12bd48de…2c8d372, both verified) · recon: [STEP0.md](STEP0.md).

A look-only pass on the desktop page v65 built. Nothing in layout, order, words, rules, drawers, pickers, deep links, day one's
structure or How it works' behaviour changed. No copy changed. Nothing called an AI model.

## 1. False premises

1. **N1 cannot pass as written on the pack's file.** `packages-hawk-standing-full.png` ends on the shadow's fade: its last row's
   highest alpha is **1/255**, not 0 (rows 476–479 all at 1/255). It is invisible and nothing visible is cropped (the shadow's last
   row at alpha ≥ 3 is row 473 of 480), but it is not "fully transparent". The file is the hashed reference, so it ships as given;
   N1 asserts "≤ 1/255, and the visible shadow ends ≥ 3 rows inside the file". A clean export (Q2) would settle it.
2. **"66px more above the card / 30px" are the reference's numbers on a sheet with 28px of top padding.** This app's sheet has
   none, so 66 / 30 put the top of the drawing 2.2px from the sheet at 1280 (N2 red on the first run). The rule the brief states
   — never closer than 16px — and the reference's actual distances (21px beside, 30.2px beneath) need **94px / 58px** here (v65's
   28px plus 66 / 30). Built that way; measured 21.0px and 30.2px, the reference's own.
3. **The reference switches that margin on a viewport media query at 1400**, not on whether the buttons have dropped. Here the
   switch is the card's own width — a container query on `.pk65-ws`, 1000px (the reference's card at 1400) — and under it the
   buttons are made to drop, so the 58px never meets a short card. Measured: beside at 1512 / 1680, beneath at 1280 / 1400, as in
   the reference.
4. **No manuscript in the harness has exactly one package.** "One package" is seed-ms-1's Retired view (one tile, one package
   open). **No package is in use on the harness**, so the In use pills (20px / 12px in the list, 26px / 13px on the header) are held
   by source locks only, not measured.
5. **The reference keeps the desk two columns at every width** (its `#page.v85 .dk` beats its own ≤1099 one-column rule). v65's
   one column at ≤1099 is layout and stays.
6. **v65's M3 asserted the sticky list held 4px under the port.** That 4px was the desk's bottom pushing v65's taller list up at
   that scroll, not the rule; at v66's sizes the list sits at its `top: 16px`. M3 is re-pointed to "16px, or higher only where the
   desk's bottom pushes it" (its sticky planted break still turns it red).

## 2. Phases

| Phase | Commit | What | Measured |
|---|---|---|---|
| 1 | `9ec4856dd` | Reference folder in; `packages-hawk-standing-full.png` to public/images/packages (cmp-identical); `HAWK_STANDING_FULL` beside `HAWK_STANDING` | build clean; no visual change |
| 2 | `c3ab8a6e7` | The card's art is `HAWK_STANDING_FULL` with ExplainerCard's existing `mirrored`; pk65.css places it (absolute, 26px in, bottom 3px, 174px, card unclipped, min 104px, words from 182px). ExplainerCard not edited | see Phase 5 |
| 3 | `cda395832` | 21 typewriter rules in pk65.css → Source Serif 4 600 (the If-the-agent-asks items 400); the chart's and the table's faces set under `.pk65` | see Phase 5 |
| 4 | `dc67fadff` | C's sizes, edited in place (no override layer); the list column minmax(300px, 348px), v65's 260px step gone | see Phase 5 |
| 5 | `bea093023` | Margins 94 / 58 (false premise 2); the "Attach it." picture's initials serif with !important; pk66.test, pk66.measure, M3 re-pointed, STEP0 | 49 / 49 green |
| 5 | `f2d259afb` | docs/decisions/packages-materials.md v66 section; a comment fix | — |

Readings (pk66.measure, the emulator's built bundle; this browser has 0px scrollbars):

| Width | Buttons | Card | Hawk from sheet top | Above card | Bottom gap | Left | Words gap | Clipped by |
|---|---|---|---|---|---|---|---|---|
| 1280 | beneath | 872 × 149.2, top 58 | 30.2 | 27.8 | 3.0 | 26 | 24.1 | nothing |
| 1400 | beneath | 992 × 149.2, top 58 | 30.2 | 27.8 | 3.0 | 26 | 24.1 | nothing |
| 1512 | beside (119px spare) | 1104 × 104, top 94 | 21.0 | 73.0 | 3.0 | 26 | 24.1 | nothing |
| 1680 | beside (287px spare) | 1272 × 104, top 94 | 21.0 | 73.0 | 3.0 | 26 | 24.1 | nothing |

The same in "several" and "one". The hawk: 174 × 131.9px, `matrix(-1, 0, 0, 1, 0, 0)`, alt "", no filter. The reference at the
same widths: 21px / 30.2px from its sheet, card 104 / 149.2px.

N4 census: Special Elite on **1** element in both workspace states (the card's heading, 22px) and **5** on day one and How it works
(the h1 and four headlines) — the reference's own counts, measured the same way. Everything else Source Serif 4, except the
queries table's initials (JetBrains Mono, as the reference). N5: every size in C within 0.5px at 1280 and 1512 (45 of its 47 readings — the fixture shows no header In use pill and
no copied-from line, both held by source locks; the
open header is 65px at 1512 — 64 plus its 1px rule — and 109px at 1280 where the name and buttons wrap). N7: 0px sideways in every
state at every width. N6: v65's M1–M10 and D all green (M10: the card's top 94px in all five populated states).

## 3. Locks

- **Source locks** (`src/components/packages/v65/pk66.test.ts`): 12 for A–C, each run on the real files (green) and on an in-memory
  planted break that must fail (red), in the same run — **12 of 12 caught** — plus two N8 checks (the art files' hashes; nothing but
  this page reads either hawk constant). 27 tests.
- **Measures** (`tests/e2e/pk66.measure.ts`, new — not pk65.measure extended): C0 census, N1, N2/N3 at 1280 / 1400 / 1512 / 1680 ×
  several / one, N4 at 1512 / 1280, N5 at 1280 / 1512, N7 at the four widths (day one and How it works at 1280 and 1512).
  `PK66_BREAK=all` plants 8 breaks (art, flip, clip, top, overlap, face, size, sideways): **41 of 41 broken tests red**. With
  `PK65_BREAK=all` in the same run, v65's breaks: **20 of 20 applicable red** (its wrap break plants nothing at 1100, as in v65).
  61 red, 15 unbroken green.
- **v65 locks re-pointed or replaced:**
  - `pk43.test` "the hawk in the explainer card": `art={{ src: HAWK_STANDING }}` → `HAWK_STANDING_FULL, mirrored: true` (the card's
    art changed); HAWK_STANDING's own path still asserted.
  - `pk65.test` M2: its planted break replaced the old line rule's text (17.5px); re-pointed to the new rule. Its check is unchanged.
  - `pk65.measure` M3: "4px" → "16px or where the desk's bottom pushes it" (false premise 6).
  - Nothing replaced or retired; `explainerCardStable`, `materialsPageSmoke`, `pk63Chart.test` unchanged and green.

## 4. Baseline against final

| | Baseline (3ad10bb73) | Final (f2d259afb) |
|---|---|---|
| tsc | 0 | 0 |
| build | clean | clean (run before every commit that touched CSS) |
| Vitest | 2 failed / 14,676 passed / 3 skipped | **1 failed** / 14,704 passed / 3 skipped |

The one failure is the known `todoNudgeClosePhase6`. The baseline's second, `todoWorkspaceSmoke` (a whole-`src` walk), passed on the
final run.

## 5. What could not be matched

- **The last row of the art** (false premise 1).
- **The margins are 94 / 58, not 66 / 30**, to match the reference's drawing-to-sheet distances on a sheet without padding (2).
- **The switch is the card's width, not the viewport** (3). At the four widths it lands where the reference's does.
- **The queries table's initials** stay JetBrains Mono — the reference draws them so too; B's "everything else" read literally
  would make them serif. The picture's initials are serif, as the reference.
- No new colours, sizes without a token, or words. Every value is the reference's "v85" / "v88".

## 6. Questions for Nick

- **Q1.** The open package's header stays sand here, though Versions v12 makes its open header white. *Built:* sand. Keep it, or
  follow Versions to white?
- **Q2.** The full standing hawk is a stand-in joined from the two existing artworks, and its last row carries a 1/255 alpha tail.
  *Built:* the pack's file as given, at `public/images/packages/packages-hawk-standing-full.png`. Will you supply a clean export
  under that name (and, if you do, with a fully transparent bottom row)?
- **Q3.** The four landing pictures follow the serif rule — only the page's headlines stay typewriter. *Built:* so. Agreed?
- P1–P6 from v65's report are still yours to answer; nothing here changed them.

## 7. Branch, dev line, bundle

- **Branch:** `submission-packages-v66`, pushed, **NOT merged** to main. Code tip `f2d259afb`; this report and one added source
  check (the copied-from and lock lines' 14.5px) follow it.
- **Dev line:** dev had moved while this ran — Versions v12 deployed `…-pk65-vv12` (`index-C4sJSdSp.js`) over v65's line. v66 merged
  onto it as **`dev/line-…-cv61-pk65-vv12-pk66`** (merge `bec5399eb`; no file overlaps Versions v12's merge, and Packages reads none
  of the shared files it changed). On the merged tree: the touched unit specs 175 / 175, `npm run build:dev` clean, and
  pk66.measure **19 / 19** on the merged bundle.
- **Deployed:** dev hosting only (`firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`) from a clean
  checkout of the pushed line. Dev serves **`index-K3Cm51Ft.js`**, the bundle built (checked after the deploy); the bundle and
  `/images/packages/packages-hawk-standing-full.png` both answer 200. **The next dev deploy builds on `…-vv12-pk66`**; a redeploy
  from `…-vv12` alone drops v66.
- **Not checked:** the page signed in on deployed dev — the browser here is not signed in to dev (it shows the public landing page).
  Everything about the page was measured on the emulator's build of the same code.
- **Untouched:** main, prod, firestore.rules, functions, the data model, ExplainerCard, MATERIALS_MARGINS, MaterialsPageHeader, and
  the other Materials pages.
