# Versions — `/manuscripts/versions`

## Current state (Versions v8, the workspace, 5 Dec 2026, branch `versions-v8`, desktop)

Built to `design-refs/versions-v8/versions-v8.html` (screens 01–13; enrolled in `design-refs/.refhashes.json`). The ref
is the oracle for structure, order, copy, spacing and interactions, NOT for parts the app already has: the navy header,
StatusDot, version disc, toast, postmark, popover (letters/v5 `QlPop`), v7's tree and timeline, the bands funnel and the
material icons are the app's. v8 changes layout, not data: every figure is still `lib/versionsV2`, every write
`lib/bookVersions` + one `db.writeVersionChange` batch, Undo the snapshot before it. Page:
`src/components/versions/VersionsV2Page.tsx` (name, route and the `.vv7` root kept); parts in
`src/components/versions/v8/` (`V8Composer`, `V8Columns`, `V8Parts`, `versionsV8.css`); pure helpers in
`lib/versionsV8.ts` (the change list, paste, column order and words, "1–3 of 5", Samples sent). Locks:
`tests/e2e/versionsV8.measure.ts` (VV8-1…16; emulator, fixture `tests/e2e/vv7Emu.mjs`), the surviving VV7 locks
(1–8, 10, 11, 12 and 14 re-pointed, H1, H2), `versionsPageSmoke.test.tsx`, `firstSave.test.tsx`,
`lib/versionsV8.test.ts`. Retired: `tests/e2e/RETIRED-versions-v8.md`.

Top to bottom: header (unchanged; "+ New version" brings the card into view and puts the cursor in Name) → the Making
changes card → "Your versions, side by side" (heading and line, "1–3 of 5" with previous / next only when columns
overflow, the notice, the manuscript rail, one column per live version) → "How your versions connect" (the tree in a
bordered container) → "When each version went out" (the timeline on its sheet) → the Archived shelf. No founding band
on this page and no hatched pink anywhere on it. Section gaps 80–88. The tree and timeline show only with more than one
live version (the ref). Day one: "No versions yet", the card in its first-save form, the three step cards. Free: v2's
lock, as built.

## Baked decisions (Versions v8, 5 Dec 2026)

