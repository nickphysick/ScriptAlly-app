# Desktop Birds-eye world v1.3: the gone-quiet bug, the left edge, lift on hover, the pink dates bar

29 Nov 2026. Ref: `design-refs/desktop-birds-eye-world-v9.html` (sha256 `248643d8…7f34`, verified; from `~/Downloads/desktop-birds-eye-world-v1-3-pack.zip`). It uses theme b and hover "lift".

Branch `desktop-birds-eye-world-v1-3` was cut from the dev line `…-dbw12-tsv2` (tip `0aa6f8ddd`), which carries v1.2's code. It is not merged into main. Dev deploy: `dev/…-tsv2-dwy11-dbw13`.

## False premises

1. **The List header's pink is not a token.** It is a stated `#e8bdb4` in `qcv169.css` (v19, `.qc151 .qc169.qc169 .qc169-th`). I stated it once as `--dbw-ruler` in `deskBirds.css`. A unit test fails if the two values part. The rendered computed colours match: `rgb(232, 189, 180)` on both.
2. **Muted week numbers fail on that pink.** The muted ink `#6b6f78` measures 2.97:1. As the brief allows, week numbers are full ink, at 10.76:1.
3. **The bug was not in the segment rules.** The engine's segments (`rowSegs`, shared with the phone) already stop at today. The fault was CSS on the desktop only (see "The bug's cause" below).
4. **The axis had no start date of its own.** D0 was the phone's `setAxis`, which leaves closed queries out and caps at a year. Fit-all scale came from `dbScale` (`fit = (vis − 2) / span`).
5. **"Every start" makes fit-all span 2.6 years on the harness campaign.** Its oldest drawn query (a closed one) was sent 957 days ago. Fit-all now runs from day −957, so the open campaign sits in the right fifth of the card at fit-all (`fit-1440.png`). That is the rule as briefed; I didn't soften it. If you'd rather not have that, one option is a cap on how far back closed queries pull the axis.
6. **Dev moved during the work.** Dev was serving `cb2bcb60b` at the start; it now serves the Dashboard "With you" v1.1 line (`b214a24d7`). v1.3 was merged onto that line.

## The bug's cause

There were two faults, both in desktop CSS and DOM:

1. **Any piece under 32px was drawn 32px wide.** A piece was `box-sizing: border-box` with `padding: 0 10px 0 22px`, so its rendered width could not go below its padding. Short past-date and gone-quiet tails (the hatched and fading pieces from the reply date to today) were drawn 3–26px past the today line, at every zoom.
   - Recon on the v1.2 build at 1440: 5 rows over the line at fit-all and 3 at middle zoom.
   - Examples: `cor-pair` was 26.1px over (its quiet tail was 5.9px wide, drawn at 32px); `seed-query-2` was 20.5px over.
2. **Close-zoom padding outlived the zoom.** `place()` padded two-line pieces inline, adding the piece's overhang past the right edge plus 10px: up to 683px. React never cleared that padding, so after zooming back out:
   - 17 rows at middle zoom and 29 at fit-all ran on towards the card's right edge;
   - the two offers ran 333–480px past today, in green.

   These are the "rows run on to the right edge" and the "offer past today in green" from the brief.

**The phone does not have this fault**: it draws on a canvas. v1.3 changed no phone file.

The engine does run an offer on for at least 3 days. That matters only for an offer received in the last 3 days, which the seed doesn't have. The phone keeps that rule; the desktop now ends offers at today.

Recon readings: `before/recon-probe.json`. Screens: `before/mid.png`, `before/mid-after.png`, `before/fit2.png` and `before/v12-world-cursor-1440.png` (short "!" tails over the line, and the bottom bar cut flush at the left).

## Phases

### Phase 1: nothing past today (`562d5cd6c`)

Files: `DeskBirds.tsx`, `deskBirds.css`, `lib/deskBirds.ts` (+ test), plus the v9 ref and its hash.

