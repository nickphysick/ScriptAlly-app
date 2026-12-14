# Thread truth lock v1 · Part 3 — every lookup of a step by its kind

**What changed.** Two named helpers, `firstStepOf` and `latestStepOf` (with `firstStepIndex` and `latestStepIndex`), are in
`src/lib/stepOf.ts`. Every by-kind lookup the census finds now goes through one of them: 36 sites in 22 files, with no
change in behaviour. Each converted lookup keeps the pick it made before, ties included. Three `filter → sort → [0]/pop`
forms became a sort followed by a helper, ordered so that a tie picks the same element as before.
`src/lib/stepOfCensus.test.ts` fails the build on any by-kind `.find` / `.findIndex` / `.findLast` /
`[...x].reverse().find` / `.filter(kind)…[0]|pop()|at(-1)` / `.lastIndexOf(QueryStatus.X)`. The few exceptions are named,
with the reason for each. The census also checks that it can see each form, and that each exception still exists.

**Fixed: nothing.** The brief says to fix a wrong lookup only when the generated run proves the fault. The generated run
(2,500 threads) finds only F1 and F2 (see the decisions doc). Neither is a first/latest choice. Every "NO" row below is
the inventory's reading of the code. None is proven by the lock, so each is listed and left as it was. Three of them now
carry a comment at the call site: `dashF1Feed.ts`, `dashFeedDrawer.ts` and `SentJourney.tsx`.

**Not caught by the census** (forms its patterns cannot see; listed by name in the table below): filter-then-index in a
separate statement, reverse `for` loops, `.some` used as "has", and the stage-keyed map in `impliedRungs.ts`.

---

# Part 3 — lookups that find a step by its kind (inventory, read-only)

Worktree: `/Users/nickphysick/ScriptAlly-ttl1` at `022245c0e`. Scope: non-test files under `src/`, plus `scripts/` and `functions/src/`. Paths below are relative to `src/` unless they start with `scripts/`.

How I searched: a paren-matching scan for `.find` / `.findIndex` / `.findLast*` / `.some` / `.filter(...)` followed by `[0]`, `.pop()`, `.at(-1)` or `.sort(...)`, with a predicate naming `resultingStatus` / `activityType` / `eventKey` / `.type` / `.status` / `.kind`; also reverse loops, `lastIndexOf`, and maps keyed by stage, then a read of the code around each hit. Lookups over queries, agents, packages, material rows, UI options and `Intl` parts are left out (see the false-positive list at the end).

Order notes, needed to judge "first" and "latest":
- `trackingEvents` (Queries.tsx, qcCardView) is the thread read with `orderBy('createdAt','asc')`. Firestore breaks ties by doc id, which agrees with `byEventOrder`.
- `v152.steps` / `tSteps` follow the story's order. Told steps and the field nudge are pushed at the end, but they carry `status: null`.
- The journeys' `c.log` (cardJourneySave `buildJourneyCtx`) is the **feed** sorted by `date` string alone. Ties keep the feed's order, **not** `byEventOrder`.
- `row.history.spans` (lib/qcStages) gets the doc-dated stages (Queried, partial/full requested and sent) **once each**, from the query's derived (latest) date. R&R, offer and close come from rungs and can repeat.

Key: ⚠ = a wrong choice could make a surface show a different step from the one the task or header acts on.

## Inventory

