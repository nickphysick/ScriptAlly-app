# Query list headings v1

Restyle the group headings on the Query Centre's List when Group = What's next. Nick's ruling, 4 Dec 2026: "go with birds eye lines". Styling only: the groups, their order and counts, the folds, the calm line, the rows and the Next cell do not change.

Dev only. Never main, never prod. CLAUDE.md is the authority on worktrees, measurement and deploys; where this prompt and CLAUDE.md disagree, stop and say so.

## Why

Query list default v1 (30 Nov, commits da58f2cf3 to 4452e54b0) gave the List one "Needs action" heading over five piles. As built:

- each pile's heading is bold navy serif with an italic reason beside it, which Nick does not like;
- "No action needed" and "Closed" take the same style as the piles, so they read as two more piles of Needs action.

The new look is the one Birds-eye already uses for the same piles (`.dbw-sl` in `deskBirds.css`, v1.4.2), sized up for the List's taller rows.

## Refs

Unzip `query-list-headings-v1-pack.zip` into `design-refs/query-list-headings-v1/`:

- `query-list-headings-v1.html` (sha256 `cbd203fa24f721ad9c8b52d9969f04139e6d73a42f8d8c3240087f5cc3bfa9d6`)
- `screens/01` to `07`
- `SHA256SUMS`

The mock is a stand-in page with sample data. **Only its headings are the spec.** Its rows, toolbar, panel, column widths and header row are not, and nothing about them is to be copied. Its switch shows the ruled look and the look as built.

## Step 0: recon gate (report before any edit)

