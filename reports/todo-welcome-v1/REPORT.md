# To-do welcome v1 — report

Branch `todo-welcome-v1`, cut from `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1` at `c0701d69c`. Dev only; never main, never prod.

Commits:
- `25812e225` Phase 1: Where to start opens as a welcome
- `e82c83252` Phase 2: the Mentor on the paper, the card only once a task is open
- `aae24775b` Phase 3: the list as a raised panel, and the slip across the gap
- Phase 4: locks, measurement, this report (see `git log`)

## Step 0

**0.1** `df -h ~`: 40 GB free. Dev served `index-7b4EQl7d.js`, the ncp1 line at `c0701d69c` (matches the brief). The worktree was `../ScriptAlly-todo-welcome`.

**0.2** Refs unzipped into `design-refs/todo-welcome-v1/`; `shasum -a 256 -c SHA256SUMS`: every file OK. Baseline on the base: build green; Vitest `src/components/todo/ws` 20 files and 170 tests green. `tsc --noEmit` ran out of heap at Node's default 2 GB in this worktree. With `NODE_OPTIONS=--max-old-space-size=8192` it exits 0. Every later tsc ran with that setting.

**0.3** Confirmed, as the brief describes:
- `ws/WsStart.tsx`: `DeskHead` with `head` and `sub`, the Start button (`startLabel(first)`) in `.tsv-act`, "Then", the groups row with `data-tsv="oldest"`, and the line under `data-tsv="line-head"` reading "How long each has waited".
- `lib/todoStart3.ts` `startSub`: the greeting, then "{First} asked … so this is the one to start with." for a send or R&R; else `hawkHead`'s sub-line where the first task is the list's own first; else the greeting alone.
- The paper column and its card while nothing is open: `TodoWorkspace.tsx`, the `desk` IIFE, `const start = !sel` (line ~1257 before). `side` = `.tws-wp[data-tws="side"]` holding `previewFor()` (a `ScaledCard` with `PreviewQueryCard` or `PreviewAgentCard`), or null for your own task. The card on Start and the card on a desk were the same element (`data-tsv-frame` keeps it), told apart by `[data-tsv-open="0"]`.
- `ws/WsRail.tsx` draws the folded list (`.twr-rail`, `.twr-b`); its rules are in `todoStart.css`.
- `todoJourneys.css:66`: `box-shadow: inset -14px 0 18px -16px rgba(42,58,82,.26)` on the tray. Lines 70–73: the open row "joins the desk".

**False premises (carried on):**
- **The tray's ground is not `--tw-tray` at 768px and up.** `todoJourneys.css:66` sets it to `--tj-paper` (#f4f0e8, measured `rgb(244, 240, 232)`). Ruling 7 says "stays its current colour", so it stays #f4f0e8.
- **The tray and the workspace were not separate boxes; the gap was 0.** Both sat in one `.tws-ws` box (white, radius 22, `0 0 0 1px #e2d9cc, 0 24px 48px -36px rgba(28,19,15,.5)`, overflow hidden). "If dev's gap differs, keep dev's" cannot hold with ruling 7, which lifts the list off the desk. I took the mock's 14px.

**0.4** Measured (`tests/e2e/todoWelcomeRecon.measure.ts`, `recon.json`):

| | list | paper column | tray / workspace | shadows between |
|---|---|---|---|---|
| 1512, none open | rail 96px | 406×726 at the right | one box, gap 0 | tray inset −14px; white column's 14px 0 26px −16px onto the paper |
| 1512, task open | column 394px | 406×726 | one box, gap 0 | same; the open row runs to the tray's edge (382px wide) |
| 1440, none open | rail 96px | 390×644 | one box, gap 0 | same |
| 1440, task open | rail (deskRail); » opens the list over the desk | 390×704 | one box, gap 0 | same; the list over the desk throws 14px 0 34px −12px |

**0.5** The ring's "need you" is `needYou(bd)` = waiting + nudges + gone quiet (`lib/todoHeader54.ts:44`). `bd = breakdownOf(catSections)` (`TodoWorkspace.tsx`). **Where to start can show while it is 0.** `deskMode` is "run" whenever any task is not housekeeping, so your own tasks alone show Where to start. Then the greeting stands alone (locked in `todoArrivalRun.test.tsx`).

