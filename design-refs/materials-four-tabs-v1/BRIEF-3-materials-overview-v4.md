# Brief 3 — Materials overview v4: day one, and up and running

FULL tier: new counting logic and a second state for a built page. No saved data changes.
Branch `materials-overview-v4`, cut from the line carrying briefs 1 and 2. Read `README.md` first.

Reference: `materials-four-tabs-v1.html`, Overview tab. The "Overview" switch shows the four states; "What's going
out" shows the two forms of the in-use card.

## Goal

The Overview has two states. **Day one** is the built journey with tiles above it and an add on every step.
**Up and running** shows what is saved and what is in use.

## Step 0 — confirm, then stop if any is false

- `/materials` on desktop renders `MaterialsOverviewPage` (v3.1): tiles, the "How everything comes together"
  journey with drawings and the quick scroll animation, and a slim bar when scrolled. `lib/materialsOverview.ts`
  holds its fold rules.
- In-use readers exist: `resolveActivePackage` (from `Manuscript.activePackageId`), `versionsV2.inUseId`
  (`inUseBookVersionId`) and `queryLetters.inUseLetter` (`inUseLetterId`). Say what each falls back to.
- How the Query letters "no letter" notice and the Versions "no version recorded" notice count their queries.
- Whether a query records which sample it sent, and where.
- Whether the New package journey can open pre-filled, and whether the Query Centre has a filter for "no letter" or
  "no version".

## Which state shows

**Day one** when there is no manuscript, or the active manuscript has no logged query. **Up and running** from the
first logged query. One pure function, unit-tested.

## Phase 1 — the header, both states

The navy workspace header, titled **Materials**. Drawing: `public/images/packages/packages-hero-boxes.png`.
Line beneath the title: "Everything saved for {title}"; with no manuscript, "Everything you send to agents will
live here". Buttons: "+ Add material" (the same menu as the Materials page); with no manuscript, "+ Add your
manuscript". Up and running adds "How everything comes together". Its position on the sheet matches the other navy
headers.

## Phase 2 — day one

Keep the built journey, its drawings and its quick scroll animation. Apply these changes:

1. **Tiles above the journey:** Versions, Query letters (with Comparable titles inside), Synopses, Supplementary,
   Packages. Real counts. Each has its add link in the sand strip at the bottom; the Query letters tile has two.
   With no manuscript the tiles are greyed and read "Once your manuscript is in".
2. **Material type first** in every sub-container: "Query letter" in the larger type, the writer's name for it
   beneath. The same for Version, Sample, Synopsis, Package and Query.
3. **"What goes with it"** gains a Supplementary materials sub-container, and its text becomes: "Your query letter
   and the comparable titles it mentions, a synopsis, and anything else an agent asks for, like an author bio or a
   chapter outline."
4. **One dashed outline** round steps 1 to 3, labelled on its bottom edge "Your pick of each is saved together as a
   package", pointing down to Packages. The sample sits inside it with the label "Goes with the query, not the
   package".
5. **Between Packages and A query**, the two-into-one connector: "A package" and "The sample they asked for" into
   "sent to one agent as a query".
6. **An add on every step** once there is a manuscript: Versions "Add a version"; What goes with it "Add a query
   letter", "Add a comparable title", "Add a synopsis", "Add supplementary material"; Packages "Create a package",
   with the line "A package needs a version and a query letter to put in it." until both exist; A query "Log a
   query". The sample has none and says "Nothing to add here. You choose the sample when you log a query."
   Each opens the journey already built for it.
7. **"Start here"** shows only on "Your manuscript", and only when there is none.
8. As the writer adds things, each example is replaced by their own item, as the built journey already does.
9. Remove the slim bar that appeared on scroll.

## Phase 3 — up and running

Port the reference.

**Tiles.** The same five, each with its count and, in the sand strip, "In use" and the name, or "None in use", or
"None saved yet". Each links to its place: Versions to `/manuscripts/versions`, the three material kinds to their
shelf, Packages to Submission packages.

**The in-use card** (5 of 12 columns), beside Most used (7 of 12):

- In use means: version from `versionsV2.inUseId`; query letter from `queryLetters.inUseLetter`; package from
  `resolveActivePackage`; synopsis and supplementary from the active package, otherwise none.
- Titled **"Current package"**, with the package's name and "{n} queries sent with it", when there is an active
  package and the in-use version and letter are that package's.
- Otherwise titled **"Currently being sent"**, with "Not saved as a package." and, where an active package exists
  but a piece differs, "The {query letter | version} is different from {package}." The differing row carries a
  "Changed" label.
- Five joined rows: Version, Sample ("Cut from {version} to what each agent asks for"), Query letter, Synopsis,
  Supplementary. Each links to its item.
- Buttons: "Change package" goes to Submission packages. In the second form: "Save as a package" opens the New
  package journey, pre-filled if Step 0 found it can be; "Go back to {package}" sets the in-use version and letter
  to the package's, using the setters that exist.
- **This brief changes no in-use behaviour anywhere else.** Choosing a package on Submission packages does exactly
  what it does today.

**Most used.** For each of version, query letter, comparable title, sample and synopsis: the one that has gone out
with the most of this manuscript's queries (most recent wins a tie), its count, and a fill whose width is count ÷
total queries. Largest first. Leave out a kind with none. Line: "What has gone out with the most of your {n}
queries."

**Not in use.** Live (not retired or archived) versions, query letters, synopses, supplementary materials and
packages that are not in the in-use set. Each says "last sent in {month}" from the latest query that carried it
("last sent this week" within seven days), or carries a "Never sent" label. Show eight, then "See all".

**Queries with materials missing.** Three counts for this manuscript: queries with no query letter, with no
version, and with no sample recorded. Use the same counts the two existing notices use; do not write a second
definition. Hide the card when all three are nought. "See these queries" opens the Query Centre, filtered if Step 0
found a filter.

**"How everything comes together"** opens the journey filled with the writer's own items, with "Back to what's
saved" in the header.

All of the above lives in `lib/materialsOverview.ts` as pure functions, each with a unit test proven red first,
including the empty case for every list.

## Locks

The page is readable on Free as today. Every add button follows the lock of the journey it opens.

## Baked decisions — do not reopen

Navy "Materials" header with the stack-of-boxes hawk. Day one ends at the first logged query. One outline, not the
funnel. No "Worth knowing" section. The in-use card is an ordinary white card, two-fifths wide. Blush only on the
missing-materials card.

## Do not touch

The README list, plus: the in-use setters' behaviour, every results calculation on other pages, and the built
journey's drawings and animation timing.

## Checks

At 1288, 1680 and 1100, for each of: no manuscript, manuscript only, a few things added with no query, and up and
running with and without an active package. Tile counts equal the counts on their pages. The two forms of the
in-use card each appear for the right data. Most used, Not in use and the three missing counts match hand counts on
the test data. The header's position matches another navy header.

## Report

As README rule 12, plus: what each in-use reader fell back to in practice; how "no sample recorded" was decided;
whether "Save as a package" opens pre-filled; whether the Query Centre link is filtered.
