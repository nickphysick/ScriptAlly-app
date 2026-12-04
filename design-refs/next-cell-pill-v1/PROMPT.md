# Next cell pill v1

Put the Next cell's button back to the compact pill it was on 28 Nov (Query Centre v172.5), on the Queries list row and on the query card's footer. Nick, 4 Dec 2026, on the box that replaced it: "i didn't ask for those giant multi-lined cta buttons on the rows either."

Dev only. Never main, never prod. CLAUDE.md is the authority on worktrees, measurement and deploys; where this prompt and CLAUDE.md disagree, stop and say so.

## What happened

- **v172.5 (ruled 28 Nov):** the action was a one-line pill, `button.qr170-act.t-navy` or `.t-nudge`, with an arrow, and the reason sat under it in small italics, outside the button.
- **Query list default v1, Phase 5 (30 Nov, `e9c045483`):** the pill became `.qld-nx`, an outlined box holding the action and the reason on two lines. The arrow and the lighter Nudge pill went. The design ref's rows were a stand-in and should not have been built.
- **Responses v16.1 (30 Nov, `7980bddb4`):** the cell became one component, `QcNext172`, drawn by the row (`QcRow170`) and the card footer (`QcCard173`, `.qc173-ft`). That stays: one component, one rule, two places.

## Refs

Unzip `next-cell-pill-v1-pack.zip` into `design-refs/next-cell-pill-v1/` and run `sha256sum -c SHA256SUMS`.

- `screens/01-pill-28nov-1440.png`, `02-pill-28nov-1280.png`: the pill as built on 28 Nov. These are `reports/query-list-default-v1/before-full-*.png`. **This is the look to restore.**
- `screens/03-box-30nov-1440.png`: the box, for comparison.
- `screens/04-next-cell-before-after.png`: the two side by side.

There is no HTML mock. The source of truth for every value is the old code:

- `git show 34d00b24d~1:src/components/queries/centre/QcRow170.tsx`, lines 50 to 57 and 89 to 94 (markup and tone);
- `git show 34d00b24d~1:src/components/queries/centre/qcv169.css`, every rule on `.qr170-n`, `.qr170-act`, `.qr170-act span`, `.t-navy`, `.t-nudge`, `.qr170-n em`, including the 768 to 1399px and 1400 to 1519px bands, the arrow's 4px slide on row hover, and its reduced-motion rule.

## Step 0: recon gate (report before any edit)

0.1 Name the line dev serves and confirm it against the served bundle. When this was written it was `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1` at `c68a39a12`. Cut branch `next-cell-pill-v1` from it in its own worktree.
0.2 Refs present, checksums pass. Baseline tsc, build, Vitest (`todoNudgeClosePhase6` is known to fail on the base).
0.3 Confirm: `QcNext172.tsx` draws `button.qld-nx` (action, with `<b>` and `<em>` inside) or a `span` (not an action, or `preview`); `queryListDefault.css` holds the `.qld-nx` rules; `lib/nextCell172.ts` words the cell; `rowAct` (`lib/qc1512`) still returns a `tone`.
0.4 Print the old rules from the two `git show` commands above into the report, so the restored values can be checked against them.
0.5 List every reader of `.qld-nx`: `qcRow170Dom.test.tsx` and its snapshot, `qcv173.css`, `tests/e2e/queryListDefault.measure.ts`, `qc172.measure.ts`, `rs16.measure.ts`, `dashExpectedBack.measure.ts`, `dashNoReplyRule.measure.ts`, and any other.

STOP only if `QcNext172` no longer draws both the row's and the card's cell. Name any other false premise and carry on.

## Phase 1: the pill (one commit)

In `QcNext172`, where the cell is an action (`a.mode && a.you && !preview`):

