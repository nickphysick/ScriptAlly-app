# Locks retired or re-pointed by Versions v15 (9 Dec)

Versions v15 (design-refs/versions-v15) changes what sticks, replaces "Samples sent" with "What agents have seen" and
replaces Batch tracking's month grid with a timeline. New checks: `tests/e2e/versionsV15.measure.ts` (VV15-a–d).

| Lock | Was | Now |
| --- | --- | --- |
| VV14-3 | scrolled 800px: the list card AND the sticky sand header in view | RETIRED — the sand header no longer sticks; VV15-a says the list is in view under the slim header and the sand header has gone |
| VV11-10, 10a, 10b | the month columns, a block's month, quiet months merged | RETIRED — no columns now; the 6-day batch rule is unchanged (lib/versionsV11 unit tests; VV14-4's counts) |
| VV8-11 (samples) | sample rows' count read as the row's text; opening rows + "No sample recorded" = sent | RE-POINTED — the count is the row's `data-n`; there is no "No sample recorded" row, so the opening rows = sent less the queries with none |
| VV14-4 (batches) | the month grid's blocks | unchanged probe: the timeline's stacks carry the same `data-vv11="block"` and data |
| unit: lib/versionsV8 `samplesSent` | "Samples sent" rows | RETIRED with the function; its live cases moved to lib/versionsV15.test.ts (`seenOf`) |
| unit: lib/versionsV11 `monthColumns`, lib/versionsV14 `batchColumns`, `seeResultsLine` | the month grid's columns and link | RETIRED with the functions ("See all results for {name}" is the timeline's) |
| smoke: versionsPageSmoke | sections `changes, samples, replies, queries` | `changes, seen, replies, queries`; asserts the timeline, its key and the hidden slim header |
| unit: firstSave C4 | "Save a new version of your manuscript here." under the heading | the blush line is gone: one heading line |
| VV12-10 | How it works swapped the landing page in, and the pill / Escape / Back returned | RETIRED — with a version saved it is a slide-in panel → VV15-e |
| VV12-11 | `?how=1` opened the landing page on load with versions | RETIRED — `?how=1` applies to the Free lock card only now (VV12-14 stands) |
