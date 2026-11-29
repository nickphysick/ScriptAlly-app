# Expected back v2.1 — finish the "no reply means no" rule (29 Nov 2026)

Branch `dashboard-expected-back-v2-1`, cut from the line dev served (`dev/…-tjv1-ebv2` @ 6a2cd7874, `index-CdSSLvG5.js`). NOT merged.

## False premises
1. **"Separate copies" of the nudge-or-close decision in With you, To-do and the phone.** Those three already read one rule, the task rule (`replyTask`, via db.tsx), and it already applied the policy at every waiting stage. The copies that disagreed were in the Query Centre's state rule (`queryState` / `closeLeads`, Queried only), which also feeds the card footer and the phone's query sheet. There were also six smaller re-reads of the policy (below), three of which ignored the query's override.
2. **The QC Next box, row button and footer each decide.** None of them does. All three read one stamped row (`stampRows` → `closeLeads`). Fixing the rule fixed all three.
3. **To-do has a nudge to remove.** The desktop close desk never offered one (Close it / Give it longer / … replied). The phone's To-do flow did ("Nudge them once more"), and that is what Phase 2 removed.
4. **"Create paths that write `false` without asking."** Only two places did that, and neither is a create path in use:
   - Housekeeping's reply-time sweep (an edit path), in its batch and single-agent saves. It wrote `false` whenever "No reply = no" was left unticked, even over a stated `true`.
   - A quick-add in Queries.tsx (`handleCreateAgentInline`) that nothing called.
   Every live create path (Add agent journey, card editor, inline edits, the Query Centre's add form, phone form, import, Smart Import) already writes the field only when stated. The old Onboarding writer was removed before this round.
5. **The 23 agents holding `false` can be traced to a path.** They can't. None has a provenance field. None matches the quick-add's signature (rating 3, window 0, "Query Letter") or the old Onboarding writer's (3, 12 weeks). Their varied ratings and lower-case "Query letter" look like hand-seeded harness data. None was cleared.
6. **dashV58 names "Next up".** It doesn't, so it is unchanged. dashV2 did, and so do dashV22 / dashV3 / nextUp1 and a few others; only dashV2 was in scope (below).

## Readers of the nudge-or-close decision, before → after
| Reader | Override honoured | Stages | After v2.1 |
|---|---|---|---|
| Task rule, db.tsx `replyTask` (→ With you, To-do rows and desks, phone To-do) | yes (inline copy) | every waiting stage | `nrmnFor` + `policyCloses` |
| `replyTaskFor` adapter (→ livingHeaders' counts) | **no** | every waiting stage | `nrmnFor` |
| `packageAnalytics` (×2) | **no** | every waiting stage | `nrmnFor` |
| Query Centre states: `queryState` `clockState` / `closeLeads`, `stampRows` (→ Next box, row button, card footer, phone sheet and lists) | yes (inline copy) | **Queried only** | `nrmnFor` + `policyCloses`, every waiting stage |
| `qcCardView` (card footer context) | yes (inline copy) | via the state | `nrmnFor`, `policyCloses` |
| `cardOffers` (agent card offers) | yes (inline copy) | — | `nrmnFor` |
| Journeys' `nrmnOf` (Nudge, Close, Log … journeys; To-do desk facts) | yes (copy) | — | alias of `nrmnFor` |
| Reading pane `QueryTimeline` (closure offer, silence line) | **no** | past the window | `nrmnFor` |
| Expected back tooltip `ebPolicyOf` | yes | — | unchanged (three-way display, not a decision) |

`policyCloses(status, nrmn)` is `nrmn && awaitsAgent(status)` (Queried, Partial sent, Full sent, Resubmitted). This replaces Nick's v152.2 ruling that the policy counts at Queried only, as the v2.1 brief asks.

## Buttons removed (only where the policy closes; any other close keeps its nudge)
- With you's lead card: "Log a nudge" beside Close it (`nextButtons(…, policyClose)`, from `taskPolicyCloses`).
- The query card's footer, and the phone's query sheet (same `footer1522`): the "Nudge" / "Nudge again" link beside Close it.
- The phone To-do's Gone quiet flow (wsFlows `quietFlow`): the "Nudge them once more" tile.
- Kept: Close it, "Give it longer" / "Keep waiting", "They did reply" / "{first} replied".

## Agents holding `false`
The harness account (a copy of the dev account, 2 Nov): 53 agents. 5 hold true, 23 false and 25 unset. **Cleared: none.** No path can be proven for any of the 23, so all are listed for Nick:

Wren Calloway, Imogen Rackham, Imogen Vale, Tobias Hark, Tamsin Probewell, Iris Kwan, Noah Bright, Tom Ellery, Marcus Reed, Joan Whitfield, Sam Okoro, David Marsh, Ana Duarte, Bea Halloran, Rufus Oyelaran, Alasdair Crewe, Wren Ashcombe, Cormac Bligh, Ottoline Frayn, Hester Blaine, Tobias Quint, Devendra Rao, Imogen Farr.

The likeliest live sources are Housekeeping's reply-time sweep, which any reply time saved there before today set to false, and the retired quick-add. Prod's data was not read.

## Commits (branch `dashboard-expected-back-v2-1`)
- 193f61d3b Phase 1 — one nudge-or-close rule
- 1b9698cb7 Phase 2 — no nudge where no reply means no
- f800bf560 Phase 3 — "not asked" stays unset
- Phase 4 — the stale specs refreshed, the measurement (this commit)

## Gates
| | Baseline (6a2cd7874) | After |
|---|---|---|
| tsc (8 GB heap) | 0 | 0 |
| vite build | clean | clean |
| Vitest | 1001 files, 14,077 passed, 0 failed | 1005 files, 14,098 passed, 0 failed |

## Measurement
**tests/e2e/dashNoReplyRule.measure.ts** runs R-1 to R-4 at 1280×800 and 1728×1117 on its own account (tests/e2e/ebv21Fixture.mjs, dry-run in src/lib/ebv21Fixture.test.ts). Each of the six queries is on a manuscript of its own, so it leads With you.
- **Red first**, on the served v2 build (`red-before/e2e-on-v2-build.txt`): 28 checks, 10 red at each size.
  - R-1 ×4: every policy close led With you with "Log a nudge" beside it.
  - R-3 ×2: Partial and Full sent showed "Nudge" in the Next box.
  - R-4 ×4: the card footer led with Nudge, or kept a "Nudge" link.
  - To-do (R-2) and the controls were green there.
- The unit agreement test was also red first (`red-before/one-rule-unit.txt`). 5 of 9 failed: Partial/Full sent, both overrides on the task adapter, and the copies.
- **Green:** 28 checks at each size, 0 red. All six queries lead With you with the right buttons. The four policy closes show Close it alone; the two nudges show "Log the nudge". To-do rows and the close desks, the Next box and the card footers all agree (`run-green.txt`).

**Specs refreshed.**
- **dashComingUp:**
  - CU-7 has today's empty-state words.
  - CU-5's baseline was re-recorded on today's Dashboard; the "tall" mutation still turns it red by design.
  - CU-3b now counts only thin marks at a bar's end. It no longer counts the bar itself, its hit area or its shadow; Birds-eye v1.3 draws a short stage as a sliver of 3px or less, and those were all 29 "marks".
- **dashV2:** re-pointed and retired checks, each listed in `tests/e2e/RETIRED-dashV2.md`.
- **Spec hygiene:** dashExpectedBack, dashNoReplyRule, dashHover and dashWithYou now put the harness sign-in back in `afterAll`. Their deleted accounts were leaking into the next spec in the worker ("No account found with that email" in dashV2 A). contactListRows.measure.ts has the same leak; it is another feature's spec and was left.

**One combined run of the six dashboard specs** (dashNoReplyRule, dashComingUp, dashV2, dashExpectedBack, dashWithYou, dashHover): 38 passed, 0 failed (`run-green.txt`). Before these refreshes, the six `dashComingUp` checks and dashV2's A2, B1, C2 and D1 checks were red on this build and on the served one.

## Deploy (dev only)
While this was built, dev moved to another session's To-do journeys v1.1 (`dev/…-ebv2-tj11` @ e7e117c38, `index-BABEDjMe.js`), which already contains v2. This branch was merged onto it as `dev/…-ebv2-tj11-eb21` (28f6d3a5a). The merge had no files in common. The merged tree passed: tsc 0; lib, To-do, dashboard and queries suites at 757 files, 10,201 tests, 0 failed. It is deployed to https://scriptally-dev.web.app → `index-kKWmQYD1.js`, whose `release:"28f6d3a5a"` matches. The served-hash check passed before the deploy. Prod is untouched.
