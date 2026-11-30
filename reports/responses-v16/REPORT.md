# Responses v16 — the new query card, and the Rejection collection built as the Queries list

Ref: `design-refs/responses-v16/responses-v16.html` (all 13 hashes verified). Branch `responses-v16`, pushed, **not merged to main**.

## 1. False premises

1. **`next169` no longer exists on the line dev serves.** It did on the base (`c50e05071`), and v16 was built and measured with it. While
   it was being measured, *Query list default v1* reached dev: `lib/next169` was deleted for `lib/nextCell172` (one classifier), the list
   row's navy button became a navy outline, and "Wait for a reply" became "They reply by 12 Dec". Keeping `next169` for this card alone
   would have made two pages say different things about one query, so on the merged branch the card reads `nextCell172`. It keeps the
   ref's navy "→" button. **Nick's question 1.**
2. **The pack was in ~/Downloads, not at the repo root.** Unzipped from there.
3. **The ref is not at fault, but dev had moved past the tj11 line** by Step 0: it served `…-tj11-eb21-tj12` (`c50e05071`), so that was the base.
4. **rs15 was not green on the base.** A1G (the header's height at 1280), G1 (the band is 40 under the header since Consistency roll-out v2,
   the lock still says 30) and N1 (the composer's reply types never become clickable). The same three fail after.
5. **qc172 was not green on the base:** L2, L3, L4, L5 (they read a Birds-eye the desktop world replaced).
6. **"200% zoom at 1512" is a 756px viewport, the phone screen.** R7 measures what renders there (as rs15's L1 does).
7. **The ref restyles In their words' seal** (`.spi .mono`); decision 6 says that section is unchanged, so it was not ported.
8. **The example's row had no court and no materials**, so the list's rules gave it "Wait for a reply" and no pill. `exampleRequestRow` now says
   it is the writer's move and carries a letter and a synopsis, as the ref draws it.

Everything else in Step 0.2 was true. `QcCard154`'s importers on the base: `RspReadOn`, `RspEmpty` (both now `QcCard173`), `QcCardJourney`,
`QcLogStages`, `QcRespondStages` (untouched), and tests.

## 2. What survived v15 on the base

Header ✓ (A1; A1G at 1280 red) · grey band ✓ (B1, B2) · facts line ✓ (C1) · carousel ✓ (D1) · In their words ✓ (E1–E3) · collection ✓ (F1–F5)
· Nothing back yet ✓ (H1) · Early days ✓ (H2) · panel ✓ (P1) · share builder ✓ (S1) · overflow ✓ (L1) · spacing: the four 72px gaps ✓, the band 40 not 30 (G1).

## 3. Commits

| Commit | What |
|---|---|
| `7d0f5ae34` | the ref, enrolled |
| `da0f34fc4` | A · `QcSteps170` |
| `07bd840d8` | B · `QcCard173` |
| `19d95bd27` | C · Responses uses it |
| `1b14bb691` | D · the collection |
| `4ee264a44` | fix: the compact current step's mark clear of its badge |
| `2f55a131d` | rs16, rs15 re-points, proofs |
| `b24932c6e` | merge of the dev line (qld1, ltc1); the card reads `nextCell172` |
| `9c2b52f0f` | R3 reads the list's own cells; R8's base on the merged line |
| `fd0887fe4` | merge of To-do journeys v1.2.1 (`25285e86c`, what dev served) |

## 4. Baseline against after

| Gate | Base `c50e05071` | v16 before the merge | Merged `fd0887fe4` |
|---|---|---|---|
| tsc | 0 | 0 | 0 |
| vite build | green | green (e2e builds) | green |
| Vitest | 14104 pass, 4 skipped | 14105 pass, 4 skipped | 14129 pass, 4 skipped |
| rs15 | 20 pass, 3 fail (A1G, G1, N1) | the same 3 | the same 3 |
| rs16 | – | R1–R8 green | R1–R8 green |
| qc172 | 4 fail (L2–L5) | L4, L5 fail identically; L2, L3 (Birds-eye, 5-minute timeouts) not re-run | not re-run |
| Queries list, 1512 | – | DOM byte-identical, **0** pixels of 14.0M differ | DOM byte-identical to that line, **0** of 19.3M |

R8's first reading failed on 6,817 pixels, all antialiasing on agents' names and the toolbar (nothing v16 touches): the base had been shot last in
a browser that had run 23 other tests. Re-captured from a clean base checkout, run exactly as the lock runs, it is 0. The base was re-captured
again on the merged line.

Proofs: `mutation-proofs.txt`. All eight rs16 locks went red under their named break, before and after the merge; rs15's re-pointed ones too.

## 5. Re-pointed locks

- **rs15 D1** — the card is `[data-qc173="card"]`; the line "4 need you · 7 in all"; its mutation selector (`.rsp15-car.qc151` is gone).
- **rs15 F1** — the head "How long"; the four steps in every row (was `Track153`).
- **rs15 H1** — plus: the example is `QcCard173`. **H2, P1** — the card's selector.
- **stageColours.test** — `QcCard173` is the third caller of `bandBackground`; the collection's heading row restates the closed band and edge.
- **qcRow170Dom snapshot** (new in A) — re-written at the merge from that line's own `QcRow170`, before the lift was applied to it.

## 6. Where it differs from the ref

- **The compact current mark is 12px, not 14.** StatusDot's ring fills more of its box than the ref's glyph (which draws 9px): at 14 the badge
  covered part of it.
- **The compact current ring is the closed stage's edge (`#dedbd5`)**, not the ref's `#cfcac2`: decision 7, no new hexes for a status.
- **Marks and icons are the app's** (StatusDot, MaterialIcon): an unreached Offer is the outline seal, and a no-reply draws the one closed mark.
- **The example box also centres its content**, or under about 1170px the card ran 3px over the box's right edge (R5 caught it).
- **The card's hover replay is the list's** (v172.1: pops, drawing lines, one ring), as the prompt says; the ref's is a simpler pop.

## 7. Screens

`shots/` (1280 and 1512) beside `design-refs/responses-v16/screens/`: carousel ↔ 02, collection ↔ 03, nothing-back-yet ↔ 05, early-days ↔ 06.

## 8. For Nick

1. **The card's button.** The list's Next cell is now an outline with the reason inside it; the card keeps v16's navy button with the reason under it.
   Keep them different, or bring the card into line? The words already match.
2. `QcMatTile`'s pill icons are now their own part (`PillIcons`), so the example can draw them with nothing to press. No change to its DOM.
3. The three rs15 reds on the base (A1G at 1280, G1's 30, N1's picker) are for whoever owns those changes.

## 9. Deployed

https://scriptally-dev.web.app serves `index-DDA5GUop.js`, `release:"3b32ba140"`, branch `…-tj12-qld1-ltc1-tj121-rs16` (it contains `25285e86c`, what dev
served before). Hosting only; no rules, no functions. The next dev deploy builds on it.
