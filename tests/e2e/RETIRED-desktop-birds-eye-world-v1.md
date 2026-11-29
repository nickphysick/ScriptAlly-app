# Retired by Desktop Birds-eye world v1

Desktop Birds-eye world v1 (branch `desktop-birds-eye-world-v1`; report reports/desktop-birds-eye-world-v1/REPORT.md)
replaces the v150 Birds-eye timeline (`QcBirds150`, every `data-qc150` Birds-eye hook) on the desktop Query Centre with
`DeskBirds`: the phone's Birds-eye world, sized for a desktop. The desktop no longer mounts the v150 timeline, so every
lock that read it measured a view nobody sees, and went red on the first full run. They are retired here, not re-pointed:
the new view has its own locks, and the rules the old ones guarded are now shared code with unit locks.

What covers the ground now:

| Claim | Where |
|---|---|
| The rendered world: rows, bars, groups, ruler, today line, cursor date, levels, peek, filter, search, replay, arrival, 200% zoom | tests/e2e/deskBirdsWorld.measure.ts, DBW-0 … DBW-13 |
| The phone and the desktop draw the same rows from one engine | src/lib/deskBirds.test.ts (`bwRowsOf` equals the shared `bwRowsFromQc`; the view imports the phone's rules, forks none) |
| A bar's fill is its status's band, from the one table | src/lib/stageColours.test.ts (Plumage colours v1 · Phase 2, re-pointed to DeskBirds' inline `bandOf`) |
| The phone's world itself | tests/e2e/phoneBirdsWorld.measure.ts and the phone Birds-eye suites (unchanged) |

## Deleted whole (every lock read the v150 surfaces)

| File | What it measured |
|---|---|
| qc150.measure.ts | QC150 L1–L12: the v150 header card, its four stat cards, the title and switch (all already gone with v151), and the timeline: one scale, no overlap, smooth drag, past bars, date-row pinning, Birds-eye Group / Sort, a bar opening its query |
| qc1501.measure.ts | QC1501 L1–L7: At a glance, the navy bar, its order and type, the timeline's hover actions, full screen |
| qc150Shots.measure.ts, qc1501Shots.measure.ts | Those rounds' screens |

## Trimmed (the Birds-eye part only; the List's locks run as they are)

| File | Retired | Kept |
|---|---|---|
| qc151.measure.ts | L14 Birds-eye alignment, L15 Birds-eye dress, and their mutations | L1, L2, L4, L6, L10, L12, L16 |
| qc1512.measure.ts | L9 Birds-eye's date header, L10 Birds-eye's bars, L7's Birds-eye half (the hover button matching the list's) and L7's Birds-eye mutation; L7's floor 7 → 5 | L1–L8, L11 (L7 now has no mutation) |
| qc172.measure.ts | L2 Birds-eye opens on All, L3 the overdue chip at 3M; L4's Birds-eye half (Action needed = Needs action + no reply date; Birds-eye's four; Closed last in Birds-eye), floor 7 → 4; L5's "Not dated = Birds-eye's no-reply-date", floor 8 → 6 | L1, L4–L21 on the List and the panel |
| qc172Shots.measure.ts | 04-birds-all, 05-birds-3m, 05b-birds-3m-today, 06-birds-3m-scrolled | The list and panel screens |
| qc153.measure.ts | `v153 birds-eye · <width>` (S6, and S5's Birds-eye half) | The list tests and the ref's screens |
| qc1521.measure.ts | L1's Birds-eye half (Queried bars #f2ebe0 / #f7f2ea; the sweep on Birds-eye), floor 12 → 8 | L1's caps and headers; L2–L10 |
| pc3.measure.ts | PC3-1 and PC3-3's Birds-eye bars (flat in their band; R&R flat; offers duck egg); PC3-3's floor 30 → 18 | Every grid, slide-in and Responses check; the Birds-eye frame screenshot (the card wrapper is unchanged) |
| phoneAppV5.measure.ts | PA5-9's view half (the phone's rows against the v150 desktop rows) and its `recompute` mutation; the group's floor 3 → 1 | The world opening from the card; PA5-8's "844 × 390 is the desktop" |
| qc1511Shots.measure.ts | 12-birdseye-hover | Everything else |
| qc1512Shots.measure.ts | 10-birdseye-buttons-shown, 11-birdseye-hover (now one plain 10-birdseye screen) | Everything else |

## Left as they are (still true of the new view)

- closedOutcome (a comment), cspWalk (the `?view=calendar` route still opens Birds-eye).
- nb1Lib `openQc` and qc1511's wait (the `[data-qc151='birds-card']` wrapper still holds the sheet).
- qc1492 (`[data-qc150='cards']` is the grid, not Birds-eye).
- qc156 (Birds-eye screens), qc1561 ("Birds-eye draws no chip", still true).

## A follow-up worth having

The retired cross-checks between the List's groups and Birds-eye's (old qc172 L4/L5) have no successor. They compared
the List with lib/qc150's groups, not the phone's `bwGroups`, so a successor needs its own rule: which List group each
Birds-eye group should equal. That is a design question, not a port.

## The run after the trim (29 Nov, emulator, `--project measure`)

- qc172.measure.ts: 20 passed, the trimmed L4 and L5 among them.
- phoneAppV5.measure.ts, the trimmed "world opens from the card" group on measure + pixel: 2 passed, 1 skipped by its own gate.
- qc151, qc1512, qc1521 and pc3 are red on this dev line in the List halves the trim left alone. Tests nobody edited fail
  the same way: population 0, or `[data-qc154="card"]` never showing under `.qc151.qc153`. The trim changes no src, so
  these reds came before it: the v151–v152.1 List locks no longer match the List this line renders. That is a re-point
  of its own, not part of this retirement. The run was stopped at 58 of 90 to free the test slot; qc153, qc1511Shots,
  qc1512Shots and qc172Shots were not reached.