**0.6** Readers of what changed: the five the brief named, plus `todoStart3.measure.ts` (V2 headline, V3, V4's rust read off the headline's em, V5 card), `todoStart31.measure.ts` (W2 line 140 `data-twa="sub"`, W4 `PARTS`), `todoStart32.measure.ts` X2 (line 97 `oldest`), `todoArrivalRun.test.tsx` (own-task and nudge smoke, `startSub`, `groupOldest`, `hawkHead`, the outline order), and `WsLoading.tsx` `RunOutline` (drawn in Where to start's shape). `todoHouse.measure.ts` H8 reads `data-tsv-open="0"`, which still holds.

## What was built

- **Phase 1** (WsStart, lib/todoStart3, lib/todoArrival): the greeting as the headline; "{n} things need you today." from `needYou(bd)` (singular "1 thing needs you today.", none at 0); "First up" with the task's own glyph at 38px, its title and agency, the reason and Start; "Then" unchanged; groups with titles only; the line's new heading. `startSub` is split in lib into `startWords` {greeting, reason}, and `hawkHead` returns a `reason`, so nothing cuts a string in the component. `groupOldest` is deleted (WsStart was its only reader). TodoWorkspace stops building a desk headline for Where to start. The desks' own `…Head` exports stay; only TodoWorkspace's imports of them went.
- **Phase 2**: the paper column holds only the Mentor while nothing is open. The card is mounted only while a task is open. `ws/wsWelcomeSwap.ts` plays the swap both ways; under reduced motion they simply swap.
- **Phase 3**: two raised panels with 14px of page between them, the lifts exactly as briefed, no inset on the tray, the current tile lifted. `ws/WsSlip.tsx` carries the open row across the gap.

## The Mentor's rendered size

| | paper column | Mentor drawn | file | scale |
|---|---|---|---|---|
| 1512×982 | 406×726 | 252×425 | 260×438 | 0.97 |
| 1440×900 | 390×644 | 241×407 | 260×438 | 0.93 |

At both widths the column's width caps him, not its height (72% of 726 would be 523px). He is drawn just under the file's size, so **no larger export is needed at these widths**. At 1920 the column is wider (up to 568px) and he would scale past 438px, so a larger export would help there.

## Locks moved, old words to new

| Lock | Was | Now |
|---|---|---|
| `todoArrivalRun.test.tsx` smoke | desk door line; "Morning, Nick. Jonathan asked … start with."; "Oldest: Jonathan"; "How long each has waited" | greeting `<h2>`; "3 things need you today."; reason with no greeting; no "Oldest" / "None of it is urgent"; "Here’s when each item landed on your list" |
| own task first | "One of your own tasks." + greeting sub-line | the greeting alone (ring 0, no count line); reason "Nothing from agents needs you today." |
| nudge first | "William’s reply is overdue." | "1 thing needs you today."; reason "William’s is the oldest, so start with William." |
| `startSub` | one string | `startWords` {greeting, reason}; `needLine` |
| `groupOldest` | its cases | deleted; the byWaited order lock stays |
| `hawkHead` | {head, sub} | {head, sub, reason} |
| outline order | `tjd-ctx`, `tsv-act`, `twl-card` | `tsv-hi`, `tsv-first`, `tsv-fu`; no card |
| new | — | the paper column holds the Mentor once, decorative, no card |
| `todoStart32.test.tsx` | heading "How long each has waited" | "Here’s when each item landed on your list" |
| `todoStart3.measure.ts` V2 | headline = the desk's word for word, at 30px | the greeting for every kind; the Mentor and no card on Start; the desk keeps its own headline; reason for send/R&R |
| V3 | "Oldest: …" / "None of it is urgent" | no line under the title |
| V4 | heading; rust read off the headline's em | new heading; rust from `--sp-rust` |
| V5 | the card's element kept in place | the card arrives as the Mentor steps back, and the reverse; never both mounted; the card comes to rest; the left column's still, the bar and the typing dots as before; reduced motion: no still |
| `todoStart31.measure.ts` W2 | `data-twa="sub"`; groups' "Oldest" read against desks | `data-tsv="reason"`; no group shows an oldest |
| W4 `PARTS` | `hawk`, `.tsv-act` button | `hello` (`.tsv-hi`), First up's Start |
| `todoStart32.measure.ts` X2 | the group's Oldest text and figure | what the cell opens; titles only |

New: `tests/e2e/todoWelcome.measure.ts` T1–T8 at 1512×982 and 1440×900.

## Gates

Every heavy run went through `npm run e2e:emu` (the emulator guard and the test slot), with `SA_E2E_DIR=reports/todo-welcome-v1` so nothing wrote into older report folders. Readings: `locks.json`; shots: `shots/` (`before-*` from Step 0, `after-*` and the rest from the last runs).

- **tsc** (`NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`): 0 errors.
- **build** (`npx vite build`): green; the chunk-size note the only match for error/warning.
- **Vitest** `src/components/todo/ws`: 172 tests green (170 at baseline, plus the Mentor and `needLine` cases).
- **e2e**, the touched specs (`todoWelcome`, `todoStart3`, `todoStart31`, `todoStart32`): all green on the branch. W2 and W3 first failed here; I had called them base reds, which is no reason to leave them red. Both were stale locks (their own expectations, not this build), now fixed:
  - **W2** ("every count on Where to start is its own desk's") checks each day count Where to start shows against the timeline on that task's own desk. For your own tasks it read `[data-tj="slip-meta"]` ("Was due …"), which only `WsOwnTask` draws; since To-do desks v1 your own tasks open on `WsOwnDesk`, so it read "" for all 8 own tasks. It now reads the own desk's "You wanted it by" point (`data-twn-lab="due"`), the date the count runs from (`deskCount`: days past its date). Green: 45 counts checked against their desks across six kinds, nothing wrong.
  - **W3** ("logging a send takes its task off the list") logs a partial and a full send and checks the task leaves the list and the query's status. It pressed `[data-tj="reply-ok"]` ("That’s right" on the reply step). Since To-do desks v1.1 (ruling 1) a saved reply time arrives answered and folded, so the button is not drawn. It now presses it only when the reply step is not already answered, and asserts the step is answered before Log it. Green: both sends logged, the list down 13 → 12 each time, the status right, the query put back.

### At 1280: what steps aside (Nick's ruling, 5 Dec)

Nick ruled: don't accept the cut, don't loosen the check. `fitStart` (ws/wsStartFit.ts, `START_DROPS`) now steps aside in one order: "Then", then the line, then First up's reason line, then the groups row, each keeping the ones before it (todoStart3.css). The greeting, the count line and First up's glyph, title and Start always show. Nothing is cut and nothing scrolls at any height down to 1280×560.

V7 holds "nothing cut, nothing scrolls" at every height again, checks that the always-shown parts show, and names what has stepped aside at each height (measured on the harness):

| height at 1280 | stepped aside | room left |
|---|---|---|
| 1000 | nothing | 57px |
| 900, 820, 800 | Then | 108, 28, 8px |
| 780, 740, 700, 660 | Then, the line | 144, 104, 64, 24px |
| 620 | Then, the line, the reason | 24px |
| 580, 560 | Then, the line, the reason, the groups | 100, 80px |

At 1512×982 and 1920×1080 nothing steps aside. A unit lock (todoArrivalRun.test.tsx) holds the order and that each step's CSS hides its own part and keeps every one before. The load outline has no reason line, so once the loaded page would set the reason aside, the outline's First up row takes the reason-less row's height (76px).

The 10px taken back under a 720px column (so the line still shows at 1280×800; W4 green unchanged) stays.

## Chosen here (the brief did not decide)

- **The gap is 14px**, not dev's 0 (see the false premises above).
- **The tray's colour is `--tj-paper`**, what it is today.
- **The Mentor stands on Where to start even when your own task is first.** Your own task had no card column before; the welcome is not that task's desk.
- **The stage colour is `--tws58-band`** (`stageVars`, what the desk's hawk bubble wears). For a task with no stage (your own, housekeeping) the First up row falls back to the hairline paper #e6dfd3.
- **The First up glyph's icon is 21px** inside the 38px disc (the disc is the list's own).
- **The count line is 8px under the greeting.** The mock gives no gap; it draws about that.
- **Five group cells take 8px at the sides** (dev had 10px; `.tsv-grp:has(> :nth-child(5))`). Top and bottom are 14px, and four cells are 14px all round. The 14px gap narrows the column by 14px, so at 1280 "Housekeeping" ran 1px past its cell at 10px (V3).
- **At 1280 (the column under 720px) the welcome is 10px tighter**, so the line still shows at 1280×800.
- **The groups row stays 22px under "Then"** (dev's value, which W4 locks as the line's own gap), not the mock's 20px.
- **The load outline** (`RunOutline`) takes the welcome's shape: greeting bars, a First up row, no card, bare paper.
- **The card starts at opacity .3**, as the mock's `cardin`.
- **The Mentor's image is placed absolutely** at the foot of his art box, so he scales with the column. Flowed in the box's grid, his 96% height resolved to auto: he stayed about 421px tall in a 304px column (1280×560; V7 caught it).
- **The slip is drawn as a separate strip** (`WsSlip`) on the workspace grid. The rows scroll inside the list, and a scroller clips both axes, so the row alone cannot cross the gap. Only the part of the row that is in view gets a strip.

## Mock values I changed

None of the mocked-not-ruled items: the First up row, the greeting's type, the Mentor's size and wash, and the card's arrival are as mocked, scaled to the column.

## Left

- Two reds outside this round showed up in a wider Vitest run (`src/components/todo/ws src/lib`) than the baseline's. `src/lib/domain.test.ts` timed out at 5s under load. `src/lib/todoNudgeClosePhase6.test.ts` ("Analytics reads the derived tasks…") is a source read of QueryAnalytics.tsx, ToDoPage.tsx, PhoneTaskScreen.tsx and db.tsx, none of which this branch changes (`git diff --name-only c0701d69c`). So it is red on the base line too.
- At 1920 the Mentor would draw larger than the file (see the size table).
