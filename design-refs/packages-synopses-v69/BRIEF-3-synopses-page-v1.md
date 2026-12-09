SYNOPSES v1 — a new Materials page for synopses, on the Materials layout rules

RUN UNATTENDED after BRIEF-2 is on dev. Do not ask questions. Where this brief says STOP, write the report and stop.

TIER: FULL. A new page and route, a new tab, and it creates, edits, copies and retires synopses and reads query records.

═══ GLOBAL RULES ═══
- UK spelling. App copy never says "tap". Copy below is word for word; add none of your own.
- Own worktree and branch `synopses-v1`, cut from the line dev serves today. It must contain Submission packages v70 (or v69 if v70 stopped; say which). If neither, STOP.
- `git commit --only -- <explicit paths>`. Never `git add -A`. Never halt for a dirty tree.
- Baseline `tsc`, build and Vitest before any edit; the gate is no worse than baseline.
- Dev only. Never main, never prod.
- No evals, nothing that spends API or AI credit. One build at a time, only the specs this job touches, no parallel e2e workers.
- The reference is the oracle. Measure the rendered page. STOP-and-report is the only red gate.

═══ DESIGN REFERENCE ═══
design-refs/packages-synopses-v69/packages-synopses-v69.html — SHA256 in SHA256SUMS. Verify the hash. Missing or wrong: STOP.
Press the "Synopses" tab in its top bar (`renderSyn`, `yList`, `yDetail`, `yPerf`; the slide-in is `openSyn`). The synopsis text and all figures are sample data. The page reuses the Packages page's parts and styles (`z-…`); build it from the v68/v69 components, not from new ones.

═══ STEP 0 — RECON GATE (no edits; reports/synopses-v1/STEP0.md) ═══
1. Hash, baseline.
2. How a synopsis is stored today (`ManuscriptVersion` with `componentType: SYNOPSIS`): fields, how its text or file reference is kept, how "current" is decided (`currentVersion`), whether several can exist per manuscript, whether one can be retired, and what MaterialModal / PkgMaterials do with it.
3. Where synopses are created and edited today, and every screen that reads one (packages, Log a query, Edit journey, Materials overview, phone).
4. Does a logged query record whether a synopsis went and which synopsis (`materialsWanted`, `pieceV` in logSave)? For which queries is it missing (imports, older queries)? If "which synopsis" is not stored, "What came back", "Queries it's gone with" and Synopsis performance STOP before building and are reported as blocked; the rest of the page is built.
5. How Materials tabs and routes are declared (the tabs bar, deep links, the sidebar), how Query letters v7 and Submission packages v68/v69 are wired, and what the tabs bar does at 1288px with a seventh tab.
6. What an existing page does for day one and "How it works".
7. Name any false premise in this brief first.
STOP if: anything needs a new stored field or a Firestore rules change; or a synopsis cannot be listed, opened and edited through existing paths.

