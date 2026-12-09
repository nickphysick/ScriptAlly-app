SUBMISSION PACKAGES v70 — the New package journey, core-only locking, and queries sent with changes

RUN UNATTENDED after BRIEF-1 is on dev. Do not ask questions. Where this brief says STOP, write the report and stop. When this is merged and deployed to dev, go on to BRIEF-3.

TIER: FULL. This creates packages, query letters, versions and synopses, changes what can be edited after a package has gone out, and reads query records. Whole process.

═══ GLOBAL RULES ═══
- UK spelling. App copy never says "tap". Copy below is word for word; add none of your own.
- Own worktree and branch `submission-packages-v70`, cut from the line dev serves today. It must contain Submission packages v69. If not, STOP.
- `git commit --only -- <explicit paths>`. Never `git add -A`. Never halt for a dirty tree.
- Baseline `tsc`, build and Vitest before any edit; the gate is no worse than baseline.
- Dev only. Never main, never prod.
- No evals, nothing that spends API or AI credit. One build at a time, only the specs this job touches, no parallel e2e workers.
- The reference is the oracle. Measure the rendered page. STOP-and-report is the only red gate.

═══ DESIGN REFERENCE ═══
design-refs/packages-synopses-v69/packages-synopses-v69.html — SHA256 in SHA256SUMS. Committed by BRIEF-1; verify the hash. Missing or wrong: STOP.
On its Packages page press "+ New package" for the journey (`openJ` / `drawJ`, the `.nj` rules). Open "Standard UK" in the Four packages sample for the lock line and the "went out with changes" box (`zChanged`, `.z-chg`). The box's four queries are sample data.

═══ STEP 0 — RECON GATE (no edits; reports/submission-packages-v70/STEP0.md) ═══
1. Hash, baseline. Is v68.1's one-drawer New (src/components/packages/v681/) on the line, or was it reverted by v68.2? Either way it is replaced for "new" by this brief.
2. The Log a query slide-in (src/components/queryActions/journeys/LogJourney.tsx and its shell): the frame, header, hawk, two-line typewriter title, numbered steps, question style, footer. Name the parts that can be reused as they are.
3. usePk62Actions and `db.addPackage`: confirm one write can carry the letter, version, synopsis and extras ids. Which stored field holds each.
4. How a query letter, a manuscript version, a synopsis and an extra are each created today, the minimum each needs, and whether one can exist with only a name. What "live" means for each list.
5. Extras: what kinds exist, how they are stored, and whether two of the same kind can exist. Is the synopsis one of them or only `synopsisVersionId`?
6. What the lock is today: where "it's gone out, so what's in it stays as it was sent" is enforced (UI, actions, Firestore rules), field by field.
7. Queries logged with "Something different": does the stored query keep which package it was based on and what changed (`basedOn` in logSave)? If it is not stored, say so plainly; Phase 4 then STOPS before building and is reported as blocked.
8. Every lock and measure that asserts today's New drawer or today's lock: stays, re-pointed, replaced or retired, and why.
9. Name any false premise in this brief first.
STOP if: anything needs a new stored field or a Firestore rules change that this brief does not name; or the journey's questions cannot be mapped to existing fields.

