# Query letters v6: the list and the desk

Branch `query-letters-v6`. It was cut on 5 Dec from `dev/line-…-vv8h-mov31-vv9` (d0ceb4901), the line dev served then (`index-Ch9EX3xh.js`). On 6 Dec, before any edit, it was fast-forwarded to `dev/line-…-vv8h-mov31-vv9-vv10` (8a2d3f555). That is the line dev serves now (`index-l4L9r_o_.js`, Versions v10). Both lines contain `query-letters-v5` and `versions-v8`. Worktree: `/Users/nickphysick/ScriptAlly-qlv6`.

## 1. Nick's rulings (6 Dec)

1. **Result groups go by how far each query got**, not by its current status. Full plus Partial always equals "asked for more".
   - The order is: "Asked for the full", "Asked for a partial", "Waiting to hear", "Closed with no request".
   - The bar's aria-label uses the same names.
   - The table still shows each query's current status pill.
   - The default sort is still by current status, furthest along first.
2. **The page header stays exactly as built.** The ref is normative from the workspace down.
3. **Rename:** v5 has no rename, so the desk header has an inline one (Enter or tick saves; Escape or cross cancels; an empty name is refused; focus goes back to the pencil).
4. **Early days:** the app's rule stays, below 10 sent, with its wording.
5. **The design ref** is committed with Phase 1.
6. **Comps on a letter that has gone out** have no crosses, and the page says "Comps are fixed once a letter has gone out."
7. **The letter file** is kept by name only (at most 256 characters) plus the date it was attached. Dev rules only; prod is owed them.

## 2. False premises

1. **"The first two groups together must equal 'asked for more'"** cannot hold for groups built from current status.
   - "Asked for more" is `isMore` → `AnalyticsRow.reachedRequest`, which counts requests that later closed.
   - On the harness, Comps-forward (33 sent) gives 17 asked for more against 15 for full + partial by status. `seed-query-14` and `cor-closed` were both Rejected after a request.
   - I stopped at Step 0 on 5 Dec. Ruling 1 resolves it.
2. **The ref was not in the repo.** It came from `~/Downloads/query-letters-v6-pack.zip`. The SHA256 matches (`9be0fc1e…aa65`), and `design-refs/query-letters-v6/` is committed with Phase 1.
3. **The header has no "How it works" button, no separate count line and no drawing placeholder.** Its title carries the count, under it is a "for {manuscript}" line, and the drawing is real. Ruling 2 resolves this.
4. **There is no inline rename** on the v5 page. Ruling 3 resolves this.
5. **The early-days line shows below 10 sent**, not below five. Ruling 4 resolves this.
6. **Dev moved between the stop and the resume**, from …-vv9 to …-vv9-vv10. It touches nothing under `src/components/letters`, `lib/queryLetters.ts`, `firestore.rules` or `types.ts`.

## 3. What Step 0 found

### v5 on the dev line, component by component
None of these changed on the line after `query-letters-v5`:
- `QueryLettersPage.tsx`: the header, three layouts (day one, one letter, many letters), the comps and structure editors, the In use popover, the attach popover, the New letter and Pick them journeys.
- `v5/LettersV5.tsx`:
  - `LetterCard`, `OpenLetter`, `KvRest` / `KvEdit`, `CompChips`
  - `UnpickedBand` (the full-width hatched band), `RetiredShelf` (the foot-of-page shelf), `TryAnother`
  - `DayOne`, `LettersSkeleton`, `StagePill`, `AgentDisc`, `LetterDisc`, `Postmark`, `Ghost`, `I`
- `v5/LetterJourneys.tsx`: `QlPop`, `NewLetterPanel`, `PickPanel`, `JourneyPanel`.
- `v5/qlv5.css` and `v5/qlv5j.css`.
- `lib/queryLetters.ts`: `inUseLetter`, `resolveLetters`, `letterFacts`, `unpickedQueries`, `earlyDaysLine` (below 10), `letterMarks`, `attachedLine`.

### Locks and measures on v5, and what each asserts
- `queryLettersPageSmoke.test.tsx` (10): every state renders, with its words.
- `v5/qlv5Journeys.test.tsx` (19):
  - the In use pill is outside the card button, the bar is white and the pointer is white;
  - a pick writes only `sentVersions`;
  - the toggle is hidden on the first letter, the letter in use cannot be retired, and Save is disabled with no name.
