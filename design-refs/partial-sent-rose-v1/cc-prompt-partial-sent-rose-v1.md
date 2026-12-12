PARTIAL SENT ROSE v1 — LIGHT TIER

Tier: LIGHT. Why: colour values only. One value in the stage table changes, and two colours that sit beside it follow for Partial sent. No data, rules, saving or status logic. It shows on many pages because they all read the one table, so the checks sample several pages.

WHAT THIS IS
Partial sent is a peach blush that looks washed out. It becomes rose. Partial requested does not change.

RULES
- Own worktree and branch `partial-sent-rose-v1`, cut from the branch dev currently serves. Name the line in the report.
- One commit. `git commit --only -- <explicit paths>`, message via `-F <file>`. No amend.
- Dev deploy only. Nothing merges to main. No prod, including the landing page.
- No paid API or AI calls. Heavy runs through the test slot. UK spelling.

DESIGN REF
design-refs/partial-sent-rose-v1/partial-sent-rose-v1.html, with its ten before and after pictures (the app's own captures, recoloured).
sha256 97d50cc203936a832350a166c67ab2c0ee2ddb5dbb440d0c650d3c533d90b133
Verify with `shasum -a 256 -c SHA256SUMS`. STOP if absent or the hash differs. The pictures show the band change only; R2 and R3 below go further than the pictures.

REPO FACTS (stop only if one is wrong, and name it first)
1. src/lib/stageColours.ts `STAGE_COLOURS.partial` is band #e8c0af, bandRequested #f1d9cf, tint #f9f0ec, edge #e2b09c, mark #d1805f, rim #d1805f, rimHi #f1d9cf. `statusBand(status)` returns bandRequested for a requested status and band otherwise.
2. edge, mark and rim are per stage, so Partial requested and Partial sent share them.
3. Some tests and measures state these hex values.

DECISIONS — settled with Nick unless marked
R1. `STAGE_COLOURS.partial.band` becomes #ebb0ae. Nothing else in the table changes. Partial requested keeps its band, tint, edge, mark and rim.
R2 (proposed, not individually ruled). Where something at Partial sent draws the stage's edge beside its band (Birds-eye's hatched stretch ahead of a bar, a hairline round a Partial sent bubble or band), it uses a deeper rose, #d98f93, in place of #e2b09c. Add a small helper beside `statusBand` (for example `statusEdge(status)`) that returns it for Partial sent and the stage's edge for everything else, and use it at those sites only.
R3 (proposed, not individually ruled). The ring round a Partial sent stage mark uses #c9767d in place of #d1805f, through the same kind of helper. A Partial requested mark keeps its ring.
R4. App-wide, phone included: it is the one table. Do not add a phone exception.
R5. No other stage changes. No gradients, stripes or new tints.

DO NOT TOUCH
Every other entry of `STAGE_COLOURS` · status derivation · layouts and components beyond swapping which colour they read · rules, functions/ · CLAUDE.md.

STOP IF
A site that needs R2 or R3 cannot tell Partial sent from Partial requested without a data or logic change. Leave that site on the stage colour and list it.

CHECKS — once, on the emulator, at 1288
a. A Partial sent query card's header strip, a Partial sent grid card's band, a Partial sent Birds-eye bar and the Dashboard's Coming up bar all compute to #ebb0ae.
b. The same four at Partial requested are unchanged (#f1d9cf).
c. On Birds-eye, a Partial sent bar's hatching is drawn from #d98f93; a Partial sent mark's ring is #c9767d.
d. Report the contrast ratio of the bubble's date text and of the ink on #ebb0ae. Do not change anything to raise it; just report it.
Update the tests and measures that state the old values. Then tsc and build once, and only the specs for the folders touched.

REPORT — ten lines, in chat and at reports/partial-sent-rose-v1/REPORT.md
False premises first; the sites changed for R2 and R3 and any left out; the contrast figures; the commit sha; dev URL and the line it was built from; worktree removed.
