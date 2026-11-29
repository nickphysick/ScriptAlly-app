# To-do start v2 — report

Branch `todo-start-v2` (tip after this report: see `git log`), cut from `317af9fe2`, which is what dev served at Step 0 (`index-ChNzKViT.js`, `release:"317af9fe2"`, the `…-dcu1-dbw11` line). Ref: `design-refs/todo-start-v2/` (ten files, sha256 verified against the brief, enrolled in `.refhashes.json`). Desktop only. **Deployed to dev: `index-DfJHD3RB.js`.** Not merged to main; nothing to prod.

## False premises (before anything else)

1. **"Four piles" and the rail's four groups.** The code has five category groups: Agents are waiting, Nudges, **Gone quiet**, Housekeeping, Your tasks. Arrival v1 shows at most four piles; past four, the fourth is "Everything else". The harness has all five, so it shows wait · nudge · quiet · Everything else. The brief's rail has no word for Gone quiet and its pile palette has no colour for Gone quiet or Everything else. **What I did:** the rail shows a fifth group, "Quiet". Gone quiet's pile is `#eeebe6` / `#d3cdc4`; Everything else uses Your tasks' white. All three are listed under "went in as proposed".
2. **"Housekeeping only: Nothing urgent today."** This headline can never show. With only housekeeping on the list, arrival v1's desk is "You're all caught up.", not Where to start. The line is written (`hawkHead`, unit-locked) but nothing renders it.
3. **"'or choose a group on the left' … stay[s]".** It did not exist. Arrival v1 says "or choose any task from the list". I changed it to the ref's words, because with the rail the groups are on the left.
4. **"At 1280×800 the nudge desk may not fit."** It already fits. Nudge desk v2's compact layout holds every state at 1280×800 with no inner scroll. The questions column already scrolls inside the desk, with the footer outside it. Only the 380px narrowing was new, and it is built (Phase 5).
5. **"Headline and sub-line present for at least two real cases"** cannot be met on the harness. The To-do list is the same under every book (switching the active book changed nothing across all seven), and every book leads with agents waiting. Details are in Phase 2.
6. **Step 0 — "if nudge desk v2 is not in it, merge it".** Its code and arrival v1's were in the served line; only each branch's final report commit was missing. I merged both report commits (no code).
7. **Dev moved during the session.** Before the deploy, dev served `release:"cf145d510"` (`…-dwy1-dbw12`, Desktop Birds-eye v1.2), not my base. I merged onto that line and deployed it (see Dev deploy).

## Step 0 — what existed (recon)

- **Overview:** `WsRunThrough.tsx`, with its words in `lib/todoArrival.ts`.
  - **The hawk's line** (`hawkLine`): the first pile decides.
    - Agents waiting, all for pages: "{N} agents are waiting on you for pages, so they come first. {First} asked {ago}."
    - Agents waiting, otherwise: the same without "for pages", and "{First} asked…" only for a send or R&R.
    - Nudges: "{N} nudges are due. {First} has waited longest."
    - Gone quiet: "{N} queries have gone quiet. Each one needs a decision from you: a nudge, or closing it."
    - Your tasks: "{N} of your own tasks are on the list, so start there."
    - Housekeeping: "Only housekeeping is left…" (unreachable).
    - Everything else: the greeting only (unreachable).
  - **The piles** (`runPiles`): one per category group with tasks, in tray order, Housekeeping last, at most four.
  - **The waiting line** (`linePoints`): one disc per needs-you task at its row's day count; ticks every 30 days; labels and a bracket.
- **The fold:** « (`onCollapse`) sets `slim`, saved as `todoPrefs.trayCollapsed`. The workspace draws a 64px strip: » plus one round count per group. `.tws-ws[data-slim]` sets the grid column, with a 300ms transition.
- **The preview card:** `WsPreview.tsx`, `.tws-pvslot` › `.tws-pvz` (zoomed to fit, `inert`).
- **After Log it** ("stamp, then on"): `finish` holds the task (`held`, "✓ Logged", the card's new step) for 850ms, then the row leaves, the desk moves on, and the snackbar shows Undo (the save's own). A group or the whole list emptying gets a milestone.
- **Courier art: yes.** `public/images/dash/courier.png`, registered as `DASH_ART.courier` in `lib/dashArt.ts` (the note-in-beak drawing). Also `qc/courier-cutout.png`.

