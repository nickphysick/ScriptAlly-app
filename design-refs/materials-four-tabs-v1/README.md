# Materials four tabs v1 — pack

Three briefs, run in order, each in its own Claude Code session, worktree and branch. Each one leaves dev in a
coherent state, so stop after any of them if needed.

| Order | Brief | Branch | What it does |
|---|---|---|---|
| 1 | `BRIEF-1-manuscript-v30.md` | `manuscript-v30` | Manuscript page with Versions inside it; The book redrawn; Versions tab removed |
| 2 | `BRIEF-2-materials-shelves-v1.md` | `materials-shelves-v1` | One Materials page with four shelves; supplementary materials; tabs become four |
| 3 | `BRIEF-3-materials-overview-v4.md` | `materials-overview-v4` | Overview: day-one journey with tiles, and the up-and-running page |

Design reference for all three: `materials-four-tabs-v1.html` with `img/` beside it. `SHA256SUMS` covers every file.

All three are FULL tier: brief 1 changes the shared tab bar and navigation, brief 2 adds saved fields, brief 3 adds
counting logic.

---

## Rules for every brief

1. **Worktree and branch.** One session, one worktree, one branch, cut from the line dev is serving today. On
   11 Dec that was `dev/line2-pk70-syn1-cv782-mh1` at `747c6da6`. Confirm what dev serves before cutting; if you
   cannot tell, stop and report. Briefs 2 and 3 are cut from the line that carries the brief before them.
2. **Commits.** `git commit --only -- <explicit paths>`. Never `git add -A`. One commit per phase.
3. **Baseline first.** Record type check, build and Vitest results before any edit. The gate is "no worse than
   baseline", not "green".
4. **Design reference.** Copy this folder to `design-refs/materials-four-tabs-v1/` and commit it in Step 0. Run
   `shasum -a 256 -c SHA256SUMS` there. If any line fails or the file is missing, stop. Do not substitute an older
   reference.
5. **What the reference is, and is not.** Read this before porting anything.
   - **Drawn for this build — port these wholesale** (layout, sizes, copy): the four-tab bar; the Manuscript page's
     section switch; The book (logline row, Elevator pitch and Details cards, synopses strip); the Versions heading
     row and where the notice bar sits; the Materials page header, shelf headings (count circle, fold chevron), and
     shelf cards; the Add supplementary material panel; the Overview's up-and-running page; the Overview's day-one
     tiles, add buttons, type-first sub-containers, dashed outline and connector.
   - **Pictures of pages already built — never rebuild from the picture.** The manuscript header
     (`img/manuscript-head-v16.webp`) and the Versions workspace (`img/versions-desk-v12.webp`) are screenshots of
     the built components with the changes the brief lists. Change the real components.
   - **Simplified stand-ins — do not port.** The panel that opens under a shelf card is a stand-in for the open
     views already built. The day-one journey's panels are a condensed drawing of the journey already built in
     `MaterialsOverviewPage`; keep the built one and apply the listed changes. Sample names and numbers are invented.
   - Where a built component already exists for something, read values from the code, not the mock.
6. **Desktop only.** 768px and up. Everything under `src/components/phone/**` and every phone redirect stays as it is.
7. **Words.** UK spelling. Copy exactly as in the reference. No "tap". No verdict words beyond those already on dev.
8. **No paid calls.** No AI, API or eval runs that cost money.
9. **Deploy.** Dev only (`npm run deploy:dev`). No merge to main, no prod.
10. **Measure.** Check rendered pages at 1288 and 1680 wide (and 1100 where the brief says). A check that cannot
    find its subject has failed. New logic gets a unit test proven red before the fix.
11. **Stop and report** is the only red gate: a Step 0 fact that is false, a reference that fails its hash, or a
    needed change to a file on the do-not-touch list.
12. **Report.** False premises first. Then what changed, what you could not do, every decision you took that the
    brief did not settle, anything owed to prod, and the dev link. Save screenshots under `reports/<branch>/`.

## Do not touch, in any brief

`functions/**`, `storage.rules`, `storage.dev.rules`, `src/components/phone/**`, the Query Centre, the Contact list,
the Dashboard, To-do, sign-in, payments and plan rules (`lib/entitlements`), and `firestore.rules` unless the brief
names the change.