═══ BAKED DECISIONS (Nick's; do not relitigate) ═══
A. Where it lives
- A Materials tab "Synopses" between "Query letters" and "Comparable titles", with its own route and deep link, available to the same plans as Query letters.
- The tabs bar must not collide with the search field or Quick actions at 1288px. Tighten tab padding and gaps below 1400px until all seven fit; do not rename, hide or reorder tabs. If they cannot fit, STOP and report the widths.
B. The frame (Materials layout rules v3 with the v69 changes)
- h1 "Synopses" in Special Elite 30px; under it "Write and keep your synopses, add them to packages and see which gets replies" on one line; "+ New synopsis" filled navy on the right, centred against both lines.
- h2 "My synopses"; then Live / Retired tabs with counts, and "How it works" at the right-hand end of that row.
- One white workspace card 42px under the tabs line: the cards list (316px, pale blue-grey #eff2f5 pane) and the open synopsis.
- Only the list sticks; the slim heading bar ("Synopses", "+ New synopsis") appears once the heading has scrolled away. Same margins as Packages.
C. The list
- One white card per synopsis: a blush disc with the synopsis icon; the name; "{n} words · In {n} packages" ("No text yet", "Not in a package"); then a 6px status bar with "{asked} of {sent} asked for more", or a grey dot and "Not sent yet", or a blush dot and "Not written yet".
- The open one has a navy outline and navy disc. The list ends with a dashed "+ New synopsis" card (not on Retired).
D. The open synopsis
- Header: sand #f4e6d6, 112px, the name in Special Elite 26px with a Retired pill when retired; buttons Edit, Make a copy, Retire (Bring back when retired; no Retire while a package in use sends it).
- The hawk: until its own artwork exists, use the Query letters page's hawk, 138px tall, 22px in from the card's right edge, 26px above it, feet on the header's bottom edge. Report which file you used.
- "The synopsis": on the right of the heading "{n} words · From {version} · Edited {date}". The text in a reading panel (max 64 characters wide, 15.5px, 1.7 line height, #fffdf9, hairline, 10px corners). A synopsis kept as a file shows its file name there instead. With no text: "Nothing's written here yet. Write it in, or paste it from wherever you keep it." and a filled "Write the synopsis".
- Once it has gone out with a query: "It's gone out, so the text stays as it was sent." with "Make a copy to change it". Edit then changes only its name.
- "Packages that send it": one row per package (icon tile, name with In use / Retired pill, "{letter} · {version}") and "Open", which opens that package on the Packages page. None: "It isn't in a package yet. Choose it when you make or change one."
- "What came back" and "Queries it's gone with": the same ring, headline, verdict, legend and table as an open package, counting every query that synopsis went out with, whatever the package. None yet: "It hasn't gone out with a query yet. Tick it when you log one and the replies will show here." (or, with no text, "Write it first. Once it's gone out with a query, the replies will show here.")
E. Synopsis performance
- 48px under the card, shown when two or more synopses have gone out. h2 "Synopsis performance" with "{n} queries sent with a synopsis, {m} asked for more". The same table as Package performance: Synopsis (name, Retired pill, "{n} words · In {n} packages"), Sent, Replied, Asked for more, What came back, So far, with "Most asked for more" on the leader. Sorted by pressing a heading. Every name opens that synopsis above.
- Counts, verdict rules and words come from the existing lib functions the Packages table uses; add nothing new to the rules.
F. New and Edit
- The slide-in frame the New package journey uses, without steps. Title "A new synopsis." / "Let's get it down." (new) or "{name}." / "Your synopsis." (edit).
- Fields, as MaterialModal has them today: "Name this synopsis" (placeholder "e.g. One-page synopsis"), "Content" ("Write it here, or paste it in.", with a live word count, or the app's existing keep-it-as-a-file option), "From version" (optional). On edit, a quiet line "{package} sends this synopsis." or "{n} packages send this synopsis: {names}."
- Save through the app's existing material paths. Cancel, Escape, ✕ and the scrim close it; focus returns.
G. Joined up
- The Synopsis row on an open package (Packages page) gets "Open", which opens that synopsis on this page.
- "Add a new synopsis" in the New package journey creates one that appears here.
- Day one and "How it works": follow the pattern the other Materials pages use, with plain copy that says what the page is for. If that needs artwork or copy that does not exist, build the populated page only, leave "How it works" out, and say so.

═══ WENT IN AS PROPOSED (build, then ask in the report) ═══
Y1. A synopsis that has gone out is locked; changes need a copy.
Y2. A synopsis's results count every query it went with, across packages.
Y3. The page borrows the Query letters hawk.
Y4. Tabs are tightened below 1400px to fit seven.

═══ PHASES (one commit each; build before each commit) ═══
Phase 1 — The model: listing, word counts, packages that send each, queries each went with, with unit tests (no UI).
Phase 2 — The tab, route and page frame (A, B), the list (C) and the open synopsis (D).
Phase 3 — New and Edit (F) and the links between pages (G).
Phase 4 — Synopsis performance (E), or its blocked report.
Phase 5 — Locks, measure, docs, dev.
- Source locks, each proved red first: a synopsis's queries are only those it went with; the lock after sending; Retire hidden while a package in use sends it; counts come from the shared lib functions.
- tests/e2e/syn1.measure.ts at 1288 and 1512:
  T1 the Synopses tab shows, opens the page, and no tab overlaps the search field or Quick actions at 1288
  T2 one h1 "Synopses" in Special Elite; the subheading is on one line; "My synopses" and "Synopsis performance" compute to the same font as the Packages headings
  T3 the hawk and header measure the same for every synopsis, including one with no text and a retired one
  T4 "+ New synopsis" opens the slide-in from the heading, the slim bar and the dashed card; saving shows the new synopsis open
  T5 a sent synopsis offers only "Make a copy to change it"; an unsent one can be edited
  T6 "Open" on a package row lands on that package; the package's Synopsis row lands back here
  T7 only the list sticks; the slim bar appears after the heading scrolls away; nothing overflows sideways
  Planted breaks (`SYN1_BREAK=all`); report how many went red.
- Add docs/decisions/synopses.md. Write reports/synopses-v1/REPORT.md.
- `git diff --name-only HEAD` empty before trusting a gate. Read whole outputs.
- Merge onto the dev line, deploy to dev, check the deployed page loads, report the bundle name.

═══ DO NOT TOUCH ═══
- main, prod, firestore.rules, the data model, stored fields.
- How synopses are stored and chosen as "current"; the Log a query and Edit journeys; lib/packagesV62 to V67 rules and words.
- The Packages page beyond the one "Open" link; Query letters, Versions, Comparable titles, Materials overview and Manuscripts beyond the tabs bar's spacing.
- The phone app.
- No hatched pink, no small uppercase mono labels, no italic notes after headings, no new colours.

═══ FINAL REPORT ═══
1. False premises, first.
2. Each phase: commit, what was measured, numbers; anything blocked and why.
3. Locks red-before-green; planted breaks caught out of how many.
4. Baseline against final for tsc / build / Vitest.
5. Which hawk file was used; what the tabs bar measures at 1288.
6. Anything in the reference you could not match and why.
7. Y1 to Y4 as questions for Nick, each with what you built.
8. Branch, the dev line it merged as, bundle name; main and prod untouched.