| file:line | expression (short) | searches | takes today | right meaning | right? | reason |
|---|---|---|---|---|---|---|
| components/Queries.tsx:1514 | `[...trackingEvents].reverse().find(rs??type === deskFreshStatus.toStatus)` | thread (activity docs) | latest | latest | yes | pulses the step just saved, which is the newest of its status |
| components/Queries.tsx:1625 | `trackingEvents.find(type === QUERIED)` → `sentActivityId` | thread | first | first | yes | the Queried root, one per query |
| components/Queries.tsx:3167 | `reverse().find(rs??type === PARTIAL_REQUESTED)` → "as asked" pre-fill | thread | latest | latest | yes | the current request's figure; a full send never reads the unit |
| components/Queries.tsx:5763 | `find(type === QUERIED)` → `queriedAct` | thread | first | first | yes | the root entry that edits what was sent |
| components/Queries.tsx:6154 | `[...steps1522].reverse().find(P/F req or RR)` → `reqMats` for the send | derived `ThreadStepIn[]` | latest | latest | yes ⚠ | must name the same request as the desk's `cjSend` requestOf (feed, date-string order); the two can differ on a same-time tie |
| components/Queries.tsx:6168 | `reverse().find(REJECTED && !kind)` → `pass` | `ThreadStepIn[]` | latest | latest | yes | the pass that closed it |
| components/Queries.tsx:6169 | `…filter(ms<=pass).reverse().find(send statuses)` → `before` | `ThreadStepIn[]` | latest before pass | latest | yes | "passed after your full" names the last send |
| components/Queries.tsx:6171 | `reverse().find(OFFER && !kind)` → `offerStep` | `ThreadStepIn[]` | latest | latest | yes | the standing offer |
| components/Queries.tsx:8048 | `!evts.some(later status-bearing)` → `liveRequest` | thread entries | has | has (none later) | yes | a correct "nothing after it" test |
| components/queries/centre/QcCard152.tsx:340 | `d.steps.find(QUERIED && !kind)` → `queryStepId` | `ThreadStepIn[]` | first | first | yes | the root step |
| components/queries/centre/qcCardView.ts:136 | `latestOf(st)` = `[...story].reverse().find(status===st)` (legacy quote) | story steps | latest | latest | yes | legacy one-per-query text goes on the latest step of that kind only |
| components/queries/centre/qcCardView.ts:146 | `latestKey(st)` → offer "Answer by", R&R "Resubmit by", request "Send by" subs | story steps | latest | latest | yes ⚠ | the query's due date belongs on the step the task acts on, and it does |
| components/queries/centre/qcCardView.ts:197 | `tSteps.some(nudge on the field nudge's day)` | `ThreadStepIn[]` | has | has | yes | stops the drawn field nudge duplicating a real one |
| components/queries/centre/qcCardView.ts:227 | `tSteps.some(kind==="told")` → phase "deciding" | `ThreadStepIn[]` | has | latest offer's told | unsure | a told step from an earlier offer would make a later offer read Deciding |
| components/queries/centre/qcCardView.ts:229 | `trackingEvents.filter(OFFER).sort(createdAt).pop()` → `tellLater` | thread | latest | latest | yes ⚠ | the card's tellLater reads the latest offer, but the engine (db.tsx:1241) reads any offer |
| components/queries/centre/qcCardView.ts:234 | `[...tSteps].reverse().find(PARTIAL_REQUESTED)` → `askedFor` | `ThreadStepIn[]` | latest | latest | yes | the current request's words |
| components/queries/centre/cjSend.tsx:64 | `[...c.log].reverse().find(REQ.includes(rs))` → asked materials | feed (`c.log`, date-sorted) | latest | latest | yes ⚠ | the right meaning, but the feed order ties on the date string, not `byEventOrder`; the card reads the thread (Queries.tsx:6154) |
| components/queries/centre/cjOffer.tsx:33 | `[...c.log].reverse().find(rs === OFFER).date` → `offerMs` | feed | latest | latest | yes | also feeds the desk's `offerCameMs` (wsStartDays.ts:45) |
| components/queries/centre/cjReopen.tsx:42 | loop from end `isClose(rs(log[k]))` → `closeOf` | feed | latest | latest | yes | the close being reopened |
| components/queries/centre/cjReopen.tsx:59 | loop from end over `byEventOrder` → `closingStepId` | thread | latest | latest | yes | uses the one event order |
| components/todo/ws/WsPreview.tsx:169 | `orderSteps(steps).filter(status===st or nudge).pop()` → `newStepKey` | `ThreadStepIn[]` | latest | latest | yes | the step the save just made |
| lib/qcThread152.ts:271 | `S.find(QUERIED && !kind)` → `q0` | `ThreadStepIn[]` (ordered) | first | first | yes | the root |
| lib/qcThread152.ts:354 | `lastOf(st)` = `reverse().find(status===st)` → R&R "asked on" | `ThreadStepIn[]` | latest | latest | yes | the standing R&R |
| lib/qcThread152.ts:355 | `reverse().find(kind==="told")` | `ThreadStepIn[]` | latest | latest | yes | the newest told |
| lib/qcThread152.ts:384 | `S.some(nudge && ms >= last status step)` | `ThreadStepIn[]` | has, after the latest | same | yes | nudged since the current wait |
| lib/qcThread152.ts:404 | `FURTHEST.find(([x]) => S.some(status===x))` | `ThreadStepIn[]` | has | has (furthest reached) | yes | "passed after the full" is about reach, not when |
| lib/qcard169.ts:72 | `steps.filter(status===status).map(ms)` → `Math.max` | `ThreadStepIn[]` | latest (max) | latest | yes | fallback only; `stageAtMs` (lastStatusChange) wins |
| lib/qcard169.ts:128 | `items.find(msg && QUERIED && !kind)` → `quoteOfQuery` | `ThreadItem[]` | first | first | yes | what went with the query |
| lib/qc1522Write.ts:24 | `latestStep`: `filter(rs/type===st).sort(createdAt).pop()` + feed twin | thread + feed | latest | latest | yes | ties on createdAt keep input order, not id (minor) |
| lib/threadTruth.ts:118 | `[...drawn].reverse().find(status===want)` → cause | drawn rows | latest | latest | yes | the lock's own rule |
| lib/queryDerivation.ts:178 | `orderedStatusBearing(..).some(AGENT_HAS_RESPONDED)` | thread (derivable) | has | has | yes | a boolean |
| lib/queryDerivation.ts:190 | `orderedStatusBearing(..).find(AGENT_RESPONSE)` → `responseReceivedAt` | thread | first | first | yes | when the agent first acted (an arrival) |
| lib/queryDerivation.ts:250 | `derivePipelineDates` `latest(status)` reverse loop | thread | latest | latest | yes | the stage dates every surface reads |
| lib/queryDerivation.ts:232 | `deriveRevisionRound` counts RR→send pairs | thread | all | all | yes | counts every round |
| lib/recomputeFields.ts:77 | `stageProvisional(status)`: loop with `t >= bestTime` | thread | latest (last in doc order on a tie) | the same step `derivePipelineDates` dated | NO ⚠ | ties break by array order, not `byEventOrder`; and `fullSentDate`'s check reads only FULL_SENT rungs though the date can come from a later RESUBMITTED |
| lib/qcStages.ts:101 | `rungs.filter(status===status)` → `mine[mine.length-1].time` | thread (ordered) | latest | latest | yes | undated current stage: its latest rung |
| lib/qcStages.ts:108 | `for (s of DOC_DATED) docDate(q,s)` → one event per doc-dated stage | query doc fields (one per stage) | latest only | all (history) | unsure ⚠ | a repeated partial request or send becomes one span at its latest date; earlier rounds drop out of the spans that dashF1Feed, the drawer and Responses read |
| lib/dashF1Feed.ts:157 | `has(PARTIAL_SENT)` → skip the partial-request stop | spans | has | a send after this request | NO | an earlier send hides a later, unanswered request |
| lib/dashF1Feed.ts:199 | `spans.findIndex(s.status === e.status)` → figures for a feed entry | spans | first | the span of this event (by time) | NO ⚠ | an entry for another occurrence reads another span's "days to reply / send" |
| lib/dashFeedDrawer.ts:50 | `spans.findIndex(s.status === e.status)` → `earlierFact` | spans | first | the span of this event | NO ⚠ | same fault: "the stage before" can belong to a different round |
| lib/responses.ts:144 | `lastSpanStart(history, ANSWER_STATUS)` | spans | latest | latest | yes | named "last" and reads it |
| lib/responses.ts:150 | `spans.some(PR or PS)` → `afterPartial` | spans | has | has | yes | a boolean |
| lib/db.tsx:1241 | `activities.some(rs===OFFER && tellLater)` → the "Tell other agents" card | feed | has | latest offer | NO ⚠ | an older offer's flag raises the card while the card footer (qcCardView:229) reads only the latest |
| lib/db.tsx:2788 | `seeded.some(rs && rs!==QUERIED)` | new-query seed | has | has | yes | a boolean |
| lib/db.tsx:3231 / 3239 | `near(filter(same status))`: twin by nearest time (`removeActivityEverywhere`) | feed ↔ thread | nearest | this doc's twin | unsure ⚠ | `logEntryId` is not tried first; two same-status steps at close times can pair the wrong twin and delete the other round's row |
| lib/db.tsx:3271 | `[...docs].reverse().find(rs===newStatus)` (`undoQueryStatus`) | thread (by date) | latest | latest | yes | the step just recorded |
| lib/db.tsx:3740 | `cands(same status).sort(nearest)[0]` (`moveActivity`) | feed | nearest | this doc's twin | unsure ⚠ | same pairing risk as 3231 |
| lib/db.tsx:3963 | `cands(same status).sort(nearest)[0]` (`editActivity`) | feed | nearest | this doc's twin | unsure ⚠ | same pairing risk; an edit could move the other round's feed row |
| lib/offerDecision.ts:81 (via stageTasks.ts:16) | `activities.some(OFFER_ACCEPTED or OFFER_DECLINED)` → no `offer_received` task | feed | has | a decision after the latest offer | NO ⚠ | a decided earlier offer suppresses the task for a new offer that the card shows |
| lib/todoWalk.ts:76 | `priorSameTypeSend`: `filter(MATERIALS_SENT && rs===target).sort(desc)[0]` | feed | latest | latest send **after the current request** | NO ⚠ | a second ask makes a re-send legitimate, but the duplicate-send prompt fires on the earlier round's send |
| components/queryActions/journeys/SentJourney.tsx:98 | `filter(rs===FULL_SENT && bookVersionId).sort(desc)[0]` → `lastRead` | feed | latest FULL_SENT | latest full **or** resubmission | NO | from round 3, the version "last read" skips the previous RESUBMITTED |
| components/queryActions/journeys/NudgeJourney.tsx:32 | `filter(NUDGE_SENT)` → `nudgeDays` | feed | all | all | yes | every nudge |
| lib/bookVersions.ts:219 | `holdings`: `filter(send && version).sort()` → last | feed | latest | latest | yes | the version the agent holds |
| lib/bookVersions.ts:490 | `filter(rs===askStatus).map(date).sort()[0]` → `askedOn` | feed | first | latest (the ask this send answered) | unsure ⚠ | the comment rules "earliest, an arrival", but the row pairs it with the latest send's date and version |
| lib/bookVersions.ts:511 | `sendDate`: `filter(isSendStatus).sort()` → last | feed | latest | latest | unsure | no `bookVersionId` filter, so "sent" can come from a different send than the version shown (219) |
| lib/queryVersions.ts:64 | `manuscriptHeld`: `filter(isSendStatus).sort()` → last | feed | latest | latest | yes | the held version |
| lib/entryDelete.ts:93 | `if (!has(REQUEST)) clear(REQUEST_FIELDS)` | thread `LogEntry[]` | has | is the latest request still there | NO ⚠ | delete the latest request and an answered earlier one survives: the query keeps the deleted ask's materials, which the send desk falls back to |
| lib/entryDelete.ts:94 | `if (!has(OFFER)) clear(OFFER_FIELDS)` | thread | has | is the latest offer still there | NO | `offerDate` / deadline stay from the deleted offer |
| lib/entryDelete.ts:96 | `after.some(kind===NUDGE)` → keep `lastNudgeSentDate` | thread | has | is the latest nudge still there | NO ⚠ | a deleted latest nudge leaves its date, and qcCardView draws a field nudge on that day |
| lib/entryDelete.ts:98 | `latestOf(before, SEND)` | thread | latest | latest | yes | WAIT_FIELDS done right; the model for the three above |
| lib/entryDelete.ts:151 | `logs.filter(kind===e.kind)` ↔ `cands` paired by rank | thread ↔ feed | all (nth of kind) | all | yes | pairs only when the counts agree |
| lib/queryActions/respondSave.ts:103 | `log.filter(rs??type === NO_RESPONSE)` → delete all, + feed by status | thread + feed | all | the close being answered (latest) | unsure | also deletes a no-response close left from an earlier close and reopen, if one exists |
| lib/agentReply.ts:291 / 300 | latest dated reply; `Math.max` of sends → `waitAnchor` | thread | latest | latest | yes | the wait running now |
| lib/agentsPage.ts:226 | `filter(rs && ids.has(queryId)).sort()` | feed | all | all | yes | a timeline of every step |
| lib/analyticsV26.ts:319 | `acts.filter(AGENT_RESPONSE)` → replies | feed | all | all | yes | every reply after each nudge |
| lib/dashTodo.ts:124 | `filter(NUDGE_SENT).length` | feed | all | all | yes | a count |
| lib/manuscriptV21.ts:180 | `all.find(row.queryId && glyph.status===want)` → "your move" | feed rows (newest first) | latest | latest | yes | rows are newest first, so the first match is the latest request |
| lib/saveQueryEdits.ts:122 | `live.filter(QUERIED).sort(asc)[0]` → `sent` | thread | first | first | yes | the root |
| lib/taskPaneJourney.tsx:197 | `events.findIndex(status===QUERIED)` → `withSendExtra` | journey events | first | first | yes | the send's extras |
| components/reading-pane/QueryTimeline.tsx:270 | run collapse: a same-type neighbour **replaces** the previous | thread (`byEventOrder`) | latest of a run | unsure (first, if a run is a re-record) | unsure ⚠ | a re-recorded step shows the re-record's date, not the arrival's |
| components/reading-pane/QueryTimeline.tsx:272 / 285 / 292 | `some(QUERIED)`; `lastIndexOf(FULL_SENT)`; `again` = `slice(0,i).some(type)` | thread | has / latest / has-before | same | yes | a revision label on the last full only; "again" on repeats |
| lib/deskBirds.ts:218 / 222 | `r.ev.some(isOffer)`, `r.ev.some(ASKED)` per query | `BwRow` events | has | has | yes | counts queries, not steps |
| lib/birdsWorld.ts:593 | `ev.some(OFFER)`; requests and replies counted | `BwRow` events | has / all | same | yes | counts |
| lib/nudgeState.ts:208 | `laterEvents.some(after nudge && in)` | thread events | has | has | yes | answered-or-not |
| lib/queryMaterialsGap.ts:66 | `some(send type && materials)` | feed | has | has | yes | the ruling in its own comment says any send counts |
| lib/emailImportCommit.ts:124 | `accepted.find(rs===QUERIED && dated)` | import rungs | first | first | yes | `dateSent` |
| lib/smartImportReviewModel.ts:799 / 816 | `rows.find(status===QUERIED)` → `sentDate` | duplicate import rows | first | first | yes | the spine date |
| lib/smartImportReviewModel.ts:824 | `rows.find(status===status) ?? rows[0]` → keeper | duplicate import rows | first | unsure | unsure | two rows at one status: the keeper is the first (every row rides the timeline anyway) |
| lib/impliedRungs.ts:60 | `dateFor.set(ev.type, ev.date)`: a Map keyed by stage | import timeline | latest (the last `set` wins) | all | NO ⚠ | a repeated stage in an import becomes one rung; the comment says "first dated wins", but the code keeps the last |
| lib/impliedRungs.ts:91 | `rungs.some(status===s)` dedupe | import rungs | has | (follows 60) | yes | consistent with 60 |
| lib/importTimeline.ts:73 | `evs.some(type === q.status)` → add an undated last step if none | import timeline | has | is the latest event the status | unsure ⚠ | an earlier event at that status stops the strip from showing that the query stands there now |
| lib/importTimeline.ts:88 | `latestStatus`: last in strip order | import timeline | latest | latest | yes | |
| components/dashboard/v58/Dash58.tsx:630 | `find(activityType===MANUSCRIPT_ADDED)` | feed | first | first | yes | a book event, not a query step |
| scripts/task-audit.mts:158 | `some(rs===OFFER && tellLater)` | feed | has | latest offer | NO | copies db.tsx:1241 |
| scripts/task-audit.mts:316 / 337 / 340 | `thFirst`; `[...feedRows].reverse().find(req)`; a send after `thLast` | thread / feed | first (report only) / latest / after latest | same | yes | an audit; its R6 comment about the desk is stale (sendAskMs reads `requestAskedAt` now) |

