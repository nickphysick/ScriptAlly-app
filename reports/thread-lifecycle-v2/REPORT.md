# Thread lifecycle v2 — light tier (12 Dec 2026)

Branch `thread-lifecycle-v2`, cut from `dev/line2-…-qct11-psr1-mfx2-mmg1` @ 3516537fa, which contains query-card-thread-v1-1 and partial-sent-rose-v1 (0cebb80ac). The step editor (Controls: entry v1, 450653f04) is on that line and was left alone. **Thread lifecycle v1 was not on the line**: it was never run. NOT merged to main.

Refs: `design-refs/thread-lifecycle-v2/` (thread-lifecycle-v3.html, reply-date-once-v1.html, screens 1–11). Every SHA256SUMS line is OK, and the two HTML hashes match the brief.

## False premises (first)

1. **"Exactly what `roles169` calls in focus" (L1).** `roles169` never puts an offer or a pass in focus: it gives each its own role (`offer`, `pass`), and nothing is `now` on such a card. The card works out the live step without changing `roles169`: `liveKey` = the in-focus step's key, else the step `roles169` marks offer or pass. On every seed, that is the newest step (check a).
2. **The offer and the pass as bubbles to restyle.** On this line they were v169's seal-in-the-bubble designs (`k169-r`, the −1.5deg offer, the grey pass seal). They are now ordinary thread bubbles that take the live and settled looks, with the seal outside as on every other step.
3. **A paper token near #fbf9f5.** None exists. The nearest paper token is `--sp-cream` (#f5f1eb, `:root` in shell/primitives.css), and that is what "paper" paints. **No white token exists** in the app, so white is the card's literal `#fff`, as v1.1 already used.
4. **"Your live step: statusBand".** For Signed and for telling others of an offer, `statusBand` is the navy Offer band, which would sit under the ink glyph. Those use `lightBand` (the Offer stage's light shade). Every other status's `statusBand` equals `lightBand`.
5. **The 1.5px ink line.** It is declared 1.5px. Chrome draws borders in whole device pixels, so at device scale 1 it computes to 1px, and on the To-do desk (zoomed) every border computes to ~1.6px. The checks read the line's ink colour, not its width.
6. **"Overlapping the bubble's right edge by ~30px".** The ref's own rules (the bubble's 15px right padding, the tile's −30px margin) put the tile's edge ~14px past the bubble's border, which is what renders (c reads 13–15px). It is the ref's geometry, ported unchanged.
7. **The landing has no dotted path.** The ink on "N days later" before the live step comes from `:has(+ .mk-now)` instead.

## What changed

- **lib/stageColours:** `lifeColours(status, side, kind, paper)` is the only source of every L3 colour: tile, block, inside, settled fill, settled edge, the path in, and the look (me, them, offer, pass). STAGE_COLOURS values are unchanged.
- **lib/qcard169:** `lifeVars` sets `--lt --lk --li --lr --le --lp` on each step.
- **QcCard152:** works out `liveKey` and passes `q169.live`.
  - The countdown is removed: `alone`, `cdShare` and `countdown`, plus `Behind169`'s circle.
  - The footer icon is the plain status glyph wherever the wait bar shows (L10). The footer's words, buttons and padding are untouched.
- **QcBubble152:**
  - Live and settled classes.
  - The offer headline and the illustration render only while the offer is live.
  - The match pill shows only while live; settled, it is a muted "As asked" line with a 13px tick.
  - The tile (`data-k169="tile"`) holds the 24px glyph over the ink date pill (mono 11px, white text, the via icon inside).
- **QcThread169:** the countdown is removed (`Countdown169`, the CDN constants). The path into the live step is its own SVG path: 2px in `--lp`, its row's words in ink, none into a pass. It re-reads on the tilt and padding transitions.
- **qcard169.css:**
  - Removed: the countdown, `.k169-r` / `.k169-sl`, the old offer and pass rules, v1.1's C4 filled newest bubble, and the old now/was rules.
  - Added: the live and settled rules (ink line, block `5px 6px 0` at 75% with white, ±1.2deg, the tile with a 3px white gap and a thin ink ring, the 19px and 16px titles, the 40px and 32px seal), the offer's three-column live layout with the picture left of the tile, and the pass.
  - Transitions of 0.5s `cubic-bezier(.2,.7,.2,1)`, none under reduced motion.
  - One override of qcv164's white `.me` fill, so the live paper shows (the first run caught it painting white).
- **Landing card** (trackCard.ts, HeroCard.tsx, trackCard.css): the same lifecycle (L2–L7), with colours from `lifeColours` and the landing's own tokens: ink `--mk-ink`, paper `--mk-cream` (`LANDING_PAPER`), white `--mk-white`, mono `--mk-f-mono`. landingTrackCard.test.ts is updated.
- **Locks:**
  - tests/e2e/qcThread1.measure.ts is rewritten for a–h.
  - qc169 T2/T3/D2 and qc1691 A2/B1/C1 are restated to the new facts.
  - lib/qcard169.test.ts has five lifeColours cases.
- **docs/decisions/query-centre.md:** a current-state line and a section.

Not touched: phone/**, `roles169`, sendMatch.ts, the STAGE_COLOURS values, the footer's words, buttons and padding, the header band and tabs, the step editor, the Materials, Agent and Notes tabs, agentHistory.ts, status derivation, rules, functions/, CLAUDE.md. Keys and mounting are unchanged: steps keep their keys, so L9 is a class change on the same element.

## Couldn't do / not done

- Nothing in the brief was left undone. No STOP condition was met: every L3 colour comes from stageColours.ts, the tile is clipped on no surface (c: no clipping ancestor and inside the viewport on QC, desk, Responses and landing at both widths), and L9 needed no keying change.
- **Pre-existing reds, not mine:**
  - qc169 E1 ("the To-do desk's card: the newest is at its foot"; "the review's preview card takes the new header — no preview"): the same two reds that were on the line before v1.
  - The unit `marketingTokens` "no other rule… either family" fails on `components/versions/v15/versionsV15.css`.

## Status → token → computed colour (QC card, 1288, the live step; ledger/colours.json)

| Live status | Tile token | Tile (computed) | Block token | Block (computed) | Inside token | Inside (computed) | Path in |
|---|---|---|---|---|---|---|---|
| Queried (yours) | `queried.edge` #e0d2bb | rgb(224, 210, 187) | queried.edge at 75% | rgb(232, 221, 204) | `--sp-cream` | rgb(245, 241, 235) | — (first step) |
| Partial Requested (agent) | `partial.edge` #e2b09c | rgb(226, 176, 156) | partial.edge at 75% | rgb(233, 196, 181) | `partial.tint` #f9f0ec | rgb(249, 240, 236) | rgb(226, 176, 156) 2px |
| Partial Sent (yours) | `statusBand(Partial Sent)` #ebb0ae | rgb(235, 176, 174) | at 75% | rgb(240, 196, 194) | `--sp-cream` | rgb(245, 241, 235) | rgb(235, 176, 174) 2px |
| Full Requested (agent) | `full.edge` #9fb3c8 | rgb(159, 179, 200) | full.edge at 75% | rgb(183, 198, 214) | `full.tint` #eff3f7 | rgb(239, 243, 247) | rgb(159, 179, 200) 2px |
| Full Sent (yours) | `statusBand(Full Sent)` #b9c9da | rgb(185, 201, 218) | at 75% | rgb(203, 215, 227) | `--sp-cream` | rgb(245, 241, 235) | rgb(185, 201, 218) 2px |
| Offer (agent) | `offer.tint` #e4e8ee | rgb(228, 232, 238) | `offer.band` #2a3a52 at 75% | rgb(95, 107, 125) | white #fff | rgb(255, 255, 255) | rgb(42, 58, 82) 2px |
| Pass (Rejected, live) | no tile | — | no block | — | `closed.band` | rgb(236, 234, 230), border `closed.edge` rgb(222, 219, 213) 1px | grey (not hot) |

Settled:
- Yours: white, the #e6ddd0 hairline, no shadow.
- The agent's: `bandRequested` at 50% with white, border `edge` at 75% (check d reads every earlier request on every seed).
- Offer: `offer.tint` with `offer.edge`.
- Pass: `closed.tint` with `closed.edge`.

**Ink and paper tokens:**
- App: ink `--sp-ink` (#1c130f), paper `--sp-cream` (#f5f1eb), mono `--sp-mono`; white is the literal #fff (no token).
- Landing: `--mk-ink`, `--mk-cream`, `--mk-white`, `--mk-f-mono`.

## Checks (emulator, 1288 and 1680)

tests/e2e/qcThread1.measure.ts, final run: **6 of 6 tests, 317 readings, 0 red** (ledger/*.json).
- **QC (256 readings):** a–g on queried, partial, psent, full, fsent, offer, nudges, rr, closed, told, signed and same.
  - b proves each seed (card id, the live step's status and side) before reading the tile, the block and the inside.
- **QC-H (15 readings):** Mark partial sent over the open partial card.
  - Afterwards the old step has no rotation, no block and no tile.
  - The query bubble's box is unchanged (368×109 at 1288, 390×109 at 1680).
  - It eases over 0.5s `cubic-bezier(0.2, 0.7, 0.2, 1)`; Undo restores it; reduced motion gives 0s.
- **DESK (14), RSP (12), LAND (20):** a, c, e and g. The landing also gets b, d and f.

Captures: `captures/` (qc-*-1680, qc-offer/closed at both widths, h-after-record-1288, desk-*, responses-*, landing-*).

Gates: tsc 0; `vite build` with no error and no warning; Vitest on the touched folders all pass except the pre-existing versionsV15 red (two timeouts under e2e load passed alone with time).

## Sha, dev, worktree

The sha, the dev URL, the line it was built from and the worktree's removal are reported in chat and in the memory note (this file is part of the commit it would have to name).