- A piece has no side padding. Its words sit in `.dbw-pw`, which carries the padding, and `place()` pads only that child.
- `dbPieceEnd`: an open query's pieces end at today, except the part still to come.
- `dbPieceBox`: a piece drawn wider than its span grows leftwards from its end.

**Measured (V13-2), at 1440 and 1280.** 49 rows were checked: every past-date, gone-quiet and offer row, 2 of them offers.
- At each zoom state, 0 rows had a bar pixel right of the today line. The states: fit-all (16px bars), middle (24px), close (41px), close panned 400px, middle after a close zoom, and fit-all after zooming.
- Every figure sits just after the line.

**Red-before.** `DBW_MUTATE=v12pad` puts v1.2's padding back.
- V13-2 goes red at all 6 zoom states at both sizes, with nothing else red.
- At fit-all, `probe-goalstress-today` is 22px over; at close zoom, `cor-pair` is 28.3px over.
- The mutation is runtime-only CSS, so nothing needed restoring.

### Phase 2: the left edge (`b60537dd7`)

Files: `deskBirds.ts` (+ test), `DeskBirds.tsx`, `deskBirds.css`, `deskBirdsWorld.measure.ts`, `deskBirdsV12.measure.ts`.

- `DB_GUT` = 24px margin on both sides at every zoom.
- `dbAxis`: the axis start moves earlier for any query that began before it.
- 28px edge fades, `dbFades`.
- Names sit 16px further in (`DB_NAME_IN`).

**Measured (V13-3):**
- **Fit-all:** all 88 rows' first bar edge is at least 25.5px inside the card (25.81px at 1440, 25.5px at 1280). 0 first events fall outside the axis, every first piece has its rounded start, and nothing scrolls sideways.
- **Fades at a middle zoom.** At 1440, the scroll positions were 0, 600 and 1443 (the end). At 1280 they were 0, 600 and 1193.

  | Scroll position | Left fade | Right fade |
  |---|---|---|
  | Start (0) | off | on |
  | Middle (600) | on | on |
  | End | on | off |

  Each is 28px wide, starts 32px down (below the ruler), and sits flush with the card's side.
- **Names:** a name sliding along the left edge sits 28px in (16 + 12); none is nearer than 28px.

### Phase 3: lift on hover (`b94e00289`)

Files: `DeskBirds.tsx`, `deskBirds.css`, test.

- The `translate` property moves the bar 0 −2px over .16s with cubic-bezier(.22, 1, .36, 1).
- A shadow, `.dbw-shd`, sits under the bar.
- Hover brightens the bar: brightness(1.02) saturate(1.08).

**Measured (V13-4) on `seed-query-7`**, whose row holds a bar, a "!", a materials mark, a name and a figure:
- every part moved exactly −2px, and the shadow's opacity is 1, spanning the bar's pieces within 1px;
- the hovered bar's filter is as specified, and another row is unchanged in place, size, opacity, filter and translate;
- the transition is 0.16s, eased out;
- under reduced motion every part moved 0px and the shadow still shows.

### Phase 4: the pink dates bar (`3fdfb2c0f`)

Files: `deskBirds.css`, test.

**Measured (V13-5), at 1440 and 1280:**
- The ruler is `rgb(232, 189, 180)`, the same as the List header, with a 0px bottom border.
- Month labels measure 10.76:1.
- Month dividers are `rgba(28,19,15,0.1)`.
- The Today pill is navy with white text.
- The cursor chip is white with navy text and a box-shadow of `rgb(42, 58, 82) 0px 0px 0px 1.5px inset` only (no halo), sitting inside the ruler.
- The edge chip reads "Today →", navy with white text.
- Read at the closest zoom (`e57bd8bc6`; the first pass read a zoom with months only, so these checks passed vacuously), at both sizes:
  - week numbers 10.76:1, like the months;
  - ticks `rgba(28,19,15,0.22)`.

### Fixes found by the rendered runs

