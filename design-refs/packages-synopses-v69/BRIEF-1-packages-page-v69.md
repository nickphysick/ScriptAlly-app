SUBMISSION PACKAGES v69 — page fixes: bigger package name, core and supplementary groups, only the list sticks, slim heading bar, performance rows that open, a hover box nothing cuts off

RUN UNATTENDED. Do not ask questions. Where this brief says STOP, write the report and stop; otherwise decide by the reference and carry on. When this is merged onto the dev line and deployed to dev, go straight on to BRIEF-2 in the same folder, then BRIEF-3.

TIER: LIGHT. Look and layout on one page. Nothing is stored, no rule, count or saved field changes. One commit. No Step 0 gate; stop only if a repo fact below is wrong.

═══ RULES ═══
- UK spelling. App copy never says "tap". Copy below is word for word; add none of your own.
- Own worktree and branch `submission-packages-v69`, cut from the line dev serves today. It must contain Submission packages v68 (68c43f01f). If not, STOP.
- `git commit --only -- <explicit paths>`. Never `git add -A`. Never halt for a dirty tree.
- Type check and build once at the end; run only the test files in src/components/packages/. No worse than you found it (`todoNudgeClosePhase6` was already red).
- Dev only. Never main, never prod. Deploy to dev at the end.
- No evals, nothing that spends API or AI credit. One build at a time, no parallel e2e workers.
- The reference is the oracle. Measure the rendered page.

═══ DESIGN REFERENCE ═══
design-refs/packages-synopses-v69/packages-synopses-v69.html — SHA256 in SHA256SUMS beside it.
It is in ~/Downloads/packages-synopses-v69-pack.zip with the three briefs. Verify the hash and commit the whole folder. Missing or the hash fails: STOP.
One file shows two pages: use the Packages and Synopses tabs in its top bar. This brief is the Packages page only, with "Four packages" and "One package" samples. Only what you can reach on screen is the design (classes `z-…`; later rules in the file win). The New package journey, "Sent with changes" box and the Synopses page are BRIEF-2 and BRIEF-3, not this one.

═══ REPO FACTS (stop and report if one is wrong) ═══
- v68 built src/components/packages/v68/ (Pk68Head, Pk68List, Pk68Open, pk68.css). Pk67Perf is the Package performance table.
- Pk68Open's header is 96px with the name at 19px Source Serif 4, and it is sticky. The hawk is 132px tall, 36px above the card.
- Pk67Perf renders a retired package's name as plain `<b>`; a live one is a button calling `onOpen`.
- pk67.css gives the performance card `overflow: hidden`, lifted only while `.pk65-sg` is hovered.
- A package stores `queryLetterVersionId`, `bookVersionId` / `samplePagesVersionId`, `synopsisVersionId` and `extraIds`.
- v68.2 may or may not have been run. If its fixes (A, C, D below) are already on the line, leave them and say so.

═══ BAKED DECISIONS (Nick's; do not relitigate) ═══
A. The open package's name
- Special Elite, 400, 26px, line-height 1.15, one line, ellipsis. The In use / Retired pill stays beside it.
- The header is exactly 112px tall for every package (16px top and bottom, 12px between the name row and the buttons row).
- The hawk is 138px tall, its top 26px above the card's top edge, feet on the header's bottom edge, 22px in from the card's right edge, a child of the card.
- The gap between the tabs line and the card is 42px.
B. "What's in it" in two groups
- A 13px semi-bold muted group label "Core materials", then rows in this order: Query letter, Sample taken from, Synopsis (only when the package has one; its second line reads "Sent when the agent asks for one"). All three use the navy icon tile.
- A second label "Supplementary materials", then one row labelled "Sent if an agent asks" listing the package's extras by name, or "Nothing yet". Outlined icon tile.
- "Copied from" follows as now. Links, pickers and the lock line behave exactly as today; this is a regrouping of what the page already shows. The synopsis no longer appears among the extras.
C. Package performance: every name opens its package
- A retired package's name is a button too. Pressing any name opens that package in the workspace (Retired tab if retired), and scrolls so "My packages" is at the top of the view. Hovering a row underlines its name. Only the name is the control.
D. The hover box on "What came back"
- It sits above its bar, centred on the segment, and is never cut off or covered by the table card, a neighbouring row or the header row. Fix the cause (the card's clipping, the rows' stacking). The card keeps its rounded corners.
E. What stays put on scroll
- Only the list. The open package's header is no longer sticky.
- New: once the page heading has scrolled out of view, a slim bar appears at the top of the scroll area: "Submission packages" in Special Elite 19px on the left, a compact "+ New package" (32px) on the right, page background, hairline under it, the full width of the sheet. It fades in over 160ms (no motion under prefers-reduced-motion). While hidden it is not focusable and not clickable. The list sticks 60px below the top so it clears the bar.
F. Unchanged on purpose
- Heading, "My packages", tabs row, the cards list, the ring, the queries table, the performance columns and sorts, day one, How it works, both drawers, deep links, margins, the phone page.

═══ CHECKS (run once, at 1288 and 1680, on several packages and on one) ═══
1. The name computes to Special Elite 26px; the header is 112px for every package including one not sent, one with no letter and a retired one; the hawk's offset from the card's top and right is the same for all; no button overlaps it.
2. A package with a synopsis shows it third under "Core materials" and not under "Supplementary materials".
3. After scrolling 600px: the list is in view, the open package's header is not, and the slim bar is showing with a working "+ New package". At the top of the page the slim bar is hidden and cannot be focused.
4. Pressing a retired package's name in Package performance opens it on the Retired tab with "My packages" at the top. Hover a segment in the first and last performance rows: every corner of the hover box is the top-most element at its position.
5. Nothing overflows sideways.

═══ DO NOT TOUCH ═══
- main, prod, firestore.rules, the data model, stored fields.
- usePk62, usePk62Actions, usePk26Model, lib/packagesV62 to V67 rules, counts, verdicts and words.
- Pk62Drawer, the v681 folder if present, Pk26Drawer, Pk65Landing, Pk65Pictures.
- Query letters, Versions, Comparable titles, Materials overview, Manuscripts, the Dashboard, the phone page, sidebar and tabs bar.
- No hatched pink, no small uppercase mono labels, no italic notes after headings, no new colours.

═══ REPORT (ten lines) ═══
False premises first. What changed for A to E, and what was already there. The five checks with their numbers. Anything you could not match and why. Branch, the dev line it merged as, the dev link; main and prod untouched. Then start BRIEF-2.