- The button holds the action only, on **one line**, followed by the arrow (`<span aria-hidden="true">→</span>`). It never wraps.
- The reason (`a.line`) is an `<em>` **after** the button, not inside it. Only the pill is pressable.
- Look: the 28 Nov rules, value for value. For reference: height 32px, radius 16px, padding 0 14px, `--sp-type` 400 14px (13.5px and 13px in the two narrower bands, with their paddings), gap 8px to the arrow, arrow `--sp-serif` 600 15px. Navy: ground `#2a3a52`, text `#fbf7f0`, hover `#334763`. Light: white ground, text `#2a3a52`, 1.5px inset edge `#c3cbd6`, `#2a3a52` on hover. Focus ring 2px `#2a3a52`, offset 2px. The arrow slides 4px on row hover, not under reduced motion. If the old code and these figures differ, the old code wins; say so in the report.
- Tone, as on 28 Nov: `rowAct(r, nowMs).tone` picks navy or light. Where the cell is an action today but `rowAct` gives no tone or `plain` (report which piles), use the light pill.
- The reason line: position, size and one-line ellipsis as on 28 Nov (italic 12.5px, 4px under the pill), but keep today's colour `#5b4f47`. The old `rgba(28, 19, 15, 0.6)` measures 4.78 on white; `#5b4f47` measures 7.91.
- `preview` (nothing to press): the same pill drawn as a `span`, arrow included, not focusable.
- Cells that are not an action (`In their window`, `Closed`): unchanged.
- The card footer takes the same pill from the same component. Lay it out so the footer does not grow taller than it is today; report its height before and after.
- Remove the `.qld-nx` box rules that nothing uses any more. Keep one rule for both places.

The row's DOM changes on purpose (the `<em>` moves out, the arrow comes back): update `qcRow170Dom`'s snapshot and say so.

## Phase 2: one word (one commit)

In `lib/nextCell172.ts`, the `close` pile's big line reads **"Consider closing"**, not "Gone quiet". Nick ruled on 28 Nov that the "Consider closing" wording stays. Its reason line ("9 wks over · nudge or close", "· close it" where no reply means no) and the journey it opens do not change. No other word in the file changes.

Grep for every reader of the string "Gone quiet" as this cell's value (tests, measures, the card) and move them. Other surfaces that say "Gone quiet" for their own reasons are not in scope; list them in the report.

## Phase 3: measurement, report (one commit)

Through the emulator guard, at 1440×900 and 1280×800, on the four seeded campaigns (one, week, fort, full). Lock, read off the rendered page, on the row and on the card footer:

- every action pill is one line, 32px high, inside its column with no overflow or clipped text, at both sizes. The longest values are "Consider closing" and "Add a reply date";
- the pill's computed font, ground, text colour, radius and padding per tone; the arrow present and `aria-hidden`;
- the reason is outside the button, under it, one line, `#5b4f47`;
- row height: no row is taller than the same row on the base build;
- the card's footer cell computes the same as the row's;
- clicking the pill opens the same journey (`mode`) as the box did on the base build, for one row in each of the five piles; clicking the reason does not;
- keyboard: the pill is reachable and shows its focus ring;
- contrast of pill text on each ground, and the reason on white;
- the existing locks in `queryListDefault.measure.ts`, `qc172.measure.ts` and `rs16.measure.ts` pass, changed only where they read the box.

`reports/next-cell-pill-v1/REPORT.md`: baseline and final gates; before and after shots of the list and an open card at both sizes; the tone given to each of the five piles; a table of every row whose big line changed (it should be the `close` pile only); anything chosen that this prompt did not decide; anything left.

## Deploy

Dev hosting only, by CLAUDE.md: name the branch the served bundle was built from, merge this branch onto it as a new line branch, deploy from a clean checkout of the pushed tip, confirm the bundle hash. A failed check is a stop. Remove the worktree and say so.

## Not in this round

- Any other wording in the Next cell (the dates, "Send by", "Answer by", "Expect reply by").
- Which pile a query is in, the journey a pill opens, the groups and their headings.
- The phone, the To-do list, the dashboard.
