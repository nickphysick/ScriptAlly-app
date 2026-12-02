# Query letters v5: letters you track, not write

Branch `query-letters-v5` (pushed; not merged). It was cut from 624b1ca4f, the commit dev served when the session began.
Dev now serves **`index-C6BKIdfW.js`** (release `ab237ab51`, branch `dev/line-tdv1-qlv5`). Dev's rules are ruleset
`d1bbd930`, released 2 Dec 19:34:40Z, and are byte-identical to this branch's `firestore.rules`. Prod is untouched.

## 1. False premises

1. **"design-refs/query-letters-v5/SHA256SUMS" was in the repo.** It was not. `query-letters-v5-pack.zip` was in `~/Downloads`. I unpacked it, its SHA256SUMS verified the HTML (`15d20e7d…`), and the pack was committed as is (64f907c5d). No older ref was used.
2. **"Retire through `updateVersion` … status Retired / Active" (0.5).** `updateVersion`'s field list has no `status`. Letters retire through `archiveVersion` (status `Retired`) and come back through `restoreVersion` (status `Active`). The page uses those two.
3. **"Comps it names uses the same writer CompLetterPicker uses."** That writer, `updateVersion({ compIds })`, refuses a change to a sent letter whose comps are recorded (comps v25: a comp's queries are derived from its letters' `compIds`). On such a letter the comps pencil opens, but Save says "These comps went out with your queries, so they stay as they are." I did not relax the rule. **Your call** (see 5).
4. **"Delete … only where nothing outside the page imports it" leaves `queryLetters.css` in place, and its rules leaked into v5.** Submission packages imports `queryLetters.css`. Its `.qlp …` rules styled the new page; I found this in the browser, where the In use pill's words were cream on cream. The v5 root is `.ql5p`, and nothing on the page matches `.qlp`.
5. **Dev moved during the session.** By deploy time it served To-do desks v1 (`50aaee5cf`, `index-BPAmLzq_.js`). I merged that commit into `dev/line-tdv1-qlv5` and deployed the merge. The hash guard sat in the deploy command.
6. **"Upload a file, the guard bar and beforeunload" (Phase E) lived in the page, not LetterDesk.** They went with the page rewrite in Phase B. The rest of the list went in Phase E.
7. **The unpicked band includes queries the first letter is credited with (the Original rule).** By the brief's definition (no trace, no `sentVersions`) these queries count towards the first letter's figures and are also listed in the band until they are picked. I followed the brief.

## 2. What Step 0 found

- **0.1** As in 1.1.
- **0.2 The page as it was.**
  - `QueryLettersPage.tsx` was the v2.4 desk: the navy OpenHeader with "+ New letter" and "Upload a file", the editor state, the guard and beforeunload.
  - `LetterDesk.tsx` held `LetterRows`, `LetterView`, `LetterEditor`, `ReadRail` (with CompLetterPicker), `WriteRail`, `DayOne` with its textarea, and `DeskSkeleton`.
  - `letterBits.tsx` held `fmtDay`, `plural` and the line icons.
  - `queryLetters.css` was the desk's sheet.
  - `lib/queryLetters.ts` holds the figures. `lib/letterDiff.ts` drove "Show what changed".
  - Tests: `ql24.test.ts`, `queryLettersPageSmoke.test.tsx` and `qlRender.harness.test.tsx`, plus e2e `queryLettersV2/V21/V24.measure.ts` and three seeds.
  - Importers outside `components/letters`:
    - `lib/searchSources.ts` imports `fmtDay` and `plural` from letterBits.
    - `comps25/CompLetterPicker.tsx` only mentioned LetterDesk in a comment.
    - `App.tsx` imports QueryLettersPage and MaterialsLock.
    - `phone/v5/MaterialsV5.tsx` imports MaterialsLock.
    - `SubmissionPackages.tsx` imports `queryLetters.css`.
    - Nothing outside imports letterDiff.
- **0.3 Who writes a query's `sentVersions`.**
  - At log time: `lib/queryActions/logSave.ts`.
  - Afterwards: `sentCorrectionFields` (`lib/queryActions/sentCorrect.ts`), merged into `updateQuery` by EditJourney and by the query card's edit mode.
  - The rules allow `sentVersions` on update (list, at most 10).
  - Pick them writes `updateQuery({ sentVersions: [letterId] })` and nothing else (see 6).
- **0.4** `ManuscriptVersion.notes` exists. The rules allow it on create and update, up to 16,384 characters, and the update allowlist includes it. It became "How it's structured". The UI caps it at 2,000.
- **0.5** As in 1.2.
- **0.6** No query field held a file name. I added `Query.sentLetterFile?: string` (at most 256).
  - Rules: one clause in `isValidQuery`, the key in the update allowlist, and its own group in `isValidQueryChange`.
  - Budget, measured with the expression-count measure on this tree, before and after (`reports/query-letters-v5/ledger/rules-before|after/`):
    - Every update reading is still allowed: **1,807 → 1,830** coverage units (+23).
    - Most keys one update may change on the fullest query: **28 before, 28 after**.
    - A whole fullest-query create was **denied before and after**. Rules budget v1 recorded this as a known item.
  - The red gate did not trip.
