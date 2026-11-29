# Dashboard hover v1 — With you + Expected back

29 Nov 2026 · branch `dashboard-hover-v1`, cut from the line dev served (`dev/…-tsv2-dwy11` @ b214a24d7, `index-f6eW-ThX.js`: dashboard-with-you-v1-1 with its "See all N →" heads). Not merged.

Ref: `design-refs/dashboard-hover-v1.html`, SHA256 beb3ad1d…0ca4. It was copied in from ~/Downloads, where the hash matched exactly, and enrolled in `.refhashes.json`. It was built at its switch defaults: Lift, Draw the journey, Slide right, Sheen only.

## False premises

1. **"Reuse the Dashboard's existing card-hover rule (cards pop slightly and come in front of the hawk shadow)."**
   - The rule exists (v59, `dash59.css`: 2px, 180ms, z-index 4), but it matches nothing on today's Dashboard. Its selectors need a `.d58-left` or `.d58-active` ancestor, and the v2 page renders neither.
   - So no card lifts today. Measured on the dev build: both cards moved 0px when hovered, at z-index 1.
2. **"The hawk shadow."** There is none on the Dashboard v2 page. `DASH_SHADOW` is exported but placed nowhere, and the measurement found no hawk-shadow image (H-9).
3. **"Nothing plays on load."** It already did: the journey's fill drew itself on every mount (`nu-draw`, 700ms). Measured on the dev build: the fill was animating at rest (H-4).
4. **"The dashed future segment marches once."** The app's track has no dashed segment at rest. Unreached stops are faint over a faint full-length guide line. To march, one would have to be added, which changes the journey card's resting design. **Not built.**

## Which hover rule was reused

The v59 rule in `dash59.css`. Its selector list now also names With you and Expected back, and it carries the ref's values:
- a 3px rise;
- the shadow `0 0 0 1px rgba(31,38,51,.06), 0 14px 30px rgba(31,38,51,.13)`;
- 220ms, cubic-bezier(.2,.8,.2,1);
- `z-index: 4`.

There's no second lift. Because the old selectors match nothing, changing the values changes no other card. The head's "→" is now its own span (`.d2-ar`) and steps 4px in 200ms.

## What landed

- **Phase 1:** the lift and the arrow step.
- **Phase 2:** With you's journey plays once each time the pointer arrives on the card, and replays on the next arrival:
  - the fill draws (450ms);
  - each reached stop pops 1 → 1.18 → 1 (280ms, 140ms apart, from 60ms in);
  - the current stop rings 0 → 14px (500ms);
  - the filled button lifts 2px (500ms, from 550ms).

  Moves inside the card don't re-fire it, and future stops are still. The on-mount draw is gone.
- **Phase 3:**
  - With you's rows slide their text 4px right (200ms).
  - Expected back's rows tint (#faf8f5) and get one sheen (700ms) along the bar, from the today line to the reply date. It appears only where the date is ahead, never on a hatched bar, and sits under the caption, the "!" and the page marks.
- **Reduced motion:** every part is still, and the tint stays.

## Commits (branch `dashboard-hover-v1`)

- 237659195 — Phase 1: whole card lift
- e2ea4f85d — Phase 2: draw the journey
- f865e4995 — Phase 3: rows
- Phase 4 — the measurement, this report and the decisions note (no fixes were needed)

Dev: https://scriptally-dev.web.app (deploy noted at the foot).

## Gates (baseline → after)

| Gate | Baseline (b214a24d7) | After |
|---|---|---|
| tsc | 0 errors | 0 errors |
| vite build | clean | clean |
| Vitest | 997 files / 14,039 tests, 0 failed | touched specs: 58 files / 501 tests, 0 failed. There's a new `dashHover.test.ts` (5 tests); the full suite wasn't re-run because this is a visual change. |

## Measurement

The spec is `tests/e2e/dashHover.measure.ts`. It runs at 1280×800 and 1728×1117 on one emulator account of its own (the With you fixture's "week").

**Green: 5 of 5 tests, 57 checks, 0 red** (`run-green.txt`). At 1280:
- **H-1, lift:** With you's top went 269.78 → 266.78 (−3.00), z-index 4. Expected back's went 635.78 → 632.78. Both returned on leave.
- **H-2, arrow:** the "→" moved 4.00px right within its card, on both cards.
- **H-3, no layout shift:** no other card's box or layout changed during any hover.
- **H-4, the journey:**
  - nothing animates at rest;
  - on entry: `data-play` is set, with the fill draw, the pops on reached stops, the ring on the current stop and the button lift;
  - 12 pointer moves inside: the play count and the fill's start time are unchanged;
  - it doesn't loop;
  - after leaving and re-entering, the count goes up by one and it plays again.
- **H-5, rows:** the With you row's text went x 168 → 172 and back.
- **H-6, sheen:**
  - it appears on the four rows with a date ahead and not on the row 7 days past;
  - it starts within 0px of the today line and ends within 0px of the bar's end;
  - it sits under the caption and marks;
  - hovering runs `cu-sheen`, with the tint rgb(250,248,245).
- **H-7, reduced motion:** nothing moves or animates on the cards, track, rows or sheen; the sheen is hidden and the tint stays.
- **H-8:** nothing clipped while hovered.
- **H-9:** recorded, no hawk shadow on the page.

**Red before, on the dev build** (`red-before/run.txt`): 2 of the 5 tests failed (the hover test at each size), with 20 red checks. Every hover lock failed at both sizes:
- **H-1:** no lift (Δ0, z-index 1).
- **H-2:** no arrow span.
- **H-4:** the fill was already animating at rest; no play on entry; no replay.
- **H-5:** no slide.
- **H-6:** no sheen element on any row.

H-3, H-7 and H-8 pass on the dev build too, which is expected: nothing moved there.

## Deferred

- The dashed future segment's march (false premise 4).
- The other Dashboard cards: v59's lift still names selectors that no longer render. Whether the other cards should lift is a separate decision.

## Deploy

Dev moved while this was built: another session had deployed Desktop Birds-eye world v1.3 (`…-dwy11-dbw13`, release c215d843a, `index-JA7Jny4E.js`) on top of v1.1. I merged this branch onto that line as `dev/…-dwy11-dbw13-dhv1` (7c7ac69c2, a clean merge with no dashboard files in common). Before deploying, the merged tree passed tsc (0 errors) and the touched tests (59 files, 544 tests, 0 failed).

Dev now serves `index-CO2-3aQ1.js` (release 7c7ac69c2) at https://scriptally-dev.web.app. The hover measurement ran on this branch's own build, not the merged one.
