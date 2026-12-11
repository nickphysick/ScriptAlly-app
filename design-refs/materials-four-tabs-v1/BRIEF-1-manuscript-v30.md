# Brief 1 — Manuscript v30: Versions move inside the Manuscript page

FULL tier: it changes the shared tab bar and navigation and reshapes two built pages. No saved data changes.
Branch `manuscript-v30`. Read `README.md` first; its rules apply.

Reference: `materials-four-tabs-v1.html`, Manuscript tab. Use the switch under the header to see both views.

## Goal

One Manuscript page with a switch under its navy header: **The book** and **Versions**. The Versions tab goes.
The book is redrawn. Version performance and Batch tracking are hidden for now.

## Step 0 — confirm, then stop if any is false

- `/manuscripts` renders the Manuscripts page (v29, `src/components/manuscripts/v29`): navy header with an
  illustration slot, then "The pitch" (logline, elevator pitch, synopsis), "Details" and "Your manuscripts".
- `/manuscripts/versions` renders `VersionsV2Page` (v15 line): its own plain header, Live / Archived row, a list and
  workspace card, then Version performance and Batch tracking.
- The Versions list holds the "N queries have no version recorded" notice (`.qv-note`), and the workspace header
  holds a hawk drawing (`.w-hk`).
- The Materials tab bar today reads Overview, Manuscripts, Versions, Query letters, Synopses, Comparable titles,
  Packages. Name the file that defines it, and the rail and sidebar entries (`railNav.ts`, `shellV2Nav.ts`).
- Versions is the only Pro-marked page of these; say how the mark and lock are applied today.

State, part by part, what is on the line you cut from before changing anything.

## Phase 1 — one page, two views

- The Manuscript page hosts both views. **The book** lives at `/manuscripts`, **Versions** at
  `/manuscripts/versions`. Both URLs keep working, so no redirect is needed.
- Under the navy header, the segmented control from the reference (`.segc.mseg`): "The book" and "Versions" with
  its count. It is the Dashboard chart card's segmented control; reuse that part if it is shared.
- Tab bar: remove **Versions**; rename **Manuscripts** to **Manuscript**. Update the rail, the sidebar and their
  tests. The Pro mark and lock that Versions carries today move to the "Versions" segment, behaving exactly as now.

## Phase 2 — the header

- Same navy manuscript header on both views, as built, **without the illustration slot**. The title, author line and
  "Edit details" start at the header's left padding (48px in the reference picture). Word count and genre stay right.
- Its vertical position on the sheet must match the other navy headers. Measure it.

## Phase 3 — The book

Replace the three old cards with the reference:

1. **Logline row.** The logline written straight on the page: italic Source Serif 4, 38px, no box, no heading.
   A drawing to its left, 168px wide: use `public/images/letters/query-letters-header.webp` as a stand-in.
   "Copy" and "Edit" at the top right. A hairline beneath.
   No logline yet: an "Add your logline" link where the sentence would be.
2. **Elevator pitch card** (7 of 12 columns). Sand heading band, "Copy" and "Edit" in the band, text at 19px, and a
   footer line: "{n} words · about {s} seconds read aloud", where s = words ÷ 2.5, rounded to the nearest 5.
3. **Details card** (5 of 12). Sand heading band with "Edit". A two-by-three grid: Where it stands, Genre, Age
   category, Word count, Series, and a navy cell "Queries sent for this book" with the count and "See them".
   The two cards end level.
4. **Synopses strip** under both: "Your synopses are kept with your materials. You have {n} saved." with
   "Open synopses" linking to `/materials/synopses` (brief 2 repoints it).

Removed from this page: the pitch's Synopsis row and the "Your manuscripts" card. The stored pitch synopsis text is
not deleted or migrated. Report how many characters of it exist on dev test data and whether it differs from the
saved synopses, so Nick can rule on it.

Edit, copy, undo and the "just added" state keep their built behaviour.

## Phase 4 — Versions view

- Remove the Versions page's own header. In its place the heading row from the reference: "Versions", the count in
  a navy circle, and "+ New version" on the right. Live / Archived, "Show how they connect" and "How it works" stay.
- Move "N queries have no version recorded" out of the list to a **full-width bar** between the Live / Archived row
  and the workspace card. Use the same blush notice part Query letters uses for queries with no letter, with
  "Pick them" as an outline button on the right. Its width equals the workspace card's.
- Remove the hawk drawing from the workspace header.
- **Hide Version performance and Batch tracking.** Do not delete them: one constant each
  (`SHOW_VERSION_PERFORMANCE = false`, `SHOW_BATCH_TRACKING = false`), components and tests kept.
- The slim sticky header on scroll stays if it still works without the old header; if it depended on it, show it when
  the Versions heading row scrolls out. Report which.

## Baked decisions — do not reopen

Switch under the header, not folding sections. No illustration in the header. Logline on the page with no heading.
Banded cards for pitch and details. "Your manuscripts" removed for now. Performance and batch tracking hidden for now.

## Do not touch

The README list, plus the Versions workspace's contents (What changed, What agents have seen, What came back,
Queries it's gone with), the New version and How it works panels, and every Versions calculation.

## Checks

At 1288 and 1680: header top and left edges against another navy header; the two cards' bottoms within 1px; the
notice bar's width equals the workspace card's; no Versions tab; both URLs load the right view; the Pro lock on
Versions behaves as before. At 1100: the two cards stack. Screenshots of both views at each width.

## Report

As README rule 12, plus: the pitch-synopsis finding, the sticky-header outcome, and any place that still links to a
"Versions" tab or page name.