- `v5/qlv5Attach.test.tsx` (10): the `sentLetterFile` rule, its writer, its words, and the open letter's six rows with "See all".
- `v5/qlv5Retired.test.ts` (5): v2.4's desk files and beforeunload stay deleted.
- `lib/queryLettersV5.test.ts`: the unpicked set, early days, the order of the marks, and the attached line's grammar.
- `tests/e2e/queryLettersV5.measure.ts` (17):
  - the header's top and left match the Query Centre's; there is one filled primary and no overflow;
  - nothing clickable is under 32px;
  - the bar is white, and the pointer sits on the card's centre;
  - the panel's close button and footer are in view, and the open letter's columns stack below 1320.

### Other findings
- **"How it's structured"** is `ManuscriptVersion.notes`.
- **A letter's comps** are `compIds`.
  - `updateVersion` refuses a change once `letterFixed` holds (`compUsage.ts:125`: the comps are recorded **and** the letter has gone out).
  - The message is "This letter has gone out, so its comps are fixed…". The rules cannot enforce this.
- **"Asked for more"** is `letterFacts().more`, which is `isMore`, which reads `reachedRequest`.
- **The status grouping helpers** are in `lib/qcSummary.ts`: `courtOf` and `whereItStands`.
  - v6 uses `courtOf` for open against closed.
  - v6 uses the history (`reachedFull`, `reachedOffer`, `reachedRequest`) for how far a query got.
- **`Query.sentLetterFile`** went into the dev rules in v5 three ways: a clause in `isValidQuery`, its own group in `isValidQueryChange`, and a key in the update allowlist. It is name only, at most 256 characters.

## 4. Baseline (on 8a2d3f555, before any edit)