Rows: 85. NO: 13 (recomputeFields:77, dashF1Feed:157, dashF1Feed:199, dashFeedDrawer:50, db.tsx:1241, offerDecision:81, todoWalk:76, SentJourney:98, entryDelete:93, entryDelete:94, entryDelete:96, impliedRungs:60, task-audit:158). Unsure: 11. Marked ⚠: 20.

## Census pattern

Two JS regexes, run over the whole file text (not line by line), so a predicate can wrap. `\1` ties the field to the arrow's own parameter, which drops most query and option lookups:

```js
// R1 — find-family by kind (also catches the `[...x].reverse().find(` form)
/(?:\[\.\.\.[\w.]+\]\.reverse\(\))?\.(?:find|findIndex|findLast|findLastIndex)\(\s*\(?\s*(\w+)\b[^=\n]*=>[^;]{0,200}?\b(?:\1\.(?:data\.|derivable\.)?(?:resultingStatus|activityType|eventKey|status|type)|resultingStatus)\b/g
// R2 — filter-by-kind then take one ([0], .pop(), .at(-1), or sort(...)[0]/.pop())
/\.filter\(\s*\(?\s*(\w+)\b[^=\n]*=>[^;]{0,220}?\b\1\.(?:data\.)?(?:resultingStatus|activityType|eventKey|status)\b[^;]{0,200}?(?:\)\s*\[0\]|\)\.at\(-1\)|\)\.pop\(\)|\.sort\([^;]{0,120}?\)(?:\[0\]|\.pop\(\)))/g
```

Run on this tree, R1 gives 47 matches and R2 gives 9.

**False positives** (not step lookups; exclude by name):
- **R1, lookups over queries, data or constants:** `components/onboarding/SmartImportReview.tsx:469` (query rows), `components/versions/v2Bits.tsx:43`, `lib/qcStrip.ts:32` (×2), `lib/queryingGoals.ts:68`, `lib/yourNotes.ts:181`, `functions/src/foundingContributions.ts:70` (all `Intl` `formatToParts`), `lib/importTimeline.ts:96` (the `STRIP_EVENT_TYPES` constant), `lib/manuscriptShelf.ts:224` (count buckets), `lib/packageMetrics.ts:425` (packages), `lib/phonePages.ts:32` (×2, sample data), `lib/photoImport.ts:115` (photo pages).
- **R1, matches on a step but not a first-by-kind lookup:** `lib/qc153.ts:113` (matches by time), `lib/qcThread152.ts:263` (inserts by stage rank).
- **R2, "last status-bearing step left", not by kind:** `components/Queries.tsx:6323`, `components/phone/qsheet/StepEditSheet.tsx:76`.
- **`scripts/task-audit.mts:292, 295`:** twin pairing inside the audit itself.

**Known misses** (track these by name):
- **Filter, then index in a separate statement** (`const xs = …filter(kind).sort(); xs[xs.length-1]` or `[0]`): `lib/bookVersions.ts:219, 490, 511`, `lib/queryVersions.ts:64`, `lib/todoWalk.ts:76`, `lib/qcStages.ts:101`, `lib/db.tsx:3231/3239/3740/3963` (nearest twin).
- **Reverse loops:** `lib/queryDerivation.ts:250`, `components/queries/centre/cjReopen.tsx:42, 59`, `lib/recomputeFields.ts:77`.
- **`.some` used as "has":** `lib/db.tsx:1241`, `lib/offerDecision.ts:81`, `lib/entryDelete.ts:93-96`, `lib/dashF1Feed.ts:157`, `lib/importTimeline.ts:73`.
- **Stage-keyed map:** `lib/impliedRungs.ts:60`.
- **Index by kind:** `components/reading-pane/QueryTimeline.tsx:285` (`.lastIndexOf(QueryStatus.X)`).

A third pattern, `/\.some\(\s*\(?\s*(\w+)\b[^=\n]*=>[^;]{0,200}?\b\1\.(?:resultingStatus|activityType|kind)\b/g`, catches the "has" family but is noisy (about 40 hits, mostly per-query booleans). Use it as a review list, not a gate.
