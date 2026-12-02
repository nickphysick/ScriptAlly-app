# Desktop Birds-eye v1.4.2 — ink offer, slim piles, soft "!", bars that follow the piles, "Expect reply by"

2 Dec 2026. Branch `desktop-birds-eye-world-v1-4-2`, cut from 495489891 (dev's line `dev/line-tsv3-dbw14-dbw141-tsv31`, which carries v1.4.1 b2549bd87). Not merged. Ref `design-refs/desktop-birds-eye-world-v12.html` (SHA256 c5b20cce…df61, matched).

Dev: https://scriptally-dev.web.app serves `index-8wObtN3e.js`, release 6d4191461, branch `dev/line-tsv32-dbw142` (v1.4.2 merged onto To-do start v3.2's line, `dev/line-tsv3-dbw14-dbw141-tsv31-tsv32`, which dev moved to while this was being built; no file changed on both sides).

## Commits

| Commit | What |
|---|---|
| 71f812fff | Phase 1 — the offer, in ink (lib/deskBars; `dbSegs` deleted; the ref) |
| a28ff4e93 | Phase 2 — slim pile lines (`SW172` moved to lib/smart172) |
| 52386e4c3 | Phase 3 — the soft "!" |
| 347ad6df1 | Phase 4 — undated queries that have gone quiet |
| 5e8de9cca | Phase 5 — bars after a logged nudge |
| 11252c5ef | Phase 6 — "Expect reply by", and the hawk's counts |
| c9f7b6bb6 | the measurement, one finish (pile line over the column), the decisions |
| 01dcb216a | World / V142 specs follow the pile lines and Closed folded |
| 9400b6116 | a nudge the classifier does not count moves no date (found on live) |
| (this) | report and screens |

## Gates against the baseline

| | Baseline (495489891) | v1.4.2 |
|---|---|---|
| tsc | clean | clean |
| build | clean (chunk-size note only) | clean |
| Vitest | 14,164 passed, 4 failed, 4 skipped | 14,194 passed, 0 failed, 4 skipped |

The baseline's 4 failures were whole-tree source scans that ran out of time while two type-checks shared the machine; re-run alone they hit the same 5s limit while the other tsc was still going. None of them touch this work. v1.4.2's run had none.

e2e: V142 green on the emulator (87 readings per size) and on live dev (157 per size); V14 178 per size, V141 33 per size, World 6/6, Fit 2/2 green on the emulator. rs16 all green but R8, which was red before this work (its snapshot predates the navy offer).

## Step 0

**False premises first**
- The brief's pile order matches the List's; the panel's ring lists Nudge due before Reply date needed. The List's order is used.
- After a nudge, the classifier never shows Nudge due. Once the nudge's new date passes, it goes straight to Consider closing. So a nudged query never gets the soft "!": it is navy or nothing.
- Only one nudge reaches the classifier: the query's own `lastNudgeSentDate`. "Several nudges" exist only in the activity log. On live dev, 7 of the 8 queries with a logged nudge have a nudge the classifier does not count (no `lastNudgeSentDate`, or an older one).

**1.** The ref hash matched. Dev served 495489891 (`dev/line-tsv3-dbw14-dbw141-tsv31`), which contains v1.4.1 (b2549bd87).

**2.** The bar was drawn in `DeskBirds.tsx` `bar()` from the phone's engine (lib/birdsWorld `rowSegs`), trimmed by lib/deskBirds `dbSegs`, `dbPieceEnd` and `dbPieceBox`. It read:
- `BwRow.due`, the stored reply date (`expectedMs` through lib/qc150 `beLine`);
- the writer's quiet weeks, through `isGoneQuiet`;
- `isNoDate`, for the dashed tail.

It did not read the classifier (`stand172`, `nextMs172`) or any logged nudge. The "!" was navy for every query past its date.

**3.** The shared Next-text function is `nextCell172` (`replyLead172`), read by:
- the List row (QcRow170);
- Birds-eye's words (`birdsWords`) and tooltip (`birdsFull`);
- Birds-eye's card (`birdsCard`);
- the Responses card and its example (QcCard173).

The phone's in-bar words (`aheadLead`) and the day words (`dayState`) have their own copies.

**4. Populations**

| | Live dev (harness, 88 queries) | Seeded (emulator campaign `v142`, 35) |
|---|---|---|
| (a) undated, in Consider closing | 2: Daniel O’Rourke, Priya Raman | 1: Kit Marlowe |
| (b) nudged, a new reply date after the nudge | 1 counted (Imogen Farr), and it has passed | Clara Whitlock (date 20 Dec), Hugo Sand (two logged nudges, date 20 Dec), Ines Duarte (new date passed) |
| An offer past its answer-by date | 0 | 1: Marta Lind (6 days over) |

Neither live dev nor the seeded campaign had an offer past its date, or a query nudged more than once. I seeded them into a new campaign, `v142`: an offer 6 days past its answer-by date (Marta Lind) and a query nudged twice (Hugo Sand), both nudges in the activity log.

## Measured — before (live v1.4.1) → after (live v1.4.2), 1440×900 and 1280×800

The two sizes read the same. Screens are in `before-live/`, `live/` and `emulator/`: `opening-*`, `close-*`, `piles-*`, and `row-*` for each population, at the opening view and at a close zoom.

**Offer (Phase 1)**
- Live, both offers have no answer-by date (Noah Bright, Tom Ellery):
  - before: the navy stopped at today, with the words beside it in body colour;
  - after: solid ink to today with the sheen, white words inside with no halo, contrast 11.5:1, no "!".
- Seeded, inside its date (Callum Reid, +5; Harriet Vance, +11): solid ink running past today to the date, with the sheen. At the opening view the words don't fit, so they sit beside it in body colour. At a close zoom they are white inside it, 11.5:1.
- Seeded, past its date (Marta Lind, −6): ink to the date, then the pinstripe to today, with nothing right of today. The "!" is white with an ink ring, at the date. Words white, 11.5:1. No sheen.
- Reduced motion: the sheen's animation is "none" and holds at 40%.

**Pile lines (Phase 2)**
- Before: five sub-headings of 34px each, 170px in total; with the three headings (132px), 302px.
- After: five lines of 24px each, 120px in total; with the headings, 252px. That is 50px less on a campaign of 30 or more queries.
- Closed opens folded on every visit.

**"!" (Phase 3)**

| | Before | After |
|---|---|---|
| Live, 1–13 days over | Hester Blaine (1 day): navy | soft |
| Live, Nudge due (2) | navy | navy |
| Live, Consider closing (43) | navy | navy |
| Live, Materials requested (2) | navy | navy |
| Seeded, 1–13 days over | Oskar Nyman (13), Bea Achterberg (1): navy (v1.4.1 run) | soft |
| Seeded, Nudge due (4), Consider closing (7), Materials (2) | navy | navy |
| Seeded, the offer past its date | — | ink-ringed |

**Undated gone quiet (Phase 4)**
- Live, Daniel O’Rourke:
  - before: the no-date bar from 165 days ago to today, with the dashed tail;
  - after: stage to 81 days ago, then hatched and fading to today.
- Live, Priya Raman: the same, crossing 70 days ago.
- Seeded, Kit Marlowe: crosses 16 days ago.
- All three after: no tail, nothing past today, no "!".

**Nudged (Phase 5)**
- Seeded, Clara Whitlock (No action needed):
  - nudged 22 Nov (10 days ago); new date 20 Dec, which is what the List and the bar's words say;
  - the hatch from the old date stops at the nudge, and the bar runs solid past today to 20 Dec;
  - tooltip on 24 Nov: "Waiting, expect reply by 20 Dec".
- Seeded, Hugo Sand (two logged nudges, 70 and 10 days ago): each restarts the bar, with a mark at each. The middle date it waited on was 42 days ago. Tooltip on 24 Nov: as above.
- Seeded, Ines Duarte (Consider closing):
  - nudged 40 days ago; new date 20 Nov, now passed;
  - the bar is solid from the nudge to 20 Nov, then the "!" and the quiet fade;
  - tooltip on 25 Oct: "Waiting, expect reply by 20 Nov".
- Live, Imogen Farr (the one nudge the classifier counts there):
  - restarts at 103 days ago; tooltip on 23 Aug: "Waiting, expect reply by 16 Oct";
  - a later logged nudge (99 days ago) is marked only.
- Live, the other seven nudged queries: marked only, because the classifier doesn't count their nudge (see below). Their bars keep to the classifier's date and words.

**Wording (Phase 6)**
- No "They reply by" on any live or seeded List row or bar.
- In `src`, the only remaining matches are two comments that name the old words.
- Changed: `replyLead172`, `birdsCard` ("Expect a reply by 6 December, in 4 days."), `aheadLead`, `dayState` and `dbDayState` ("Waiting, expect reply by …").
- The List row snapshot: its four cells only. e2e specs rs16, V12, V14 and V141 now match the new words.
- The Responses suite: all green except R8, which was already red.

**Hawk**

| | Panel | Hawk's first line |
|---|---|---|
| Live, before | 67 need you: 2 offers, 14 materials, 4 reply date, 2 nudge, 45 close | "16 things are waiting on you. The ball’s in your court." |
| Live, after | the same | "67 need you: 2 offers to answer, 14 to send, 4 to date and 47 to nudge or close." |
| Seeded | 24 need you: 3, 5, 4, 4, 8 | "24 need you: 3 offers to answer, 5 to send, 4 to date and 12 to nudge or close." |

## Chosen differently, and why

- **A logged nudge the classifier doesn't count is marked, but moves no date.** This was found on live: the first deploy restarted the bar at every logged nudge. On seven queries that drew solid stretches, with the tooltip saying "Waiting, expect reply by …", on dates the pile and the words don't use. Only nudges up to the classifier's own latest now restart the bar.
- **A superseded date has no "!".** After a nudge, the nudge's mark (the "!" in a ring) answers the old date, so the "!" appears only at the date the bar waits on now.
- **An offer with no answer-by date has the sheen.** The brief says "while the offer is open and inside its answer-by date". With no date it is never outside one.
- **Pile lines don't stick to the top.** The ref's `.sl` sticks on the left only; they scroll under the stuck Needs action heading. v1.4.1's sub-headings did stick.
- **Closed folds per visit, not per device.** Its fold is no longer stored. Needs action and No action needed keep theirs.
- **The hawk's other lines are counted from the piles:**
  - "waiting on you" is offers plus materials;
  - "due this week" is No action needed with the classifier's date 0–7 days ahead;
  - "gone quiet" names Consider closing's first query.
- **The phone's engine is untouched.** Closed bars and materials still start from `rowSegs`; the desktop's rules live in lib/deskBars.

## Data flag (not changed)

On the test account every repeated name is a separate query document with its own id. There are no duplicated rows. Marcus Reed has 5 queries:
- 4 to Reed & Partners, across Materials requested, Consider closing and Closed;
- 1 to Bloomsbury Quill, in Materials requested.

So an agent appearing twice, or in two piles, means two queries to that agent: on different manuscripts (the page shows every manuscript), or after an earlier one closed. Nick's "Marcus Reed (Bloomsbury Quill) twice" and "Jonathan Marsh in two piles" are most likely that, but his account wasn't read.

Separately, 7 of the 8 test-account queries with a logged nudge have no `lastNudgeSentDate` to match it, or an older one. The classifier ignores those nudges. That is a seeding or data question, left as it is.
