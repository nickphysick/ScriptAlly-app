# Synopses — decisions

## Current state

- `/materials/synopses` (desktop): Synopses v1 (9 Dec 2026; ref design-refs/packages-synopses-v69/, the Synopses tab; report reports/synopses-v1/REPORT.md; branch `synopses-v1`, NOT merged). A Materials page for synopses built from the Submission packages v68/v69 parts and styles.
- On a phone `/materials/*` is still the dock's Materials tab; this page is computer-only (App.tsx `materialsSynopses`).
- Later work may exist on branches; check `git log` before trusting this.

## Synopses v1 — the page (9 Dec 2026)

- **Where**: a Materials tab "Synopses" (`m-syn`, icon `synopsis` = FileText) between Query letters and Comparable titles, on Query letters' plans (MaterialsLock page `synopses`, feature `letters`, its own read-only line). Route registered in `routeTiers` and `shellForRoute`. Its own StagePage, `layout="fill" clip`, and AppShell's `fit` names the path (not the `materials` key, which would change Query letters and the Overview): the page's grid owns the scroll, as on Packages. Without both, the outer window scrolls, the slim bar never wakes and the list cannot stick.
- **Tabs at 1288** (Y4): below 1400px every tab has 12px sides and no gap (inkShell.css). Measured at 1288: all seven tabs by name, none folded, the last ending at 967px with the search field at 1013. At 1512 the rules are unchanged (20px, 2px).
- **The model**: `lib/synopsesV1.ts`. A synopsis's queries are `queriesWithPiece(…, "syn", id, ctx)` — every query it went with, across packages (Y2). Counts / verdict / leader are Package performance's (`countsOf`, `verdictOf`, `mostAskedForMore`). The lock is the store's `isVersionSent` (Y1): once sent, Edit changes only the name. Retire is hidden while the package in use sends it.
- **The page**: `components/synopses/SynopsesPage.tsx` — Pk68 classes under the Packages root classes. Pk69Slim takes its words as props; Pk68Open exports `Ring` and `Kv`. The hawk is Query letters' `EXPLAINER_ART` (Y3), measured 138px tall, 22px in, 26px above the card, feet on the 112px header's edge, the same for a sent, written, empty, seed and retired synopsis.
- **New and Edit**: `Syn1Drawer.tsx` — the journey's `.pk70` frame without steps, the reference's words ("Save", "{n} words", the "{package} sends this synopsis." note). Content is text or MaterialModal's name-only option (sentence-case labels "Paste text" / "Name only"). Writes are the existing paths: `addMaterial`, `createPayload` + `addVersion`, `saveMaterial("fix")`, `updateVersion`.
- **Links**: the package's Synopsis row has "Open" (`onOpenSyn` → `?syn=`); a synopsis's package rows open `/queries/packages?pkg=`. The journey's "Add a new synopsis" already lands here.
- **Performance** (`Syn1Perf.tsx`): Package performance's table, shown from two synopses gone out.
- **Left out, and why**: "From version" (a version only goes with sample pages, by the data contract); "Edited {date}" (nothing stores it); "How it works" (no copy or artwork exists for synopses).
- **Measure**: `tests/e2e/syn1.measure.ts` T1–T7 at 1288 and 1512. Its fixture documents carry their own `id` field, as the seed's do: the app reads it, and a document without one never lists.
