# Synopses v1 — report

Branch `synopses-v1`, cut from `dev/line2-vv152-cv781-pk70` (0b12197b0), which contains Submission packages v70. Dev only; main and prod untouched. Step 0: reports/synopses-v1/STEP0.md (no stop).

## 1. False premises (first)

- **"From {version}" and the "From version" field.** `ManuscriptVersion.bookVersionId` is for sample pages only (data contract in types.ts), and no synopsis form offers it. Neither is built.
- **"Edited {date}".** Nothing stores when a synopsis was last edited. Not built; the line under "The synopsis" shows only "{n} words".
- **"Keep it as a file".** The app's only file option is MaterialModal's **name only**: it stores a file name, and nothing is uploaded. That is what the slide-in offers, labelled "Paste text" / "Name only" in sentence case. The modal's own labels are small uppercase, which the brief rules out.
- **"Which synopsis went" is not always stored.** It is missing for imported queries, a synopsis ticked with none saved, the partial/full rungs (which record by name), and Edit corrections. Those queries count for no synopsis. The rest is stored, so nothing was blocked.
- **"How it works".** No copy or artwork exists for synopses, so it is left out, as the brief allows.

## 2. Phases

| Phase | Commit | What was checked |
|---|---|---|
| Step 0 + 1, the model | `0ba365096` | lib/synopsesV1 + 11 unit cases; 4 planted breaks turned 5 cases red |
| 2–4, the page, New/Edit, links, performance | `05f74de81` | tsc and build clean; nav, route and plan-gate locks moved; new smoke test (populated, day one, routed) |
| 5, locks, measure, docs | this commit | 5 page source locks, red-before-green; syn1.measure T1–T7 at 1288 and 1512; docs/decisions/synopses.md |

**One commit for Phases 2–4, not one each.** The page, its slide-in and its performance table are parts of one component. SynopsesPage renders all three, so they could not be built or checked apart.

**What the measure found (all at 1288 and at 1512, the same unless stated):**
- **T1, the tab strip.** All seven Materials tabs show by name; none is folded into "+N".
  - At 1288 the tabs have 12px sides and no gap. The last tab ends at 967px; the search field starts at 1013 and Quick actions at 1063. Tab widths: 105, 132, 101, 143, 102, 181, 100.
  - At 1512 the tabs keep 20px sides and a 2px gap. The last tab ends at 1091; the search field starts at 1237.
- **T2, the headings.**
  - There is one h1, "Synopses", in Special Elite at 30px.
  - The subheading is on one line.
  - "My synopses" and "Synopsis performance" both compute to Source Serif 4, 18px, weight 600, line height 23.4px, colour rgb(28,19,15). That is identical to "My packages" and "Package performance".
- **T3, the header and hawk.** They measure the same for a sent, a written, an empty, the seed and a retired synopsis:
  - header 112px tall;
  - hawk 138px tall, 22px in from the card's right and 26px above it, feet on the header's bottom edge.
- **T4, New.**
  - The heading button, the dashed card and the slim bar each open the slide-in titled "A new synopsis." / "Let’s get it down.".
  - Focus goes to the name field, then back to the opener when it closes (by Escape or ✕).
  - The word count reads "5 words".
  - Saving shows the new synopsis open. Its stored record is `{Synopsis, text, wordCount 5}`.
- **T5, the lock.**
  - A sent synopsis shows the lock line and "Make a copy to change it". Its Edit is titled "syn1 Sent." / "Your synopsis.", shows the lock and has no text field.
  - An unsent synopsis has no lock and edits its text.
- **T6, the links.** A synopsis's package row "Open" lands on `/queries/packages?pkg=seed-pkg-1`, with that package open. The package's Synopsis row "Open" lands back on `?syn=seed-mat-syn`, with that synopsis open.
- **T7, scrolling.**
  - Only the list is sticky.
  - The slim bar is off at the top and on after scrolling.
  - Nothing overflows sideways (0 / 0).

**What the measure caught.** The first runs failed T4 and T7: the page did not own its scroll.
- The cause: its StagePage was a flowing page, and the shell's `fit` (which bounds the scroll) is keyed on route keys. `materials` also covers Query letters and the Overview.
- The fix: the Synopses StagePage is now `layout="fill" clip`, and AppShell's `fit` names the `/materials/synopses` path, so Query letters and the Overview are untouched.
- Also found: the fixture needed an `id` field in each document, as the seed's documents have; the app reads it.

## 3. Locks and planted breaks

