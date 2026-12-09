# Versions locks retired or re-pointed by Versions v14 (8 Dec 2026)

Versions v14 (design-refs/versions-v14) changed the page in six ways:

- The page heading is visible: a Special Elite h1, its subheading and "+ New version".
- "My versions" has Live and Archived tabs.
- The open version has four sections in place of two tabs.
- Archived versions moved from the foot of the page to their own tab.
- Version performance is new.
- Batch tracking replaces "When they went and where they're at". Pressing a block there opens a panel under its row; it no longer selects the version.

Every lock that asserted a removed thing is listed below with what happened to it. The replacements are in
`tests/e2e/versionsV14.measure.ts` (VV14-1 … VV14-4), over the same fixture (`tests/e2e/vv7Emu.mjs`), and in
`src/components/versions/versionsPageSmoke.test.tsx`.

## Components deleted

`src/components/versions/v11/V11List.tsx`, `V11Open.tsx`, `V11Batches.tsx` and `V11Archived.tsx` are replaced by
`v14/V14Head.tsx`, `V14Work.tsx`, `V14Perf.tsx` and `V14Batches.tsx`. The page no longer renders the explainer card
(ExplainerCard is still used by other pages). `v11/versionsV11.css` stays: the landing page and the lock card still read
some of its rules.

## Retired

| Lock | What it asserted | Now |
|---|---|---|
| VV12-1 | no visible header; one visually hidden h1 | the smoke: one visible h1 "Versions"; none while the landing page is up |
| VV12-2 | edges 12.4vw / 160px against the explainer card | VV14-1 (clamp(24px, 12.5vw, 160px) against the heading and the card) |
| VV12-3 | the explainer card's words, buttons, no close | — (no explainer) |
| VV12-4 | "Your versions", "{n} live", "{m} archived" | the smoke: "My versions", the Live / Archived tabs and their counts |
| VV12-5 | Special Elite on the discs and the explainer heading | — (Special Elite is on the h1 only) |
| VV12-6 | the white header; the tabs under it; arrow keys | VV14-2 (the 96px sand header); no tabs |
| VV12-7 | each box a white box with a thin outline, no heading fill | — (four sections with hairlines, no boxes) |
| VV12-8 | at 773px the list sticks; nothing else sticks | VV14-3 (the list and the sand header both stick) |
| VV12-12 | every button 36px or taller | — (the brief sets the header's buttons at 32px) |
| VV12 screens | screenshots of the v12 layout | VV14 screens (`VV14_SHOTS=1`) |
| VV11-6 | the open version's tablist | — (no tabs) |
| VV11-11 | a block selects its version and shows Results | VV14-4 (a block opens its panel, writes nothing, keeps the open version) |

## Re-pointed

| Lock | Change |
|---|---|
| VV11-4 | the tree indents 14px a level (was 24px); rows carry `data-depth` again |
| VV11-7 | the heading is "What changed" with "{n} changes" beside it; "+ Add a change" opens the field; Original's heading is "What changed" |
| VV11-8, 9 | no Results tab to press; the figure's first line; not sent: "Not sent yet. Pick {name} when you log a query and it shows up here." |
| VV11-10 | a run of quiet months is one narrow column, so the months are read by column key; the tinted cells are the columns before the save month |
| VV11-12 | archiving stays on Live; the Archived tab holds the card; its "Bring back" returns to Live with the version |
| VV11-14 | the Live tab's count ("2", "1") in place of "{n} live" |
| VV11-18 | the line is "Version {n} · {words} words · saved {date}" / "Version {n} · saved {date}" |
| VV12-10 | the same version and list mode come back (there is no tab to keep) |
| VV8-11 | no tabs; eight query rows, then "See all {n}"; the figure's first line |

Unchanged and green against v14: VV7-14, VV8-5, VV8-13, VV9-2, 3, 4, 5, 11, VV11-2, 3, 5.
