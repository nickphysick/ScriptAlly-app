# Tasks overview v1 — report

- **Branch:** `tasks-overview-v1`, pushed.
- **Commits:**
  - Part A: 65a08748a
  - Part B: 46dcb07e1
  - Part C: eb6c9339f
  - Part D: 1d6f4545f
  - Part D fix: 371d03c1b
  - This report: next on the branch.
- **Base:** the branch dev served when the work started, `dev/line2-pk70-syn1-cv782-mh1` at 747c6da6b (bundle `index-Bfz6Y9fS.js`).
- **Integration branch:** `dev/line2-pk70-syn1-cv782-mh1-tov1` at 371d03c1b, pushed. It is a fast-forward, so there was no merge and nothing conflicted.
- **Nothing is on `main` or on prod.**

## ⚠️ Not deployed to dev — the dev bundle moved while the work ran

The deploy command checks that dev still serves the bundle this work was based on. Dev served `index-Bfz6Y9fS.js` when I fetched before integrating. At deploy time it served **`index-CA45hCeR.js`**.

No pushed `dev/*` branch accounts for that bundle. The newest dev ref on origin is still 747c6da6b. Another stream, `manuscript-v30` (8e81f002d), was pushed seconds before the check. It is the likely source, but that is unconfirmed.

CLAUDE.md treats a bundle-hash mismatch as a stop, so I did not deploy. The fix is to merge `tasks-overview-v1` into whatever branch built `index-CA45hCeR.js`, re-run the gates and the 25 locks there, and deploy that. That needs the branch's name, from Nick or that session.

The deploy checkout is ready: a clean `npm run build:dev` of 371d03c1b, bundle `index-xG3PBs8K.js`, with tsc 0 and the same Vitest result as the baseline. It is not deployed.

## False premises (first, as asked)

1. **"Use the app's built date slider."** There is none. The built day picker is `DatePick` (ws/WsControls), used by AddTask and the own-task desk. Part D uses it, from today onwards, in an AnchoredPanel under the date button.
2. **A character limit on tasks and notes.** The app has none in the UI. The rules cap `text` nowhere below 16384 (the notes fields), and `addUserTask` only refuses an empty string. Part D uses the reference's 80 (`TEXT_MAX`) and shows "{n} left" from 20 short. That is a new limit, so it is listed under decisions.
3. **"Group: {current}" and "Sort: {current}".** The list has five groupings (`WS_GROUPINGS`: Category, Urgency, When, Agent, None) but one sort: longest-waited first, on the desk's own day count. As the brief allows, Sort is left out.
4. **"{k} done today" from local midnight.** The app's one "done today" count (`clearedToday`, lib/todoCleared, which the Done tab also reads) counts from **London's** midnight, not local. I used it rather than invent a second count. For a writer outside the UK the two differ by their offset.
5. **The fixture with piles of 3/7/1/3/30.** No seed makes it. The harness has 16 / 10 / 23 / 8 / 52 (109 with set-up), and A3 compares the Overview's rows with the list's own order on the harness instead.
6. **Pile order.** The Overview and the breakdown bar use the rail's order (waiting, nudges, gone quiet, Your tasks, Housekeeping), as asked. The tray's own order under Group: Category is `WS_GROUPS`, which puts Housekeeping before Your tasks. I left the tray alone.
7. **"for {manuscript}" in the header.** It shows only when the account has one manuscript (`statBook`, as the navy header always did). The harness has several, so the harness shots show no book.
8. **The heading size.** The mock's `.ph2 h2` is 34px; the prompt says 30px, and the prompt wins (B1 locks 30px). The mock's other values I ported as they are.

## §0 recon

1. **The base.** These survived on 747c6da6b:
   - Where to start v3.2: WsStart, StartFirst/StartLine, RunLight, `fitStart`, RunOutline.
   - To-do desks v1: WsJourneyDesks, the desk footer and the query card.
   - Nudge or close v1: the nudge desk's close branch and `policyCloses`.
   - Housekeeping v1: WsHouseDesks and Quick fill.

   Part B removed only the Where to start parts. The desks are untouched.
