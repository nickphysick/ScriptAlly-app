# Feed live v1 — the Dashboard activity feed shows what the writer did, when they did it

Branch `feed-live-v1`, NOT merged. Dev serves `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f` (8ed4dd393 = the fl1 line + the Phase 4 fix), bundle `index-MDxhDtKQ.js`.

## False premises (named before any fix)

1. **The base line.** The brief named `dev/line-vv7-atf31-cfp1-vv7r` (87eaa7876) as the line dev serves. By the time this run started, dev served `…-atf32-cfp11` (bd9b64234, `index-BkaYF2lK.js`), so the branch was cut from that. Dev moved again during the run, to `…-cfp11-dcu1` (980b37ca6, `index--wZG1vWy.js`, Dashboard clean-up v1). The deploy line merges this branch onto that line.
   - ⚠️ **Something else is missing from dev.** `dev/line-…-atf32-vv7f` (dc0ae4b2f, the Versions v7 round-3 follow-ups) is **not** an ancestor of the line dev serves. The cfp11 deploy replaced it, so those follow-ups have been off dev since about 21:54 on 3 Dec. This run did not put them back (another stream's work). **Owner: Nick / the Versions v7 stream.**
2. **P2 only half holds.** "Every event whose day the writer picks … reaches the activity as `date`" is true for the nudge, the response, materials sent and status changes. It is **not** true for **Log a query**: `addQuery`'s seed activity is dated at the moment of logging (`new Date(nowMs)`), and the picked day lives on `Query.dateSent`. That is why first visit v1's `honestDates` existed. So the real day of a send is "its `date`, or the query's `dateSent` where that is earlier" (the honest reading kept as `realAt`). Changing the seed's `date` would change `recomputeQuery`'s input, which is on the do-not-touch list.
3. **`isValidActivity` is not an allowlist.** It checks the shape of the keys it names and denies nothing it does not name, so a create carrying `recordedAt` was never refused. Only the activities UPDATE allowlist (`affectedKeys().hasOnly`) refused it. The rules red-before shows exactly this: 3 cases red, not 6.
4. **There is no "clock aid" in the repo** (no `__SA_NOW` or similar; grepped `src` and `tests/e2e`). The nearest is Playwright's `page.clock`, which FW-J uses.
5. **The examples' "9 weeks" / "12 weeks"** are illustrative. `elapsedClause` speaks in days past 24 hours ("63 days after you queried"), and the brief says it must not change, so it doesn't.

## Step 0

### Write sites (every write to `users/{uid}/activities`)

| Site | Trigger | `date` takes | Class |
|---|---|---|---|
| `lib/activityWrite.ts` `writeActivity` | behind `addActivity` and `agentCardSave` | the caller's | LIVE by default; `{ historic: true }` opts out |
| `db.tsx` `addManuscript` → addActivity | add a manuscript (incl. Onboarding, Smart Import's manuscript) | now | LIVE |
| `db.tsx` `updateManuscript` → addActivity | edit a manuscript | now | LIVE |
| `db.tsx` `deleteManuscript` → addActivity | remove a manuscript | now | LIVE |
| `db.tsx` `addAgent` → addActivity (`act-added-agent-{id}`) | add an agent (Dashboard, Contact list, QC, phone, Scout; imports too, see note) | now | LIVE |
| `db.tsx` `updateAgent` / `saveAgentEdits` → addActivity | edit an agent | now | LIVE |
| `lib/agentCardSave.ts` → writeActivity | agent card save | now | LIVE |
| `db.tsx` `deleteAgent` → addActivity | remove an agent | now | LIVE |
| `db.tsx` `addQuery` seeds (batch) | Log a query, requery | **now** (picked day on `dateSent`) | LIVE; under `{ imported }` it seeds nothing |
| `db.tsx` `updateQueryStatus` (missed rungs) | status change, quick-rail close, To-do close | the picked day / now | LIVE |
| `db.tsx` `recordMaterialsSent` | partial / full sent | picked day (`sentISO`) | LIVE |
| `db.tsx` `logNudge` twin → addActivity | Log a nudge | picked day (`eventDate`) | LIVE |
| `db.tsx` `recordAgentReply` → addActivity | a reply that moves nothing | picked day | LIVE |
| `db.tsx` `recordOfferDecision` → addActivity | offer accepted / declined | picked day | LIVE |
| `lib/recordResponse.ts` legacy twin | Record a response (journeys, Queries.tsx, phone) | now (log entry has the picked day) | LIVE |
| `lib/saveQueryEdits.ts` appends | a correction that ADDS an event | the picked time | LIVE |
| `lib/queryActions/stepSaves.ts` `saveNudgeSent` | the journey's nudge step | picked day | LIVE |
| `lib/queryActions/stepSaves.ts` offer accepted | the offer journey's accept | now | LIVE |
| `OfferJourney.tsx` offer call | book a call | now | LIVE |
| `ImportCsv.tsx` activities import → addActivity | template import, history rows | the row's own date | HISTORIC |
| `lib/importEvent.ts` `writeImportEvent` | the import's own row | the import's start | HISTORIC (unchanged) |
| `lib/smartImportCommit.ts` | Smart Import (deletes the per-row feed rows `addAgent`/`addQuery` made, then writes the import event) | n/a | HISTORIC |
| `lib/emailImportCommit.ts` feed batch | paste an email | each rung's real date | HISTORIC, by the repo's own lock: `importNoClock.test.ts` ("nothing written holds the clock"). I had first classed it LIVE; that lock went red, so it was reverted. |
| `db.tsx` `editActivity` / `moveActivity` / `deleteActivities` undo | corrections, moves, restores | carried | not a create: carries the stored row unchanged |
| `lib/nudgeUndo.ts`, `entryDeleteWrite.ts`, `scoutStore.ts`, `cascade` | deletes only | n/a | none |

`functions/` writes no activity. No site was left unclassed.

Note: imports call `addAgent`/`addManuscript` with `bypassLimits`, and those narrations are stamped. Their `date` is "now" anyway, so placement is unchanged. Smart Import deletes those rows after the import, and the template import deletes its agents' Added rows.

### Surfaces

| Surface | `feedEntries` call | `now` it passes (before → after) | Windows / counts |
|---|---|---|---|
| `dashboard/f1/F1Feed` (the Dashboard's feed column) | `{ now, from: f1From(now, windows) }`, was `honestDates: true` | Dash58's mount clock → `useMinuteClock(activities)` | `f1From` (7-day calendar windows), `hasEarlier` (was `a.date`, now `feedAt`), `f1Days`/`dayHeading` group by `e.at` |
| `dashboard/v58/Dash58Feed` (the drawer) | `{ now, from }`, was `honestDates` (default false) | **not mounted** (no importer) | `defaultFrom`, `earlierWindow`, `hasEarlier` (now `feedAt`), `drawerDays`, `drawerSummary` |
| `phone/v5/TodayV5` (phone Today, "Lately") | first 4 non-housekeeping rows, was `honestDates: true` | the shell's per-route `v3Now` → its own `useMinuteClock(activities)` | `dayMonth(e.at)` |
| `lib/dashFeedDrawer` `todayCount` (the "{n} today" count) | n/a | n/a | `midnight(e.at)`, so it follows `feedAt`. No live caller found. |
| `isNew` / `seenAt` | in `feedEntries` | n/a | every caller passes `seenAt: null`; reads `t` = `feedAt` |
| `lib/manuscriptShelf` | its own loop over `describeEvent` | n/a | not the Dashboard feed; out of scope, byte-identical (the new argument is optional) |

### Rules reading

- `isValidActivity`: a shape check on named keys, so an optional `recordedAt` needs `(!data.keys().hasAny(['recordedAt']) || (data.recordedAt is string && data.recordedAt.size() <= 64))`.
- The update allowlist: `'recordedAt'` added to `hasOnly([...])`. The client never changes it (an edit or move spreads the stored row; `feedLiveStamp.test.ts` asserts no edit path names it). It is allowed so a set over an existing row cannot be refused on that key.
- Size: 131,445 → 131,978 bytes (Firestore's limit is 256 KB). The rule adds one condition to `isValidActivity`'s chain.

### Sentence forms (the runs, `X` = person, `T` = title)

From `describeEvent` (lib/dashFeed): queried `You sent your query for |T| to |X` / `You queried |X`; partial asked `X| asked for a partial[ of |T]`; partial sent `You sent the partial[ of |T]| to |X`; full asked / sent; R&R `X| asked you to revise and resubmit[ |T]`; resubmitted; offer `X| offered to represent |T|you`; signed / offer accepted `You accepted the offer from |X[| for |T]`; withdrew `You withdrew your query[ for |T]| from |X`; declined `You declined the offer from |X[ for T]`; closed by the writer `You closed your query| to |X[ for T]| after N without a reply` / `| without a reply`; closed, app possible `Your query| to |X[ for T]| closed without a reply`; nudge `You nudged |X[, N after you queried]`; holding reply `X| sent a holding reply[ about |T]`; told `You told N other agent(s) about the offer from |X`; call `You booked a call with |X[ about |T]`; the trailing `, N after you queried`; the fallback (the stored `description`).
From `dashF1Feed`: request `X| asked for the full manuscript / a partial / you to revise and resubmit`; offer `You signed with |X` / `X| offered to represent |T`; sent `Your full manuscript is with |X` / `Your partial is with |X`; sent together `You sent your query for |T| to |A|, |B| and |C` / `You queried …`.
From `feedHouse` (housekeeping, never dated): added / removed / renamed / moved / marked / updated.

### Red-before (today's code, 3 Dec, before any edit)

```
× 6a — an Agent Added row dated one minute after `now` shows   → expected [] to deeply equal [ 'act-added-agent-ag1' ]
× 6b — a query-sent row dated today 12:00, `now` 09:00, Today  → expected [] to deeply equal [ 'Today' ]
× 6c — a nudge logged at 21:03 for today reads 9:03pm          → expected '12:00pm' to be '9:03pm'
× 6d — logged today 21:03 for Sat 28 Nov, in Today             → expected 'Sat 28 Nov' to be 'Today'
```
Each test first asserts its population is non-zero: the same row, moved to where the old code shows it, is in the feed (6a, 6b), or the row is present (6c, 6d).

## Phase 1 — record when it was logged · 6a173018b

Files: `src/types.ts`, `src/lib/recordedAt.ts` (new), `src/lib/activityWrite.ts`, `src/lib/db.tsx`, `src/lib/recordResponse.ts`, `src/lib/saveQueryEdits.ts`, `src/lib/queryActions/stepSaves.ts`, `src/components/queryActions/journeys/OfferJourney.tsx`, `src/components/ImportCsv.tsx`, `firestore.rules`, `tests/rules/feedLive.rules.test.ts` (new), `src/lib/feedLiveStamp.test.ts` (new).

- `recordedNow()` is the one helper. `writeActivity` strips any caller value and stamps its own unless `{ historic: true }`.
- Rules: `npm run test:rules` gave 582 passed, 12 skipped (11 files), feedLive 6/6. Against the rules before this commit (`SA_RULES_FILE=<old>`): red on the non-string, over-64 and set-that-changes-it cases. Create-with-it passed even then (premise 3).
- `date` untouched: the full suite at the end is green apart from the baseline red.

## Phase 2 — the feed runs on the logged time; the clock moves · 52c17000b

Files: `src/lib/feedAt.ts` (new), `src/lib/useMinuteClock.ts` (new), `src/lib/dashFeed.ts`, `src/lib/feedHouse.ts`, `src/lib/dashF1Feed.ts`, `src/components/dashboard/f1/F1Feed.tsx`, `src/components/dashboard/v58/Dash58.tsx`, `src/components/dashboard/v58/Dash58Feed.tsx`, `src/components/phone/v5/TodayV5.tsx`, tests.

- `feedAt` places, orders (newest logged first), windows, marks new and folds bursts. The upper bound is `endOfToday(now)`.
- No clock: a row with no `recordedAt` whose `date` is exactly local noon gets `time: ""` and `noClock: true`; the F1 card and mini row draw no time and no " · ". No migration.
- **`honestDates` is REMOVED** (not left inert): placement is `feedAt` everywhere. Its honest reading survives as `FeedEntry.realAt`, which the elapsed clause and `met` read. The elapsed anchor is the one every mounted surface already used (`honestDates: true`), so the elapsed clauses are unchanged. One guard moved: `trustedElapsed`'s "now" is `max(now, realAt)`, because a row dated today at noon can now show at 09:00. Before, that row was hidden, so no shown clause changes.
- `useMinuteClock`: the minute floor, re-read on the activities change, at each minute boundary (+50ms) and on `visibilitychange` → visible. Dash58 uses it where `mountedAt` stood; the `now` prop wins. The phone's Today feed uses its own.
- **Superseded lock:** `dashEmptyStates.test.tsx` "a backdated send is not listed under Today". Under the baked decision the send sits on the day it was logged; the case now asserts `at` = 29 Oct and `realAt` = 15 Jun.
- Green: 6a, 6b, 6c, plus midnight rollover ("Today" → "Yesterday" with the clock past midnight, in `dayLabelFor` and `dayHeading`), order, both window bounds, `isNew`, the burst, elapsed and the no-clock card.
- **Render counts:** dev-only `window.__SA_RENDERS.dash58` / `.feed` (the MODE test is at the call site; the production bundle has 0 matches). By the code: before, the page rendered on prop changes only, and the feed rebuilt only when activities, queries, agents, manuscripts or the window changed. After, the same plus at most one render and one feed rebuild per minute (and one on return to the tab when the minute has moved). A write inside the same minute rebuilds the feed once (activities changed) and does not move `now`. Measured on the page in Phase 4 (below).

## Phase 3 — the sentence says when it really happened · 4f036bad9

Files: `src/lib/dashFeed.ts`, `src/lib/dashF1Feed.ts`, `src/components/shared/FeedSay.tsx`, `src/components/shared/feedSay.css`, `src/lib/feedLive.test.ts`.

- `realDayOn(realAt, at)` → `" on Sat 28 Nov"`, `" on Fri 28 Nov 2025"` when the year is not the logged day's year, or null on the same day.
- `describeEvent(…, on)` puts it straight after the main clause and its names, before any trailing clause. A stored-sentence fallback row takes it at its end. Housekeeping never does.
- F1: the open card's `top` and the collapsed `headline` carry it. Sends logged on one day share a row only when they also share a real day, and that row carries the day after the names. Stops, figures and the sub-line are unchanged.
- It is one run, `FeedSeg.when`. FeedSay draws it plain (no link, no `<b>`, no `<i>`), with its words in `<span class="fs-when">` (`white-space: nowrap`) and the leading space outside.

### Every form, before → after (logged today, real day Sat 28 Nov)

| Form | Before | After |
|---|---|---|
| queried, title | You sent your query for Tidewrack to Daniel Reyes | You sent your query for Tidewrack to Daniel Reyes on Sat 28 Nov |
| queried, no title | You queried Daniel Reyes | You queried Daniel Reyes on Sat 28 Nov |
| nudge | You nudged Anna Lindqvist, 63 days after you queried | You nudged Anna Lindqvist on Sat 28 Nov, 63 days after you queried |
| passed | Priya Hussain passed | Priya Hussain passed on Sat 28 Nov |
| passed, title | Priya Hussain passed on Tidewrack | Priya Hussain passed on Tidewrack on Sat 28 Nov ⚠️ reads twice "on"; see deferred |
| partial asked | Helen Ashby asked for a partial | Helen Ashby asked for a partial on Sat 28 Nov |
| partial sent | You sent the partial of Tidewrack to Helen Ashby | … to Helen Ashby on Sat 28 Nov |
| full asked | Helen Ashby asked for the full manuscript of Tidewrack, 63 days after you queried | … of Tidewrack on Sat 28 Nov, 63 days after you queried |
| full sent | You sent the full manuscript to Marcus Bell | You sent the full manuscript to Marcus Bell on Sat 28 Nov |
| R&R | Marcus Bell asked you to revise and resubmit Tidewrack | … Tidewrack on Sat 28 Nov |
| resubmitted | You sent the revised manuscript of Tidewrack to Marcus Bell | … to Marcus Bell on Sat 28 Nov |
| offer | Marcus Bell offered to represent Tidewrack | … Tidewrack on Sat 28 Nov |
| signed / offer accepted | You accepted the offer from Marcus Bell for Tidewrack | … for Tidewrack on Sat 28 Nov |
| withdrew | You withdrew your query for Tidewrack from Marcus Bell | … from Marcus Bell on Sat 28 Nov |
| declined | You declined the offer from Marcus Bell for Tidewrack | … for Tidewrack on Sat 28 Nov |
| closed by you | You closed your query to Tom Okafor after 84 days without a reply | You closed your query to Tom Okafor on Sat 28 Nov after 84 days without a reply |
| closed by you, no elapsed | You closed your query to Tom Okafor without a reply | You closed your query to Tom Okafor on Sat 28 Nov without a reply |
| closed, app possible | Your query to Tom Okafor for Tidewrack closed without a reply, 63 days after you queried | Your query to Tom Okafor for Tidewrack closed on Sat 28 Nov without a reply, 63 days after you queried |
| holding reply | Tom Okafor sent a holding reply about Tidewrack | … about Tidewrack on Sat 28 Nov |
| told | You told 3 other agents about the offer from Tom Okafor | … from Tom Okafor on Sat 28 Nov |
| call | You booked a call with Tom Okafor about Tidewrack | … about Tidewrack on Sat 28 Nov |
| stored sentence (fallback) | {description} | {description} on Sat 28 Nov |
| F1 request (open top / collapsed) | Anna Lindqvist asked for the full manuscript / Anna asked … | … on Tue 1 Dec |
| F1 offer | Marcus Bell offered to represent Tidewrack / You signed with Marcus Bell | … on Sat 28 Nov |
| F1 sent | Your full manuscript is with Marcus Bell | Your full manuscript is with Marcus Bell on Sat 28 Nov ⚠️ see deferred |
| F1 sent together | You sent your query for Tidewrack to Daniel Reyes and Anna Lindqvist | … and Anna Lindqvist on Sat 28 Nov |
| housekeeping (all) | unchanged | unchanged, never dated |

Same day: every form is byte-identical (asserted per form: no date run, same runs).

Test 6d green: logged today 21:03 for 28 Nov → Today's group, "You sent your query for Tidewrack to Anna Lindqvist on Sat 28 Nov", 9:03pm.

## Baseline against final

| Gate | Baseline (bd9b64234) | Final (4f036bad9) | Deploy line (f2a7eb2c5) |
|---|---|---|---|
| tsc (8 GB heap; the default heap runs out of memory) | 0 errors | 0 errors | 0 errors |
| vite build | ok | ok | `build:dev` ok, `index-sb54Ekk1.js` |
| Vitest | 2 failed / 14,335 passed / 3 skipped (1,031 files) | 1 failed / 14,415 passed / 3 skipped (1,033 files) | subset (lib, dashboard, phone, shared, test): only the same 1 |

The one red at both ends: `todoNudgeClosePhase6.test.ts` "Analytics reads the derived tasks before any stance". The baseline's second red (`statusMarksV3Sources` SM3-8) passed in the final run.

## Dev

- **Rules:** `firebase deploy --only firestore:rules --config firebase.dev.json --project scriptally-dev`, from a clean checkout of f2a7eb2c5. The release `updateTime` moved 2026-12-02T19:34:40Z → **2026-12-03T22:56:16Z** (ruleset c8447301). `rulesProbe.mjs` (new section "Feed live v1"): create with `recordedAt` ACCEPTED, a non-string DENIED, a set that changes it ACCEPTED. Every earlier vintage is still as expected (Controls entry ce1, query letters qlv5).
- **Hosting:** dev served `index--wZG1vWy.js` (checked inside the deploy command); after the deploy it serves **`index-sb54Ekk1.js`** = the build.

### Phase 4 checks (4 Dec, on dev, signed in as the harness writer)

The Dashboard was left open throughout. Other pages were reached by in-app navigation; every workspace page stays mounted, so the Dashboard was never unmounted. There was one deliberate reload, to load the fix below. Feed rows were read from `[data-df1="feedcol"]`.

| # | Check | Result |
|---|---|---|
| 1 | Add an agent from the Dashboard's own button | ✅ "Today · Friday 4 December" appeared at once: "You added Feedlive Probe to your contact list · 9:08am" |
| 2 | Edit an agent (agent fit, from the card) | ✅ "You updated Feedlive Probe's agent fit · 9:31am" in Today |
| 3a | Log a query for today, before noon | ✅ "You sent your query for Murphy's Day Out to Feedlive Probe · 9:09am", top of Today, no date clause |
| 3b | Log a query for today, after noon (page `Date` shim +5 h; there is no repo clock aid) | ✅ "… to Feedlive Third … · 2:27pm", top of Today. Same-day sends fold into one row, which predates Feed live; Feed live narrowed it to sends that share a real day. So this row also named the 9:09am Feedlive Probe send |
| 4 | Log a query dated last week (Fri 27 Nov) | ✅ "You sent your query for Murphy's Day Out to Feedlive Second **on Fri 27 Nov** · 9:10am", top of Today |
| 5 | Log a nudge dated two days ago (Wed 2 Dec), through the Query Centre | ❌ then ✅. First run: the row sat under **Wednesday 2 December with no clock**. Fixed (below); rerun: "You nudged William Tan **on Wed 2 Dec**, 886 days after you queried · 9:23am", top of Today |
| 6 | Record a response dated three days ago (Tue 1 Dec), from Quick actions | ❌ then ✅. First run: placed at the top of Today, but the card read "Partial asked: **Today**" with no date clause. Fixed (below); rerun: "Harriet Vane-Coe asked for the full manuscript **on Tue 1 Dec** · 9:22am", "Full asked: Tue" |
| 7 | Close a query (no reply, the Close journey) | ✅ "You closed your query to William Tan for Murphy's Day Out after 888 days without a reply · 9:25am", top of Today |
| 8 | Import a small sample tracker (2 agents, 2 queries, dated November) | ✅ Today gained exactly one row: "You imported your list: 2 agents and 2 queries for Murphy's Day Out · 9:26am". No row anywhere in the feed names either imported agent |

#### The fix the checks found · e8d21f366 (on dev as 8ed4dd393)

- **The Step 0 census missed a whole write path.** `src/lib/qc152Write.ts` (the Query Centre composer: nudge, told, partial/full/revised sent, every reply) builds its own feed rows. None carried `recordedAt`, so they were placed by `date` alone. `planRecord` now stamps the told row and every other row it appends. `planFix`'s edits spread the stored row, so they never restamp.
- **`recordResponse.ts` dated the reply's feed row at the moment of logging** (`date: new Date()`). That made `realAt` today, so the clause and the card's "Partial asked" were wrong. The row now carries `eventTime`, the time its own log entry carries, as `qc152Write` and `updateQueryStatus` already did. `recordedAt` still says when it was logged. This changes the stored `date` of new reply rows only; every other reader of that field already receives real-day dates from the other two writers.
- **The lock is now a scan.** `feedLiveStamp.test.ts` walks `src` for every file naming the `activities` collection. Each must be classed LIVE, via-helper, HISTORIC or no-create, or the test fails. Red before: 3 cases failed against the previous two files. The 25 specs covering both files: 466/466. tsc: 0.

#### Render counts (dev-only `window.__SA_RENDERS`)

| Window | dash58 | feed |
|---|---|---|
| Idle, 09:28:02 → 09:31:10 (188 s, three minute boundaries, tab visible) | 117 → 121 (+4) | 30 → 33 (+3) |
| One write: agent fit (no minute boundary) | 123 → 127 (+4) | 33 → 35 (+2) |
| One write: a recorded reply (new bundle) | 24 → 27 (+3) | 2 → 4 (+2) |
| The import (2 agents, 2 queries) | 36 → 104 (+68) | 8 → 25 (+17) |

The feed rebuilds once a minute when idle, as designed. Dash58 rendered one more time than the clock explains over the idle window. Its source is not the minute clock. **OPEN** (Nick, 4 Dec: leave it): the cause is unidentified, possibly a snapshot listener or another timer. Before Feed live the idle figure was 0 by construction (no clock); the cost is one feed rebuild per minute.

#### Seen on the way (pre-existing, not Feed live's, not changed)

- **A query logged for an earlier day is dated "today" in its own history.** addQuery's seed log entry is stamped at the moment of logging (false premise 2). The Tracking card shows "You sent … 4 Dec" for a query sent 27 Nov. The event-order clamp also pushes a later reply after that moment: a 1 Dec reply on that query was derived as "Partial requested 4 Dec". That is `recomputeQuery`'s input and the Tracking timeline, both on the do-not-touch list. Check 6 was therefore rerun on a query with a real history (sent 12 Aug). **Owner: Nick to rule; it is the seed's `createdAt`.**
- **Day counts differ by one between surfaces.** The feed counts `Math.round(ms / DAY)` (`dashFeed.ts`, untouched): "888 days", "886 days". The journeys count calendar days: "887", "885". The card's "Days to reply" (`stageHistory`) said 112 where the preview said 111.

#### Test data

All created on dev in this run and removed through the app: agents Feedlive Probe, Feedlive Second, Feedlive Third, Feedlive Import A, Feedlive Import B, with their queries. Harriet Vane-Coe's reply was undone. William Tan's two test nudges were deleted as steps and its close was undone, so William Tan is as it was. What stays: the feed's narration rows (added, updated, removed, the import). The one row carrying the shimmed `recordedAt` (14:27), "You added Feedlive Third" (`act-added-agent-agent-ybka2qhqc`), was deleted on dev after the run, so nothing on Today sits in the future. The shim lived only in that browser tab (`window.Date` replaced from the console) and was removed there. It was never in source, so no commit carries it.

## The prod rules diff (Nick to deploy before this code reaches prod)

```diff
@@ function isValidActivity(data, userId) @@
-        && (!data.keys().hasAny(['replyDate']) || (data.replyDate is string && data.replyDate.size() <= 32));
+        && (!data.keys().hasAny(['replyDate']) || (data.replyDate is string && data.replyDate.size() <= 32))
+        // Feed live v1 (3 Dec): when the writer logged the event in the app, a full ISO datetime. OPTIONAL: imports and
+        // every row written before have none. Placement in the feed only; nothing derives from it.
+        && (!data.keys().hasAny(['recordedAt']) || (data.recordedAt is string && data.recordedAt.size() <= 64));
@@ match /activities/{activityId} · allow update · affectedKeys().hasOnly([...]) @@
-            'replyKind', 'replyDate'])
+            'replyKind', 'replyDate',
+            // Feed live v1: the client never changes it (an edit or move carries it unchanged); allowed so a set over an
+            // existing row cannot be refused on it
+            'recordedAt'])
```
Prod's `isValidActivity` already lets an unknown key through on create, so new code on old prod rules would create rows fine. A set over an existing row that changes `recordedAt` would be refused, but no client path does that.

## Deferred, with owners

- **The unexplained idle Dash58 render** (Phase 4 render counts): OPEN, left by ruling. Owner: a later pass, if it matters.
- **Query history's real send day:** briefed in docs/briefs/query-history-real-dates.md. Owner: Nick to choose the option.

- **"passed on Tidewrack on Sat 28 Nov"** reads "on" twice; **"Your full manuscript is with X on Sat 28 Nov"** puts the date after a state, not an act. Both follow the brief's rule ("straight after the main clause and its names"). Rewording either is a new sentence, which the brief rules out. Owner: Nick to rule.
- **The Versions v7 follow-ups off dev** (false premise 1). Owner: Nick / the Versions v7 stream.
- `todayCount` has no live caller; the v58 drawer (`Dash58Feed`) is not mounted. Both now follow `feedAt`. Owner: a later clean-up.
- `lib/manuscriptShelf` still narrates by `date` (out of scope).
