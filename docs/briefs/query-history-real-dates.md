# Brief: a query's history carries its real send day

4 Dec 2026 · from Feed live v1 Phase 4 (reports/feed-live-v1/REPORT.md) · **a brief, not a change**. Code references are to branch `feed-live-v1` (cbdb4472b). Dev observations are from scriptally-dev on 4 Dec. *Unverified* marks anything not shown from the code or seen on dev.

## The problem in one line

A query logged today as sent on an earlier day records **today** as its Queried event in its own history (`queries/{qid}/activity`). The picked day lives only on `Query.dateSent`. Every surface that reads the history dates the send wrong, and every later event is clamped after it.

## a. The send date

### Write paths

| Path | Queried entry's `createdAt` | Feed twin's `date` | `dateSent` |
|---|---|---|---|
| **`addQuery`** (src/lib/db.tsx ~2627–2685): the drawer's Log a query, Quick actions → Log a query, the Query Centre's create mode, the add-agent "Log a query to …" hand-off. All reach it | `new Date(nowMs)`: **the logging moment** (`seedActivities`, ~2640; `logDoc` copies `act.date`, ~2678) | the same moment | the picked day (~2604, `importedSentDate(q.dateSent, …)`) |
| `addQuery` with an advanced status | a second entry at `nowMs + 1` | same | picked day. Only an import passes an advanced status, and imports skip the seed (`seedsOwnHistory`), so this branch is unreachable from a live log *(per code)* |
| Imports (CSV, smart, email) | the file's sent date (`importRules.ts:215`; smartImportCommit.ts:119 `rung.ms`) | | the file's |
| Tracking card step edit (`planFix`, qc152Write.ts ~330) | moves the entry to **noon of the new day** | moves too | **not written** (no `dateSent` in qc152Write.ts) |
| Edit Query drawer (`commitQueryEdits`, saveQueryEdits.ts) | *unverified* whether the root rung moves | | writes `dateSent` (`dateSentMs`) |

Only `addQuery` produces the mismatch, and it does so on every log with an earlier day.

### What each surface reads, today and with the fix

For a query with `dateSent` 27 Nov and a Queried entry at 4 Dec 09:10 (seen on dev: Feedlive Second).

| Surface | Reads | Shows today | If the entry were 27 Nov (noon) |
|---|---|---|---|
| **Tracking card** (reading pane `QueryTimeline.tsx:253–301`; the card thread `qcCardView.ts:74–76` → `buildThread`) | the log's `createdAt`. It falls back to `dateSent` only when no Queried entry exists (:262–264) | **"You sent … 4 Dec"** (seen on dev) | 27 Nov |
| Tracking card, "With the agent since" (`qcard169.ts:53–65` `sinceLine`) | the latest step of the current status | **"With the agent since 4 Dec"** (seen on dev) | 27 Nov |
| Tracking card, "First queried" (`qcCardView.ts:258` → `qcSummary.ts:207`) | `dateSent` | 27 Nov | 27 Nov |
| **Query card journeys** (Nudge/Close/Offer journeys; `cjClose.tsx:31`) | `dateSent` (log only as a fallback) | 27 Nov | 27 Nov |
| **Birds-eye** (`qcStages.ts:97`, `qcSummary.ts:207/215`, `birdsWorld.ts:90–92`) | `dateSent` for the Queried stage. `lastMs` (qcSummary.ts:214) takes `lastStatusChange` | 27 Nov. Only "by activity" ordering sees 4 Dec | 27 Nov; ordering by the real day |
| **The chart** (`oneScreen.ts:72` `sentAt`, used by `dailyLedger` and `dash2.ts`) | `dateSent` | 27 Nov | 27 Nov |
| **With you / Expected back** (`qcSummary.ts:168–176` `expectedFor`; `responseDeadline.ts:37`) | `dateSent` (and later send dates) | 27 Nov + the agent's weeks | unchanged |
| **Analytics** (`analytics.ts:288`, `analyticsV26.ts`, `analyticsModel.ts`) | `dateSent` (`row.sentMs`) | 27 Nov | unchanged |
| Derived `lastStatusChange` (recomputeFields.ts:106/127 ← `deriveLastStatusChange`, queryDerivation.ts:216) | the latest status entry's time | 4 Dec (while only Queried) | 27 Nov noon |
| The Dashboard feed (Feed live v1 `realAt`, dashFeed.ts) | `dateSent` where earlier than the row's `date` | 27 Nov (a workaround for exactly this) | 27 Nov, and the workaround becomes redundant |

So the send date itself is wrong only on the Tracking surfaces and in `lastStatusChange`. The larger damage is the knock-on (b), which reaches every derived reply date.