0.1 Name the line dev serves and confirm it against the served bundle, as CLAUDE.md requires. When this prompt was written it was `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1` at `ebc10e1e2`; it may have moved. Cut branch `query-list-headings-v1` from it, in its own worktree (`git worktree list` first).
0.2 Refs present, `sha256sum -c SHA256SUMS` passes.
0.3 Baseline tsc, build and Vitest numbers.
0.4 Confirm these are as described. Line numbers are from `ebc10e1e2`:
- `src/components/queries/centre/QcPage151.tsx`, about lines 461 to 476: under What's next, `<div class="qld-top" data-qld="top">` (`<b>Needs action</b><small>{actN}</small>`) is drawn before the first Needs action section. Each section is `section.qc153-grp[data-k]` (`.is-act` on the five piles) with a heading `div.qc153-sec.qld-sec[data-qc153="heading"]` holding `<b data-qc151="section">`, `<small data-qc1533="count">`, an `<em>` (the reason from `listWhy172`, or empty and `aria-hidden`), and the `.qld-hide` button when the group is folded-capable and open.
- `src/components/queries/centre/queryListDefault.css`, lines 1 to 13: the heading rules to replace.
- `src/lib/smart172.ts`: `SW172` (the panel's dot colours) and `ACT172` (the five piles).
- `qcv169.css` line 42: `.qc169 .qc153-grp + .qc153-grp { border-top: 1px solid #efe8de; }`.
0.5 List every reader of the heading: `tests/e2e/queryListDefault.measure.ts` (reads `[data-qld='top']`, the heading's `textContent`, `data-count`, `[data-qld='hide']`), `tests/e2e/qc172.measure.ts`, `qcv1724.test.tsx` (the `.qc153-sec` arrival rule), `qcState155.test.tsx`, and any other you find.

STOP only if the refs are missing or mismatched, or the heading markup is not as 0.4 describes. Name any other false premise at the top of the report and carry on.

## Phase 1: the headings (one commit)

Scope: desktop (min-width 768px), Group = What's next only. Every other grouping keeps its headings. Light only.

**The DOM's text does not change.** Capitals, the "· " before a pile's count and the dot are CSS or an `aria-hidden` element with no text. A heading's `textContent`, `data-label`, `data-count`, `data-qc153`, `data-qc154`, `data-qld` and the section's `aria-label` read exactly as they do now.

Allowed markup changes, and no others:
- a class that tells a pile's heading (the five in `ACT172`) from a top-level one ("No action needed", "Closed");
- on a pile's heading, one dot element before the name: `aria-hidden="true"`, no text, its colour `SW172[s.key]` read from `smart172.ts`, never a copied hex.

### Top-level headings: Needs action, No action needed, Closed

All three look the same.

| | |
|---|---|
| Name | Special Elite (`--sp-type`) 400 22px/1.2, `#1c130f` |
| Count | Source Serif (`--sp-serif`) 400 16px, `#5b4f47`, 10px after the name |
| Padding | 20px 18px 10px |
| Reason (No action needed only) | italic 400 14px/1.2 `--sp-serif`, `#5b4f47`, at the right-hand edge (`margin-left: auto`, right-aligned) |
| Hide (Closed, when open) | as built, after the reason, at the right-hand edge |
| A top-level heading that is not the first thing in the list | 14px of space above it, then a 1px `#e2ddd3` line across the card |

"Needs action" keeps its own element (`.qld-top`); it only has to compute the same as the other two. When nothing needs the writer, the calm line stays first and "No action needed" follows it with no line or extra space above.

### Pile lines: the five under Needs action

| | |
|---|---|
| Height | 34px, contents centred vertically |
| Ground | `#faf8f5`, full width of the card, with a 1px `#f0ebe4` hairline at its top and bottom edge (inset, so the height stays 34px) |
| Padding | 0 18px |
| Dot | 8px circle, `SW172[k]`, 8px before the name |
| Name | `--sp-serif` 600 13px, `letter-spacing: .06em`, `text-transform: uppercase`, `#4a4f5a` |
| Count | `--sp-serif` 400 14px, `#5b4f47`, not capitals, no letter-spacing, drawn "· N" with the "· " from CSS |
| Reason | italic 400 14px/1.2 `--sp-serif`, `#5b4f47`, sentence case, at the right-hand edge |
| Hide (Consider closing, when open) | as built, after the reason |

Around them:
- No line between one pile's section and the next: the pile line's own hairlines do that job, so the `qcv169.css` group border must not also draw between the five piles (it would double the line).
- The first row under any heading has no top border.
- A folded block (`.qld-fold`) directly under a pile line has 12px above it.
- The arrival animation on the first group's heading (`qcv172.css`, asserted by `qcv1724.test.tsx`) still runs.
- A pile picked in the filter panel, shown as the only group, takes the same pile line.

Contrast, computed from the hexes: name on the ground 7.75, count and reason on the ground 7.46, reason on white 7.91. Measure them on the rendered page.

Birds-eye's own lines are 24px with 12px capitals. The List's are 34px and 13px on purpose, for its taller rows. Do not change Birds-eye.

## Phase 2: measurement, report (one commit)

Extend `tests/e2e/queryListDefault.measure.ts`; run it through the emulator guard at 1440×900 and 1280×800, on the four seeded campaigns. Lock, read off the rendered page:

- each pile line: height 34, ground, both hairlines, the dot's size and that its colour equals that pile's dot in the filter panel's key, the name's computed font, letter-spacing, transform and colour, the count's pseudo-element;
- the three top-level headings compute the same font, colour and padding as each other;
- the line and 14px above "No action needed" and "Closed", and neither above the first item;
- no doubled line between two piles (one hairline's worth of non-white between a pile's last row and the next pile line's ground);
- the reason's right edge and Hide's right edge sit at the card's 18px inset;
- every heading's `textContent`, `data-label` and `data-count` equal the values from before this branch (run the read once on the base build and keep it as the red-before);
- Group = Status and Group = None headings compute exactly as on the base build;
- the existing locks in the file still pass, unchanged except where they read a style this prompt replaces.

`reports/query-list-headings-v1/REPORT.md`: baseline and final tsc, build and Vitest; before and after shots of all four campaigns at both sizes, plus Consider closing open; the red-before; anything chosen that this prompt did not decide, with the reason; anything left.

## Deploy

Dev hosting only, by CLAUDE.md's rules: name the branch the served bundle was built from, merge this branch onto it as a new line branch, deploy from a clean checkout of the pushed tip, confirm the served bundle hash. A failed check is a stop. No rules, no functions, nothing to prod.

Remove the worktree before the session ends and say so in the wrap-up.

## Not in this round

- The words of any heading or reason, the groups, their order, the folds, the calm line.
- Rows, the Next cell, the column header row, the toolbar, the filter panel.
- Birds-eye, the phone, the To-do list.
- Sticky headings.
