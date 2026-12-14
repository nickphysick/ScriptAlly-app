# To-do list — decisions

> Merged 22 Nov 2026 (consolidate-main-v2): the dev line's newer sections come first, then main's earlier rounds, as the dev copy's own note asked.

## Current state (To-do holding state v1.1, 14 Dec 2026 — branch `todo-holding-state-v1-1` over v1, on dev, NOT merged; refs design-refs/todo-holding-state-v1-1, which replace v1's as the oracle)

- **On the page, not in a pane** (supersedes v1's white card): every holding state (just arrived, Snoozed, Done, and the empty list, whose built words "Nothing to do yet" and buttons are kept) draws no card, shadow, outline or navy bar. The desk column keeps its box, so the content is centred where the open desk will be. Behind it, a 640 × 470 radial patch of the page's own colour (`--ws-page-rgb`, the scroller's ground token) fades the pattern out. The count chips are white with a 1px #ddd5c8 edge.
- **The list is open while nothing is open** (lib/todoHolding `listFold`): a remembered « fold does not apply and the « arrow is hidden (WsTrayHead55 `onCollapse` optional); with a task open the fold is as built, and the remembered choice is never rewritten.
- At 1512 the content's centre is the open desk's (996.2, 495; off 0, 0). At 1288 an open task folds the list to the rail, so the open desk is 116px further left than the holding content (centred in the unfolded layout's desk column, 857, 395).
- Measured by tests/e2e/todoHolding.measure.ts (C1–C4 added; C4 puts the writer's fold choice back in the same run).

## Earlier state (To-do holding state v1, 14 Dec 2026 — branch `todo-holding-state-v1`, on dev, NOT merged; refs design-refs/todo-holding-state-v1)

The To-do list no longer always opens a task (supersedes Tasks overview v1 · Part B's "arrival opens the first task"):
- **The rule is lib/todoHolding** (`holdStep`, `autoOpen`, `escCloses`), locked by src/lib/todoHolding.test.ts. Nothing open is a choice (`holding`): arriving with no task named, the four closes, a change of manuscript, leaving the Tasks section. A save that names no next task is NOT holding: the first task opens, as built. A task named by a link (Overview, Dashboard, a query card, search) opens as built.
- **The holding state** (`[data-tws="hold"]`, todoHolding.css) is the desk column's content, so its box is the desk's; no navy bar, no card panel (v1's white card: gone in v1.1): the Mentor (`mentor.webp`, 150px / 120px when the desk is 818px or narrower, i.e. the list at its 340 floor), "Select a task to get started", the counts (the category groups'; "{n} more" is every other task, set-up steps not counted), "Start at the top" (focused on arrival unless the writer is typing), "First up: {title} · {the row's chip}". Under 360px wide the drawing goes; under 300 the counts.
- **The four closes**: the title (`data-tph-close`, pointer and hover underline, only while a task is open), the shell's current tab clicked on /todo (a capture listener on `[data-shell="tab"]`: the shell is untouched), the cross after the desk bar's arrows (`data-tws="close-task"`, not on the housekeeping batch's own band), Esc (the page's keydown, only with no Escape layer, no modal, not typing).
- **Snoozed and Done** park the open To do task (`tabTo`) and hold with their own words; To do again reopens it if still listed. An empty tab changes nothing. Rows on those tabs cannot be picked (none could before).
- **Empty To do list**: the built "Nothing to do yet" desk and its words are kept; "See your {n} snoozed tasks" is added under it when there are any.
- Below 1459px, nothing open = the list unfolded (the built fold keys on `selKey`), so the header returns; the « strip stays the writer's choice. So at 1288 the holding box (466/154, 782×482) is not the open desk's (234/118, 1014×518, beside the rail); at 1512 they are equal (520.4/154, 951.6×682).
- The title is lifted over the workspace while a task is open (tasksPlainHeader.css, `position: relative; z-index: 3`): the desk's rise puts the workspace's box over the header, which otherwise took the click.
- Measured by tests/e2e/todoHolding.measure.ts (H1–H8 at 1288×660 and 1512×860; H8's one write is put back from the document read before it). The rail's Tasks button lands on the Overview, so H1 goes on through the To-do list tab.

## Earlier state (To-do denser list v1, 12 Dec 2026 — branch `todo-denser-list-v1`, on dev, NOT merged; refs design-refs/todo-denser-list-v1)

More rows in view on `/todo` at 768px wide and up (todoDenserList.css, loaded after todoWorkspace2.css; tasksPlainHeader.css `tph--solo`):
- **No breakdown bar** in the list card, and no click-to-filter: `pileOnly`, the "Showing … only" line and the bar's CSS are deleted. `pilesInOrder` and `breakdownOf` stay (the Overview reads them).
- **Group is an icon in the tabs row** (`WsGroupIcon`, two stacked rounded bars: the app had no grouping icon), after search and before the fold arrow, the search icon's size; it opens the built Group by menu under it. Its name and tooltip are "Group: {choice}". `WsGroupRow` is deleted. The groups start 10px under the tabs row.
- **Slim group bands**: 30px open and shut, padding 0 10px 0 12px, gap 9px; count 15px typewriter, name 14.5px serif 600, chevron 13px; cards 10px corners, 8px apart. Rows unchanged.
- **Small title**: 22px/24px typewriter, header padding 8px 2px 6px = 38px; its top unchanged. `--tw2-hd` 38px, so the rise is 44px and the desk's maximum 822 (778 + 44).
- Measured by tests/e2e/todoDenserList.measure.ts (D1–D6, and the tabs row at 768).

## Query stage source v1 (12 Dec 2026 — branch `query-stage-source-v1`, NOT merged)

- The desk's "asked" date and its day count, the list row's chip and the tray's request figure read the query's recomputed fields (`src/lib/stageDates.ts`), never the top-level `activities` feed; the quiet desk's last nudge is `lastNudgeSentDate`. Full rule in docs/decisions/query-centre.md, Current state. Supersedes v58.2 A4's feed fallback.

## Earlier state (To-do workspace v2, 12 Dec 2026 — branch `todo-workspace-v2`, on dev, NOT merged; refs design-refs/todo-workspace-v2)

At 768px wide and up (todoWorkspace2.css, loaded last; tasksPlainHeader.css `tph--solo`):
- **The header is the title alone** at every height (`tph--solo`: 44px above, 14px/16px inside, 10px under; the title at its built 30/34.5 and its built 58px place), as wide as the list column (`--tph-w`). No count line, no "· done today", no button; the count is the To do tab's. The short window's one-row rule no longer applies to the To-do list (the Corkboard keeps it).
- **The desk rises beside it**: the workspace is lifted by `--tw2-rise` (64.5 + 10 − 4 = 70.5px) and the list put back down by the same, so the desk starts 4px under the header's top and both end level 24px above the window. Caps: list 778, desk 778 + rise; the 360 floor is the list's. Only with the list open as a column — folded (strip, rail, or the narrow fold below 1459 with a task open, which hides the header) it stacks as built.
- **The list's foot**: "+ Add task" (navy) and "+ Make note" (outlined), a white row pinned inside the list card on every tab.
- **The open row is a plain highlight** (#edf0f5, a 3px navy edge inside it, as wide as the other rows). WsSlip and the row's join are deleted.
- **List icons carry no colour** (wsShared `listGlyph`): 30px white disc, #bfb6a8 ring, glyph in ink; a query row shows the stage the query card preview reads (`cardRows`). Corner mark from lib/todoRowMark: in (the agent asked: the waiting pile), late ("!": a due nudge, gone quiet, anything past its date; wins), out (a nudge not yet due). The rail, the Overview and Where to start keep `taskGlyph`.
- **No pending bubble** in the preview card's thread (WsPreview `desk.typing: false`; QcCard152 untouched — only this preview passes `desk`).
- **The add drawer** (WsAddDrawer, on shell/HalfDrawer) replaces the old add form on the To-do list: the foot's two buttons, Your tasks' "+ Add a task", both empty states, N, the shell's "+ Task" and the Overview's "+ Add a task" (the compose key) all open it. Task form: words (80), Today / Another day (DatePick), Notes → `detail`; note form: words, More → `detail` (the Corkboard draws it), no date. Writes through `addUserTask`; Undo is `deleteUserTask` and reopens the drawer on the same form with the words. The draft is the page's until the writer leaves `/todo`. The confirmation (`.tw2-snack`, WsThought's STAMP) sits bottom left over the list. `AddTask` stays exported for the Corkboard's own add only.
- Locks: src/components/todo/ws/todoAddDrawer.test.ts (L1–L4, red-first by mutation), src/lib/todoRowMark.test.ts; tests/e2e/todoWorkspace2.measure.ts (K1–K7 at 1288×660, 1512×860, 1920×1000; L1–L4 rendered, every write undone in the run).

## Current state (Tasks overview v1.1, 11 Dec 2026 — branch `tasks-overview-v1-1`, on dev, NOT merged; refs design-refs/tasks-overview-v1-1)

- The Overview's navy header has the hawk at the desk again, in the Materials overview header's drawing box (190 × 142, 39 from the panel's left, 42.5 from its top, measured). WsHeader56 no longer has an `art` switch.
- No greeting and no Mentor on the Overview; First up runs the full width of its white card.
- Quick fill is a Housekeeping action, never a header button: on the Overview's Housekeeping heading (before "Open") and on the list's Housekeeping band. Both open the "Fill in what you sent" batch in its table, as the header's did; the band's no longer unfolds the group. No housekeeping, no button.
- The folded list is the labelled rail on every width (v55's 64px strip of four unlabelled counts is deleted, with `stripCounts`): five piles, labels Waiting, Nudges, Quiet, Your tasks, Housekeeping, 108px wide; a pile unfolds the list at that pile.
- Timeline: the heading sits on the page (`.twn-tl` has no white); a pill's name takes the ellipsis by itself and its day count never shortens.
- Lock: `tests/e2e/tasksOverview11.measure.ts` (C1–C5). `tests/e2e/todoV55.measure.ts` still reads the deleted strip.

## Current state (To-do one screen v1, 11 Dec 2026 — branch `todo-one-screen-v1`, on dev, NOT merged; refs design-refs/todo-one-screen-v1)

At 768px wide and up, `/todo` never scrolls the page (`todoOneScreen.css`, scoped `.tws.tws56:not(.tov)` so the Overview is untouched):
- The page is a column exactly the scrollport's height. Its foot pays `--tws-foot`, which is 24 less the shell's gap under the scroller, measured in TodoWorkspace (`WINDOW_FOOT`), so the workspace's foot sits 24px above the window's.
- The workspace fills what the header leaves: capped at 744, floor 360 (at the floor the page scrolls as before). The narrow fold keeps its movement; the workspace fills the freed height in place of its `port − 24` height.
- Under 800px tall, the header is one row: title 30px with its line on the same baseline 18px apart, 40px buttons, padding 4px 2px 14px, 22px above and 18px below.
- Only the list, the questions area (`.tws-wq`) and the Setting up desk's body scroll. The footer shadow while there is more is `0 -12px 14px -12px rgba(40,50,72,.28)`.
- A newly active step (`data-st="open"`) is brought wholly into view inside `.tws-wq` (smooth, or instant under reduced motion). The step open on arrival is left alone.
- The query card is never shorter than `CARD_MIN` (250, WsPreview); below that the side panel clips it. Its thread has no scrollbar.
- Lock: `tests/e2e/todoOneScreen.measure.ts` (18 cases: four sizes × nudge/send desks, then the other desks and states at 1288×660 and 1600×720).

## Current state (To-do welcome v1, 5 Dec 2026 — branch `todo-welcome-v1`, on dev, NOT merged; report reports/todo-welcome-v1/REPORT.md)

Nick's rulings, 5 Dec ("to-do opens and throws the user in too quickly… help it feel more like a welcome"):
1. **No query card on Where to start.** The preview card is mounted only while a task is open (not in the DOM, the tab order or the accessibility tree on Where to start).
2. **The Mentor stands where the card was**, once, with no text beneath him: `/images/todo/mentor.webp`, decorative, in the paper column (`.tws-wp.twm-paper`, so the card's width rules hold for him), centred at about 72% of the column's height on the mock's wash and ground shadow (todoStart3.css `.twm-art`).
3. **An icon beside the task, not the Mentor**: "First up" carries the first task's own glyph at 38px.
4. **A greeting, then a plan.** The headline is "{Greeting}, {name}." (Special Elite 32px); under it "{n} things need you today." where n is the header ring's own figure (`needYou(bd)`); at 0 (only your own tasks left) the greeting stands alone. No desk headline on Where to start.
5. **The groups show their titles only** (glyph, count, title); the "Oldest" line and `groupOldest` are gone.
6. **The line's heading is "Here’s when each item landed on your list".**
7. **The list is lifted, keeping its colour** (`--tj-paper` #f4f0e8): the list and the workspace are two raised panels at the same height off the page, 14px of page between them; neither shades the other (the tray's inset shadow is gone).
8. **The open row still slips across to the workspace**: the row is white to the list's edge, and `WsSlip` carries it across the gap and over the workspace's 1px edge; it runs out over 350ms when the open task changes. No slip with the rail.

Built: `WsStart` (the greeting, the count line, First up `.tsv-fu`, Then, the groups, the line); lib/todoStart3 `startWords` (greeting and reason, split in lib) and `needLine`; lib/todoArrival `hawkHead(...).reason`; ws/wsWelcomeSwap.ts (`leavePaper`/`arrivePaper`: the Mentor settles back as the card comes in from the lower right, and the reverse; nothing under reduced motion); ws/WsSlip.tsx; the panels in todoJourneys.css (the To-do welcome v1 · Phase 3 block); the load outline (`RunOutline`) in the same shape, with bare paper.
Locks: `tests/e2e/todoWelcome.measure.ts` T1–T8 (1512×982 and 1440×900); todoArrivalRun.test.tsx, todoStart32.test.tsx.
Under a 720px column (1280 wide) the welcome is 10px tighter so the line still shows at 1280×800 (W4).
**Nothing is ever clipped and nothing scrolls** (Nick, 5 Dec): when the column is short, `fitStart` sets aside "Then", then the line, then First up's reason, then the groups row (`START_DROPS`, ws/wsStartFit.ts), each keeping the ones before. The greeting, the count line and First up's glyph, title and Start always show. V7 names what has stepped aside at each height down to 1280×560.

## Current state (Dashboard first days v1 — set-up on the To-do list, 2 Dec 2026; branch `dashboard-first-days-v1`, NOT merged; report reports/dashboard-first-days-v1/REPORT.md)

- **The "Setting up" pile (ws/WsSetUp `SetUpPile`) is always the last pile**: derived by `setUpRows`, the Dashboard's own call, and never stored. It has no tick, snooze or delete; the open row takes the navy edge.
- **Its steps are never tasks.** `all` holds none, so the badge (ShellSidebar's board count) and "need you" never count them. The To do tab and the header count tasks plus steps. With only steps left, the header says "{n} things to set up" and draws no ring.
- **The set-up desk (`WsSetUpDesk`) opens** when a step is picked, or when nothing needs the writer: it replaces both "Nothing to do yet" and "You're all caught up." while a step is left. Every button opens an existing flow. "It's ready to query" opens the Dashboard, so the desk itself never writes. "Hide setting up" is the Dashboard's `gsHidden`, offered only once querying.
- CSS prefix `tsu-` (ws/todoSetUp.css). Locks: fd1SetUpLocks.test.tsx; tests/e2e/dashFirstDays.measure.ts.

## Current state (To-do desks v1, 2 Dec 2026 — branch `todo-desks-v1`, on dev, NOT merged; report reports/todo-desks-v1/REPORT.md)

- **Every desk in the agreed layout** (design-refs/todo-desks-v1; ws/todoDesks.css, loaded last): the slim timeline under the headline (no card or band; one-line labels; middle points at 40); the other ways out in the footer as plain words with their icon (`DeskExits`) — nudge: Close it, Give it longer; gone quiet: Nudge {first} instead unless no reply means no; send: Withdraw it, Snooze; offer: none; own: Delete it, Snooze; housekeeping: Snooze, I don't know. Snooze only there (S too).
- **One filled button**: the open step's navy edge and #f8f9fc, its own button filled (`tdx-own`); a picked tile is outlined, never filled; Log it fills when every step is answered ("Ready to log").
- **Every finished step with a Change folds** (DeskSteps; the nudge desk's own steps). The label spread measures again after fonts and on resize.
- **The preview card's Next foot** is the desk's (lib/todoDeskNext `deskNext`, WsPreview `NextFoot`), inside the card's frame; the card's own Foot stays hidden.
- **Offer**: navy (bar underline #a9b6c9, the line to "Answer by" hatched in the tint); "Still deciding" is the desk's hold (`offerHold`, the offer's snooze, back the day before the answer is due). **Own task** (WsOwnDesk): the task as the headline, Added → wanted by → Today, "Is it done?", Tick it off.
- Prefix `tdx-` (`tdk-` is a retired pane's, locked out). Locks: tests/e2e/todoDesks.measure.ts (seeded); todoDeskNext, todoDesks, todoDesksRulings tests.

## Current state (Nudge or close v1, and Dismiss made honest, 2 Dec 2026 — branch `todo-nudge-close-v1`, on dev, NOT merged; report reports/todo-nudge-close-v1/REPORT.md)

- **The agent's policy is on the desk's timeline at the reply date, and nowhere else** (lib/replyPolicyLine `policyLine`, read through lib/taskPrecedence `nrmnSaved`: the query's `nrmnOverride` first, then the agent's raw `noResponseMeansNo`; not saved = no line). "No reply means no" is rust, and so is that date's ring (set inline: a stylesheet rule loses to the node's inline stage colour). The node stays v3.2's hollow ring, shared by every computed date.
- **`policyCloses` is query stage only** (Nick, 2 Dec, narrowing v2.1): partial, full or revision sent + no reply means no is a nudge task; the nudge desk's "Or: Close it · Give it longer" covers closing.
- **The other way out is under the headline**: "Or: Close it · Give it longer" on a nudge, "Or: Nudge {first} instead" on a gone-quiet desk. The switch is the desk's answers (`A.j`, `reKind` in TodoWorkspace); each journey saves what it saved before. Compact keeps the line (`p.tjd-alt`). The nudge and gone-quiet desks have no Dismiss and no D key; Snooze stays.
- **Nothing writes `MUTED_UNTIL`** (src/lib/noPermanentMute.test.ts scans for it). A nudge with no check-back date is a dated hold (`nudgeHoldISO`: the agent's reply time from the nudge, else 6 weeks). Old mutes are set aside, dated the day they are read (`oldMuteKeys`).
- **Housekeeping's Dismiss is "I don't know", per gap**: an agent's gap settles in `todoPrefs.contacts.settled` ("{agentId}:{gap}", reply / materials / wishlist) — out of every count (BoardInput `hkSettled`), "Not known" on the card; "what you sent" is one query's own `materials_unrecorded` flag. The bulk card's flag is not honoured; an old one becomes per-query records (`bulkToPerQuery`).
- **The Done tab lists what was cleared this week, then "Set aside"** — every dismissal still holding, no weekly cut-off, Bring back. `setAsideItems` is given the activities.
- Analytics' "past nudge date" reads `tasksDerived` (before any stance). The phone's dismissal toast says "Set aside."
- Locks: `tests/e2e/todoNudgeClose.measure.ts` N1–N5 (seeded: tests/e2e/tnc1Fixture.mjs); todoNudgeClose.test.tsx, replyPolicyLine, noPermanentMute, todoHouseUnknown, todoNudgeClosePhase6, tnc1Fixture tests.

## Current state (Where to start v3.2, 2 Dec 2026 — branch `todo-start-v3-2`, on dev, NOT merged; report reports/todo-start-v3-2/REPORT.md)

- **Below 1459 Where to start is placed as above it** (Nick, 2 Dec): `holdPage` on arrival and `placePage` on the way back at every desktop width, the header a scroll away and the slim bar shown. `foldOn` is an open task only (while loading: a task the address asks for).
- **One count everywhere on To-do** (ws/wsStartDays `deskCount`: days and their words): the list's chips, the desk bar, "Then", the line, "Oldest" and the second line all read it. A nudge past its expected date counts the days past it; otherwise the days since what it chases was sent, "{n} days since you sent it". `trayFigure` stays for the phone and for a task with no count ("3 days left").
- **Every group runs longest-waited first** (`byWaited` in lib/todoWs, given `daysOf`); a task with no count comes after, ties in `byDue`'s order. The headline's task, "Then", "Oldest" (the group's first) and the list therefore agree by construction.
- **The waiting line pins everything past 120 days past its end: two pills, then "and {n} more"**; its heading is "How long each has waited".
- **A computed date on a desk timeline is a node** (`nodeStage`, `.tjt-node`): a 14px hollow ring in the stage colour of the stretch leading to it. ⚠️ Before, `.twn-p`'s ring read `--twn-slate`, defined nowhere, so every such date was a blank white gap.
- Locks: `tests/e2e/todoStart32.measure.ts` X1–X4; `src/components/todo/ws/todoStart32.test.tsx`.

## Current state (Where to start v3.1, 1 Dec 2026 — branch `todo-start-v3-1`, on dev, NOT merged; report reports/todo-start-v3-1/REPORT.md)

- **Arrival pins the workspace.** At 1459 and up `holdPage` (wsGlide) puts the page at its end on arrival and holds it there until the tasks are in and 1.2s have passed, or the writer scrolls; coming back from a task glides in (`placePage` has no "up" any more). Below 1459 the fold (`foldOn`) covers Where to start and its load too, so the page header shows there only for a new task, nothing to do, caught up and a failed load.
- **One day count on Where to start: the desk's** (ws/wsStartDays `deskDays`), handed to lib/todoStart3 and lib/todoArrival as `daysOf`. The list's chip and the desk bar's keep the list's own figure (`trayFigure`). `sendAskMs` is also what the send desk's timeline is given: the feed's request step, else the query's request date, else its last status change, never the day the query went out unless nothing else is known.
- **The asks desk moves on when its write takes the task off the list** (`askGone`), holding the task on the desk until then (`askHold`); Undo waits for the save, and a save refused later comes back to the task.
- **A send task closes by the query's status alone**: every send save orders its step after the log (`stepTime`, `monotonicEventTime`), so logging one always moves the status. The harness's Marcus (seed-pkgq-3) and rj-dupe are fixtures whose status was put back by old tests.
- The load outline is v3's shape (`RunOutline`), with the loaded page's fit (wsStartFit). The overview's `.twa-*` styles are gone.
- Locks: `tests/e2e/todoStart31.measure.ts` W1–W4, todoHouse H8.

## Current state (Where to start v3, 1 Dec 2026 — branch `todo-start-v3`, on dev, NOT merged; report reports/todo-start-v3/REPORT.md)

- **Where to start is the first task's own desk, one step earlier** (`startT` / `view` in TodoWorkspace; the left column is WsStart.tsx): the same navy bar, white column, paper column and card. `sel` stays null while it shows, so nothing can be written. v2's card, tiles and full-length line are gone (WsRunThrough deleted).
- **Each desk exports its headline** (`sendHead`, `nudgeHead`, `offerHead`, `closeHead`, `asksHead`, `fillHead`, `OWN_HEAD`): the desk and Where to start read the same one.
- **Opening the first task keeps the desk's element** (`data-tsv-frame`) and moves only the left column (wsStartOpen.ts). `--tsv-pvw` holds the card column at its list-open width. ⚠️ React puts new content after the still: query `:scope > .tws-wq`.
- **The groups' row is the rail's groups**, one cell each (five with Gone quiet). The line is capped at 120 days (lib/todoStart3).
- **The second line is hawkHead's only where the first task is the list's own first**; otherwise it spoke of another task.
- **Plain paper behind the card on every desk**: `--tj-paper`.
- The load outline was v2's shape until v3.1.
- Locks: `tests/e2e/todoStart3.measure.ts` V1–V8.

## Current state (To-do housekeeping v1, 30 Nov 2026 — branch `todo-housekeeping-v1`, on dev, NOT merged; report reports/todo-housekeeping-v1/REPORT.md)

- **"Fill in what you sent" is one screen per query** (WsBatch54's one-at-a-time, parts in WsHouseDesks): the asks card, the tiles pre-filled from that query's agent, "Save and next", Same as, success after the last. From its first save the desk holds the task it opened (`fillHold`), because the board row changes under it.
- **"What materials does {first} ask for?" is answered on the desk** and saved by `commitCardSave`. The phone keeps its door.
- **Asks tasks stop once every query to the agent is closed** (`asksMoot`): `agentTaskNeeds` / `groupHousekeeping`. `agentDataQualityNeeds` is untouched, so the agent card and the Contact list read as before.
- The query card's paperclip line and the agent card's "Send them" are the desk's, portalled into the previews (`useCardHost`); the cards are unchanged.
- The nudge desk stays compact once opened compact. "Why does this matter?" is closed on every query.
- Locks: `tests/e2e/todoHouse.measure.ts` H1–H7 with `seedHouse.mjs` (the harness has asks tasks switched off; the spec switches them on).

## Current state (To-do journeys v1.2.2, 30 Nov 2026 — branch `todo-journeys-v1-2-2`, on dev, NOT merged; report reports/todo-journeys-v1-2-2/REPORT.md)

- **Opening a task at 1459px and up brings the workspace into view; going back brings the header back** (`placePage`, wsGlide.ts, called only from `go`). Below 1459 v1.2.1's fold does it.
- **The open step is kept in view** (`useStepInView`): on a step opening only, never while typing, never over the writer's own scroll.
- The nudge desk's picture has its place held (`aspect-ratio`) and `useCompact` watches the desk's own size: a late picture was the 9px. A picture that sets a measured height needs its shape stated.
- Locks: `tests/e2e/todoJourneys122.measure.ts` P1–P5 (they click through the DOM: Playwright's own click scrolls its target into view).

## Current state (To-do journeys v1.1, 29 Nov 2026 — branch `todo-journeys-v1-1`, on dev, NOT merged; report reports/todo-journeys-v1-1/REPORT.md)

- **The success screen** (`WsSuccess.tsx`, `.tjw`) replaces the corner card on every To-do desk (WsCorner is deleted): it covers the desk's body below the navy bar (both columns, never the list), on the new stage's band (lib/stageColours; the neutral #f6f2ec for "Give it longer" and an own task), 4.5 seconds (`SUCCESS_MS`), paused by any pointer over it (it appears under the pointer, so no pointerenter comes) or focus within it. Undo returns to the desk with its answers. "I accepted" keeps the full-screen Signed moment.
- **Reply time** on the To-do desk is `WsReplyTime.tsx` (`.tjr`): the date first, the weeks chip, the app's `WeekSlider` (not forked; its head and ends hidden only inside `.tjr`), week marks, a rust notch at the start value, the switch, "I don't know". The close desk's "How much longer?" uses it ("It comes back on"). WeekSlider's own look elsewhere is unchanged.
- The send timeline's note is "Waited {n} days" / "Sent the day {First} asked" once the day is set (`waitedWords`).
- "Give it longer" says what it does: "It comes back on", "Back on your list" (a ring), no new bubble.
- Where to start's waiting line spreads discs 22px apart (`spreadDiscs`), or the widest even gap that fits where 22 cannot (52 harness discs at 1280: 17.4px).
- Locks: `tests/e2e/todoJourneys11.measure.ts` K1–K8; start v2's S7–S9 retired into K3/K4.

## Current state (To-do journeys v1, 29 Nov 2026 — branch `todo-journeys-v1`, on dev, NOT merged; report reports/todo-journeys-v1/REPORT.md)

- **The list:** each group is a tray (`.tjl-tray`) whose band is its Where to start pile colour, read from the shared tokens `--tsv-*` (todoStart.css); the figure is a 26px chip, its whole wording the chip's `title`/`aria-label`. The open row joins the desk (runs to the list's edge, 4px navy left edge); the desk sits flush; the questions column is the white sheet; the card column's ground and a 4px line under the navy bar carry the query's stage (`lib/todoDeskParts` `stageThread`); the preview card is unmarked.
- **Every desk is built from `WsDeskParts.tsx`** (headline with the emphasis word in typewriter rust, the timeline with StatusDot glyphs and Today as typing dots, the steps, Today/Yesterday/Another day with the nudge desk's calendar, choice rows). The nudge desk's timeline is drawn by it too.
- **A send and an offer are asked on the desk** (WsJourneyDesks.tsx), with Card journeys v1's own state (`SEND_SPEC`, `OFFER_SPEC`) and **the journey's own save** (`cardJourneySave.ts` `saveJourney`, which CardJourneyHost now calls too). The phone keeps its inline flow. Arrival v1's "steps ahead" door is deleted.
- **Every desk ends with the corner card** (`WsCorner` takes title/line/next), except "I accepted": the full-screen Signed moment (`WsSigned.tsx`).
- **Close or keep waiting** (`WsCloseDesk.tsx`) drives the Gone quiet flow's own answers; "Give it longer" is its existing hold (the snooze), in weeks — there is no save that sets a query reminder without a nudge (flagged for a ruling).
- **Your own task** is a paper slip (`WsOwnTask` `slip` prop, desktop only), one column, Mark as done → corner card.
- **Housekeeping (Phase 8) was held back:** only "say what you sent" is a batch; the other gaps are per-agent tasks.
- Locks: `tests/e2e/todoJourneys.measure.ts` J1–J9 (`TJ_ONLY=J1,J4…`); J4–J7 write and Undo restores in the same run.

## Current state (To-do start v2, 29 Nov 2026 — branch `todo-start-v2`, on dev, NOT merged; report reports/todo-start-v2/REPORT.md)

- **The list's one fold has three states** (`fold` in TodoWorkspace): open, the « strip (the saved choice), and the **rail** (96px, `WsRail.tsx`). The rail shows while Where to start shows and **no task is chosen (`selKey`, never `sel`)** — keyed on `sel`, a save's local snapshot folded the list for one render and remounted it at its top. It also shows while loading with no task asked for, so nothing moves when the tasks land; a failed load opens the list.
- Every door on Where to start goes through `openFromStart`: opens the task, opens its folded group, unfolds the « strip for the visit, re-reveals the row after the unfold.
- Where to start is one banded card (the nudge timeline's `.twn-tl` / `.twn-band`); `hawkHead` (lib/todoArrival) gives a headline (never wraps: steps down to `--sp-h-card`) and one sub-line; `hawkLine` is gone. Piles carry fixed fills (no tokens); counts past `OLD_DAYS` (56) read in `--sp-rust`.
- **Log it on a nudge raises the corner card** (`WsCorner.tsx`) instead of the snackbar and milestone; other task types keep "stamp, then on". Its 7-second clock is a timer (pauses on hover/focus, runs under reduced motion); Esc is one layer on the page's escape stack; Undo is the save's own.
- The desk's preview card sits at 1.6° (straight on hover/focus); below 1400 wide the preview column may narrow to 380px (proposed, flagged for Nick).
- Locks: `tests/e2e/todoStart.measure.ts` S1–S12 (`TS2_ONLY=S1,S7…`); S7/S9 write and restore (`tests/e2e/todoStartHistory.mjs`, `restore`). Rendered-page unit specs open the list first through `listOpenForTest.ts`.

## Current state (To-do list v57, 18 Nov 2026)

- **v57 is one stylesheet, `src/components/todo/ws/todoWs57.css`, imported last in `TodoWorkspace.tsx`** — a byte-for-byte port of `design-refs/todo-list-v57/todoWs57.css` (sha256 `b6d8e8db…6c75532`); desktop only (≥768px); never fold it back into todoWs/54/55/56.
- Tray `clamp(340px, 29%, 396px)` (titles one line from ~1,440 up; below ~1,280 it stays 340 and titles wrap, accepted); preview `clamp(390px, 42cqw, 568px)` of the desk; answer tiles two across at most.
- Rows and group bands at full strength for good (the 0.62/0.8 fade is gone; the selected row's navy ring is the only marker); a hovered row hides its figure while the quick actions show.
- Ground: the To-do doodle tile (`public/images/todo/doodle-tile.svg`), laid as the Query Centre lays its own; question headings Source Serif 4 600 20px; pop-up options in the serif, pop-up heading in Special Elite.
- v57.1: with "← Back" in the footer the labelled footer needs 580px, so Snooze and Dismiss go to icons under a 600px column there (todoWs.css, beside the 540 rule; the v57 tray had left 544 at 1512 and Next 24px over the preview). Locks: `tests/e2e/todoV57.measure.ts` (M12 holds the footer); report `reports/todo-list-v57/REPORT.md`.

---

# Earlier rounds (main's copy, moved from CLAUDE.md on 11 Nov)

## Current state

- Newest recorded build: To-do list v5.2 (17 Oct) over v5.1 (the journeys on the desk) and v5 (the tray and the desk); refs design-refs/todo-list-v5*/, reports reports/todo-list-v5*/.
- The phone keeps the v2 page; “the three views” section describes it.
- Two task-pane rules (heading emphasis, tint means touchable) moved here from CLAUDE.md's conventions.
- Moved verbatim from CLAUDE.md on 11 Nov 2026 (CLAUDE.md diet; map in docs/claude-md-diet/MAP.md). Sections are newest first by the date in their heading; undated sections come last. A section headed “Branch-only” was recorded as not merged; the note under it says what the 11 Nov check found.
- Later work than the newest section here may exist on branches, with its report under reports/<name>/REPORT.md on that branch. Check `git log` before trusting any “current” claim below.

## Standing notes moved from CLAUDE.md’s cross-cutting sections

Each block below sat inside a larger CLAUDE.md section (named in its heading) and is moved verbatim.

### From “Conventions & invariants” (CLAUDE.md lines 749–750)

- **⚠️ A HEADING MAY NOT CARRY COLOUR-SHIFTED EMPHASIS — emphasis is ITALIC, in the heading's own ink.** *(To-do task pane, 21 Aug; asked for repeatedly before it was written down, which is why it is a law and not a preference.)* `.deed em` was burgundy for three rounds. **A heading that changes colour mid-sentence reads as two things**, and the reader has to work out which half is the point — which is the opposite of what a heading is for. The rule is structural, not a value to remember: the emphasis element declares **`color: inherit`**, so it cannot drift even if someone retones the theme. **The check is a COVERAGE assertion** (`deedRound.measure.ts` P1.2): it walks every heading-role element in the pane and **every descendant of each**, comparing computed colour against the heading's own — because nobody puts the offending span at the top level, and a first-level check is how a rule like this survives for years. ⚠️ **The same edit had to fix `line-height: 1.12`**, which the standing Playfair-descender rule already forbade — mixed-case Playfair needs 1.3, and a deed that is now a whole sentence is full of descenders.
- **⚠️ A BACKGROUND TINT INSIDE THE FORM CARD MEANS THE THING IS TOUCHABLE.** *(To-do task pane, 21 Aug; `design-refs/todo-pane-contract.html` carries the same sentence.)* The card is **white throughout**. Tint survives on exactly five things and every one is something the writer can act on: **inputs, textareas, unchosen segment buttons (`--field`), chosen buttons and pills (`--pink`), and the expanded quantity**. Nothing else — no wrapper box, no wash, no band, no card-within-card. **Sections are separated by a 1px `--hair` rule, last one none**, because a rule between two sections says "these are different questions" and says nothing else, while a bordered fill around two of them says "region" and invites a third meaning. **The fault this retires:** the expectations block was a field-tinted bordered box around two questions, so the page taught that tint means *grouped* as well as *touchable* — and once it means two things it means neither. **The check is a computed-background enumeration over EVERY descendant of the form card, not the first level** (`steerRound.measure.ts` P4.2), with the population asserted first so an empty scan cannot pass.

## To-do list v5.2 — the calendar in the header, the pin, mid-task signals (17 Oct; ref = design-refs/todo-list-v5-2/todo-list-v5-2.html; report reports/todo-list-v5-2/REPORT.md)
- **To-do list (v5.2): on the populated page the header card is a calendar** — an Overdue-first day panel (Overdue / Due today / Later + a mix bar with "+n no date", summing to the badge) beside the month (one dot per kind). The h1 reads "{o} overdue · {t} due today". Only send, nudge, consider-closing and own dated tasks go on the calendar (`lib/trayCalendar` — ⚠️ NOT `lib/todoCalendar`, which is the Calendar page's and was taken); housekeeping and the offer never do. ⤢ opens a slide-out month/week calendar; acting stays on the desk. Caught up and empty keep v5.1's header.
  - **⚠️ THE CARD TAKES THE HEADER ROW'S HEIGHT, IT NEVER SETS IT** (`contain: size; container-type: size`, TD52 A1 against a captured baseline of 264px). Its tight rules key off its own height (`@container calc (max-height: 185px)`) and its hint rules off its width (≤440).
- **The pin (`sa.pinList.todo`) replaces "Just the desk"**, as on the Query Centre and Contact list (the hook's one generalisation is the page key and `SHORTCUTS.todoPin`); while pinned, Find, the day chip and any calendar filter chip sit in the navy row. ⚠️ The escape stack hears Escape before Find does, so pinned with text in Find, a page-level layer clears the text first.
- **Moving a date** (dial menu or drag onto a day): own task → `dueDate` edit; anything else → a snooze through v5.1's writer and `setAsideRules` (the ceiling, a passed send-by's "Can't be snoozed", today and the past refused), each with Undo.
- **Bulk close (G.3, built on Nick's go-ahead):** a Gone quiet row that is not the writer's turn gets a checkbox on its disc; the band carries SELECT ALL; a navy bar at the tray's foot closes the selection. **⚠️ THE CLOSE JOURNEY'S SAVE IS A FUNCTION NOW — `saveClose` (`lib/queryActions/closeSave`), with the pure record in `closeRecord`** — and `CloseJourney.commit` calls it and nothing else. The bulk close runs it with `noreplyAnswers(today)` once per query behind its own snapshot; one toast, one Undo that restores every snapshot in reverse. Never write a close any other way: TD52 G3 holds the bulk's writes equal, document by document, to three single journey closes.
- **One drawing per tray group, none on the desk head**; each stands 3px above its band's floor, centred at x 31, compact bands scaled 44/50.
- **Mid-task (a journey open on the desk):** the navy row reads "TASK IN PROGRESS" with step dashes and "STEP k OF n" (read from the journey shell's own stepper — `[data-qad-step][aria-current="step"]`, the review last — never counted a second time); the card band reads "{doing} · {agent}" (`lib/deskDoing`) with its own steps; the rest of the tray drops to 42% (full on hover) and the live row carries IN PROGRESS and a rust edge; motion = typewriter title and card lift on start, a fill line per step, a band sheen and a breathing row edge while working. Never dimmed, never blocking; reduced motion stops all of it.
- **Escape order (one press, one thing):** dial menu (47) > bulk selection (46) > calendar drawer (45) > v5.1's layers > the pin (pageMode 4) — new `ESC_LEVEL` entries `dialMenu`, `trayBulk`, `trayCalendar`.
- **No double saves:** one count of desk saves in flight, released in `finally` when the save settles — never a timer (TD52 H1 proves it offline). A journey's save is inside the desk's drawer, whose `busy` the desk reads from the slot.
- **Locks:** `tests/e2e/todoV52.measure.ts` TD52 A1–A5, C1, D1, E1–E2, F1–F3, G1–G3, H1–H2, J1–J4, L1 (`td52Lib`, `TD52_MUTATE=<lock>`); unit `trayCalendar.test.ts`, `trayRows.test.ts`, `deskDoing.test.ts`, `trayHeaderV52.test.tsx`. Retired: `tests/e2e/RETIRED-todo-list-v5-2.md`.

## To-do list v5.1 — the journeys on the desk, one screen, and set aside (15 Oct; refs = design-refs/todo-list-v5-1/todo-list-v5-1.html + screens/, over design-refs/todo-list-v5/; report reports/todo-list-v5-1/REPORT.md; AMENDS v5 below)
- **To-do list (v5.1): the Contact list v17.1 centred light header ('— TO-DO LIST —', '{n} tasks in your tray' where n is the sidebar badge, byline, + Add a task / Set aside) with one card: Your move / To chase / To tidy counts that filter, and a Cleared this week ring. v17 filters. One white sheet, exactly one screen tall, under a navy row: the tray (In your tray / Set aside tabs, five grouped bands with breakout art, rows with due dials) beside a desk holding one task. The query-action journeys run inside the desk card (a third host beside the drawer and the query panel; same components, steps and writes); housekeeping opens the agent card; own tasks are added and edited in a compose card on the desk. After a save the card is stamped, leaves, and the next rises; Done today lists today's cleared acts.**
- **Set aside: snooze (back on its day), dismiss (back when anything newer is stored on its subject — `dismissalHolds`), switch off (a muted rule, back when turned on). Offers and requested material can't be dismissed; passed dates can't be snoozed; `clampSnooze` caps every path. Undo, never confirm dialogs. `setAsideItems` is the one list; nothing set aside counts in the badge.**
- **`surfaceOffset` decides when an own dated task joins the tray.**
- **`lib/todoCleared` is the one derivation of cleared acts (London week, dated kinds only).**
- **⚠️ THE DESK IS A THIRD HOST THROUGH ONE HOOK: `OpenRequest.panel.slot`** (a selector; default the side panel's `SIDE_SLOT`). The desk passes `DESK_SLOT` and the drawer portals the panel-mode shell there. **The slot is ONE node for the page's lifetime, MOVED between the working card and a hidden holder (`v5/deskSlot.ts`)** — a portal whose container changes remounts the journey, and a parked journey would lose its answers. The desk re-dresses the panel shell from `.td5-jslot` rules only (no ink head, no quill, no agent card; the stepper one row of pills); the ✕ stays, because it is the journey's only way to DISCARD answers.
- **⚠️ ONE JOURNEY AT A TIME ON THE DESK TOO:** leaving (another row, a tab, + Add a task) asks the journey to leave — parked with answers, closed without. A journey parked from a task in the tray is that row's "Started" and the card's "Carry on"; the corner chip is hidden while it would say the same (`body.td5-parked-here`), and returns for the clash. Starting another task's journey asks on the card, never replaces in silence.
- **⚠️ "BACK IF ANYTHING CHANGES" HAS NO STORED STATE.** `dismissalHolds(flag, subjectChange(flag, activities)?.ms)`: a query's change is its newest activity, a noon-exact date counts as the END of its day (the drawer dates acts at noon), and **an agent has no stored edit time**, so an agent task's dismissal holds until brought back and says "Back only if you bring it back". `isFlagSuppressing` takes the change as an optional third argument; a reader passing nothing keeps the old "holds" behaviour.
- **⚠️ EVERY SET-ASIDE UNDO PUTS BACK WHAT WAS THERE** — `restoreTaskFlag(id, flag | null)` writes the captured flag whole or deletes it; own tasks go back through `restoreUserTask`. An inverse through `upsertTaskFlag` always leaves a document, so undoing a first snooze left a stanceless flag behind.
- **⚠️ ONE SCREEN: the sheet's height is the scroller's `clientHeight` less 20 (`--td5-port`, never 100vh)**, a flex column with the navy row fixed; only the tray and the card's body scroll. The page scroller snaps to the sheet with the grid's 12px `scroll-padding-top` zeroed (with it the sheet sat 20px down). While a journey or the compose card is open the page scroller is locked (`overflow-y: hidden`, `data-td5-locked`).
- **⚠️ THE REAL SENT JOURNEY'S READING-WINDOW STEP AND REVIEW SCROLL INSIDE THE CARD AT 1512 × 900** (its plan track; the reference's stand-in journey draws none). Steps one to three fit. Reported to Nick, not engineered around.
- **⚠️ CLASS NAMES: `td5-chp` (a chip), `td5-sapop` (the set-aside popover), `td5-modeseg` (Task · Note).** v5 already used `.td5-opt`/`.td5-pop` for the filter popover and `.td5-seg` for the timeline's segments; the obvious names restyled both at equal specificity, later in the sheet.
- **Locks:** `tests/e2e/todoV5.measure.ts` (A1–L1, C1/D1/D2/E1/F1 re-pointed) and `tests/e2e/todoV51.measure.ts` (E2, E3, I1–I5, J1), `td5Lib.ts` (`TD5_MUTATE=<lock>`); unit `taskSettings.test.ts` (I1, I4), `todoSetAside.test.ts` (I2), `todoColumns.test.ts` (I5).

## To-do list v5 — the tray and the desk (⚠️ AMENDED BY v5.1 above — the journeys run on the desk, adding happens on the desk, the sheet is one screen, set aside is rebuilt; 15 Oct; ref = design-refs/todo-list-v5/todo-list-v5.html + screens/; report reports/todo-list-v5/REPORT.md; SUPERSEDES the To-do list v2 desktop page and the three-views section below — the phone keeps the v2 page)
- **To-do list (v5): the Contact list v17.1 centred light header ('— TO-DO LIST —', '{n} tasks in your tray' where n is the sidebar badge, byline, + Add a task / Set aside) with one card: Your move / To chase / To tidy counts that filter, and a Cleared this week ring (ink cleared, rust still to do). v17 filters. One white sheet under a sticky navy row: the tray (sticky strip, five grouped bands with breakout art, rows with due dials) beside a desk holding one task (deed, factual lede, facts, where it stands, pinned corkboard note, the action). Row clicks select; the desk's action opens the existing drawer, agent card or own-task path; nothing on the page writes. After a save the card is stamped, leaves, and the next rises; Done today lists today's cleared acts.**
- **All caught up: full header, full ring, the armchair hawk and Coming up. Empty /todo: navy panel with the Mentor, How it works with one example task, Ways to get started.**
- **`lib/todoCleared` is the one derivation of cleared acts (London week, dated kinds only).**
- **⚠️ DESKTOP ONLY: `TodoRoute` mounts `v5/TodoTray` at 768px up and `ToDoPage` (v2) below, one at a time,** so the arrival keys (`sa.todoCompose`, `sa.todoOpenTask`) and the keys are read by exactly one page.
- **⚠️ A DRAWER-WRITTEN ACT HOLDS A DAY, NOT A TIME.** The drawer stores the day sent as local noon (`dayIso`), so `clearedSince` runs to the END of London's today (a send recorded at 10am was otherwise invisible until lunchtime), and such a slip says "Today", never "12:00".
- **⚠️ HISTORY SINCE v5.1 (one screen): the desk is no longer sticky and `--td5-desk-top` is deleted; the strip and bands stick inside the tray's own scroller.** It read: THE DESK'S STICKY TOP IS MEASURED (`--td5-desk-top`), under the navy row when the desk fits the scroller, by its bottom when it does not. **The navy row is still exactly 76 at rest (19px padding round a 38px button), 60 while working.**
- **Every part is a page-local copy of the v17.1 header/card/filters and the v138 sheet/bands/dial (`todoV5.css`, `td5-*`): lift candidates, listed in the report.** `V2Composer` and `snoozeWrites` are shared with the phone page.
- **Locks:** `tests/e2e/todoV5.measure.ts` TD5 A1–L1 (`td5Lib.ts`, `TD5_MUTATE=<lock>`), unit `todoCleared.test.ts`, `todoTray.test.ts`. Dev-only review aid `window.__SA_TD5_STATE = "caught" | "nothing"` (`lib/todoReviewAid`, gated at the call site). Retired: `tests/e2e/RETIRED-todo-list-v5.md`.

## To-do — the three views (⚠️ SUPERSEDED ON THE DESKTOP by To-do list v5 above, 15 Oct; still the phone's page), and two standing deviations from the contract (7 Sep; refs `todo-qc-style.html` `ee08dd45`, `todo-card-options.html`, `todo-reference-card.html`)
- **⚠️ THE VIEW SWITCH HAS THREE SEGMENTS — Grid · List · Board — AND THE CONTRACT DRAWS TWO.** Accepted as a deviation, and it is the right one: the ref's mockup has no list to strand, and this page's list has dense 44px rows, their action strips and five keys (`j` `k` `↵` `s` `d`). Mounting the board made Grid and Board the only reachable states, which would have left all of that unreachable — and the card's footer teaching five shortcuts that act on rows nobody could put on screen. **The keys are taught ONLY in List**, asserted in both directions, because that is the only body that has rows.
- **⚠️ THE GRID AND THE BOARD SIT ON THE PAGE GROUND, AS THE QUERY CENTRE'S DO — the LIST keeps its card.** `.tlc listcard` is the list's own contract, rows and all; what must never go back inside it is the grid or the board. They rode there once and the page looked pinched: a white 1px-bordered 12px-radius shadowed box whose `.l-body` was an inner scroller, so the board's horizontal scroll happened inside a rounded box that clipped its last column. `todoEdges.measure.ts` compares the two pages' chains and their insets **against each other, never a literal** — a pinned inset would go green the day the Query Centre's own gutter moved.
- **⚠️ THE COUNT, EXPORT AND THE SET-ASIDE DOOR ARE PAGE-LEVEL AND LIVE IN THE TOOLBAR ROW.** All three were in the list card. The count is the tiles' ("All tasks 28") and is stated **once** — asserted as the ABSENCE of a second, so a footer restating it cannot return. The door had a comment promising Phase 3 would rehome it; Phase 3 did not, and it sat as a lone unlabelled icon above the columns for three phases. **It is the only route to the ledger and to tag management**, both of which this page has taken offline once by unmounting the sheet that held them, so it MOVES rather than going.
- **⚠️ THE REFERENCE'S TREATMENT FOLLOWS ITS HOST, AND IS NOT A PROP.** `TaskPane`'s `.rail` is one component with one set of contents. Inside the SPLIT (List) it is an inboard column beside the document; inside the DRAWER it is the contract's index card — 292px, 14px radius, −1.2°, deep shadow, to the drawer's left. A descendant selector decides it; a prop would have forked the component. Its left offset is **derived from the drawer's width** (`right: calc(var(--slo-w) + var(--slo-gap))`), never restated.
- **⚠️ THE DRAWER'S HUG BELOW 1050px IS KNOWN AND DELIBERATELY UNFIXED.** The sheet's content wants 461px; the cap is 404 at a 900px viewport and clear of 461 from 1050 up, so on a 1440×900 laptop the drawer scrolls internally where it used to hug. `tightened` P3.10b tests the hug law at 1050 so it is not silently dropped — **which is not the same as the hug being fine**. It belongs to a mobile/laptop pass, not to a correction of the desktop layout.
- **⚠️ AND `.card .ttl` IS DECLARED TWICE IN THE CONTRACT** — Inter 14.5/600, then Playfair 18/500 two hundred lines later, so the artefact RENDERS Playfair while the brief specifies Inter 600. The brief wins (a reasoned value in prose beats an unreasoned one in an artefact). A reader diffing the ref against `TaskTicket.tsx` will find the difference and it is not a mistake.