1. The Making changes card: a sand (#efe9dd) panel (its heading at 26 — "Create another", or "Create your first version" on day one (5 Dec copy change; supersedes the ref's "Making changes?"; the section's aria-label stays "Save a new version") — its line, the Scribe's art slot) and the form:
   Name and Started from (default the version in use) side by side; "What did you change?" as a list. Enter adds a
   change; a multi-line paste adds one per line with bullets and list numbers stripped; Backspace in the empty box
   pulls the last change back to edit; Enter in Name moves to the changes; Enter in the empty changes box saves when
   valid. At most 8 changes of 80 characters. Name, Started from and the change box are each at least 44 tall (VV8-17). Errors are inline ("Give it a name first." / "Add at least one
   change."), never a toast, and write nothing. The draft lives on the page, so it survives every re-render.
2. Save: `saveNewVersion` + v7's `keepInUse`; the new column is selected, brought into view (sideways and on the
   page), stamped SAVED, and the cursor goes to its "Add a change". Toast "{name} saved." with Undo
   (`firstSaveMessage` on the first save). First save: no Started from, no switch, the note in the panel.
3. Columns: one per live version in number order, three in view (min 340, scroll-snap), height 860; only "Who it's
   gone to" scrolls. Every column has the same five rows: tile (one fixed height), figure + funnel (one scale), What's
   different, Samples sent, Who it's gone to. Fewer than three versions adds the dashed ghost column, headed "Create another". The
   sideways scroll is the columns' own element, never re-keyed, so it survives every re-render; selection brings the
   selected column into view sideways only.
4. The tile: disc, name, "The same manuscript, {n} changes on from {parent}" / "{title} as you first sent it",
   "{words} words · {d Mon}", icon buttons (Use for new queries or the In use pill and its popover; Edit name and word
   count, not Original; New version from this; Archive, not Original and not in use). Labels show on hover and keyboard
   focus from `data-tip`, never a `title`. In-place edit: Enter or the tick saves, Escape (the escape stack) cancels.
5. What's different: each change has a remove button except the last one; "Add a change" + Add. Each is one
   `editVersion` batch, toast "Change added." / "Change removed." with Undo, postmark SAVED.
6. Samples sent (`lib/versionsV8` `samplesSent`): the opening sample each counted query went with (named by
   `formatQueryMaterial`, drawn by `materialIconKind`), a partial sent after a request (Partial Sent on the activity
   log, named by `partialAsked`), the full manuscript sent (`fullSentMs`); most-sent first; "None yet." when unsent.
   Counted queries that record no opening sample are one last line, "No sample recorded" (same row, no icon), so the
   opening lines plus it equal the version's sent (follow-up, 5 Dec; VV8-9). Withdrawn left out, as everywhere.
7. Who it's gone to: newest first, Withdrawn left out, so "{n} queries" is the figure's sent. A row opens the query
   card; the swap button beside it opens a popover ("Which version went to {agent}? It's counted under {name} now.")
   listing the other live versions with "saved {laterBy} after you sent it" where it was; picking one is one batch,
   toast "{agent} now counts towards {name}." with Undo. It replaces v7's Picker dialog.
8. The tree: in its container with its heading and line (side padding 28, 16 below 1320 wide, so the four
   generations fit at 1280 without sideways scroll — the tree lays out against the container's inner width; VV7-8); a card, line or link selects and scrolls the page up to the
   column; arrow keys select without scrolling the page. The timeline: a row selects and brings the column into view
   sideways only.
9. Section headings are Special Elite 32 (an agreed exception for this page). Art slots: `versions-making-changes`,
   `versions-connect`, `versions-went-out` (placeholders until the art lands).

## Versions v7 state (the family tree, 2 Dec 2026, rulings applied 3 Dec; superseded by v8 on 5 Dec)

Built to `design-refs/versions-v7/versions-v7.html` (screens 01–12; enrolled in `design-refs/.refhashes.json`). The ref
is the oracle for structure, order, copy, spacing and interactions, NOT for parts the app already has: the navy header,
founding band, StatusDot, version disc, toast, and Query letters v5's journey panel, popover and postmark are the app's.
Page: `src/components/versions/VersionsV2Page.tsx` (name and route kept); parts in `src/components/versions/v7/`
(`V7Tree`, `V7Open`, `V7Timeline`, `V7Journeys`, `V7Parts`, `versionsV7.css`); pure helpers in `lib/versionsV7.ts`
(tree layout, path, arrow moves, card width, connector path, words, `keepInUse`, timeline maths). Data layer unchanged:
every figure `lib/versionsV2`, every write `lib/bookVersions` + one `db.writeVersionChange` batch, Undo = the snapshot
before it. Locks: `tests/e2e/versionsV7.measure.ts` (VV7-1…14, 17, 18, H1, H2; emulator, fixture `tests/e2e/vv7Emu.mjs`),
`versionsPageSmoke.test.tsx`, `firstSave.test.tsx`, `lib/versionsV7.test.ts`. Retired: `tests/e2e/RETIRED-versions-v7.md`.

Top to bottom: header ("{n} versions" / "1 version" / "No versions yet", "of {title}", + New version · How it works; no
Version map) → founding band (founding writers only) → notice ("{n} queries have no version recorded." … Pick them) →
the tree, no heading and no sheet → the open version on its sheet → "When each version went out" on its sheet → the
Archived shelf. Day one: the three step cards (no play button). Free: v2's lock in a `.vv2` host; the page root is
`.vv7` because a `.vv2` root reverts every descendant (`versionsV2.css` `:where(*) { all: revert }`).

## Baked decisions (Versions v7, 2 Dec 2026)

1. The tree: Original top-left; a version's first child continues its row, each later child starts a row below.
   Columns 72 apart; card width min(276, share), never under 216 — below that the tree box scrolls sideways. Re-laid on
   resize. Archived versions are not in the tree; a live child joins its nearest live ancestor.
2. Connectors are squared (22 out, 14 corners), grey #c9c0b2 2px; the open version's path to Original navy 3px; each
   line has a 24px hit stroke and goes navy 4px on hover.
3. Cards are four rows of one height with nothing outside the box: band (disc + name, Special Elite 20, two lines at
   most; navy on the in-use card), fig ("{more} of {sent} asked for more" / "Not sent yet"), funnel on ONE scale (the
   most-sent live version; faded ghost and four zeros when unsent; Plumage v3's three stage bands read from
   `lib/stageColours` in code), footer under a dashed rule ("{n} changes" link, or "Where you started" on Original; the
   In use pill only on the in-use card, with a chevron and popover when more than one version is live).
4. What changed is never printed on a card: the popover on hover, focus or line hover says "From {parent} to {name}"
   and the changes ("No changes noted yet" when none); it closes on leave, blur, Escape and scroll. It names the
   STORED parent; an archived one reads "{name} (archived)" (ruling 7, 3 Dec).
5. Selecting lifts the card with a ring and scrolls just enough to show the top of the open sheet without losing the
   clicked card (`--wpg-stuck-h` respected). A timeline row selects without scrolling. Arrow keys: Left parent, Right
   first child, Up / Down the nearest card in the row above / below.
6. Edits are pencils on the open sheet (name, changes, word count; none on Original's name or words), each one
   `editVersion` batch, toast "Saved." with Undo. An empty word count reads "No word count yet" (ruling 5).
7. New version: "A new version." / "What did you change?". `saveNewVersion` always makes the new version in use, so the
   "Use it for new queries" toggle (off by default) is applied with `keepInUse`. The toggle is hidden on the first save,
   where the first version must be in use (ruling 2). At least one change is required (`saveNewVersion`'s rule): Save
   is enabled once named and, pressed without one, says "Add at least one change." inline under the changes field —
   never a toast (ruling 3; the open sheet's changes pencil does the same). A blank word count keeps the parent's.
8. Pick them: "Which version went?" / "{n} queries to place."; the late line ("Are you sure? This version was saved
   {laterBy} after you sent the query to {agent}.") shows only when the chosen version was saved after the queried day.
9. Toasts are the ref's: "{name} saved." (first save: v2's `firstSaveMessage`), "Saved.", "{name} is now in use for new
   queries. Queries already sent don't change.", "{name} archived. Its results stay.", "{name} is back with your
   versions.", "{k} queries placed. {n} still to pick." Postmarks: Saved, In use, Back.
10. The open sheet lists, counts ("Latest 6 of {n}") and links ("See all {n} in the Query Centre") the version's
    queries WITHOUT Withdrawn (v2's `counts`), so {n} equals the card's sent (ruling 8, VV7-18). The timeline leaves
    Withdrawn off too, marks and axis (follow-up, 3 Dec), so each version's marks equal its card's sent (VV7-11,
    VV7-18). See all opens the Query Centre on those ids (`queriesForIds`).
11. No new stored fields; `src/types.ts` and `firestore.rules` unchanged.
12. A sent query's version can be changed (ruling 4, 3 Dec): each row of the open sheet's "Queries sent with this
    version" has a swap button at its right end (aria-label "Change the version for {agent}", title "Change version")
    that opens v2's `Picker` in change mode (V2Overlays; the assign mode stays deleted, Pick them replaced it; no
    "Now counted under …" line under its heading — follow-up, 3 Dec). It
    writes v2's path — one `writeVersionChange(ms, null, { queries })` batch, "Not sure yet" = `VERSION_NOT_SURE` — with
    the "saved … after you sent" warning; toast "{agent} now counts towards {name}." with Undo. The rest of the row still
    opens the query card. Original's note ends "You can change the version on any query." (VV7-17)
13. The timeline axis starts at the month of whichever is earlier: the first counted query sent on the book or the first
    version saved (`axisFrom`, ruling 10). The disc is the app's (Original = bookmark, the rest their num; ruling 1);
    the first-save toast is `firstSaveMessage` (ruling 9); the guide's Add tip is the toggle's (ruling 6); the header
    art is still a placeholder (ruling 11).

## Versions v6 (17 Nov 2026, branch `versions-v6`) — superseded by v7

Built to `design-refs/versions-v6/versions-v6.html` (live path `S.mp = 6`, `S.fs = 2`, `S.co = 8`; enrolled in
`design-refs/.refhashes.json`). Page: `src/components/versions/VersionsV2Page.tsx` (the file keeps its name — App.tsx
and every route register import it) with its parts in `src/components/versions/v6/`. Data layer unchanged: every figure
is `lib/versionsV2`, every write `lib/bookVersions` + one `db.writeVersionChange` batch. Pure helpers added in
`lib/versionsV6.ts` (funnel geometry, compare order and leader, list order, stage band). Locks:
`tests/e2e/versionsV6.measure.ts` (VV6, emulator) and `src/components/versions/versionsPageSmoke.test.tsx`.

Top to bottom: the shared navy header (`WorkspaceNavyHeader`; "Versions", "of {title}", New version · How it works; on
the right the one-line Version map that opens v2's family tree in a dialog) → the founding writer band (founding writers
only) → the notice for queries with no version recorded → the list ("{n} versions saved") beside the open version and
its queries → "Compare your versions" (three measure tiles, one funnel card per version). Day one: header without the
map, the band, one How it works card. Free: v2's lock, unchanged.

## v6 baked decisions (17 Nov 2026)

1. The look is the Dashboard's, from its components. Nothing new is invented for cards, buttons or bands. Where the
   Dashboard's part is page-local to another page it is copied beside this page (v6/V6Parts.tsx names each source) and
   is a lift candidate: the framed card (dashboard/v2/Frame), the founding band (Dash2Founding's shell holding
   Packages' Pk41Banner content), the notice (dashboard/fv2/ReminderAsk), the switch (Dash2Active's `.d22-tog`).
2. List on the left, one open version on the right. Details are on the page, not in a drawer. New version and Edit
   render v2's `VersionForm` (`bare`) in the open card under a navy band.
3. The funnel is the bands style (`funnelGeometry`, the ref's `fsvg` style 2), on the page and on every comparison card.
4. The comparison is tiles plus funnel cards: no league table, podium, carousel or left illustration panel. Order is
   `leagueOrder` over the ranked versions; a tile names the first card under its measure (`leaderFor`).
5. The version map is one line in the header that opens the tree in a dialog. No miniature map is drawn.
6. Stage colour means stage only. A query's status is drawn by StatusDot, in ink, on its stage's band colour — not
   StageGlyph (CLAUDE.md: StatusDot is the only drawer of a query's status; SM3-8 pins StageGlyph's importers).
   No berry, blush, rust or green on this page.
7. Tight inside a section, generous between: header, band and notice 16 apart; 40 before the desk (56 after the
   notice); 64 before the comparison.
8. The label is "In use". Copy is the ref's, plain, with no advice and no verdict words.
9. No new stored fields. `src/types.ts` does not change.
10. The stage colours are one page-local block (`--v6-stage-*`, `--v6-chart-*` in v6/versionsV6.css): no shared token
    carries a partial or full band. Re-point there when shared stage tokens exist.
11. "See all {n} →" expands the list in place: the Query Centre has no version filter.
12. Archive is the open card's inline confirm and `archiveVersion` for any version but Original and the one in use
    (sent or not). v2's delete of an unsent version is no longer reachable from the page.

## v6 open items (owners in reports/versions-v6/REPORT.md)

The How it works film (not built: no play button that does nothing), the two illustrations (swappable placeholders),
Offer as a fourth funnel piece, archived versions' design, the phone.
