# Brief 2 — Materials shelves v1: one Materials page, four shelves

FULL tier: it adds saved fields, changes routes and the shared tab bar, and gathers three built pages into one.
Branch `materials-shelves-v1`, cut from the line carrying brief 1. Read `README.md` first.

Reference: `materials-four-tabs-v1.html`, Materials tab. Press "+ Add supplementary material" for the add journey.

## Goal

Query letters, Comparable titles, Synopses and Supplementary materials on one page, each a shelf that folds.
The tab bar becomes **Overview, Manuscript, Materials, Submission packages**.

## Step 0 — confirm, then stop if any is false

- `QueryLettersPage` at `/materials/letters`, `SynopsesPage` at `/materials/synopses`, `ComparableTitlesPage` at
  `/manuscripts/comps`. List each page's parts as built: header, explainer card, notices, list or grid, open view,
  add and edit journeys, comparison or performance sections, How it works, the Scout.
- List every deep-link form that opens a specific letter, synopsis, comp or journey (query strings such as `?how=1`).
- `Manuscript.extras` is `PackageExtra[]` (`{ id, name, files? }`), and packages reference them through `extraIds`,
  which the rules freeze once a package is sent.
- `firestore.rules` validates `extras` only as a list of at most 60, with no per-entry field check. If entries are
  validated more tightly than that, say exactly how.
- How each page is gated today. Expected: Comparable titles is usable on Free; Query letters and Synopses are
  readable on Free with adding and editing on Pro (`MaterialsLock`).
- Whether Storage is available on dev for attached files.

## Phase 1 — the page

- New page at `/materials/library`. Plain Materials header as on Query letters: title "Materials", line
  "Everything you send alongside {title}, by type", and "+ Add material", which opens a short menu of the four add
  journeys.
- Four shelves in this order: **Query letters, Comparable titles, Synopses, Supplementary materials**.
- Shelf heading: the name in 32px typewriter, the count in a navy circle, a fold chevron, and the shelf's add button
  on the right. One line beneath saying what the shelf is for (copy in the reference).
- Folding: each shelf remembers open or shut per writer, the way other view preferences are remembered. Arriving at
  `#letters`, `#comps`, `#synopses` or `#supplementary` opens that shelf and scrolls to it.

## Phase 2 — shelf cards

Cards as in the reference, in a grid that fills by 290px minimum:

- **Query letter:** name, "In use" pill, "{n} queries · {m} asked for more" or "Not sent yet", the status bar, and
  "Mentions …" or "No comparable titles in this one".
- **Comparable title:** title, "{author} · {year}", "Shares {x} of 7 with your manuscript · in {n} letters".
  A book icon unless the writer uploaded a cover, as built.
- **Synopsis:** name, "{words} words · from {version}", "Goes out in {n} packages · sent with {q} queries".
- **Supplementary:** name, "{kind} · {words} words" or "file attached", "Goes out in {n} packages" or
  "Not in a package yet · not sent yet".

Every number comes from the derivation its page already uses. Name each one in the report. No new maths.
The selected card is navy, as the selected letter is today.

## Phase 3 — what opens

Choosing a card opens that item **in place, full width, beneath its shelf's grid**, with a close button. One open
item per shelf.

The content is the **open view already built**, not the reference's stand-in panel: the open-letter card (The letter
/ Results, and the comparison if it is on this line), the synopsis's open view with its text and performance, and
the comparable title's built detail view. Edit buttons open the built journeys unchanged.

## Phase 4 — what happens to the rest of each page

| Part | Where it goes |
|---|---|
| Add and edit journeys for letters, synopses and comps | Reused unchanged, opened from the shelf's add button and the open item |
| "N queries have no letter" notice | Top of the Query letters shelf |
| Retired letters | A "Retired letters ({n})" link at the foot of that shelf, opening them in place |
| "How it works" for comps | A link in the Comparable titles shelf heading, opening the built panel |
| Explainer cards on all three pages | Not shown on this page |
| The Scout | Not shown on this page for now. Component kept |
| Page-level performance tables (comps, synopses) | Not shown for now. Components and tests kept |

The three old page components stay in the codebase, unrouted. Do not delete them.

## Phase 5 — supplementary materials

**Saved fields.** Add optional fields to `PackageExtra`: `kind` (one of "Author bio", "Pitch sheet", "Chapter
outline", "Series overview", or the writer's own words, at most 60 characters), `text` (at most 20,000 characters)
and `updatedAt`. An existing extra with only a name shows its name as its kind. Nothing is back-filled.

**Rules.** Expected: no rules change. If a change is needed, make it in `firestore.rules`, deploy it to dev only,
prove the old shape still saves, and list it under "owed to prod".

**The panel.** The New synopsis slide-in, reused, with four parts as in the reference:

1. "What is it?" — the four kinds and "Something else" as pills. "Something else" opens one field.
2. "Name it" — filled from the kind until the writer types.
3. "Content" — "Write or paste it" with a live word count, or "Attach a file". If Storage is not available on dev,
   hide "Attach a file" and say so in the report.
4. "Add it to a package" (optional) — one row per live package. Ticking adds this extra's id to that package's
   `extraIds`. **A package that has already been sent is frozen**, so show it unticked and disabled with
   "Already sent, so its contents are fixed. Make a copy to add this." When the ticked package is the active one,
   show the note from the reference.

Errors, in order: "Choose what it is first." / "Say what it is." / "Give it a name."
Saving closes the panel, opens the item on its shelf and shows "{name} saved." "Edit" on an open item opens the
same panel filled in. The New package journey's supplementary step keeps reading the same list.

## Phase 6 — tabs, links and locks

- Tab bar: **Overview, Manuscript, Materials, Submission packages** ("Packages" becomes "Submission packages").
  Update the rail, the sidebar and their tests.
- Redirects, desktop only: `/materials/letters` → `/materials/library#letters`, `/materials/synopses` →
  `#synopses`, `/manuscripts/comps` → `#comps`. Every deep link found in Step 0 must still land with the same item
  or journey open. Prove each one.
- Repoint links elsewhere in the app (the Manuscript page's synopses strip, search results, the query card, the
  Dashboard, To-do) to the new address.
- **Locks stay per shelf, exactly as each page had them:** Comparable titles usable on Free; Query letters,
  Synopses and Supplementary materials readable on Free with adding and editing on Pro, using the existing lock
  message.

## Baked decisions — do not reopen

Three shelves plus Supplementary, in the order above. Count in a circle and folding shelves. No count tiles at the
top of this page. No Scout here for now. Supplementary kinds are a fixed list plus "Something else". Opened items
use the built views.

## Do not touch

The README list, plus: the insides of the built open views and journeys, every results calculation, the package
freeze rule, and Submission packages apart from its tab label.

## Checks

At 1288, 1680 and 1100: each shelf folds and remembers; each hash opens its shelf; every Step 0 deep link lands
right; counts on cards equal the counts on the old pages for the same test data; a Free account can use the comps
shelf and is locked on the other three; adding a supplementary material saves, reloads, and appears in the New
package journey; a sent package cannot be ticked. Unit tests for the new fields, red first.

## Report

As README rule 12, plus: the derivation behind each card number; anything from the three old pages that has no home
on the new one; the Storage finding; rules owed to prod, if any.