- **lib/synopsesV1.test.ts (11 cases)** covers:
  - a synopsis's queries are only those it went with;
  - the lock after sending is the store's `isVersionSent`;
  - Retire is hidden while the package in use sends it;
  - counts come from `countsOf` / `verdictOf` / `mostAskedForMore`.
  - 4 planted breaks turned 5 cases red.
- **components/synopses/syn1.test.ts (5 page locks)** covers the rows' source, Retire / Bring back, the slide-in lock, performance's rules, and the Packages "Open" link. Each lock fails on its own planted break (5 of 5).
- **syn1.measure `SYN1_BREAK=all`: 14 of 14 went red.**
  - 12 went red in the full run.
  - T2's first break (a font change) lost to the brand font override, which forces headings with `!important` at higher specificity, so it changed nothing. It was replaced by a break the test reads (the h1's words), and both T2 widths then went red.
- **Locks moved with the change (each with a note in the test):**
  - the Materials pages list is now seven, and the nav paths fifteen (workspaceNav, navProMarks, railMenu, tabStrip);
  - topNav: "Synopses" is no longer on the list of labels that may not appear, since it has a route now;
  - pk69 B: the Synopsis row now carries its link;
  - pk66 N8: the synopsis slide-in draws the packages hawk, as the reference's `openSyn` does;
  - pk69 slim: its words are props, with the Packages page's words as the defaults.
- **The fixture:** four "syn1 …" synopses and one query, deleted in the same run. Asserted afterwards: `{"versions":0,"queries":0}`.

## 4. Baseline against final

| | Baseline | Final |
|---|---|---|
| tsc | 0 errors | 0 errors |
| build | clean | clean (the chunk-size note only) |
| Vitest | 3 failed / 14804 passed / 3 skipped | 3 failed / 14828 passed / 3 skipped — the same three (marketingTokens, dates, todoNudgeClosePhase6), all failing before v69 |

## 5. The hawk and the tabs bar

- **Hawk.** Query letters' `EXPLAINER_ART`: `/images/packages/packages-hero-boxes.png?v=aee79d51`, imported, not copied.
- **Tabs bar at 1288.** Seven tabs end at 967px against the search field at 1013: a 46px margin, with Quick actions further right at 1063. Below 1400px each tab has 12px sides and there is no gap; at 1400px and over, the tabs are unchanged.

## 6. What could not match the reference

- **"From version" and "Edited {date}"**: see section 1.
- **"How it works"**: left out; see section 1.
- **The file option** is name only, as the app has it today.
- **The slide-in's Content field** offers "Paste text" / "Name only" above the text box. The reference shows a text box only; this is the app's existing file option, as the brief asked.
- **Synopses has no tally in the sidebar.** None was asked for.

## 7. Questions for Nick

- **Y1. A synopsis that has gone out is locked.**
  - Built: the store's `isVersionSent` decides it. The page shows "It’s gone out, so the text stays as it was sent." and "Make a copy to change it", and Edit changes only the name.
  - Keep?
- **Y2. A synopsis's results count every query it went with, across packages.**
  - Built: `queriesWithPiece`. A query that recorded the synopsis counts for it in any package; with no record, the synopsis in the credited package's slot counts.
  - Keep?
- **Y3. The page borrows Query letters' hawk** (packages-hero-boxes.png).
  - Built as such, and measured at 138px tall, 22px in, 26px above the card.
  - Is there synopsis artwork to come?
- **Y4. Tabs tighten below 1400px** to fit seven: 12px sides and no gap, on every section's strip.
  - Measured at 1288: 46px clear of the search field.
  - Keep?

**Separate brief owed (from BRIEF-2's rulings).** Desktop Log a query does not record what a query was based on.

## 8. Where it is

- **Branch:** `synopses-v1`, pushed, not merged.
- **Dev line:** `dev/line2-vv152-cv781-pk70-syn1` = `synopses-v1` at `cc565a026`. It fast-forwards the line dev served (`dev/line2-vv152-cv781-pk70`, `index-BREeFb4d.js`; checked inside the deploy command).
- **Deployed:** https://scriptally-dev.web.app now serves `index-MwDc5QlV.js` (built from a clean checkout of the pushed tip).
- **Deployed check:**
  - The bundle loads with no console errors.
  - The deployed AppRoot chunk carries the route (`/materials/synopses`, 5 times) and the page's subheading.
  - The page was not viewed signed in: the browser pane had no dev session. The emulator measure is the rendered evidence.
- **main and prod:** untouched.
