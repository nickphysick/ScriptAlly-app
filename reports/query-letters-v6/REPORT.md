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
