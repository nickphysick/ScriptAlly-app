# To-do welcome v1

FULL LANE. Make the To-do list's "Where to start" open as a welcome, and raise the list off the page. Nick, 5 Dec 2026: "i think to-do opens and throws the user in too quickly. I like the overview of tasks but i don't think we should show the query card preview until they're properly in the task. Maybe it needs to feel more like a staging moment... help it feel more like a welcome."

Dev only. Never main, never prod. CLAUDE.md is the authority on worktrees, gates, measurement and deploys; where this prompt and CLAUDE.md disagree, stop and say so.

## Nick's rulings (5 Dec 2026)

1. **No query card on Where to start.** The card arrives only when a task is open.
2. **The Mentor stands where the card was,** once on the page, with no text beneath him.
3. **An icon beside the task, not the Mentor.** "Use an icon beside the headline task instead of the mentor image there."
4. **A greeting, then a plan.** The sub-line is just "{n} things need you today", with no "here's where to start".
5. **The four groups show their titles only.** "Remove the oldest item detail from the breakdown bar, just have the titles."
6. **The line's header reads "Here's when each item landed on your list".**
7. **The folded list keeps its colour and is lifted.** "It blends into the background a bit too much." Then: "maybe it stays its current colour but is just lifted a bit", and "i want it lifted from the desk but not lifted above the task workspace".
8. **The open row still slips across to the workspace.** On dev's effect, where the open list's selected row runs across to the desk: "i quite liked that effect. can it work?" It stays.

Went in as mocked, not ruled one by one: the "First up" row and its look, the greeting's type, the Mentor's size and wash, the card's arrival movement. Say in the report where you changed any of them.

## Refs

Unzip `todo-welcome-v1-pack.zip` into `design-refs/todo-welcome-v1/` and run `sha256sum -c SHA256SUMS`.

