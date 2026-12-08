# Comparable titles v67 — retired locks (8 Dec)

v67 (design-refs/comps-v67/) took the explainer card, its "Hide this" and the slim row away, put the title row and
the tools row (tabs on a hairline) at the top, made the Scout the second section with no example behind a link, and
replaced day one and the "How it works" pop-up with one landing page. These v61 locks
(tests/e2e/comps61.measure.ts) read what is gone. Each is retired, with what replaces it. v61's P7 and P8 still apply
and run as part of v67's R14 (`CP61_ONLY=P7,P8`), with v57's spec (tests/e2e/comps57.measure.ts, N2–N6, N8, N11).

| Lock | What it held | Why it is retired | Replaced by |
|---|---|---|---|
| P1 | The opening card first (open), the slim row first (closed); day one the opening card, then the steps | The explainer card, the slim row and v46's steps are deleted | R1 (the title row first), R10 (day one: the landing page alone) |
| P2 | 160 / 136 from the sheet (12.4vw) | The margins are clamp(24px, 12.5vw, 160px): 137.5 at 1100, and the parts it named are gone | R6 (title row, tools row, workspace, Scout) |
| P3 | Query letters and Versions pixel-identical to v61's Step 0 | Superseded by the same check over v67's Step 0, with Submission packages added | R12 |
| P4 | The typewriter on the opening heading and "The Scout" only | The opening heading is gone and "The Scout" is the serif now, by the brief | R7 |
| P5 | One filled navy button in the first 600px: card open, card closed, day one | The card is gone; the rule is now one filled button in the title row | R2 (and R10 for day one's buttons) |
| P6 | The slim row's line (14, 1, none sent); the link reopens; the state survives a reload | The slim row and the stored closed state are deleted | — (nothing replaces it: there is no closed state to keep) |
| P9 | v61's slim Scout: one row, the example behind "See an example", one `role="img"` picture | "See an example" and the example are deleted; the Scout is a section with a card | R8 |
| P10 | No overflow or clipped text with the example open and the card closed | Its states name parts that no longer exist | R11 (populated, one comp, day one, the landing page, the panel) |
| P11 | Every clickable ≥ 24 × 24 with the example open and the card closed | Same | R13 (the page, the panel, the landing page, day one) |

v61's unit halves retired with them (src/components/manuscripts/comps57/comps57.test.tsx): the slim row's line
(`compsLine61`, deleted) and P9's Scout (CompsScout61 is deleted; R8's unit half in comps67.test.tsx replaces it).
The materials smoke test (src/components/materialsPageSmoke.test.tsx) is re-pointed, not retired: day one is the landing
page, a page with comps leads with the title row, and `?how=1` swaps in the landing page.

## Retired by v69 (8 Dec, design-refs/comps-v69/)

v69 replaced the title row with a page heading, moved "How it works" to the end of the tabs row, moved Find, Group and
Sort into one workspace card's sticky header, and put the Scout's heading inside its card. These v67 locks
(tests/e2e/comps67.measure.ts) read what is gone; the harness is not rebuilt (v69's checks ran once, see
reports/comps-v69/REPORT.md).

| Lock | Why it is retired |
|---|---|
| R1 | Reads the title row, its 104 hawk and "Your comparable titles"; the heading is now "Comparable titles" with no hawk. |
| R2 | Reads "How it works" and "+ Add a comp" as the title row's pair; the link now ends the tabs row. |
| R3 (hairline, underline) | Reads the tools row's #e3dcd0 hairline spanning the title row; the tabs row's hairline is #e7e0d5 and the tools left it. |
| R4 (Find, Group, Sort) | Reads them in the tools row; they are in the workspace card's header. |
| R5 | Reads the workspace 28 under the tools row and the Scout's heading 64 under the last card; now 46 and 48, heading inside the card. |
| R6 | Measures the title row and tools row edges, both gone. |
| R7 (typewriter title) | Expects the typewriter on "Your comparable titles"; it is on "Comparable titles". |
| R8 (heading, line) | Reads the Scout's heading above the card, its one-line line and 14px corners; the heading is inside, the line is gone, corners 12. |