*Unverified:* the exact lines that render the journeys' "N days ago" figure (they read `dateSent`-based times per `cjClose.tsx:31`); the source of `responseDeadline`'s `dead` in `addQuery`.

## b. The knock-on: a later reply is pushed after the logging moment

On dev on 4 Dec, Feedlive Second was logged at 09:10 as sent on Fri 27 Nov. A partial request was then recorded for Tue 1 Dec. The Record-a-response picker then listed the query as "Partial requested **4 Dec**", and the Tracking preview read "Feedlive asked for a partial · 4 Dec".

**Where the ordering is enforced:** every LIVE write that adds an event to a query's log clamps the event's time to at least 1 ms after the log's latest entry.

| Clamp | Used by |
|---|---|
| `monotonicEventTime` (src/lib/recomputeQuery.ts:36–40): `Math.max(desiredMillis, latest + 1)` over every `queries/{qid}/activity` doc | `recordQueryResponse` (recordResponse.ts:352) and the status/materials-sent path in db.tsx (~2955) |
| `stepTime` (src/lib/qc152Write.ts:140–144): the picked day at local noon, then `Math.max(noon, latest + 1)` | the Query Centre composer's `planRecord`: nudge, told, sends, replies |
| emailImportCommit.ts:160–166: only UNDATED steps are ordered after the latest existing entry; dated steps keep their dates | the email import into a matched query |

**Why it exists** (the comment on `monotonicEventTime`): "under derivation, ordering IS the status". `recomputeQuery` takes the latest entry by `byEventOrder` (time, then id, then index) as the query's status. A date-only pick lands at midnight or noon, so an event picked for the same day as an earlier clock-time entry would sort before it and derive the wrong status. The clamp is the guard.

**The knock-on is the clamp doing its job against a wrong input.** The Queried entry says 4 Dec 09:10, so any reply picked for an earlier day is pushed to 09:10:00.001 on 4 Dec. `recomputeQuery` then derives `partialRequestedDate` (and the rest) from that pushed time. The clamp is not the bug; the seed's `createdAt` is. Fix the seed and the clamp lets a 1 Dec reply stand at 1 Dec.

## c. The day count: 888 against 887