## Baseline (before any edit)

| Gate | Baseline | Final |
|---|---|---|
| tsc (`NODE_OPTIONS=--max-old-space-size=8192`; the default heap ran out of memory, exit 134) | 0 errors (a clean export of HEAD) | 0 |
| `vite build` | exit 0, no error/warning lines | the same |
| Vitest | 13,980 passed, 4 failed (all timeouts: `livePushed` 8.6s, `siteMode` ×2, `statusMarksV3Sources`), 4 skipped | 994 files, **13,991 passed, 0 failed**, 4 skipped |

## Per phase

### Phase 1 — `f9010e00d` (+ fix `de1cae23a`): the list folds to a rail

- **The existing fold mechanism was extended; there is no second one.** `fold` is `"open" | "strip" | "rail"`: one derivation, the same `.tws-ws` first grid column, and the same transition (340ms for the rail; « keeps its 300ms; none under reduced motion). The « strip is unchanged.
- **When it shows.** The rail shows while Where to start shows, and also while the tasks load with no task asked for. Folding after the load would move the overview, and arrival v1's load lock holds that layout shift at 0. A failed load opens the list, where Retry is.
- **`WsRail.tsx`:**
  - » ("Open the list") opens the first task in the list.
  - "Start" is the current item (`aria-current="page"`).
  - Each group: its first row's glyph disc, a count badge (navy; grey for Tidy) and one word.
  - Every button is a 32px+ target, reachable by Tab, with an aria-label of the full group name and count.
- **Every door** (pile, disc, rail group, Start, ») goes through `openFromStart`:
  - the task opens as arrival v1 opened it;
  - its group opens if folded (Housekeeping starts folded, so its row would not otherwise be drawn);
  - the « strip unfolds for the visit (the saved choice is kept);
  - the row is brought into view again after the unfold.
- **Lighting.** A hovered pile or disc lights its rail group. Arrival v1 lit tray rows, and no rows show now.
- **The fix (`de1cae23a`).** A save's local snapshot drops the task a moment before the desk holds it. With the fold keyed on the found task (`sel`), the list folded to the rail for one render and came back remounted at its top (seen in a Phase 3 screenshot). The fold is now keyed on a task being chosen (`selKey`).

| Lock | Red (mutation) | Green |
|---|---|---|
| S1 the rail on arrival, 1280/1512/1920: 96px, every group's disc, word and count, counts = the piles' total, 32px targets, Tab, labels | M1 the fold never the rail: failed ×3 ("the rail is drawn") | ✓ ×3 |
| S2 all 12 doors unfold with their own task open and in view (and still in view 2s later); Esc and the way-back row fold back | M1: failed "Esc folds the list back to the rail"; M2 a door opens nothing: failed "the rail is gone" | ✓ |
| S7 part: the list never folds on Log it; the logged row stays in view | the committed `sel`-keyed fold: failed "row still in the list's view" | ✓ |

### Phase 2 — `7152021aa`: the summary's look

