# Materials fixes v2 + Manuscript v31 — report (12 Dec 2026)

Branch `materials-fixes-v2` @ 9658dcbb3, pushed, NOT merged to main. It was cut from the line dev was serving at the start:
`dev/line2-…-cb17-qct11` @ 0ff85d052, `index-BntpNAdq.js`.

During the run, another session deployed Partial sent rose v1, so dev was serving `…-qct11-psr1` @ 0cebb80ac
(`index-D1WRLEzz.js`) by the time of the deploy. This branch was merged into that line as
`dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11-psr1-mfx2`:
- the merge is 443304114, with no conflicts;
- the gates on the merge: tsc 0, build clean, Vitest 3 failed (the known three) and 14937 passed.

Dev hosting only: functions and rules are unchanged. Dev now serves `index-DYh5xAiZ.js`, and the hash matches the
build. https://scriptally-dev.web.app

Pack: design-refs/materials-four-tabs-v5. `shasum -a 256 -c SHA256SUMS` gave 5 OK.

## False premises
1. **"Mount AppFooter exactly as Query Centre, Analytics and Manuscript mount it."** Manuscript does not mount it on a
   book's page; it only mounts it in its empty and just-deleted states. Query Centre and Analytics mount it as the last
   thing in the page's column, so that is what Materials and the Overview do.
2. **"Compact primary button" in Submission packages' header.** Packages' header button is its 38px `is-lg` button,
   not its 32px compact one. "Match to the pixel" wins, so 38px.
3. **"Reuse its part if shareable."** Pk68Head is not shareable: it also draws "My packages" and the Live/Retired tabs,
   and Submission packages is do-not-touch. So a new shared part, `shell/PlainPageHeader`, carries `.pk68-top`'s values.
4. **"Below 1100px" (B6).** The reference stacks at 1100 itself, as v30 did. Two columns at 1100 leave the details
   panel 282px wide, with its values in 98px. Built as ≤1100.
5. **"Materials fixes v1".** It never ran: there is no branch for it, locally or on the remote.

## What changed
Commits, oldest first. Each numbered item is its own commit.