| Surface | Calculation | William Tan, closed 4 Dec | Nudge, 2 Dec |
|---|---|---|---|
| Feed (`elapsedClause`, src/lib/dashFeed.ts:213–222) | `Math.round(ms / DAY)` on the raw gap between the send anchor (`dateSent`) and the event's real time | **888** | **886** |
| Journeys (`daysSince`, src/lib/queryActions/respondStages.ts:318; the same in src/lib/nextUp.ts:65; the thread's `waitWords` via qcThread152.ts) | `Math.round((startOfDay(now) − startOfDay(from)) / DAY)`: whole calendar days | **887** | **885** |

Calendar days: 30 Jun 2024 → 4 Dec 2026 is 887; → 2 Dec 2026 is 885.

**The journeys are right.** "N days after you queried" is a count of days, and only calendar days give an answer that does not depend on the clock time either end was stored at. The feed's extra day comes from mixed times of day. The composer stamps its events at local noon of the picked day (`stepTime`), while a date-only `dateSent` is stored at midnight. The gap is then N + ½ day, and `Math.round` rounds the half up. 4 Dec 12:00 − 30 Jun 00:00 = 887.5 → 888; 2 Dec 12:00 − 30 Jun 00:00 = 885.5 → 886.
- *Unverified:* William Tan's stored `dateSent` string. That it is date-only (midnight) is inferred from the arithmetic matching both readings exactly; it was not read from Firestore.
- The fix belongs to the feed alone: count calendar days in `elapsedClause`'s day branch, keeping the minute and hour branches for gaps under a day. It is independent of the options below and touches `feedSentence.test.ts` / `feedLive.test.ts` only. It changes copy the brief called fixed ("elapsedClause … must not change"), so it needs Nick's word.

## d. Existing rows: the shapes of a query's send record

| # | Shape | Queried entry `createdAt` vs `dateSent` | Wrong today? |
|---|---|---|---|
| S1 | Logged live, sent "Today" | same day (entry at the logging time, `dateSent` the same day) | No |
| S2 | Logged live with an earlier day (Yesterday / calendar), through the drawer, Quick actions or the Query Centre's create mode (all reach `addQuery`) | entry = logging moment; `dateSent` = the picked day | **Yes**: the subject of this brief |
| S3 | Imported (CSV, smart import, email import) | entry from the file's sent date (`importRules.ts:215`, `assignTimes`); `addQuery` seeds nothing for an import (`seedsOwnHistory`) | No (per code; not checked row by row) |
| S4 | S2 corrected by hand on the Tracking card (step edit → `planFix`) | entry moved to noon of the new day, but `planFix` never writes `dateSent` (no `dateSent` anywhere in qc152Write.ts) | Mixed: the log is right; `dateSent` keeps whatever it held |
| S5 | Corrected in the Edit Query drawer (`commitQueryEdits`, `dateSentMs`) | writes `dateSent`, and may edit the root entry (*unverified* whether the root rung's `createdAt` moves with it) | Unverified |
| S6 | Old queries with no Queried entry in the log | the reading pane synthesises one from `dateSent` (QueryTimeline.tsx:264) | Displays right; derivation has no send rung |
| S7 | Demo / practice fixtures (`seeds.ts`, `practiceQuery.ts`) | built with explicit dates | Not user data |

**How many of each on the dev harness account: not counted.** Counting needs a read of every query's log on dev (`ALLOW_LIVE_FIRESTORE=1`), and this pass ran no script against Firestore. A dry-run counter is step 1 of the recommended option.

**The cheapest honest option for existing rows on a test account: repair nothing in place, and say so.**
- Ship the write fix, so every query logged from then on is right.
- Run the dry-run counter once and write the count of S2 rows into the report.
- Let those rows age out of the 30-day feed window, or re-seed the harness from `tests/emulator-seed/harness.json` when it next needs refreshing.
- A migration script for a test account costs a guarded write path, a red-before, an undo and a dev rules check, for data with no users. Only if Nick wants the harness clean now: a one-off script that, for each S2 query, moves the Queried entry (and its feed twin) to noon of `dateSent` where that is earlier and no other entry lies between, then recomputes.

## e. Options

### A. Seed the Queried entry at the picked day (write side) — **recommended**
`addQuery`'s seed takes its time from the picked day, not `nowMs`:
- if the picked day is today, the logging moment, as now;
- if earlier, noon of the picked day, the composer's convention (`stepTime`);
- never later than now.

The feed twin's `date` follows, and `recordedAt` still says when it was logged.

- **Blast radius:**
  - `addQuery` only, one function.
  - The input to `recomputeQuery` changes for new queries only. That is a write to "anything deriving dates", so it needs Nick's explicit go.
  - Every surface in (a) then agrees.
  - The clamp in (b) lets a backdated reply keep its day.
  - The feed's `realAt` send fallback becomes redundant but harmless; keep it for old rows.
  - No rules change: same fields, different values.
- **Tests to change or add** (*which assertions break is unverified until run*):
  - `querySentRung.test.ts` (the seed's shape);
  - `createUndo.test.ts`, `queryStatusWriters.test.ts` and `queryCentreMoment.test.ts` (they drive `addQuery`);
  - `feedLiveStamp.test.ts` (its regex on `seedActivities`' head);
  - `dashFeedDrawer.test.ts` / `feedLive.test.ts` cases built on the seed being dated at logging.
  - New lock: a query logged for 27 Nov derives `lastStatusChange` 27 Nov, and a 1 Dec reply derives `partialRequestedDate` 1 Dec. Red before, green after.
- **Companion (small, same pass):** `planFix` writes `dateSent` when the Queried step is moved on the Tracking card, so shape S4 stops drifting. Tests: the qc152 write specs.

### B. Read side: Tracking reads `dateSent` for the send
`QueryTimeline` and `qcCardView` take the Queried rung's date from `dateSent`.

- **Blast radius:** the Tracking card only.
- **Does not fix the knock-on:** the log is still 4 Dec, so a 1 Dec reply is still clamped and derived as 4 Dec. The card would then show a send on 27 Nov followed by a request on 4 Dec that was really 1 Dec.
- It also touches the Tracking timeline, which has its own locks (qcCardView / QueryTimeline specs).

### C. Leave it
The harness is a test account, with no users.

- **Blast radius:** none.
- **Costs:**
  - every backdated log keeps the wrong Tracking date and clamps later replies;
  - the feed keeps its `realAt` workaround;
  - Phase 4 check 6 can only pass on a query with a real history.

### D. Repair existing rows (in addition to A, never alone)
A guarded one-off script moves each S2 Queried entry to noon of `dateSent`, then recomputes.

- **Blast radius:** the dev harness data.
- **Tests:** a dry-run mode, a red-before on a fixture, and an undo record.
- Per (d), not worth it on a test account: count, don't repair.

### Recommendation
**A, with the `planFix` companion. Existing rows: count, don't repair.**

It is the only option that fixes the input every derivation reads, so the send date and the knock-on are fixed together. It is one function, for new data only, with no rules change. It needs Nick's go, because it changes what `recomputeQuery` is fed.

The day-count fix in (c) is separate and smaller. It is the feed's `elapsedClause` only, and it needs a go because that copy was called fixed.
