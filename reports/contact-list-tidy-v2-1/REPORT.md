# Contact list tidy v2.1 — report (16 Dec 2026)

**False premises.**
- The flags were not a general flag-icons fault. Only tidy v2's group mark printed `flagFor`'s class pair ("fi fi-gb") as text; the rows and the Location drop-down were already right.
- "No location" was not uncovered. Tidy v2 already put it last and already left it out of the "two or more countries" count, so a list with one country plus No location never offered Location. Only its mark was missing.
- Not in the prompt, but a consequence: the page guide's third step ("Jump through the list") ticked only on the strip. It is now "Fold a group" and ticks when a group heading is pressed. The key is unchanged, so a tick already earned stays.

**The strip:** `Index26`, a local component in `ContactSheet26.tsx`, now deleted along with its `.cl26-ix*` rules. The Query Centre does not share it (it has its own index), so nothing there changed.

**Files (one commit):**
- `ContactSheet26.tsx`: Index26 and its jump machinery deleted; the group heading is a button (`role="button"`, `aria-expanded`, Enter/Space) with a 28px chevron; fold state per grouping, in memory only, every group open while Find has text; flags as empty flag-icons spans; the "No location" ring.
- `contactListRows.css`: fold, hover `#e1e7ef`, focus ring, chevron turn, flag size.
- `contactV26.css`, `contactPrinciples.css`: index rules deleted.
- `lib/contactV26.ts`: the `nloc` mark.
- `AgentList.tsx`, `lib/pageChecklist.ts`: the guide step.
- Tests, the design ref, this report, `docs/decisions/contact-list.md`.

**Locks:**
- `contactListRows.test.tsx`: the group-heading markup and "index shown when grouped" re-pointed to no index; two new locks, for folding and for flags / No location.
- `pageChecklist.test.ts`: the third item.
- New: `tests/e2e/contactListTidy21.measure.ts` W1–W4. No e2e lock read the strip.

**Checks** (1288 and 1680; one GB agent's country blanked for the run, so No location exists):
- W1 18/18: nothing between the card's top and the column headings, for Queried or not, Query status and Location; the headings take the 16px corners.
- W2 18/18: a press folds, the count is unchanged, the chevron turns; Enter unfolds, Space folds, focus ring shown.
- W3 4/4: Find "Ferris" shows the agent from the folded group; clearing folds it again.
- W4 10/10: no "fi fi-" text anywhere; flags drawn; "No location" last, with the ring.
- Rerun green: tidy v2's V4–V6 and contactListRows' M10, M19, M21/M22, M28, M29.
- Gates: tsc 0 errors, build clean, Vitest 501/501 (baseline 491, plus the new locks).

**Could not do:** nothing outstanding. With a search that matches only one group, the list draws no headings at all (tidy v2's one-group rule), so there the "open" state is simply the plain list.

**Screenshots:** `shots/location-one-folded-1288.png`, `shots/location-one-folded-1680.png`.

**Deployed:** `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11-psr1-mfx2-mmg1-msv32-tlc2-mbg1-tw2-mov5-tdl1-mtb1-qss1-mtb11-ttl1-sd-tw-ths1-ths11-aa1b-clt1-aa1c-aa1d-clt2-aa12-clt21` over the served `…-aa1d-clt2-aa12` (Asked again v1.2, 4a11b57c2) → https://scriptally-dev.web.app/#/agents