**Part A**
- **A1** (0e16f50b2, fixed in ddf5402a6): `shell/PlainPageHeader` and the Materials page's header:
  - "Materials", the one-line subheader, and "+ Add material" with its menu.
  - It is Packages' size: Special Elite 30px, a 15px serif line, and a 38px button.
  - Measuring found the title 28px low (that page's root sits 28px lower in the stage), so `--pph-top` is 30 there.
- **A2** (8f7414172): shelf headings are Source Serif 4, 600, 24px; the count circle is 30px with a 15px figure.
- **A3** (77674333a): 48px either side of each hairline between shelves, and none above the first.
- **A4** (0748c532e):
  - No add button in any heading. Each grid ends with a dashed ghost card ("New letter", "Add a comparable
    title", "New synopsis", "Add supplementary material"), the height of its row.
  - The ghost runs the shelf's old add handler, so MATERIALS_ALL_OPEN is unchanged.
  - Navy on hover, with a focus ring. An empty shelf shows the ghost alone.
- **A5** (9e44dcf94, fixed in 7caf60f28):
  - The Overview's white manuscript card, with the tiles inside it, in every state. Its top row holds the cover,
    the title, "by {author}", the facts and "Open manuscript".
  - With no manuscript, the empty card. The navy header names no book.
  - The 56px gap measured 40 (the heading's margin collapsed into the card's), so it is now padding.
- **A6** (29c599645): an empty count reads "–" in #9a8f85, with aria-label "none yet".
- **A7** (366a758d2): AppFooter is the last child of the Materials page and of the Overview. AppFooter itself is unchanged.

**Part B**
- **B1** (abfb767a2): the plain header on both views: "Manuscript", "{title}, by {author}", then "Edit details" or
  "+ New version".
- **B2** (f5b45df68, fixed in 37bb6a87e): the underlined tab bar. It is a real tablist: arrows, Home and End; PRO and
  the lock card sit on the Versions tab.
  - This commit deleted `MsSwitch`, which was the only importer of `msv30.css`, so The book drew unstyled while
    every source gate stayed green. The MFX2 screenshot showed it.
  - Fixed by importing the sheet in `MsBook`, locked in a unit test and in MFX2.
  - A sweep of src for unimported sheets finds the same eight orphans at the base line as now, none of them ours.
- **B3** (b7d4ac6b9): the Versions view's heading row is gone. Its two readers, the pinned bar and the guide's add
  step, now point at the plain header.
- **B4** (b7a33241d): the jacket band holds the cover, title, author and genre chips, and nothing else.
- **B5** (05d10b5b4): two columns, 7fr / 4fr.
  - Left: the Logline (drawing 150px to the left of the logline in italic 28px) and the Elevator pitch.
  - Right: the Book details panel.
  - Then the synopses strip.
  - v30's logline row and its cards and CSS are deleted.
- **B6** (19639c3e7): at ≤1100 the details panel drops under the pitch; the band keeps its cover beside the text.

**Measurement** (9658dcbb3): `tests/e2e/materialsFixesV2.measure.ts`, at 1100, 1288 and 1680, **296 of 296 green**.
- Every CHECK in the brief is a row; the list is in the commit message.
- Screenshots are in `shots/`, readings in `readings.json`.
- `manuscriptV30.measure.ts` is retired; `tests/e2e/RETIRED-manuscript-v30.md` says what replaced each lock.

**Gates on the branch tip:**
- tsc 0, build clean;
- full Vitest 3 failed (the known three: dates, todoNudgeClosePhase6, marketingTokens), the rest passing;
- baseline: 3 failed, 14921 passed.

## What I couldn't do
- **Older e2e specs that name retired parts were not updated or run.** Each names a part that this or an earlier
  brief retired: the Manuscript navy header (`wsnh-page="manuscripts"`), v30's segment, the Versions heading row, or
  the old Materials header. They are versionsV14, wsHeaders, pageWidth, manuscriptsV21/V27/V281/V29,
  materialsHeading, queryLettersV7/V72, comps61/67, pk63, todoOneScreen and corkboardV17.
  - versionsV14's VV14-1 was already stale before this brief.
  - None of them is in the brief's CHECKS. MFX2 covers what they measured on these pages.
- The 8 pre-existing unimported stylesheets (e.g. `packages/v42/pk42.css`, `agents/agentsV2.css`) are left alone.

## Decisions I took
- **Side margins are unchanged.** The headers match Packages' in their tops, sizes and faces and in the button's
  inset, but each page keeps its own left edge: Materials 7.5vw up to 96, Packages 12.5vw up to 160.
- **The A5 card is white**, as the brief says; the reference's is #fbf8f3.
- **"+ New version" is disabled while Versions is locked.** It goes through Versions' own `?new=1` door.
- **Arrow keys on the tab bar open the tab** (automatic activation): each view is an address.
- **The vitals' "Add a word count" is gone** with the navy header. The word count is set through Edit details.
- **The empty and just-deleted Manuscript states keep v21's navy header.** "Both views" means the book's two views.
- **The ghost card's minimum height is 96px** (when it is alone in a row). Comparable titles offers its ghost only
  when there is a manuscript. The retired grids get none.
- **The no-manuscript empty line keeps the built curly apostrophe** ("you’re").

## The three report-only answers
1. **The stray branch `…-tov11-mov4`** (847cc9dfd): both checks passed, and it is **deleted from the remote**.
   - Dev was serving `index-BntpNAdq.js`, from the …-qct11 line, which does not contain 847cc9dfd.
   - No other branch contains it.
   - A local branch of the same name is still in the shared clone, at the same commit; you asked for the remote only.
2. **The db.tsx change from Materials overview v4 (058e4bfd0), in plain words.**
   - After sign-in, once every data reader is set up, the app opens six extra listeners: on manuscripts, agents,
     queries, versions, packages and activities. Each waits for the server to say "this collection is up to date",
     marks that collection loaded for the Overview, and unsubscribes.
   - It fixes the Overview being stuck on its skeleton after a reload for any account with an empty collection: an
     empty cached result is never counted as loaded, and the server's confirmation changes only metadata.
   - **Sign-in and first load for an account with a manuscript:** they are registered after the user document, the
     entitlement and every reader, so they cannot delay those requests. Phase 2's first version registered them
     earlier, which on a slow network held sign-in; the measurement (MOV-HOLD) found it and Phase 4 (058e4bfd0) fixed it; the line dev serves has the fixed version.
   - The queries match the readers' exactly, and the Firestore SDK serves identical queries from one watch target,
     so there are no extra document reads. For an account with data the readers have already set the same bit, so the
     extra listener sets it again and stops. An error only stops it.
   - **Tests:** `src/lib/materialsReadySync.test.ts` reads the source (one listener per read with its bit; metadata
     changes, server only, then stop; torn down on sign-out and unmount; the readers' own rule unchanged; registered
     below the user document, the entitlement and each reader). MOV-HOLD in `materialsOverview.measure.ts` is the
     runtime check: reads held past 6s show the skeleton, and it is what found the sign-in hold.
   - No test times sign-in itself; the cold loads below are the nearest evidence.
3. **/materials on deployed dev, five cold starts** (the new bundle, `index-DYh5xAiZ.js`):
   - Each run is a fresh browser context: no HTTP cache, no Firestore cache, service workers blocked. Only the sign-in
     token is carried in, so each is a returning, signed-in writer opening the address cold.
   - Times are from navigation start, at 1288×900:

   | Run | Page drawn (skeleton) | Overview real (data-mov-state set) | DOMContentLoaded | load |
   |---|---|---|---|---|
   | 1 | 1600 ms | 2388 ms | 431 ms | 656 ms |
   | 2 | 2291 ms | 2312 ms | 437 ms | 766 ms |
   | 3 | 1502 ms | 1869 ms | 309 ms | 534 ms |
   | 4 | 1476 ms | 2906 ms | 364 ms | 595 ms |
   | 5 | 1498 ms | 1844 ms | 335 ms | 559 ms |

   Median: 1.5 s to the page drawn and 2.3 s to the Overview's real state, all five within 3 s. The account reads as
   day one on dev.

## The dev link
https://scriptally-dev.web.app/materials · /materials/library · /manuscripts · /manuscripts/versions
