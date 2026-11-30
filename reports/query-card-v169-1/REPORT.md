# Query card v169.1: report

Branch `query-card-v169-1`, cut from `aed14ab91`, the commit dev's bundle named (`…-tj122-thk1-qc169`; it contains `query-card-v169`). Not merged to main; prod untouched.

## False premises

1. **The screens drop the capsule's marker** (a broken selector in the mock). The brief says it stays, so it stays.
2. **"2.2px dots, 3px arc"** are the mock's viewBox units: at 176px the screen's dots are about 3.9px and its arc about 5.3px. Built as the screen.
3. **The nib badge on the offer card was 24px in v169**, not 18. It is 25 now.
4. **The future Offer step:** the brief asks for the nib's outline, the mock fades a filled nib. Outline, as in v169.
5. **v169 did not reverse Notes**; they were already oldest first (a pinned note still leads, v158). What is new is opening at the newest. "Just above the writing box" holds whenever the list fills the pane; with few notes there is space between, as the screen shows.
6. **"No reply since the query, if never nudged"** is wrong for a gone-quiet partial or full: the agent has replied since. It names the last thing you sent, which on a Queried card is the query.
7. **"Nudge again"** would be untrue before any nudge, so it reads "Nudge" until there has been one.
8. **CLAUDE.md has no v169 line about the mark behind the thread** to replace. v169.1's line is added after v169's.
9. **Baseline Vitest** had 7 reds, every one a 5-second timeout with the Mac's load at 59 from other work. The same commit passed all 14,144 tests earlier in the evening.

## What landed

| Part | Commit | |
|---|---|---|
| A | f58a4eaf8 | The mark and its day count gone, element and logic; the countdown on a lone query |
| B | 11186e609 | The query settles; the newest nudge lifts and quotes it |
| C | 19c633316 | The bare nib everywhere, 24 / 25 / 20 on the card |
| D | 803e76b92 | Notes open at the newest |
| E | e7815c9c6 | Gone quiet: flat strip, dotted joins, z's on hover, one-row footer |
| F, G | this commit | Edge captures, locks, report |

Choices worth knowing:
- **The countdown never shows once a query has gone quiet**, even if nothing followed it. Past its reply date but not yet quiet, the arc is full.
- **A nudged card hardly ever has room for a ring anyway**, so A2's break drops the 96px floor as well as the "alone" rule.
- **No nudge on this card draws "Following up"**, the settled ones included. The agent card's History and the phone keep it.
- **The nudge quotes the query** even after a partial or a full, as dev's header did.

## Locks

`tests/e2e/qc1691.measure.ts`, `qc169Phone.measure.ts`. Each red under its own break, then green.

| Lock | Red readings | Green |
|---|---|---|
| A1 | 21 | 21 states |
| A2 | 3 | 26, five window heights among them |
| B1 | 4 | 11 |
| B2 | 3 | 3 |
| C1 | 5 | 12 |
| D1 | 6 | 8 |
| E1 | 7 | 26 |
| P1 | red | 36 sheet states and 6 pages at 390, every element equal to the base build's |

v169's own locks were rerun and hold. One was re-pointed: E1c records a response on a gone-quiet card, and its door moved to the ⋯.

## Nib, smallest

12px, on the Contact list's rows (`captures/nib-the-Contact-list.png`). Without the ring the silhouette fills the box and reads; the slit and hole close up under about 16px.

## Captures

`captures/`, named as the pack's screens; Part F is `F-*`.
- **Little room:** at 600px tall there is no ring, and nothing is cut.
- **Two nudges:** the first is a normal bubble.
- **Nudge, then a reply:** the nudge settles; the reply is the slip.
- **Gone quiet, never nudged:** the query's date; the button reads "Nudge".
- **Gone quiet after two nudges:** the second nudge's date.
- **A nudge with no materials:** "Your query" and the date alone.

## For you to rule

1. **Nudge on an agent whose policy is "no reply means no".** Expected back v2.1 hides Nudge there because it goes against the agent's own policy; the brief and the mock (whose agent has that policy) show both buttons. Built as the brief, on this card only.
2. **"{First} replied" left the gone-quiet footer.** The mock has no third action. So a late reply can still be recorded from the card, it is in the strip's ⋯. Keep it there, or put it back?