| Gate | Line that states the count |
|---|---|
| `NODE_OPTIONS=--max-old-space-size=6144 npx tsc --noEmit` | exit 0, 0 `error TS` (at Node's default 2 GB heap it runs out of memory, exit 134) |
| `npx vite build` | exit 0; the only match for error/warning is the chunk-size note |
| `npx vitest run` | `Test Files  1 failed \| 1042 passed (1043)` · `Tests  1 failed \| 14484 passed \| 3 skipped (14488)`. The one red is `todoNudgeClosePhase6.test.ts` ("Analytics reads the derived tasks…"), inherited from the line |

## 5. Phase 1: the includes list and the letter file

- **`src/types.ts`** gains three additive fields on `ManuscriptVersion`: `includes?: string[]`, `letterFile?: string` and `letterFileAt?: string`. Nothing else changes.
- **`firestore.rules`** (dev only):
  - `isValidVersion` checks `includes` (a list, at most 24), `letterFile` (a string, at most 256) and `letterFileAt` (a string, at most 64).
  - The versions update allowlist carries all three.
- **`src/lib/db.tsx`**: `updateVersion`'s field list names the three fields.
- **`lib/queryLetters.ts`** has new helpers:
  - `letterIncludes` returns the stored list. Otherwise it returns the old `notes` as one item.
  - `cleanIncludes` and `includesWrite` give the write's shape, which is `{ includes }` only, so the old `notes` is never touched.
  - `letterFileWrite` writes the name and an ISO day.
- **Locks:**
  - `src/lib/queryLettersV6.test.ts` (12).
    - Red-before: with the fallback removed, and with `notes` added to the write, 3 cases fail. They are green again after the restore.
  - `tests/rules/queryLettersV6.rules.test.ts` (18, in the emulator through `emu-guard`).
    - Against the new rules: 18 passed.
    - Against the old rules (`SA_RULES_FILE`): 11 failed. These are all 5 allowed updates and all 6 wrong-typed creates, which the old rules let through unchecked.
    - The 6 wrong-typed updates and the unlisted-field case pass on both. The allowlist already refused them.

## 6. Phase 2: the list and the desk (8f7df0477)

- **New:** `src/components/letters/v6/LettersV6.tsx` (the list, the desk header with its inline rename, what it includes, comps as chips, the letter itself, the skeleton) and `v6/qlv6.css` (the ref's rules under `.ql6p`).
- **`QueryLettersPage.tsx`** is rewritten round one workspace: the list on the left, the desk on the right. The header is unchanged (ruling 2). Day one shows v5's `DayOne` in the desk's place.
- **Deleted from `v5/LettersV5.tsx`:** `LetterCard`, `OpenLetter`, `KvRest`, `KvEdit`, `CompChips`, `UnpickedBand`, `RetiredShelf`, `TryAnother`, `LettersSkeleton`, `LetterDisc`, `Ghost`. Kept: `I`, `Postmark`, `fillOf`, `StagePill`, `AgentDisc`, `DayOne`.
- **Kept on purpose:** `v5/qlv5.css`. The Versions page imports it and uses its `ql5-*` classes, and Versions is on the do-not-touch list.
- **Rename** (ruling 3): v5 had none, so it is built inline. Enter or the tick saves, Escape or the cross cancels, an empty name is refused with "Give the letter a name.", a duplicate is refused, and focus returns to the pencil. "Renamed to X." has Undo.
- **Locks:** `v6/qlv6Desk.test.tsx` (22; its red-before run turned 4 red). `queryLettersPageSmoke.test.tsx` is rewritten for v6 (11).

## 7. Phase 3: the results bar and the queries table (a1b3772ed)

- **`v6/DeskResults.tsx`:** "N of M asked for more", early days below 10 at the app's wording (ruling 4), the four-part bar with its aria-label, and the legend. Then "Queries it’s gone with" as a table: Agent, Status and Sent sort (default status, furthest along first; the same column again reverses), each query's current status pill, the letter you sent or "+ Attach the letter you sent", and the empty state.
- **The groups** (ruling 1) go by how far each query got: `resultGroupOf` reads `reachedFull`/`reachedOffer`, then `reachedRequest`, then open against closed. Full plus partial equals "asked for more" on every harness letter. Comps-forward: 12 / 5 / 10 / 6 = 33 sent, 17 asked for more. seed-query-14 and cor-closed (both rejected after a request) are in the population.
- **The New letter panel** asks "What does it include?" as an ordered list and saves `includes`. It no longer writes `notes`.
- **Locks:** `v6/qlv6Results.test.tsx` (15; 4 red with the aria-label, the attached line, the narrow rule and the field reverted). The Phase 3 cases in `lib/queryLettersV6.test.ts` (24 in all; 4 red when grouping by current status, including "Comps-forward: expected 15 to be 17").

## 8. Phase 4: fit to screen, locks and measures

### What changed
- **`v6/deskFit.ts`:** `fitHeight` is the room rule (the port less the workspace's top less 20, if at least 460; else the port less the slim bar less 32; never under 440; nothing below 1100 wide). `useDeskFit` measures from the page's scroller and re-measures on resize, header resize and fonts. `revealDesk` brings the workspace's top up under the slim bar when a letter is chosen and it is not wholly in view.
- **The fit CSS:** one height from `--dkh`. The list, the desk's left column and the table body each scroll; the desk header, the results and the table head stay put. A desk too narrow for two columns stacks them and scrolls as one.

### What the measure caught, and the fixes
1. **The fit never switched on.** `scrollerOf` looks for `.wpg-scroll`, and the Materials pages scroll in the stage (`#app-stage-scroll`). `portOf` now falls back to the nearest ancestor that scrolls.
2. **The row you click turned white with cream words.** `button.ql6-vr:hover` outweighed `[aria-pressed="true"]`, and the row just clicked is the one under the pointer. Hover now skips the selected row.
3. **"Use for new queries" was navy on navy.** qlv5.css's `.ql5p :where(button) { color: inherit }` weighs the same as `.sp-btn--fill` and loads later. `.ql6p .sp-btn--fill` is now white.
4. **At 1100 the agent's name shrank to one letter.** The results column is about 366px there, and the ref's ≤400px rule (status under the name, the clip over both lines, no table head) had not been ported. It is now.
5. **After a rename saved with Enter, focus did not return to the pencil.** The `requestAnimationFrame` could fire before React rendered the pencil back. It now refocuses in an effect after the render.

### Measures (`tests/e2e/queryLettersV6.measure.ts`, through `npm run e2e:emu`, one worker)
26 passed, 1 skipped (the baseline recorder). The red proof (`QL6_BREAK=all`) turned 15 red.

| Lock | What it asserts | Population | Red proof |
|---|---|---|---|
| QL6-1 | the header box (x, y, w, h, title, button) within 1px of the v5 baseline at 1920 and 1440 | 8 numbers × 2 sizes, recorded on 8a2d3f555 | `header` break: red |
| QL6-2/3 | no sideways overflow at all five sizes; fitted at 1100 and up by the rule (1920: 641, 1440: 461, 1288x660: 514, 1100x760: 614); stacked below 1100 | 97 elements per size | `overflow`, `fit`: red at all five |
| QL6-3b | Comps-forward's table body scrolls inside itself and its head does not move | 33 rows, scroll height 2065 | `fit`: red at all four |
| QL6-4 | choosing a letter at 1288x660 scrolls its top to 16px under the slim bar, its bottom in view | the workspace's bottom was at 925 in a 660 window before | stays green under the CSS breaks; its red-before is the unit lock that `select` calls `revealDesk` |
| QL6-5 | the selected row navy with a navy pointer, the desk header white; a clicked, hovered row still navy; the filled button's words white | 1440, 1100 | `navy`, `hover`, `ink`: red |
| QL6-6 | each bar part as wide as its count (±1px), the counts summing to sent, full + partial = more | 4 parts at 1920 and 1288 | `bar`: red |
| QL6-7 | the default order is by status; Agent A–Z then Z–A; Sent | 33 rows | logic: `sortQueries` unit cases |
| QL6-8 | at a results column of 660 or less: Sent hidden, the clip shown; 400 or less: no table head; the name at least 150px everywhere | 33 rows × 5 sizes (4 narrow, 1 wide) | `narrow`, `squeeze`: red |
| QL6-9 | a sent letter's comps as chips without crosses, and "Comps are fixed once a letter has gone out." | cv25-ms "Query letter v2": 9 sent, 2 comps | logic: `letterFixed`, unit-locked in Phase 2 |
| QL6-J1 | the letter itself: attach, replace and Undo, remove and Undo | Comps-forward | — |
| QL6-J2…J6 | New letter with the list field and its Undo; what it includes, remove and Undo; rename inline; retire opens the fold, Bring back; attach the letter you sent from the table, remove and Undo | seed-ms-1 | — |
| QL6-P | the phone page at 390 pixel-identical to the v5 baseline | 329,160 pixels, 0 differ | — |

`tests/e2e/queryLettersV5.measure.ts` is retired; `tests/e2e/RETIRED-by-query-letters-v6.md` names each test's successor. `tests/e2e/pageWidth.measure.ts` is re-pointed from `.ql5-frame` to `.ql6-dk`.

### Unit locks
`v6/qlv6Fit.test.ts` (12; 3 red with the floor at 400, the room test dropped and the left column unscrolled). `v6/qlv6Results.test.tsx` gains three cases for fixes 2–4.

### Screenshots
`reports/query-letters-v6/shots/`: the page at every size, Comps-forward, the reveal, the sorted table, the narrow tables, the letter file, the New letter panel, renaming, the retired fold, the attached popover, the fixed comps, the phone. `00-ref-left-app-right-*.png` set the ref beside the page at 1440x900 and 1288x660. The baseline's header boxes and phone screenshot are in `reports/query-letters-v6/baseline/`.

### Gates at Phase 4
- `tsc` (6 GB heap): exit 0, 0 errors.
- `vite build`: exit 0, no error or warning lines.
- `vitest run`: `Test Files  1 failed | 1046 passed (1047)` · `Tests  1 failed | 14551 passed | 3 skipped (14555)`. The one red is the inherited `todoNudgeClosePhase6`.

## 9. On dev

- **The line:** `dev/line-…-vv9-vv10-qlv6` at d2a28dc86, a fast-forward of the line dev served (`…-vv9-vv10` at 8a2d3f555, `index-l4L9r_o_.js`; the only commit after that bundle's source is the Versions v10 report). Also pushed as `query-letters-v6`. Nothing is merged to `main`.
- **Hosting:** built from a clean checkout of the pushed tip (`npm run build:dev`, no error or warning lines) and deployed with `--config firebase.dev.json --project scriptally-dev`, behind a guard that dev still served `index-l4L9r_o_.js`. **Dev now serves `index-IBXIaRtB.js`.**
- **Firestore rules (dev only):** the release `cloud.firestore` now points at ruleset `d1ae42c5-…`, `updateTime` 2026-12-06T17:44:02.962Z. `tests/e2e/rulesProbe.mjs` gained a v6 block. On dev: `includes` and `letterFile` + `letterFileAt` updates ACCEPTED; `includes` over 24, `includes` not a list, `letterFile` over 256 and `letterFileAt` not a string DENIED; the letter restored. (The probe's one warning is the known one: dev Storage is not set up.)
- **Checked on dev** with the harness login (`ALLOW_LIVE_FIRESTORE=1`, read-only locks only): QL6-2/3 and QL6-3b at 1440x900 and 1288x660, QL6-4, QL6-5 at 1440, QL6-6 at 1288 and the side-by-side shots. 9 passed, with the same fitted heights as the emulator (461 and 514). Screenshots: `reports/query-letters-v6/shots-dev/`.

## 10. Baseline against final

| Gate | Baseline (8a2d3f555) | Final (d2a28dc86) |
|---|---|---|
| tsc (6 GB heap) | exit 0, 0 errors | exit 0, 0 errors |
| vite build | exit 0, chunk-size note only | exit 0, no error or warning lines |
| vitest | 1 failed, 14484 passed, 3 skipped (1043 files) | 1 failed, 14551 passed, 3 skipped (1047 files) |

The one red both times is the inherited `todoNudgeClosePhase6.test.ts`.

## 11. Commits

| Commit | What |
|---|---|
| e4dc5be07 | Phase 1: includes list and letter file (types, dev rules, helpers, the ref, the report's top) |
| 8f7df0477 | Phase 2: letter list and desk (11 v5 components deleted, listed in §6) |
| a1b3772ed | Phase 3: results bar and queries table (`attachedLine` replaced by `attachedOfLine`) |
| d2a28dc86 | Phase 4: fit to screen, locks and measures (`queryLettersV5.measure.ts` retired) |
| this one | the report's close, the probe's v6 block, the dev screenshots |

## 12. The comps rule (ruling 6)

The page reads comps v25's rule as it stands: `letterFixed` (comps recorded **and** the letter gone out). A fixed letter shows its comps as chips without crosses and "Comps are fixed once a letter has gone out." in place of the add chip. `updateVersion` still refuses the change, so the rule holds even if the page were wrong. A letter that has gone out with **no** comps recorded is not fixed: the add chip stays, so the writer can say which comps it named. Measured on cv25-ms's "Query letter v2" (QL6-9).

## 13. The group mapping (ruling 1)

| Group | A query is in it when… |
|---|---|
| Asked for the full | its history reached a full request or an offer (`reachedFull` or `reachedOffer`), whatever its status now |
| Asked for a partial | it reached a request (`reachedRequest`) but not a full one |
| Waiting to hear | no request, and still open (`courtOf` ≠ closed) |
| Closed with no request | no request, and closed |

Full + partial is exactly "asked for more" on every harness letter (locked). The table still shows each query's current status pill, and its default order is still current status, furthest along first.

## 14. What prod is owed

Nothing here has gone to prod. Before this page can ship:
- **The Firestore rules:** the three `isValidVersion` clauses and the three allowlist keys (`includes`, `letterFile`, `letterFileAt`). Without them every v6 write on prod is denied silently. Prod rules deploys are Nick's (`npm run deploy:rules`).
- **v5's `sentLetterFile` rules**, if v5's never went to prod.
- **The code** itself, through `main` and `release/live-1`.

## 15. Questions for Nick

1. **At 1440x900 the table body is about 94px tall** (one and a half rows). The room rule gives the workspace 461px there, because the header takes the top 305px. Should the fit use the one-window rule (here 754px, the header scrolled away) whenever the room rule leaves the table body under, say, three rows?
2. **Recording the first comps on a sent letter cannot be undone from the page**: one pick makes the letter fixed, and there is no toast or Undo. Should the first pick on a sent letter get a toast with Undo (a new string), or a confirm?
3. **Below 400px of results column the table head goes**, as the ref does, and with it the sort. At 1100 wide that is the case. Is losing the sort there right, or should the head stay as a one-line sort control?
4. **The ref's "How it works" header button and its header layout** are not built (ruling 2 kept the header). Is "How it works" wanted at all on this page?
