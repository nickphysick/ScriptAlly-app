# Query card v169.1.1: report

Branch `query-card-v169-1-1`, cut from `7f53d13fe`, the commit dev served.

## False premises

- **"Their footer shows only Close the query"** (ruling 1) and ruling 2's "Record it" beside it: read together, two buttons.
- **qc169's fixture counted days in hours**, so a run after 23:00 crossed October's clock change and its dates moved a day. It showed as a red P1 (a row's date and place in the phone's list). Fixed; both sides of P1 were taken again the same evening.

## Rulings

1. **No reply means no:** no Nudge. "No reply means no from {first}", "Record it" outlined, "Close the query" navy. The test is v2.1's own (`foot.policyClose`), so it applies where v2.1 applies it.
2. **Elsewhere:** "Heard back? Record it" under the line opens Record a response, as the ⋯ item does. The ⋯ item stays on both.
3. **The nib under 16px** is the solid silhouette. At 16 and over it keeps the slit and hole. Two callers told StatusDot a smaller size than CSS draws: the grid card's track now states its drawn size; an earlier Offer's badge on the card (13px drawn) now states 13.

## Where the nib draws under 16px

Measured on the rendered pages (`under16.json`, captures `nib-*`):
- the query card's Agent tab, Last heard: 15px
- the query card's Notes tab, a note's disc: 13px
- the Contact list's rows and the agent card's query track: 12px
- Search's status chip: 14px

Places whose code passes a size under 16 but that drew no Offer on the harness account, so the rule holds by StatusDot's unit lock rather than by a capture: the material tile's pop-up, the filter chips and applied row, the Dashboard's Coming up, With you's rows, Letters, Comparable titles, Packages, Analytics' marks, the older reading pane, the To-do's board and tickets, and the navigation rail. Unfilled outlines (a step not reached) have no slit at any size.

## Locks

`tests/e2e/qc16911.measure.ts`, each red under its own break, then green: N1 (2 red / 3 green), N2 (6 / 8), N3 (8 / 24). P1 green against the base build. All of v169's and v169.1's locks rerun and green.
