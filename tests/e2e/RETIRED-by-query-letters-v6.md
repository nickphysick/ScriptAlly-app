# Retired by Query letters v6 (6 Dec 2026)

Query letters v6 (branch `query-letters-v6`) replaced v5's cards, open letter, band and shelf with one workspace: the
letter list on the left and the desk on the right. `tests/e2e/queryLettersV5.measure.ts` measured the cards and the open
letter, and is retired with them. Its successor is `tests/e2e/queryLettersV6.measure.ts`:

| v5 | what it locked | v6 |
|---|---|---|
| QL5-1 | header top equal to the Query Centre's | QL6-1, the header box unchanged from the v5 baseline (1440, 1920) |
| QL5-2/3/4 | one filled primary, no sideways overflow, nothing under 32 | QL6-2, no sideways overflow at five sizes |
| QL5-5/6/7 | the open letter's white bar, the card's outline and pointer | QL6-5, the navy selected row and pointer, the white desk header |
| QL5-8 | the journey panel's close and footer in view | the panel is v5's, unchanged; QL6-J2 drives it |
| QL5-9 | the open letter's columns stacking below 1320 | QL6-3 (stacked below 1100) and QL6-8 (one-line rows) |
| QL5-S | the three Start-from states | the day-one desk is v5's DayOne, smoke-tested in queryLettersPageSmoke |
| QL5-J1 | the In use pill's popover | gone: the desk header's "Use for new queries" (qlv6Desk.test.tsx) |
| QL5-J2 | New letter, leave strip, Undo | QL6-J2, with the "What does it include?" list |
| QL5-J3 | Pick them from the band | the band is gone; the list's "Pick their letters" opens the same panel |
| QL5-J4 | retire and bring back | QL6-J5, the retired fold opens on retire |
| QL5-J5 | the pencils on the open letter | QL6-J3 (what it includes) and QL6-J4 (rename inline) |
| QL5-J6 | attach the letter you sent | QL6-J6, from the table |
| QL5-J7 | 1280 stacked | QL6-3 at 1288x660 |

`QL5_BREAK`'s red proofs are replaced by `QL6_BREAK` (header, overflow, fit, navy, bar, narrow).
