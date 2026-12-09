# Comparable titles v78 — retired with v69's page (9 Dec)

v78 (design-refs/comps-v78/) made day one the page itself, turned "How it works" into a short panel from the right
(comps78/CompsHow78), and made adding a comp a journey (comps78/CompAddJourney78). What those replaced is deleted here,
with what replaces it.

## Phase 2 — the landing page

| Retired | What it was | Replaced by |
|---|---|---|
| `comps67/CompsLanding67.tsx` (deleted) | v67's landing page: day one with no comps, and "How it works" in place of the page once there were comps (`?how=1`) | Day one: the page itself (the heading's "+ Add your first comp", a tabs row with no tabs, the card's "No comparable titles yet", a dashed card and two pale ones). How it works: comps78/CompsHow78, a 440 panel over a light scrim |
| Its CSS (`comps67/comps67.css`, "Phase 4: the landing page", `.cp67-lp*`, `.cp67-lan*`) | The landing page's layout | comps78/comps78.css (`.cp78-hw*`, `.cp78-wh0`, `.cp78-gk*`) |
| Its copy (`comps67/compsCopy67.ts`: `HERO_H67`, `HERO_LINE67`, `ADD_FIRST67`, `BACK67`, `GOOD_*67`, `WORK_H67`, `STEPS67`, `STEP3_ROWS67`, `END_H67`) | The landing page's words | comps78/compsCopy78.ts (`ADD_FIRST78`, `EMPTY_HEAD78`, `EMPTY_LINE78`, `HOW_*78`) |
| Its unit locks (`comps67/comps67.test.tsx` "Phase 4 (unit) · the landing page"; `comps57/comps57.test.tsx` "the opening card's words") | The hero, the five checks, the steps, the closing band | `comps67.test.tsx` "v78 (unit) · day one in the page's own frame" |
| The page's use of `materials/useHowItWorks` (`?how=1`, its history entry, `howRef`/`backRef`) | How it works as a page mode | `how` state on the page, a layer like the others (the escape stack, focus back to "How it works"). `useHowItWorks` itself is unchanged and still used by Versions. `?how=1` is now ignored on this page |
| `CompsTabs69`'s `howRef` prop | Where the landing page's way back returned focus | The page's one opener refocus (comps28/refocus), as for every layer |
| `NOTICE_REST57` ("Say which comps it mentioned, so they count.") | The notice's second sentence | `NOTICE_REST78` ("Say which comps it mentioned.") |

The materials smoke test (src/components/materialsPageSmoke.test.tsx) is re-pointed, not retired: day one is the page
with nothing listed, `?how=1` changes nothing, the slim bar is first (hidden), and the Scout has its "Discover" heading.

`tests/e2e/comps67.measure.ts` is not rebuilt. Its R7 (landing face), R9 (`?how=1`) and R10 (day one, the landing
page) read the landing page, which is gone. The spec was already stale before v78: it reads v67's title row, which v69
removed (see RETIRED-comps-v67.md, "Retired by v69"). v78's checks ran once (tests/e2e/comps78.check.measure.ts).

## Phase 3 — adding in the drawer

Every way in to adding ("+ Add a comp" in the heading and the slim bar, the N key, the dashed card, day one's card)
opens Add a comp, the journey (comps78/CompAddJourney78). Editing stays in the drawer (comps25/CompDrawer). These add
paths could no longer be reached, so they are deleted:

| Retired | What it was |
|---|---|
| CompDrawer's add mode (`DrawerState` `{ mode: "add" }`, `onAdd`, the "Add a comp" / "Add your first comp" head with the type disc) | The drawer opened empty to add |
| CompForm's "Add and add another" (`save({ again })`, the cleared form, `onCleared`) and the foot's add buttons | Adding several in a row; the journey's done screen has "Add another" |
| `comps25/CompExplainer.tsx`, `compExplainer.css`, `compExplainer.test.tsx` (deleted), CompForm's `explain`, `setExplain`, `startsOpen` and the `first` option | The first-comp explainer at the top of the add form |
| The page's `add()` `again` option | The drawer staying open after an add |
| `CompFormFoot`'s add branches (the "Add comp" label; Remove and the blocked line shown only when editing) | The foot of the drawer's add mode; the foot is the edit drawer's alone |

Kept: `useCompForm`'s add mode (the journey holds the same hook, with the title, year and duplicate checks).
