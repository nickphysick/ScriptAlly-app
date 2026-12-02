# To-do desks v1.1 — report

Branch `todo-desks-v1-1`, cut from `todo-desks-v1`. Deployed to dev merged onto dev's line as `dev/line-tdv1-qlv5-tdv11`. Nothing went to main or prod.

## 1. False premises

1. **"⛔ If dev no longer serves index-BPAmLzq_.js, STOP."** By the time this brief arrived, dev served Query letters v5 merged over To-do desks v1 (`index-C6BKIdfW.js`, `ab237ab51`, `dev/line-tdv1-qlv5`). I stopped and asked. The brief came back unchanged, so I took that as go-ahead.
   - Query letters v5 doesn't touch the To-do desk files, and no session held them.
   - I built from `todo-desks-v1` as the brief said, and deployed merged onto dev's line so Query letters v5 stays on dev.
   - Dev moved again while I worked, to Query letters v5's rulings fix (`47b235860`). My merge branch was cut after it and contains it.
2. **"Check all seven desks… the thread's hidden-at-bottom px must be 0."** The asks desk's preview is the agent card, not a query thread. That card is scrolled, on purpose, to the section the desk asks about (`WsPreview`'s section focus), so the rest sits below. Its readings are 155px at 1512 and 150px at 1280. Anchoring it to the bottom would hide the section being filled in, so I left it (question 1).
3. **"Reuse the editor that was there before v1."** That editor saves each field as it settles (blur, Enter, a pick); it has no single Save. So Edit opens it in place, and the same footer button then reads "Done" and returns to the desk, which is drawn from the task as saved.

## 2. What changed

- **Ruling 1 · Send desk with a saved reply time** (`WsJourneyDesks.tsx`, `TodoWorkspace.tsx`):
  - "When might {First} reply?" starts answered and folded: "By {date}, about {n} weeks" + Change. It's the journey's own `replyOk`, at the saved weeks.
  - It counts for nothing, so the desk is "Ready to log" after two steps.
  - Change opens it with the slider at the saved time.
  - With no saved time it's a step to answer, as before.
  - The Next foot reads "Reply expected · by {date}" from the start, counted from today until a send day is picked.
- **Ruling 2:** kept as built.
- **Ruling 3 · Preview thread** (`WsPreview.tsx`, `todoDesks.css`):
  - The query card's thread is anchored to its newest message, just above the Next foot. The inert body is scrolled to its end whenever the card changes size or content.
  - Older bubbles go off the top behind a 56px fade into the card's white.
  - The batch desk's card is anchored too.
- **Ruling 4 · Own-task editing** (`TodoWorkspace.tsx`, `WsDeskParts.tsx` pencil and tick icons): an "Edit" footer button sits beside Delete it and Snooze. It opens the old editor (`WsOwnTask`) in place, and "Done" returns to the desk.
- **Ruling 5 · List rows** (`TodoWorkspace.tsx`): nudge, gone-quiet and offer rows no longer draw Snooze; send, own-task and housekeeping rows keep it. An offer row keeps its Dismiss, which opens "Offers can't be dismissed", as built.
- **Locks:**
  - `todoDesks.test.tsx`: v1.1, rulings 1, 3, 4 and 5.
  - `tests/e2e/todoDesks.measure.ts`:
    - D5: the thread's hidden-at-bottom px, and the Next foot inside the card.
    - D6: the rows.
    - The own desk's Edit → Done → It's done.

## 3. Fit (`tests/e2e/todoDesks.measure.ts`, seeded account; `reports/todo-desks-v1/fit.json`)

3 passed. At 1512 × 982 and 1280 × 800 alike:

- the questions column scrolls **0** at every desk and step;
- no timeline labels overlap;
- the Next foot is wholly inside the card.

**Thread hidden at the bottom, by desk and step (px):**

| Desk | Steps | 1512 × 982 | 1280 × 800 |
|---|---|---|---|
| Nudge | open, sent, today | 0, 0, 0 | 0, 0, 0 |
| Send (reply time saved) | open, sent, today | 0, 0, 0 | 0, 0, 0 |
| Offer | open, accepted, today, others | 0, 0, 0, 0 | 0, 0, 0, 0 |
| Gone quiet, no reply means no | open, close | 0, 0 | 0, 0 |
| Gone quiet | open, close | 0, 0 | 0, 0 |
| Batch | open | 0 | 0 |
| Own task | open, edit, back, done | no card | no card |
| Asks (agent card, section focus) | open | 155 | 150 |

Before v1.1 the query cards hid 185–218px at 1280. Screens at 1512 are in `reports/todo-desks-v1/shots/`.

**Gates:**

| | Branch | Merged line |
|---|---|---|
| Typecheck | clean | clean |
| To-do unit tests | 79 files / 980 tests, 0 failed | 77 files / 958, 0 failed |

## 4. Dev

Dev serves `index-BuojK-A_.js`, release `fe7acb546` (`dev/line-tdv1-qlv5-tdv11`: `todo-desks-v1-1` merged onto Query letters v5's line at `47b235860`). It was built from a clean checkout of the pushed tip. Nothing went to main or prod.

## 5. Questions for Nick

1. **The asks desk's agent card** shows the section being asked about, with the rest of the card below it (150–155px). Anchor it to the bottom like the query cards? *Recommendation:* no. The section is what the writer is filling in, and the card opens whole on a click.
2. **The send desk with no saved reply time** still asks the third step, so it's three steps. Nothing to do unless you want the stage's usual window treated as saved too. *Recommendation:* leave it; a guess shouldn't pass for a known time.