- **The card.** The nudge timeline's banded card (`.twn-tl` / `.twn-band`), re-sized: 16px corners, a 50px cream band, "Where to start" in `--sp-h-card`, the date in italic. The load outline takes the same card.
- **The headline.** `hawkHead` replaces `hawkLine` and `numberWord` (both deleted). The headline is in `--sp-h-section` and steps down to `--sp-h-card` if it would wrap. It measured one line at all three sizes, never cut. The sub-line is serif.
- **The piles.** Fills and edges as the brief gives them (no token held these values), a 52px number, a 19px title, and a round arrow that turns navy on hover.
- **The waiting line.** A 6px gradient track with no tick marks. Day counts over 56 are in `--sp-rust` (`#7a3f31`, the token; the ref's `#a4502f` is not a token), semibold.

| Lock | Red | Green |
|---|---|---|
| S3–S6 at 1280/1512/1920: card (radius, white, inset edge, inside the desk column), band (full width, ≥50px, `rgb(239,233,221)`, Special Elite), the overview fits; headline (Special Elite, one line, not cut) and serif sub-line; each pile's computed fill; every pile text ≥ 4.5:1 (lowest 6.47, the sub-lines on the blush pile); exactly one filled button (Start); a 6px gradient track, no ticks, rust past 56d | M3 the Phase 2 block removed: failed ×3 at the card's corners; M4 an empty sub-line and a navy pile: failed the sub-line, the fill, four contrasts and the one-filled-button check ×3 | ✓ ×3 |

**Two real cases: not met as written.** The harness leads with agents waiting under every book. The other cases are locked on the rendered workspace markup (`todoArrivalRun.test.tsx`: own-tasks-first and nudge-first, with the store mocked), not in a browser. Owner: **Nick**. A harness fixture that leads with another group needs data writes keyed off derived task ids; say if it is wanted.

### Phase 3 — `801cab75a`: the corner card when a nudge is logged

- **Scope.** The nudge desk only (`flow.nudgeDesk`). On Log it the save is the same, and the held stamp, "Logged" and the new bubble are unchanged.
- **`WsCorner.tsx`.** 370px wide, 18px corners, a deep shadow, rising over 400ms. It shows the Courier, "Nudge logged", "{First}'s next reminder is {28 Dec}." (the save's own date), "Next: {First}" or "Where to start", and "Undo".
- **The 7-second clock** is a timer, not the animation. Hover or focus pauses it and keeps the time left. Under reduced motion there is no rise and no drain, and the card still leaves at 7s.
- **Esc** dismisses the card and stays on the task. **Undo** is the save's own: the card goes and the nudge comes back, open.
- **What it replaces.** For a nudge, it replaces the snackbar and the milestone.

| Lock | Red | Green |
|---|---|---|
| S7 card after Log it (words, Courier, `role=status`, `aria-live=polite`, 370px, inside the desk, above the footer); hovered 8.5s it stays and the desk stays; **Undo leaves the query, its activities and its flags byte-for-byte as before** (`todoStartHistory.mjs`) | M5 no card: failed (card, history); M6 hover doesn't pause: failed the hold; M7 Undo does nothing: failed the history | ✓ |
| S8 an own task's Mark done: no card; its snackbar Undo brings it back | M8 a card on Mark done: failed | ✓ |
| S9 the last nudge, reduced motion: link "Where to start", still there at 5s, Where to start and the rail at 8s; history restored (`restore`) | M5: failed | ✓ |

### Phase 4 — `2c36ad6c8`: the preview card at a slight angle

- **The tilt.** `.tws-pvslot .tws-pvz` is turned 1.6° about its centre, with two soft drop shadows, on a paper wash (cream to white at 70%). It straightens on hover and on focus within it (400ms). Under reduced motion it keeps the angle and straightens with no move.
- **Scope.** Nothing inside the card changed. The slide-in query card is a different element and is untouched.

| Lock | Red | Green |
|---|---|---|
| S10 at 1280/1512/1920, the first task of every group with a preview (wait, nudge, quiet, house; own tasks have none): 1.6° at rest, 0° hovered, 0° focused, the turned card inside the column's padding box, no column or page scrollbar, the wash | M10 the Phase 4 block removed: failed the angle and the wash ×4 groups ×3 sizes | ✓ ×3 |

- **Retired:** nudge desk v2's "1920 is pixel-identical to before compact". Its baseline predates compact, and the turned card and the wash change those pixels by design. Its fit, label and calendar checks still run.

### Phase 5 — `b5ae1db21`: fit, measure, deploy

**Built and flagged (not yet ruled by Nick):** below 1400 wide the preview column may narrow to 380px (v57's floor was 390).

**Measured fit** (S11, a nudge open and a nudge ready to log):

| | Where to start (scroll / client) | Nudge desk questions column | Footer bottom vs window | Preview column |
|---|---|---|---|---|
| 1280×800 | 574 / 574 | 451 / 451 (no scroll) | 766 vs 800 | 380 |
| 1512×982 | 756 / 756 | 633 / 633 | 948 vs 982 | 394 |
| 1920×1080 | 854 / 854 | 731 / 731 | 1046 vs 1080 | 492 |

No page scroll across at any size. The nudge desk measure's own states (open, sent, today, calendar, another day, unconfirm) fit at 1280, 1366, 1512 and 1920.

**Runs:**
- Final: todoStart S1–S12 with the arrival and nudge desk measures — **28 passed, 1 skipped** (the retired pixel check).
- On the merged dev tree: todoStart **18 passed**.
- To-do units: 72 files, 930 passed.

**Side-by-sides:** `side-by-side/01…04` (reference against the built page at 1512).

## Every hawk-line case, final

"{G}" is Morning, Afternoon or Evening, followed by ", {name}" or nothing.

| Lead | Headline | Sub-line |
|---|---|---|
| Agents waiting, all for pages | Three agents are waiting for pages. / One agent is waiting for pages. | {G}, {name}. {First} asked {n days ago \| yesterday \| today}, so start with {First}. |
| Agents waiting, not all for pages (the harness) | 16 agents are waiting on you. / One agent is waiting on you. | {G}, {name}. {First} asked {…}, so start with {First}. — or "Start with {First}." when the first is not a request for pages |
| Nudges | Three replies are overdue. / One reply is overdue. | {G}, {name}. {First}'s is the oldest, so start with {First}. ("…so start with" only if Start opens that one) |
| Gone quiet (not in the brief) | Three queries have gone quiet. / One query has gone quiet. | {G}, {name}. Each one needs a decision from you: a nudge, or closing it. |
| Your tasks | Three of your own tasks to do. | {G}, {name}. Nothing from agents needs you today. |
| Housekeeping (unreachable, see false premise 2) | Nothing urgent today. | {G}, {name}. Three records to tidy when you have time. ("records", not "gaps": a row can hold several gaps) |
| Everything else (unreachable: never first) | Three tasks on your list. | {G}, {name}. |

Headline numbers are words to ten, numerals above. The harness reads "16 agents are waiting on you." / "Afternoon, harness. Marcus asked 163 days ago, so start with Marcus."

## Went in as proposed (not individually ruled)

- Every headline and sub-line above.
- The rail's words: Start, Waiting, Nudges, **Quiet** (added), Tasks, Tidy.
- The pile colours: the brief's four, plus Gone quiet `#eeebe6`/`#d3cdc4` and Everything else as Your tasks.
- The 56-day threshold for rust day counts (`OLD_DAYS`).
- The 7-second timing and the pause on hover or focus.
- The 1280 fit: the preview column narrows to 380px below 1400 wide.
- The rail replaces nothing of the existing « strip.
- "or choose a group on the left".
- Gone quiet's rail and pile, the rail lit by a hovered pile, and the rail during the load.
- The corner card replaces the snackbar and the milestone for a nudge.
- After Esc on the corner card there is no Undo (as when the snackbar goes).

## Not built, or not verified

- **A second real headline case on the rendered page.** Owner: Nick (whether a fixture is wanted).
- **Esc on the corner card** is locked at source (one escape layer) and not driven in the browser: each Esc test would leave a logged nudge to restore by script. Owner: the next To-do session.
- **The 14 older To-do measures** (v52–v58.2, todoWs) waited for a tray row on arrival, which the rail no longer draws. 18 waits in 13 files are re-pointed to "a row or the rail" and all 159 tests collect, but **none were run**. `todoV56.measure.ts` uses a different wait and is untouched. Owner: the next To-do session.
- **The rail's look under the « strip preference.** A writer who keeps the list folded sees the rail on Where to start, and a door unfolds the list for the visit. Their saved choice is not changed.

## Dev deploy

- **Branch:** `dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2-dbw1-sbl1-dcu1-dbw11-dwy1-dbw12-tsv2` @ `cb2bcb60b`. That is `cf145d510` (what dev served: `index-Cnq3rAdh.js`, Desktop Birds-eye v1.2 over Dashboard "with you") plus `todo-start-v2` @ `b5ae1db21`. The one conflict was `.refhashes.json`, resolved as the union; `check-design-refs` passes.
- **Gates on the merged tree:** tsc 0; `vite build --mode development` clean; To-do units 930 passed; todoStart e2e 18 passed.
- **Deploy:** a clean detached checkout of the pushed tip, `npm run build:dev` → `index-DfJHD3RB.js` (`release:"cb2bcb60b"`). The guard confirmed dev still served `index-Cnq3rAdh.js`; then `firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`.
- **Dev now serves `index-DfJHD3RB.js`.** The next dev deploy must build on this line.
