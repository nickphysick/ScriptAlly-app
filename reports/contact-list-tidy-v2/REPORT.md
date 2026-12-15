# Contact list tidy v2 — report (15 Dec 2026)

Branch `contact-list-tidy-v2`, cut from the line dev served (77bd0b9a9, which contains tidy v1's 439ede799).
Design ref `design-refs/contact-list-tidy-v2/contact-list-tidy-v2.html` (SHA256 matched `83fe7306…625d9`).

## False premises and differences (read first)

1. **"Fit highest first, then surname."** Fit's sort breaks ties by the **shorter reply time first**, then surname (`sortFacts`, since Add agent v1). I did not change it: it is the Fit heading's own order, locked by M6. Ties at the same rating can therefore come out not in surname order.
2. **"A remembered choice wins, if remembering exists."** Remembering exists (`qh.cl.view`, per device), but the page wrote its grouping and sort on **every** visit, so nearly every device had a stored "Letter, Surname", which is no evidence of a choice. Tidy v2 adds `chosen`, set only when the writer picks a grouping or a sort (the Group menu, the Sort chip, a heading). Until then the list opens by the new rule. Older records have no `chosen`, so they open by the rule too.
3. **"Fit, highest first" with nobody rated.** The Fit heading is disabled until an agent is rated (it says so in its tooltip), so a list with both kinds and no ratings opens grouped Queried or not, **A to Z** inside the groups.
4. **The index row.** The prompt is silent on it. It cannot simply go: the page guide's step "Jump through the list" ticks when an index entry is used, and removing it would change what the guide saves. It stays, names the groups (mark, name, count), and shows only when two or more groups show. Its guide copy no longer promises letters, weeks and months.
5. **"Not queried" in Query status grouping.** It has no StatusDot (no query), so its mark is the same dotted navy ring as "Not yet queried".
6. **Location drop-down vs the old row.** The drop-down picks one country (as the ref does). A filter remembered from before with several countries still applies and reads "{first} +n" until changed.
7. **The ref's group heading has no top line on the first group** (`.grp:first-child{border-top:0}`); the prompt says a line above and below. The prompt wins: every heading has both.

## B0 — recon

- **Grouping:** `src/lib/contactV26.ts` (`Group26`, `GROUP26_OPTIONS`, `sections`; before v2 also `sectionKind`, `drawnSections`, `replyBucket`). Drawn by `ContactSheet26.tsx` (the group heading `.cl26-gh`, the margin labels `.cl26-mgl`, the index `Index26`).
- **The Group menu:** `ContactBar.tsx`, over the generic `GroupMenu<K>` in `ContactSheet24.tsx`. Before v2: Letter · Status · No grouping.
- **The default sort:** `DEFAULT_LIST_VIEW` in `src/lib/contactListMemory.ts` (surname, group26 "letter").
- **Remembered?** Yes, per device in localStorage `qh.cl.view` (group26, sort, reversed, …), read in `AgentList.tsx` and written by an effect on every mount (see false premise 2).
- **Shared with the Query Centre?** No. The Query Centre has its own GroupMenu in `QcToolbar140.tsx` and its own sections, so I carried on.

## Files changed

**Commit 1 — Part A** (38deb1133, plus 617c53783 for a dropped delete; see "Anything I could not do")
- `src/components/agents/contact/ContactViews.tsx` — the magnifier and genre field; the three drop-downs (`Sel`, `selChoices`); the v1.3 Location row and tidy v1's bottom pills deleted.
- `src/components/agents/contact/contactPanel.css` — quick picks, magnifier, field fade, drop-downs; the Location row and pill rules deleted.
- `src/components/agents/contact/contactListRows.css` — the heading tokens, 40px, the 1px line, labels, arrows, the Agent indent; the policy mark and line rules deleted.
- `src/components/agents/contact/ContactSheet26.tsx` — "Response time"; the reply cell alone.
- `src/components/agents/contact/ContactRowParts.tsx` — `PolicyBubble`, `PolicyMark`, `POLICY_WORDS` deleted.
- `contactListRows.test.tsx`, `contactQcLayout.test.tsx` — re-pointed.
- `tests/e2e/contactListTidy2.measure.ts` (new), its V3q snapshot; `contactListRows.measure.ts`, `contactListTidy.measure.ts` — re-pointed or retired; `tests/e2e/clrRead.mjs` — `--delete`.
- `design-refs/contact-list-tidy-v2/contact-list-tidy-v2.html`.

**Commit 2 — Part B** (c8a8321f0)
- `src/lib/contactV26.ts` — the four groupings, `groupOptions`, `countriesOf`, `openingView`; Letter, the sort-led sections, `sectionKind`, `drawnSections`, `replyBucket`, `SORTS26`, `STAGE_ORDER` deleted.
- `src/lib/contactListMemory.ts` — `Group26Key` is the four; `chosen`.
- `src/components/agents/AgentList.tsx` — `chosen`, `openingView`, `sortNow`/`revNow`/`groupNow`, one `chooseView`; the guide bubble's words.
- `src/components/agents/contact/ContactSheet26.tsx` — the group heading (`GroupGlyph`), the index over the groups; the margin labels, `SectionGlyph` and `MiniYou` deleted.
- `src/components/agents/contact/ContactBar.tsx` — the menu's words and the list's options; no divider.
- `contactListRows.css`, `contactV26.css`, `contactPrinciples.css` — the heading's look and pin; the margin, letter-index, year marker and mini-disc rules deleted.
- `src/lib/pageChecklist.ts` — the guide line.
- Tests: `contactV26.test.ts`, `contactListMemory.test.ts`, `contactListRows.test.tsx`, `contactQcLayout.test.tsx`, `pageChecklist.test.ts`.
- `docs/decisions/contact-list.md`, this report.

## Group options retired

Letter, Status (v26's four sets: Your move · Querying · Not queried · Closed), No grouping (renamed **None**). Also retired, since they were Letter grouping's sections under a sort: the reply-week, month-added, rating and stage sections, the status sort's "Nudge due" section, and the margin labels.

## Locks retired or edited

- **Retired:** tidy v1 T1 (the quiet heading's 1.5px rule) and T3 (the policy mark); T5 moved to tidy v2's V3q, and its snapshot is deleted.
- **Edited, contactListRows.measure.ts:**
  - `open()` opens on a remembered None/surname.
  - M2: "Response time"; lines are counted on the words, not the 12px arrows.
  - M7: a remembered None opens A to Z.
  - M9: 13.5px.
  - M19: Query status at 1280, replacing Letter and Nudge due.
  - M26/M34: the Location drop-down.
  - M30, M32 and M35: the drop-downs and the magnifier.
- **Edited, unit tests:**
  - `contactListRows.test.tsx`: heading tokens, the policy cell, groups sorting inside, and two sticky elements (was one).
  - `contactQcLayout.test.tsx`: sections, drop-downs, genre field, Location, Group button.
  - `contactV26.test.ts`: the groupings and the opening.
  - `contactListMemory.test.ts`: `chosen` and the retired keys.
  - `pageChecklist.test.ts`: the guide line.

## Checks (rendered page, emulator fixture, 1288 and 1680)

Ledgers in `ledger/` (from the final run on the committed build, c8a8321f0):

| Check | Result | What it reads |
|---|---|---|
| V1 | 22/22 | the heading is `rgb(250, 248, 244)`, min 40, a 1px `#e9e0d4` line; all five labels 13.5px/600 Source Serif 4; "Response time" present, "Response policy" absent; the Agent label's left = the first name's left (±1) |
| V2 | 81/81 | the fixture records a policy for 17 of 19 agents, and the loaded list's panel counts 14 who always reply (No 5); no row has a policy mark or policy words; every cell is "Up to n weeks" or "+ Add reply time" |
| V3 | 30/30 | no genre field at rest; the magnifier opens it under the pills, focused, tinted, with a 0.18s fade; a pick keeps it open; Esc removes it with focus on the magnifier; an empty blur closes it; three drop-downs in order (40 high, radius 12, listbox); options beneath in the panel's flow; one open at a time; Esc returns focus to the field; "Yes" = exactly tidy v1's Always reply rows; choosing closes and draws the navy ring; Any clears; "Not queried" on one line; no bubble in the panel |
| V3q | pass | the Queries page's filter panel, 0 pixels different from a baseline built from 77bd0b9a9 |
| V4 | 23/23 | nothing remembered: two headings, "Not yet queried" (3 agents) first, then "Queried" (16); Fit never rises in either group; the Fit heading shows the sort; sorting by Agent keeps both groups, each A to Z; with the three not-queried agents removed: no headings, A to Z |
| V5 | 3/3 | the menu is None, Queried or not, Query status, Location with three countries; with every agent moved to GB, no Location |
| V6 | 16/16 | scrolled 160px into the second group: its heading's top = the column headings' bottom (±1); just above is the column heading, not a row; just below is the group heading; z 5 < 6; the first heading pushed away; an opaque slate band |

**Red before Part B:** on the Part A build (38deb1133), V4 passed 11 of 23 (no headings, and Letter's sixteen sections); V5 read "Letter, Status, No grouping"; V6 had no group heading to measure.

**Re-pointed locks, also green on the rendered page:** M1–M4, M6, M7, M8/M9/M11, M10, M17/M18/M25/M30, M19, M21/M22, M24, M26/M34, M28, M29, M31, M32, M33, M35, and tidy T2 and T4.

**Gates on the committed tree:** tsc 0 errors; Vitest on src/components/agents, src/components/shell, src/lib/contact* and src/lib/pageChecklist* (97 files, 1060/1060); vite build clean (no errors or warnings).

## Anything I could not do

- **Not run:** the full contactListRows suite and the older version measurements that read the Letter grouping or the margin (cl24, cl26, cl254–cl256, clp1/clp2, clh2, contactV11–V18, and others). Those are earlier builds' records, already superseded, and were not re-pointed. M5, M20 and M23 were red before this work (see the rows v1.3 notes); I did not run them.
- **A commit-list slip:** Part A's commit staged the delete of tidy v1's T5 snapshot, but git read it as a rename of the identical V3q baseline, and the `--only` path list dropped the delete half. It landed as a follow-up, 617c53783 (no amend). So there are three code commits, not two.
- **Fit's tie-break, and the index row:** both left as they were, for the reasons under "False premises".

## Screenshots

`shots/` (each at 1288 and 1680): `list-grouped-*`, `list-all-queried-*`, `panel-rest-*`, `panel-dropdown-open-*`, `panel-genre-search-*`, `group-pinned-*`, `list-flat-*`.

## Deployed

Dev line `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11-psr1-mfx2-mmg1-msv32-tlc2-mbg1-tw2-mov5-tdl1-mtb1-qss1-mtb11-ttl1-sd-tw-ths1-ths11-aa1b-clt1-aa1c-aa1d-clt2` @ c8a8321f0.
It is a fast-forward of the line dev was serving (…-aa1d @ 77bd0b9a9, `index-p2fVu-xK.js`, guarded before the deploy). Dev now serves `index-v0hENiIW.js`, byte-identical to the build: https://scriptally-dev.web.app/#/agents

Not merged to main. Prod untouched.