2. **Routes and tabs.** The Tasks tabs come from `lib/todoRoutes.ts` (`TODO_ROUTES`), drawn by FolderTab through WorkspaceShell. The side menu's Tasks item and its hover menu come from `lib/workspaceNav.ts` (`def`, `navLabel`/`tabLabel`) and shellV2Nav. `headerSheetRoutes.ts` already covers `/todo/overview` by its `/todo` prefix, so it needed no entry.

   Before this work, `/todo` rendered TodoWorkspace: the navy WsHeader56, then Where to start or a desk.

   Links to `/todo`:
   - the search palette (with a task, through `TODO_OPEN_TASK_KEY`);
   - shellV2Nav and railNav;
   - topNav's Quick actions;
   - the Corkboard's "Open To-do list" toast;
   - the phone Today screen;
   - `pathFor("todo")`.

   No email or tour links to it.
3. **Opening a task by link.** The built way is the one-shot `TODO_OPEN_TASK_KEY` in sessionStorage. There was no way to open a pile, so Part A added `?pile=` (lib/todoLinks `todoLinkTo`). A task id that no longer exists falls to the first task (A4).
4. **Where to start.** It was WsStart (the greeting, First up `.tsv-fu`, Then, the five pile tiles, the line), with RunLight and WsRail's Start item. "One count and order everywhere" is `wsSections` + `deskCount`: the list's order and the desk's day count, which the chips, the desk bar and the order all read. The Overview reuses StartFirst and StartLine, and `listOrder`/`RowFace` (now in ws/wsShared).
5. **The header.** TodoWorkspace passed WsHeader56 its count (`all.length` + set-up left), `statBook`, the breakdown for the ring, `openAdd` and `quickFill`. "+ Add a task" opens AddTask on the desk. "Quick fill" opens the housekeeping batch desk (`materials-batch`). The Overview's buttons do the same through `TODO_COMPOSE_KEY` / `TODO_QUICK_FILL_KEY`.
6. **The plain header.** It is `MaterialsPageHeader` (components/materials), at Submission packages' placement. Part B gave it `lineNode`, `className` and a disabled action. Its placement on the To-do page: h1 top 58px in the page frame, 30px/34.5px; the line at 98.5px, 15px; buttons 38px tall (B1).
7. **The list's controls.** The filter icon opened a menu with type and when chips, "Group by" (5 groupings), "Clear filters" and Manage your tags. There is one sort.
8. **Done.** The Done tab's rows are `doneRows` from useWsCore, and each carries `ms`, its completion time. "Done today" is `clearedToday` from London midnight (false premise 4).
9. **Own tasks and notes.** A dated own task is `addUserTask({ text, dueDate })`. A note is `addUserTask({ text })` with no date (the Corkboard's own create). There is no character limit (false premise 2) and no date slider (false premise 1). The undo of a create is `deleteUserTask`; `restoreUserTask` restores a deleted document. Nothing in Parts A–D needed a rules change: no new field, no new collection, no create carries `colour`.
10. **Workspace height.** `.tws .tws-ws` is sticky at top 72, `height: calc(var(--tws-port) - 84px)` (todoWs54.css), from the measured scrollport height. Below 1459px (`TASK_RAIL_QUERY`) `data-tj-fold` folds the page header away while a task is open (todoJourneys.css). Part B pointed that fold at the plain header.
11. **Report only.**
    - **45 / 44 / 17.** The header counts tasks plus set-up steps left (`all.length + suLeft.length`). The piles count tasks only, so 45 against 44 means one set-up step was left. Neither is wrong. The side menu's badge is a different unit: `boardFigures(assembleBoardColumns(...)).cards` (ShellSidebar), the old board's grouped cards, where a group of housekeeping fixes is one card. On the harness it reads **60 beside 109**. Both are "correct" by their own derivation, and that is the same "two numbers both called To-do" fault `lib/todoCount.ts` was written to end. Not fixed, as asked.
    - **Clipped labels at 3425×1283.** Not reproduced. In Playwright at 3425×1283, device scale 1, the side menu's labels draw whole (shots/overview-3425x1283.png). The rail is 60px wide with centred labels. The clipping on Nick's screen is more likely from browser zoom or a fallback font making "Dashboard" wider than 60px. I have not confirmed the cause.
12. **Suites this changed.**
    - **Changed:**
      - tasksLayout, tasksViewport, tabStrip, navProMarks, shellV2Nav, workspaceTasksNav, workspaceNav, calendarRetired (the third tab and the Overview default);
      - todoWorkspace, todoArrival, todoArrivalRun, todoArrivalFigure, todoLoadPage, todoNudgeDesk, todoWorkspaceSmoke, loadFailure, fd1SetUpLocks, slimBarShared, todoWs58 (Where to start, the navy header on `/todo`, the folded rail on arrival, Esc).
    - **Deleted with what they locked:** wsSlim56.test.tsx, todoWayBack.test.tsx.
    - **Untouched:** no other unit suite changed colour.
    - **Not re-pointed:** 22 older e2e measure specs still reach for Where to start, the filter icon or the old "n/m". They were not part of any gate here, and will read red if run (see decisions).

## Per part

All locks are in `tests/e2e/tasksOverview.measure.ts` and run on the emulator (`npm run e2e:emu`). Each went red on its named mutation, measured on the rendered page. The files were restored and checked with `grep -c MUTATION` = 0 each time. The final run on 371d03c1b, the integration tip: **25 passed**.

### Part A — the Overview (65a08748a)

| Lock | Sizes | Red on | Green |
|---|---|---|---|
| A1 the Tasks item lands on the Overview; tabs Overview, To-do list, Corkboard | 1512, 3425 | `def: "list"`: landed on `/todo` | ✓ |
| A2 the navy header with no drawing | 1512, 3425 | `art={true}`: 2 images | ✓ |
| A3 each pile's rows are the list's next three, piles in order | 1512, 3425 | rows reversed: order differed | ✓ |
| A4 First up / a row / Open › land on that task or pile's desk | 1512, 3425 | id and pile ignored: landed on Where to start | ✓ |

### Part B — the To-do list as a workspace (46dcb07e1)

| Lock | Sizes | Red on | Green |
|---|---|---|---|
| B1 the plain header (h1 30px at 58, line 15px at 98.5, buttons 38px Quick fill then + Add a task), no navy, no Where to start, a desk on arrival, no Start in the rail | 1512, 3425, 1280 | Start re-added to WsRail: red at **1280 only**, the one size with a rail | ✓ |
| B2 workspace ≤ 744px and ≤ its uncapped height; at 3425 uncapped > 744 and its foot in the window | 1512, 3425, 1280 | cap removed: 784 at 1512, 1085 at 3425 | ✓ |

### Part C — bar, Group, place, Done (eb6c9339f)

| Lock | Sizes | Red on | Green |
|---|---|---|---|
| C1 segment widths within 2px of their share (measured: within 0.1px); Nudges alone shows only that group and "Showing Nudges only · Show all"; Show all brings back five | 1512, 3425 | filter shows Gone quiet for Nudges: `["quiet"]` | ✓ |
| C2 "1 of 109", then "2 of 109" after Next; n is the To do tab's count | 1512, 3425 | count from zero: "0 of 109" | ✓ |

While a pile is chosen, the empty Your tasks group is not drawn. It always shows otherwise, for its "+ Add a task". C1's first dry run caught this.

### Part D — "Thought of something else?" (1d6f4545f, fix 371d03c1b)

| Lock | Red on | Green |
|---|---|---|
| D1 at 3425×1283: whole, 148px below the workspace, 40px above the window's foot, its left on the workspace's; heading in Special Elite. Not drawn at 1512×982 or 1280×800 | always drawn: drawn at 1512 (top 841) and 1280 (top 659) | ✓ |
| D2 Enter writes **one** task, `dueDate` = today, no colour (read back from the emulator); Your tasks 8 → 9; line "{text} is in Your tasks, for today."; cursor kept; Undo deletes it and puts the words back | no date: `dueDate` undefined | ✓ |
| D3 "Just a note": no date button, "Keep as a note"; the task has no `dueDate` and no `colour`; no count moves; "…is pinned to your Corkboard."; Undo takes it back and restores "Just a note" | into Your tasks: the note was dated | ✓ |
| D4 an empty press writes nothing (task count read from the emulator), counts unchanged, rust edge, "Type the task first, then add it." | empty create: no line | ✓ |

D2–D4 write to the local emulator only (127.0.0.1:8085, the harness account). They undo on the page, in the same run, with no navigation between the write and its Undo.

The fix commit: brand.tsx forces h1–h3 `!important`, so the card's heading drew in the serif. It now answers with two classes and `!important`, and D1 asserts the face.

## Gates

| Tree | tsc | vite build / build:dev | Vitest |
|---|---|---|---|
| Baseline 747c6da6b | 0 | clean / clean | 3 failed, 14828 passed, 3 skipped |
| Part A | 0 | clean / clean | the same 3 |
| Part B | 0 | clean / clean | the same 3 (14809 passed) |
| Part C | 0 | clean / clean | the same 3 (14809 passed) |
| Part D | 0 | clean / clean | the same 3 (14817 passed) |
| Integration 371d03c1b (clean deploy checkout) | 0 | build:dev clean, `index-xG3PBs8K.js` | the same 3 (14817 passed) |

The three baseline failures, all pre-existing:
- dates.test: "no string says Sept" — two files.
- marketingTokens: feature-row families.
- todoNudgeClosePhase6: Analytics.

During Part D, a month list of my own added a third file to the dates.test reading. WsThought now uses `formatDate`, and the reading is back to the baseline's two.

The deploy checkout first showed 13 failures and 7 tsc errors, all "Cannot find package" from a missing `functions/node_modules`. With it linked, the checkout matches the baseline.

## Screenshots (`shots/`)

| Page | Sizes |
|---|---|
| Overview | `overview-1280x800.png`, `overview-1512x982.png`, `overview-1920x1080.png`, `overview-3425x1283.png` |
| To-do list | `todo-1280x800.png`, `todo-1512x982.png`, `todo-1920x1080.png`, `todo-3425x1283.png` (the add card shows only at 3425) |
| All caught up (only Housekeeping left) | `caught-up-overview-*.png`, `caught-up-todo-*.png` at 1512×982 and 3425×1283 |
| Day one (nothing at all) | `day-one-overview-*.png`, `day-one-todo-*.png` at 1512×982 and 3425×1283 |

- The states were made by deleting the harness account's documents in the local emulator, which the run discards.
- `look.measure.ts.txt` is the helper that took them. It is kept as text so the full suite does not collect it; rename it to `.ts` under tests/e2e to re-run it.
- ⚠️ In both state runs, the **second** page visit after the wipe showed "Your tasks didn't load", whichever size went second. The first visit at either size rendered correctly, and those are the shots kept. I did not investigate it. It may be the harness (a fresh sign-in against a just-emptied account and its persistent cache), or a real load failure when data disappears under a cached session.

## Built-parts check

**Reference items not buildable from built parts:**
- the date slider (false premise 1);
- "Sort:" (false premise 3);
- the character limit (false premise 2).

**Built from the mock's classes, ported wholesale under `tws-` prefixes:**
- `.pbar`, `.sgrow`, `.showing`, `.posn`;
- `.tadd`, `.kind`, `.dchipb`, `.tstat`, `.stamp`;
- the shake, the pile ring and the tab mark.

## Does any desk now scroll at 1512×982 that did not before?

**No.** The workspace there is 744px, 40px shorter than its 784px before. Measured on each pile's first desk (the `.tws-wq` questions column):

| Pile's first desk | Column height (scroll / visible) | Scrolls now? | Scrolled before (with 40px more)? |
|---|---|---|---|
| Send Ottoline your full | 621 / 621 | no | — |
| Nudge Sophie | 621 / 621 | no | — |
| Rosalind's gone quiet | 621 / 621 | no | — |
| Your task | 621 / 621 | no | — |
| Housekeeping, Fill in what you sent | 4478 / 579 | yes | yes |

This covers the first desk of each pile, not every desk.

## Decisions left for Nick

1. **Deploy.** Which branch built `index-CA45hCeR.js` on dev, so this can be merged onto it and deployed?
2. **The 80-character limit** on "Thought of something else?" is new (the reference's). Keep it, raise it, or drop the counter?
3. **The filter chips are gone.** The type and when filters went with the filter icon, and the breakdown bar now filters by pile. Bring any back under "Group:"?
4. **"Done today" from London's midnight** (the app's one count) or local midnight (the brief)?
5. **The side menu's badge** (60, cards) against the page (109, rows): rule which unit the badge speaks.
6. **22 older e2e specs** reference Where to start, the filter icon or "n/m" and will read red. Retire or re-point them in a later pass?
7. **The second-visit "didn't load"** after an account is emptied (screenshots section): worth a look?
8. **The 744px cap** costs 40px at 1512×982. No first desk newly scrolls, but desks with a long middle have less room.

## Housekeeping

- The worktree `/Users/nickphysick/ScriptAlly-tov1` and the deploy checkout in the session scratchpad are removed at the end of the session (wrap-up says which remain).
- No emulator or preview is left running.
