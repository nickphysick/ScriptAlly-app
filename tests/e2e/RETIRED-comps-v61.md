# Comparable titles v61 — retired locks (7 Dec)

v61 (design-refs/comps-v61/) took the page header, the podium and v57's Scout away and widened the margins to 160. These
v57 locks (tests/e2e/comps57.measure.ts) read what is gone or what v61 changed on purpose. Each is retired, with what
replaces it. The v57 locks that still apply (N2, N3, N4, N5, N6, N8, N11 bar day one) run as v61's P12.

| Lock | What it held | Why it is retired | Replaced by |
|---|---|---|---|
| N1 | The header's top and the header, explainer, notice and library edges EQUAL to Query letters' | v61 has no page header, and its margins are 160 (12.4vw), not Query letters' 96, by design | P1 (no header; the opening card first), P2 (160 / 136 from the sheet) |
| N7 | v57's Scout: the band, the "1 of 5" pager and "Add to my list"/"Query now" pictures; Tab from the podium | The podium and v57's banded Scout are deleted; the arrows and "1 of 5" are gone | P9 (the slim Scout: one row, the example behind a link, one `role="img"` picture, Tab, "Tell me") |
| N9 | No overflow or clipped text, its roots naming `podium-col`, `podium-n` and v57's Scout | Its roots and its podium exemption name parts that no longer exist | P10 (the example open, the card closed, the panel open) |
| N10 | Every clickable ≥ 24 × 24 on the page and in the panel | Superseded by the same check over v61's states (the example open, the slim row) | P11 |
| N11 (day one) | Day one under the plain header: its title, its "No comparable titles yet…" line, its one button | Day one has no page header in v61; the opening card leads | P1 (day one: the card first, no close, the steps, nothing else), P5 (one filled button) |

v57's unit halves retired with them (src/components/manuscripts/comps57/comps57.test.tsx): the podium's places and words
(CompsPodium57 is deleted) and N7's Scout (CompsScout57 is deleted; P9's unit half replaces it).