- `todo-welcome-v1.html`: the working mock (self-contained; open it in a browser and use it). **Source of truth for Where to start, the folded and open list's panel, and the slip.** Its rules are in its own `<style>` blocks; read values from there.
- `screens/00-dev-before-where-to-start.png`: dev on 5 Dec, the page this replaces.
- `screens/01-arrival.png`: the welcome. **The look to build.**
- `screens/02-arrival-group-lit.png`: a group hovered; its group lit on the folded list (today's behaviour, kept).
- `screens/03-task-open-list-folded.png`: after Start. The Mentor has gone, the card is in.
- `screens/04-list-open-slip-jonathan.png`, `05-list-open-slip-greg.png`: the open list beside the workspace, the open row's slip crossing the gap.
- `screens/06-folded-list-flat-vs-raised.png`: the folded list flat (left) and raised (right).
- `screens/07-dev-list-open-row-joins-desk.png`: dev's open list on 5 Dec. The list's contents stay exactly as dev draws them.

**Where the mock is a stand-in, dev wins:**

- **Every desk.** The mock's desk (headline, carded timeline, three steps, footer) is the old todo-start-v3 drawing. The desks are To-do desks v1's and do not change. The mock also puts the status glyph beside the desk's headline; ignore that. Desks keep their own art.
- **The query card's contents.** The card is WsPreview's, as built.
- **The open list's contents.** Tabs, the Where to start tile, group cards and rows are dev's. The mock redraws them from screen 07 only to show the panel and the slip.
- **The data.** Counts, names and the line's positions are samples.
- **The wide-screen behaviour.** The mock is one width. Where dev folds the list or places the paper column differently by width, dev's rules stay (see Step 0.4).

## Step 0: recon gate (report before any edit)

0.1 `df -h ~`. Name the line dev serves and confirm it against the served bundle. When this was written it was `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1` at `c0701d69c`. Cut branch `todo-welcome-v1` from it in its own worktree.

0.2 Refs present, checksums pass. One baseline: tsc, build, and the To-do specs named in 0.6. Note any that fail on the base.

0.3 Confirm, and print the lines:
- `ws/WsStart.tsx` draws the left column: `DeskHead` with `head` and `sub`, the Start button (`startLabel(first)`), "Then", the groups row with its `data-tsv="oldest"` line, and the line under `data-tsv="line-head"` reading "How long each has waited".
- `lib/todoStart3.ts` `startSub` words the sub-line: the greeting, then "{First} asked … so this is the one to start with." for a send or R&R, else `hawkHead`'s line, else the greeting alone.
- Where `TodoWorkspace.tsx` draws the paper column and the preview card while nothing is open (`start = !sel`). Name the component and the condition.
- `ws/WsRail.tsx` draws the folded list (`.twr-rail`, `.twr-b`); its rules are in `todoStart.css`. The tray's ground is `--tw-tray`.
- `todoJourneys.css` near line 66: the tray's inset shadow, and near line 70 the open row that "joins the desk".

0.4 Report, at 1512 and 1440 wide, with a task open and with none: is the list a column or the rail; where the paper column sits; whether the tray and the workspace are already separate boxes with a gap, and how wide the gap is; every shadow between them today.

0.5 Report which figure the header's "need you" ring shows and where it is computed, and whether Where to start can show while that figure is 0.

0.6 List every reader of what changes: "How long each has waited", "Oldest: ", "so this is the one to start with", the Start page's `DeskHead` art, the preview card on Start. Known when this was written: `todoArrivalRun.test.tsx` (lines 73 to 79), `todoStart32.test.tsx` (73), `tests/e2e/todoStart3.measure.ts` (145, 178, 179, 220), `todoStart31.measure.ts` (182), `todoStart32.measure.ts` (164). Find the rest.

STOP only if Where to start is no longer drawn by `WsStart` inside `TodoWorkspace`, or the preview card on Start cannot be told apart from the card on a desk. Name any other false premise and carry on.

## Phase 1: the welcome on the left (one commit)

In `WsStart`, top to bottom, as screen 01 and the mock's `start()`:

- **The greeting is the headline.** "{Greeting}, {first name}." from `greetingFor` and the name `startSub` already uses ("Morning." where there is no name). Special Elite 400 32px/1.15, letter-spacing -0.01em. **No image beside it.**
- **Under it, one line:** "{n} things need you today." where n is the header ring's "need you" figure, from the same computation, never a second count. "1 thing needs you today." for one. If Where to start can show at 0 (Step 0.5), the greeting stands alone. Source Serif 17px, `#6b6058`.
- **"First up"**, a small label as "Then" is, over one row for `first`:
  - the task's own glyph at 38px (the `glyph` prop, as the list draws it). This is ruling 3's icon;
  - the task's title as the list words it, 600 19px, then the agency or agent in italics as the Then rows show it;
  - under the title, the reason: the sentence `startSub` gives today **without its greeting** ("Jonathan asked 977 days ago, so this is the one to start with."). Where `startSub` returns the greeting alone, no reason line. Do this by splitting `startSub` into its greeting and its reason in `lib/todoStart3`, not by cutting the string in the component;
  - at the right, today's Start button, same label, same `onOpen`, same `data-twa` hooks;
  - ground: the task's stage colour mixed 28% into white, a 1.5px inset edge in the stage colour, radius 12px, padding 14px 16px 14px 14px. The stage colour is the one the desk already uses for that task (`wsStage`); no new palette.
- **"Then"**: unchanged.
- **The groups row**: the glyph, the count and the title. Remove the `data-tsv="oldest"` line and, if nothing else reads it, `groupOldest`. Cell padding 14px. Hover and focus still light the group on the list; a click still opens the group's first task.
- **The line**: the header reads **"Here’s when each item landed on your list"** (typographic apostrophe). Nothing else about the line changes.
- `fitStart` still decides what steps aside when the column is short: "Then" first, then the line. The greeting, the count line, First up and the groups row always show.

The Start page no longer uses a desk headline, so `TodoWorkspace` stops building `head` for it. Delete what only that used; the desks' own `…Head` functions stay.

## Phase 2: the Mentor on the right (one commit)

While nothing is open, the paper column holds the Mentor and nothing else: no card, no words.

- `/images/todo/mentor.webp` (260×438), decorative: `alt=""`, `aria-hidden`.
- Centred in the column both ways. In the mock he is 452px tall in a 490×624px column; keep that proportion (about 72% of the column's height) and never let him touch an edge or scroll the column. **Report his rendered size against the file's 438px height at each width**: the file is smaller than the mock draws him, and Nick will supply a larger export if it shows.
- Behind him, the mock's wash: an oval `#e7dccb` at 80% opacity, radius `58% 42% 55% 45% / 48% 56% 44% 52%`, turned -9deg. Under his feet, a soft ground shadow `rgba(42,58,82,.16)`, blurred 3px. Both in CSS, sized from the mock (`.art`, `.art::before`, `.art::after`).
- The column's ground stays the paper it is today.
- **When a task opens**, the Mentor fades and settles back (opacity to 0, 14px down, scale .97, 350ms) and the preview card comes in from the lower right (from 60px across, 22px down, turned 6deg, to its resting angle; 450ms, `cubic-bezier(.2,.8,.2,1)`). **Going back to Where to start** reverses it. Under reduced motion both simply swap.
- The card is mounted only while a task is open. It must not be in the DOM, the tab order or the accessibility tree on Where to start.
- Wherever dev places or hides the paper column at a narrower width (Step 0.4), the Mentor follows the card's rule: if the card had no room there, neither has he. He never pushes the left column's content.

## Phase 3: the list as a raised panel, and the slip (one commit)

The list and the workspace are two panels on the page at the same height off it (mock: `#rail`, `#main`, `.ti.cur`; screens 03 to 06).

- **The tray** (folded and open): its ground stays `--tw-tray`. Radius 14px. Edge and lift: `0 0 0 1px #e0d7c9, 0 8px 20px -8px rgba(42,58,82,.30), 0 2px 5px -2px rgba(42,58,82,.14)`.
- **The workspace**: `0 0 0 1px #e4ddd2, 0 8px 20px -8px rgba(42,58,82,.22)`.
- **A 14px gap** of page between them. If dev's gap differs (Step 0.4), keep dev's and say so.
- **Neither shades the other.** Remove the tray's inset shadow on its right edge and any shadow the workspace throws onto the tray. The workspace's own inner shadow between its white column and its paper column stays.
- **The folded list's current tile** (Start, or the open task's group): white, `0 0 0 1px #e0d7c9, 0 4px 10px -5px rgba(42,58,82,.35)`.
- **The slip.** With the list open as a column, the open task's row is the workspace's white and runs from the row, across the list's right padding and the gap, to the workspace's edge, covering the workspace's 1px edge where they meet so the two read as one surface. Navy 4px edge on its left, a `#e4ddd2` hairline above and below, no shadow of its own, the days chip navy with white text, the title 600. Dev already joins the open row to the desk; this keeps that across the new gap. When the open task changes, the new row's slip runs out in 350ms (`cubic-bezier(.2,.8,.2,1)`); not under reduced motion. The tray must not clip it (the mock clips the tray on the y axis only).
- Where the list is the rail (folded, or below dev's breakpoint with a task open), there is no slip. Unchanged.
- Opening and folding the list, what » and « do, the widths at which the list is a column or a rail: all unchanged.

## Phase 4: locks, measurement, report (one commit)

Re-point the readers from Step 0.6 to the new words and shapes; do not delete a lock, move it. Add, through the emulator guard and the test slot, at 1512×982 and 1440×900 on the seeded To-do fixture, read off the rendered page:

- on Where to start: no preview card in the DOM; the Mentor is drawn once, inside the paper column, clear of its edges, with no text node in that column; no other Mentor image on the page;
- the headline is the greeting; the count line matches `^\d+ things need you today\.$` or the singular, and its number equals the header ring's;
- First up shows the first task's glyph, title and Start button; pressing Start opens that task; the reason line is present for a send or R&R task and has no greeting in it;
- the groups row has no "Oldest" and no "None of it is urgent"; each cell's name is not cut;
- the line's header is exactly "Here’s when each item landed on your list";
- nothing on Where to start scrolls at either size;
- after Start: the card is drawn, the Mentor is not; back on Where to start: the reverse;
- the tray and the workspace are separate boxes, the gap between them is page, the tray's computed shadow is the value above, and no inset shadow remains on the tray;
- with the list a column and a task open: the open row's right edge meets the workspace's left edge with no page showing between them, at each of three different rows; with the rail, no row is drawn;
- hovering a group lights its group on the folded list, as before;
- keyboard: Start, the Then rows, the group cells and the line's discs are reachable in that order; the Mentor is not;
- contrast: the count line and the reason on their grounds.

Visual and copy change: typecheck, build and the touched specs only. No full suite.

`reports/todo-welcome-v1/REPORT.md`: the Step 0 answers; baseline and final gates; before and after shots of Where to start, a task open with the list folded, and a task open with the list a column, at both sizes; the Mentor's rendered size against the file; every lock moved, old words to new; anything chosen that this prompt did not decide; anything left.

`docs/decisions/todo.md`: a new "Current state" section first, with the eight rulings and the names of the things built. Nothing in CLAUDE.md.

## Deploy

Dev hosting only, by CLAUDE.md: name the branch the served bundle was built from, merge this branch onto it as a new line branch, deploy from a clean checkout of the pushed tip, confirm the bundle hash. A failed check is a stop. Remove the worktree and say so.

## Not in this round

- Any desk: its headline, art, timeline, steps, footer, exits.
- The preview card's contents, and the stage colours.
- The open list's contents: tabs, search, filter, the Where to start tile, group cards, rows, counts, order.
- What » and « do, and the widths where the list folds.
- The To-do header (the count, the desk hawk, Add a task, Quick fill, the ring).
- "Nothing to do yet", "You're all caught up" and the set-up desk.
- The phone. The Dashboard's To-do panel.
