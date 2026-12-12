# Materials margins and footer v1 — report (12 Dec 2026)

Branch `materials-margins-v1`, cut from the line dev served (`…-psr1-mfx2`, `index-DYh5xAiZ.js`). Pushed, NOT merged to
main. Pack: design-refs/materials-four-tabs-v9 (shasum 5 OK). Measurement: `tests/e2e/materialsMargins.measure.ts`,
84 of 84 green. Screenshots of all five views at each width are in `shots/`; the readings are in `readings.json`.

**False premises**
- Submission packages' root doesn't carry `mat-margins mat-margins-wide` (12.4vw). It carries its own `pk65-margins`
  (clamp(24px, 12.5vw, 160px)). The brief's classes would miss Packages by 1.1px at 1100 and 0.3px at 1288, so the
  pages took Packages' own class. Neither margin file changed.
- Submission packages shows no footer at all (neither slim nor AppFooter). As the brief asked, it is reported and
  unchanged.

**What changed**
- The Overview, the Materials page and Manuscript (both tabs) carry `pk65-margins`; the Materials page loses its
  7.5vw `mat-margins`.
- `V15Foot` became `shell/SlimFooter` with one sheet; the two page copies of its CSS are deleted.
  - It is on the Overview and the Materials page in place of AppFooter.
  - It sits once at The book's foot; Versions keeps its own, so each tab shows exactly one.
- The book's columns stack below 1280 (was 1100). From 1280 up: 7fr / 4fr with a 300px floor, and values wrap only
  between words.

**The edge table** (window x in px; every row equals Packages' to the pixel)

| Width | View | Title left | Tab bar / first card left | Button right |
|---|---|---|---|---|
| 1100 | Packages · Overview* · Materials · The book · Versions | 217.5 | 217.5 | 954.5 |
| 1288 | all five | 240 | 240 | 1120 |
| 1680 | all five | 240 | 240 | 1512 |

\*The Overview's header is the navy box, so its "title left" and "button right" are that box's edges, and its first
card is the manuscript card.

**Footers:** one slim footer per view and no AppFooter on any of the four, each 56px below the content at every
width.

**The book's details panel:** 737px full width at 1100 (stacked), 302.5px at 1288 and 445px at 1680. No value is
broken mid-word.

**What I couldn't do:** nothing in the brief.