- **0.7** **7 of 10** query-letter versions carry `contentDraft` text. This count comes from the committed harness snapshot (`tests/emulator-seed/harness.json`, a copy of the dev account taken 2 Nov), not from a live read of dev. Nothing was deleted, and v5 never reads the field.
- **0.8 Reused, by file:**
  - `shell/OpenHeader` in `.qc151.qc153`.
  - `shell/SidePanel` with Log a query's `.laq` shell (`qcLogStages.css`).
  - `shared/FlowHead` with `ARCHIVIST` (`/images/archivist-head.png`).
  - `StatusDot` with `STAGE_NAME` (the Queries list's pill).
  - `agentInitials`, `agentPrimary` and `agentSecondary`.
  - `shared/MaterialIcon` `letter`.
  - The toast from `toast/ToastProvider`. It gained an optional, additive `clearToasts(channel)`.
  - The rust is `--sp-rust`. The frame uses the `--sp-rc-*` tokens.

## 3. Phases

| Phase | Commit | Locks (each proved red by a mutation first) | Gates |
|---|---|---|---|
| A | 2629ecf6b | `lib/queryLettersV5.test.ts`: unpicked, early days (10), marks order, attached-line grammar. Red: withdrawn kept, threshold 15, marks unsorted, "these" always | tsc 0 |
| B | f20f812f6 | smoke rewritten for every state (`queryLettersPageSmoke.test.tsx`, 10) | tsc 0, build clean |
| C | 2ab0d76ee | `v5/qlv5Journeys.test.tsx` (19). Red: pill nested in the card button, navy bar, navy pointer, a text write, the toggle shown on the first letter, retiring the letter in use, Save enabled with no name | tsc 0, build clean |
| D | c2cb1ee6a | `v5/qlv5Attach.test.tsx` (10). Red: allowlist entry dropped, limit 512, an extra write, count ignoring files, the six-row cap. Budget test now counts 67 / 74 | rules budget 327 passed |
| fix | 101168e5d | My own slips, caught by the full run before E: the postmark's short month outside lib/dates (C), and the allowlist line breaking `versionsV2.test.ts`'s adjacency (D) | 81 passed |
| E | cf37782f2 | `v5/qlv5Retired.test.ts` (5). Red: a desk file put back, a beforeunload put back | tsc 0, build clean |
| F | 00a1ab1bb | `tests/e2e/queryLettersV5.measure.ts`: **17 passed** at 1717 and 1280 | full Vitest **14,280 passed, 0 failed** (baseline 14,248 / 0); `test:rules` **576 passed** |

**Phase F's measured readings:**
- The header's top and left equal the Query Centre's: 144 and 112 at both widths.
- There is one filled primary ("+ New letter").
- Overflow is 0, both scrollable and clipped.
- Nothing clickable is under 32px.
- The bar is `rgb(255,255,255)`. The outline is none.
- The pointer sits 0px off the card's centre.
- The panel's close button and footer are in view at 900 tall.
- The open letter's columns stack below 1320.

**Phase F's red proof (`QL5_BREAK`):**
- The all-breaks run turned header, small, bar, outline and pointer red.
- Filled and overflow were proved alone, because the wide frame pushed "Pick them" off-screen.
- The overflow lock first read 0 under its break. The page box widens with its content, so I re-aimed the lock at the window and the scroll port. It went red: 795px over at 1717.

Dev rules: `rulesProbe.mjs` gained a v5 case. `sentLetterFile` is accepted and 257 characters are denied, on live dev.

**The merged dev line:** tsc is 0. Vitest has 1 red, `todoNudgeClosePhase6.test.ts`. It is red on dev's own `50aaee5cf` alone, so it is inherited from To-do desks v1, not caused by this merge.

## 4. Screenshots and bundle

`design-refs/query-letters-v5/screens/`:
- **The states:** 01–02 three in play, 03 day one, 13 only one letter.
- **In use:** 04 the popover, 05 after a switch.
- **New letter:** 06 empty, 07 filled, 08 the leave strip, 09 done.
- **Pick them:** 10 chosen, 11 done.
- **Retire and bring back:** 12 retired, 14 brought back.
- **The rest:** 15 a pencil open; 16 an attached chip, 17 its popover; 18–19 at 1280.

Dev bundle: `index-C6BKIdfW.js`.

## 5. Held back or owed

- **Owed to prod: the rules.** `sentLetterFile` in `isValidQuery`, in the query update allowlist and in its own update group. It is on dev only.
- **For you: the comps pencil on a sent letter.** Should "Comps it names" stay editable once a letter has gone out, which would relax comps v25's fixed rule? It currently refuses, with the line in 1.3.
- **Inherited red:** `todoNudgeClosePhase6.test.ts` on To-do desks v1.
- **Not run:** `tests/e2e/pageWidth.measure.ts`. Its letters row was re-pointed, because the old selector had matched nothing since v2.4.
- `queryLetters.css` and `MaterialsLock` stay, because other pages import them.

## 6. Decisions not in the baked list

1. **Pick them writes `sentVersions` only**, through `updateQuery`. It does not write the whole "what was sent" correction (`sentCorrectionFields`), which would rewrite `sentHow` and the frozen summary and stamp `sentCorrectedAt`. Picking a letter adds a fact; it does not correct the send.
2. **A new letter with no comps chosen leaves `compIds` absent**, not `[]`. Under comps v25, absent means "not recorded" and accepts one save after the letter is sent; `[]` would lock it.
3. **"See all" uses the Query Centre's existing `?ids=` filter**, labelled "Sent with <name>". There is no letter filter, and this is the existing exact-queries one.
4. **The page responds before the write is acknowledged:** selection, postmark and outline come at once. The toast follows the ack, so it confirms a real save.
5. **The status pill's stage fill:**
   - Queried → q.
   - Partial → p.
   - Rejected, No Response or Withdrawn → c.
   - Every other status → f.
   - On the marks, "passed" is any reply that did not ask for more (`isReply && !isMore`).
6. **The duplicate-name check includes retired letters**, as the ref checks all letters.
7. **Copy changes:**
   - The New letter placeholder is generic. The ref's example named its own book.
   - With no comps in the library, one hint replaces the two.
8. **Writes to many queries run in parallel** (Save and Undo in Pick them).
9. **Loading shows no header button**, as v2.4 did.
