# Dashboard "With you" + "Expected back" v1 — report (29 Nov 2026)

Ref: `design-refs/dashboard-with-you-expected-back-v4.html` (sha256 dc810eb8…9b51, found in ~/Downloads, copied in and enrolled).
Branch `dashboard-with-you-v1`, cut from 317af9fe2 (the line dev served: `…-dbw1-sbl1-dcu1-dbw11`, `index-ChNzKViT.js`).

## False premises
1. **"Past its reply date? It moves to With you" is not always true.** The nudge task (`replyTask`, taskPrecedence.ts) needs the agent's stated reply window and waits `NUDGE_GRACE_DAYS` = 14 past it. Birds-eye's reply date (`expectedFor`) passes first. A query just past its date, or one whose only date is the writer's own, is in **neither** card. Measured: `wy1-q-gap` (a week past) is in neither card. Copy and nudge behaviour left as the prompt set them.
2. **Logging a nudge sets no new reply-by date.** `saveNudgeSent` writes `lastNudgeSentDate`, `closePlan` (four weeks on) and clears `nudgeDate`; `expectedFor` reads none of them. So the popover's last sentence ("Log a nudge and it comes back here.") is dropped.
3. **With you's band is not slate.** It is the lead query's status band (unchanged); the ref's lead is a full request, whose band happens to be slate.
4. **Next up had a "Coming up" fallback.** With no work, `dashList` filled the card with dated events: reply dates, Expected back's job. With you drops it; the empty panel takes its place.
5. **The two cards run on two clocks** (task engine vs Birds-eye), so "never in both" is enforced by id: Expected back leaves out every query With you holds (a booked nudge can sit on a query whose reply date is ahead).

## Existing fallbacks in With you (kept)
Its tasks → housekeeping → agents ready to query → (was: dated events) → now the "Nothing for you to do." panel.

## Commits
| Phase | Commit | |
|---|---|---|
| 1 | 239e0baa1 | ownership: `expectedBack`, `lib/withYou`, WY1 test (red on 317af9fe2: q-past, q-preq, q-booked in both) |
| 2 | 1b8624b66 | names, matched heads, 52px rows, footnote, `EbInfo` popover |
| 3 | 141b52eab | the two empty states |
| 4 | (this commit) | the measurement, the footnote wraps instead of cutting, the count after the title when there is no link, the `data-qids` probe |

## Gates (baseline 317af9fe2 → after)
- tsc: 0 → 0
- build: clean → clean
- Vitest: 993 files / 13,984 tests, 0 failed → 995 files / 14,001 tests, 0 failed

## Measurement — `tests/e2e/dashWithYou.measure.ts`, 1280×800 and 1728×1117
Four accounts of its own (`tests/e2e/withYouFixture.mjs`, dry-run `src/lib/withYouFixture.test.ts`): week, you0 (nothing with you), back0 (nothing expected), both0.
- **Green:** 11/11 tests, 86 checks (`ledger/green-*.json`, `shots/green-*`).
- **Red before (WY_BASELINE=1 on 317af9fe2):** 10 of 11 tests failed (`ledger/baseline-*.json`):
  - WY-1: preq in both (week); y06 and y20 in both (you0); b03 in both (back0).
  - WY-2: the gap query (−7) and preq (+3) were rows.
  - WY-3: no counts; titles "Next up" / "Coming up".
  - WY-4: no "more" line.
  - WY-5: rows 48 and 50px.
  - WY-6: no info button.
  - WY-7: no footnote.
  - WY-10: the old words, and no panel or ruler.
- **Red by mutation, for the two the baseline cannot redden** (`WY_MUTATE`):
  - clip → WY-8 red: "Send partial" cut 87>30.
  - moved (the chart shifted) → WY-9 red. The first version of this mutation padded With you, which moves Agents on file *with* it, so WY-9 rightly stayed green; it was replaced.
- WY-9 holds the founding band, the chart, the feed and the right column at the baseline's places. Agents on file stays at the same distance under the left column's first card, and at the same height. With you itself is 5px taller in the week state (459.5 vs 454.5): the 52px rows.

## Labels
- Renamed:
  - card titles and aria-labels: "With you" / "Expected back";
  - `FINISH.note`: "With you shows what to do from here." (FinishLine is not mounted today);
  - the Dash58 comments;
  - the tests: the page smoke, NU1, cu1, nextUp1.measure W4/W5.
- Left alone:
  - To-do's "Coming up" bucket (todoWs, taskDue, trayHead, calendarSections): a different thing.
  - Discover's "Coming up" queue.
  - Housekeeping's "Coming up" heading.
  - Contact card's "Next up" step.
  - Smart Import's "Coming up:".
  - `dashList` `LIST_LABEL.coming`: the phone reads it.
  - dashV2.measure / dashV58.measure: older measures that already check what the card no longer is.

## Deferred
- Closing the gap in false premise 1 (the task engine's grace, or Birds-eye's clock), so the footnote holds from day one.
- The tour does not name either card; nothing to change.