═══ BAKED DECISIONS (Nick's; do not relitigate) ═══
A. The frame
- "+ New package" (heading, slim bar, the list's dashed card, day one, How it works, `?new=1`) opens a slide-in in the look of Log a query: the same frame, navy header with the page's hawk, a two-line Special Elite title — "A new package." in white and "Let's put it together." in blush — numbered steps with labels, one Special Elite question per step, a footer.
- Six steps: Name, Letter, Sample, Synopsis, Supplementary, Save. A finished step shows a tick and can be pressed to go back. Steps not yet reached are disabled.
- Footer: "Cancel" on step one, "Back" after; "Continue" filled navy on the right; "Save package" on the last step. Escape, ✕ and the scrim close it; focus returns to the opener.
B. The steps, word for word
1. Name — "What do you call it?" Field placeholder "e.g. Standard UK". Under it: "A name you'll recognise when you log a query." Enter continues. Stop: "Give the package a name first."
2. Letter — "Which query letter goes with it?" One row per live letter (name, and its second line as the app shows it). Picking one moves on. While none is picked the footer shows "Skip for now" in place of Continue. Link: "Add a new query letter".
3. Sample — "Which version is the sample taken from?" One row per live version ("Version n · word count"). Picking one moves on. Required: "Pick the version the sample comes from." Link: "Add a new version".
4. Synopsis — "Which synopsis goes with this package?" Under it: "It's sent to agents who ask for a synopsis with the query. You say whether it went each time you log one." One row per live synopsis, then a row "None yet" / "You can add one to the package later". Nothing is pre-picked. Picking moves on. Link: "Add a new synopsis".
5. Supplementary — "Which supplementary materials will you send should they be requested?" A quiet box: "Your query letter, sample and synopsis are the core. They go out with the query, and they're what this package's results measure. Supplementary materials only go out later, if an agent asks for more." Then the extras grouped by kind:
   - a kind with one item arrives ticked (it can be unticked);
   - a kind with several shows the kind's name and "You have {n}. Choose the one this package sends.", nothing picked, and picking one replaces another of the same kind.
   The synopsis never appears here. Link: "Add something else".
6. Save — "Does this look right?" A summary card: the name on a sand band with "Rename"; "Core materials" (Query letter, Sample taken from, Synopsis); "Supplementary materials" ("Sent if an agent asks"); each line has "Change" going to its step. Then the switch "Use this package for new queries" / "New queries you log will be counted against it.", off by default. Stop when the switch is on with no letter: "It needs a query letter before it can go out."
C. "Add new" on a step
- The link opens a name field in place with an "Add …" button and Cancel. It creates the item with that name only, through the app's existing create path for that kind, picks it for the package, and marks it "New" in the list. Under the field: "It's added to Query letters, ready for you to write." (letters) / "It's added to Versions, ready for you to fill in." (versions) / "It's added to your synopses, ready for you to write." (synopses) / "It's kept with your materials." (anything else).
- If Step 0 finds a kind cannot exist with only a name, that step's link opens the app's existing create form for it instead, and returns to the journey with the new item picked. Say which kinds did which.
- A package whose letter has no text cannot be set "in use": the switch explains "Write the letter first, then it can go out."
D. Saving
- One write, through `db.addPackage`, via a new action beside `create` in usePk62Actions. The note is empty and the icon is today's default; both are still set in Edit.
- Then today's in-use rules, unchanged. On success the journey closes, the Live tab shows, the new package is open, and the app's toast says "{name} saved." with one Undo. On failure the journey stays open with everything still filled in and today's "That didn't save. Try again."
- `?new=1&version={id}` opens the journey with that version already picked.
E. Edit and Make a copy
- Edit keeps today's fields (name, "Who is it for?", icon, delete, retire) in the new frame, without steps. Make a copy is unchanged.
- Remove v68.1's one-drawer New and its tests if present.
F. Once a package has gone out, only the core is locked
- Query letter, sample and synopsis stay as they were sent. The supplementary materials can still be changed: their row keeps a "Change" link.
- The lock line reads: "It's gone out, so its core materials stay as they were sent. You can still change the supplementary ones." with today's "Make a copy to try something different".
- Enforce it wherever today's lock is enforced. If that needs a Firestore rules change, STOP and report the exact rule; do not edit rules.
G. Queries sent with changes (only if Step 0 item 7 finds the data)
- Under "Queries it's gone with": a quiet box, "{n} more queries went out based on this package with changes, so they aren't counted in its results." Pressing it lists them: agent, what changed, status.
- When the same change has gone out three or more times: "You've sent it with {the change} {n} times." / "Make that its own package, so those queries get counted?" with "Make a package" (opens the journey pre-filled with that change, nothing saved until the writer saves) and "Not now" (hides the prompt for that change on that package).
- Making the package does not move the old queries. Say so in the report and ask whether they should move.

═══ WENT IN AS PROPOSED (build, then ask in the report) ═══
N1. New no longer asks "Who is it for?" or for an icon; they are set in Edit.
N2. A kind with several extras can be left with none picked.
N3. "Add new" makes a name-only item in place.
N4. Only the core locks once a package has gone out.

═══ PHASES (one commit each; build before each commit) ═══
Phase 1 — The save action, the name-only creates and their rules, with unit tests (no UI).
Phase 2 — The journey (A to E), wired to every opener.
Phase 3 — Core-only locking (F).
Phase 4 — Queries sent with changes (G), or its blocked report.
Phase 5 — Locks, measure, docs, dev.
- Source locks, each proved red first: the three stops; one `db.addPackage` call with no new fields; singles pre-ticked and one-per-kind; the synopsis absent from Supplementary; core fields refuse a change after sending while extras accept one; Edit's fields unchanged.
- tests/e2e/pk70.measure.ts at 1288 and 1512, on the set-up pk68.measure uses:
  T1 the journey opens from every opener; six steps; focus lands in the name; Escape, ✕ and the scrim close it; focus returns
  T2 each stop shows its words and nothing is written
  T3 a package saved with a letter, version, synopsis and two extras opens showing exactly those under the right groups
  T4 "Add a new query letter" creates one, picks it, and it appears on the Query letters page
  T5 a kind with two items arrives unpicked; picking one then the other leaves one
  T6 on a sent package, Change on the supplementary row saves; the core rows offer only Open
  T7 `?new=1&version=` pre-picks the version; nothing overflows sideways
  Planted breaks (`PK70_BREAK=all`); report how many went red.
- Add a v70 section to docs/decisions/packages-materials.md. Write reports/submission-packages-v70/REPORT.md.
- `git diff --name-only HEAD` empty before trusting a gate. Read whole outputs.
- Merge onto the dev line, deploy to dev, check the deployed page loads, report the bundle name.

═══ DO NOT TOUCH ═══
- main, prod, firestore.rules, the data model, stored fields.
- `create`, `copy`, `save`, `remove`, `put`, `useForNew` as they are (add beside them); usePk26Model; lib/packagesV62 to V67 rules and words.
- The Log a query journey itself: reuse its parts, change none of its behaviour.
- The v69 page beyond wiring openers, the lock line and the changes box.
- Query letters, Versions, Comparable titles, Materials overview, Manuscripts, the phone page, sidebar and tabs bar.
- No hatched pink, no small uppercase mono labels, no italic notes after headings, no new colours.

═══ FINAL REPORT ═══
1. False premises, first.
2. Each phase: commit, what was measured, numbers; Phase 4 built or blocked and why.
3. Locks red-before-green; planted breaks caught out of how many; older locks re-pointed, replaced or retired, each with its reason.
4. Baseline against final for tsc / build / Vitest.
5. Which kinds "Add new" creates in place and which open their own form.
6. Anything in the reference you could not match and why.
7. N1 to N4 and the old-queries question for Nick, each with what you built.
8. Branch, the dev line it merged as, bundle name; main and prod untouched. Then start BRIEF-3.