**`82131a7af`**
- **The lift could move a bar out from under the pointer.** In its bottom 2px, or at a rounded corner, a click then missed. This showed as V12-8 at 1280, and would flicker. A still ground, `.dbw-hit`, now covers the bar's unlifted box and is live only while lifted. V13-4 checks that 1px above the unlifted bar's bottom edge the row stays lifted and a click opens its peek.
- **A name before a bar that starts off the right edge ran off the card.** v1.2 had the same flaw; the longer axis exposed it (V12-6). The name now stays inside the edge.
- **The v1.2 spec needed adapting to the longer axis.** V12-5 now zooms on until a label fits. V12-8 now centres a stage piece and hit-tests it with `closest()`. It also no longer waits on a peek that never opened.

**`271b8e04e`**
- **Month labels ran into each other on the long axis** ("Jan 2026Feb"). A label that would hit the one before now drops its words but keeps its line; January keeps its year. V13-5 found 0 overlaps at fit-all and middle zoom (13 / 28 labels at 1440).
- **Names pinned at the right edge sit 16px clear**, out from under the right fade.

## Card edges, gates, the phone

**Card edges (V13-1)** equal the List view's list card exactly:
- 1440: 408 / 1400 / top 487.13 / width 992;
- 1280: 408 / 1240 / top 502.69 / width 832.

**Population (V13-0):** 88 queries.
- 38 gone-quiet pieces;
- 2 past-date queries with you;
- 2 offers;
- 15 passes;
- 6 no-date queries;
- 2 queries sent before the old axis start (old D0 −365; new D0 −957).

**Gates:**
- **Baseline** on the dev line: tsc 0 errors, which now needs an 8 GB heap, since the default 2 GB runs out; build clean; Vitest 14,025 passed.
- **On the merge** with dev's line:
  - tsc 0 errors;
  - build clean;
  - Vitest 14,051 passed with 1 timeout. That was `statusMarksV3Sources.test.ts`, which reads every source file under load; it passes 5/5 on its own.

**Rendered runs on the merge build, all green:**
- V13: 66 readings, 0 red at each size;
- V12: 65, 0 red at each size;
- deskBirdsWorld, deskBirdsFit, the v1.2 phone wording, and the screens spec.

**Phone:** v1.3 changed no phone file (`git diff --name-only 0aa6f8ddd desktop-birds-eye-world-v1-3 -- src/components/phone src/lib/birdsWorld.ts src/lib/qcBirdsEye.ts` gives 0 files).
- phoneBirdsWorld: 96 readings, 1 red.
- That red is BW-6, the Weeks ruler. It was already red on dev before v1.2, as v1.2's report found.

## Screens

**`after/` (screens spec, 1440):**
- `bug-middle.png`, `bug-middle-after.png`
- `fit-left-edge.png`, `edge-zoomed.png`
- `hover.png`
- `dates-bar.png`

**Top level (V13, 1440 and 1280):**
- `fit-*`, `fit-left-edge-*`, `middle-*`
- `edge-fades-*`, `names-slide-*`
- `hover-*`, `dates-bar-*`

**`before/`:**
- the v1.2 build's recon: `mid.png`, `mid-after.png`, `close-panned.png`, `fit1.png`, `fit2.png`;
- v1.2's own report screens: `v12-*.png`.

Ledgers are in `ledger/`:
- `1440.json`, `1280.json`, and `*.mut-v12pad.json` for the red-before;
- `v12-spec/`, `world-spec/` and `fit-spec/` from the touched suites.

The fit-all left-edge crop is empty at the top: at fit-all the open campaign sits at the right, and the oldest query is in Closed, further down. The 88-row reading above is the evidence for the margin.

## Not done / notes

- Fit-all spans 2.6 years on this campaign (false premise 5).
- The engine's 3-day least width for an offer stays on the phone. An offer received in the last 3 days can run up to 3 days past today on the phone only.
- A name whose bar lies wholly off the right edge is pinned at that edge, in body colour, before the bar.
