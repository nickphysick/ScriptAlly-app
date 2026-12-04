# Materials overview v2 — report (4 Dec 2026)

Ref: `design-refs/materials-overview-v2.html` (SHA256 f92182a0…ca27, committed at 2505cbba1).
Branch: `materials-overview-v2`, pushed, NOT merged.

## 1. False premises

- **"Before deploying, dev still serves `index-lj9pFgO2.js`."** It no longer did. By deploy time dev served `index-tUx1Z86T.js`, built by comps-v51 at 6c6638313 (cut from the same qlh1 tip I branched from). I merged onto comps-v51, not onto qlh1, so its work stays on dev (§2).
- **"Colours come from the package's own colour."** Package colours are deliberately not painted anywhere: Packages v42 Part E paints package icons navy. Harbour (#1d4b63, `PACKAGE_COLOURS[0]`) exists in the app's own packages CSS, and the package bands use it.
- **"Use ArtSlot as is."** ArtSlot's placeholder draws an uppercase mono key ("ART · NAME"). The brief bans small uppercase labels, so it is hidden on this page and the slot shows only its hatched ground.
- **"The ref's navigator markers."** The ref's sample ring is a 14×14 button, under the 24×24 target minimum. Here it is a 26×26 button with the 14px ring drawn inside it.
- **v1's version slots.** v1 put two versions left and right with an empty middle. v2 draws only the filled slots: two versions make a two-column row.

## 2. Lines, branch, commits, bundle

- Branched from: `dev/line-…-qrd1-cv46-mov1-qlh1` @ c68a39a12 (dev then served `index-lj9pFgO2.js`).
- Branch: `materials-overview-v2`:
  - 2505cbba1 — the ref;
  - 71eca2029 — Phase 1, structure;
  - 67d0b70de — Phase 2, the finished look;
  - 5eada4e0d — Phase 3, motion;
  - e1e15d59c — Phase 4, the navigator;
  - 2eeaaa280 — the measurement, plus three faults it found (§5);
  - then this report.
- Deployed line: `dev/line-…-qrd1-cv46-mov1-qlh1-cv51-mov2` @ a4ae0d8bf, which is comps-v51 (bef3f5ffa) plus this branch, merged cleanly. Its gates: tsc 0; build clean; materials, art-slot and comps46 specs 69 passed, 1 skipped.
- Dev hosting now serves **`index-CmPoGjsw.js`** (AppRoot-DHQkbW90.js, AppRoot-QgfEVh3T.css). It was built from a clean detached checkout of the pushed tip. The served-hash guard checked `index-tUx1Z86T.js` before the deploy. The served files contain "Steps on this page" and `.mov-jnav`. Hosting only: no rules, functions, prod or main.

## 3. Baseline against final (this worktree)

| Gate | Baseline (before any edit) | Final (2eeaaa280) |
|---|---|---|
| tsc --noEmit | 0 | 0 |
| vite build | clean | clean |
| Vitest | 1 failed, 14417 passed, 3 skipped | 1 failed, 14426 passed, 3 skipped |

The one red is the same in both: `todoNudgeClosePhase6 › Analytics reads the derived tasks before any stance`. It is not touched here. The 9 new tests are the v2 smokes and the motion stylesheet locks. tsc needs `NODE_OPTIONS=--max-old-space-size=8192` in this worktree; the default heap ran out of memory once, which was a crash, not a type error.

## 4. Recon and colours

From the app's own code:
- navy `--sp-anthracite` #2a3a52;
- cream #f4eee5;
- Harbour #1d4b63 (package bands; `PACKAGE_COLOURS[0]`, lib/packagesV39);
- materials pink #f7e3e3 (pk41.css `.p41-t-m`);
- peach #e7a184 (`--rs-peach`, the query count);
- page ground `--ws-ground-cool` #f5f5f3;
- tooltip ink `--ink-shell` #1b2433 (a `:root` token);
- fonts `--sp-type` and `--sp-serif`;
- the stamp curve, from Query letters v5's postmark (`.26s cubic-bezier(.2,.9,.3,1.3)`, from rotate(-8deg) scale(1.6)).

From the ref, because the app has no token for them (all in `.mov`'s `--mov-*` block):
- stone ground #e9e2d5, its edge #dcd3c3, its band #d9cfbd;
- blush ground #f4d9dd, its edge #e6bfc6;
- white-panel edge #e3dbcf;
- trunk grey #d6cec0;
- the navigator's rings: #b9ad9e edge, #5b4f47 numeral;
- the art hatch tints per ground, and the panel and box shadows.

## 5. Measurements

Two places, named:
- **Emulator** (`npm run e2e:emu`, through the slot, the harness account plus the Busy fixture): `tests/e2e/materialsOverview.measure.ts`, the final run **14 passed**.
- **Deployed dev** (scriptally-dev.web.app, the real dev account already signed in in the browser pane, "Murphy's Day Out"):
  - the same M1–M5 probe at 1512 and at 1280: clean (20 line ends, 5 trunks, 19 targets);
  - played through, nothing left hidden or displaced;
  - the navigator lands step 3 at exactly 60px with smooth scrolling.
  - Motion timing was not taken there: the pane was hidden, which pauses animation frames, so its timings mean nothing.

Emulator readings:
- **MOV-M** (lines within 1px, trunk continuous, no clipping or overlap, targets ≥24×24, navigator covers nothing) at 1512 and 1280: clean in all three states. Day one has 16 line ends; Everyday and Busy have 24.
- **MOV-SELF**, each claim caught by a planted break:
  - M1: a 3px-nudged fan;
  - M2: a trunk 6px short;
  - M3 clipped: an overflowing name;
  - M3 overlap: the outline label moved up 120px;
  - M4: a 12px button;
  - M5: the navigator moved to right 40px (it then covers 26px).
- **MOV-RM**, reduced motion without scrolling, no opacity 0 and no transform: clean in all three states. **MOV-NOIO**, no IntersectionObserver: clean.
- **MOV-T**, motion on, ms from the panel being scrolled in until it is final:
  - Day one: s1 564, s2 1686, sample 1696, s3 102, s4 1690, s5 2301.
  - Everyday: 510, 1688, 1665, 103, 1686, 1380.
  - Busy: 513, 1691, 1640, 155, 1689, 1688.
  - All are under 3s. s3 reads ~100ms because it has already played while the sample panel above it was centred.
  - Played through, the page equals its still state.
  - Focus inside s4 reveals s2, the sample, s3 and s4 at once, numbers shown.
  - With all motion stripped it is still final.
  - A planted 3.5s delay is caught (s2 4004ms).
- **MOV-NAV** at 1280: marks the step in view (`aria-current="step"`); names on hover and on focus; click and Enter both land the step 60px below the stage top; hidden at 1100.
- **MOV-N**: the rail panel, the tabs and ⌘K are unchanged ("Materials overview" first).

The measurement found three faults, fixed in 2eeaaa280:
1. Step 3's fan missed its outer boxes by 6px. The package outline's 9px side padding moves its column centres; the fan is now inset to match.
2. With motion on, a right-hand drawing never came home. Its start rule outranked the played rule, so it stayed 46px out of its panel. Every motion-on view before this fix showed it, including my Phase 3 frames, since replaced.
3. A step number revealed without its animation (keyboard focus, or motion stripped) stayed invisible. Its played state is now opacity 1 in its own right.

Screenshots (this folder):
- Day one, Everyday, Busy at 1512: `day-one-1512.png`, `everyday-1512.png`, `busy-1512.png` (emulator, full page, reduced motion so every panel is in its final state; the navigator appears mid-page because the viewport was grown to the page).
- Everyday at 1280 and 900: `everyday-1280.png`, `everyday-900.png` (900 is stacked: lines and navigator gone, drawings above headings, trunk kept).
- The measurement's own shots: `e2e/` (all three states at 1512 and 1280, plus the rail panel).
- The navigator: `navigator-1280.png` (step 4 after a click; "The sample" named on focus).
- Frame sequences (emulator, motion on, ms since the panel's `is-in`):
  - `frames/s2-*.png` (Its versions): fan, boxes left to right, gather;
  - `frames/s5-*.png` (A query): stamp, count runs up, the card rises.

## 6. The six drawing slots (briefs live in ART_SLOTS, never rendered)

| Slot | Side | Size | Brief |
|---|---|---|---|
| materials-step-manuscript | left | 300×225 | The Scribe at the desk with the finished manuscript, pages squared up and tied with string |
| materials-step-versions | right | 300×225 | The Archivist setting three bound drafts side by side, a ribbon marking the newest |
| materials-step-sample | left | 320×240 | A hawk pulling a few pages from the front of a book |
| materials-step-materials | right | 300×225 | The Scribe laying a letter, a synopsis and a card out on the desk |
| materials-step-packages | left | 300×225 | The Archivist tying a bundle with string and writing its label |
| materials-step-query | right | 300×225 | The Courier lifting off with the envelope in its talons |

## 7. Questions for Nick

1. **Package bands in Harbour, or navy?** Harbour exists in the packages CSS, but v42 Part E made package icons navy. *Recommendation: keep Harbour here*, so packages read apart from the navy "in use" band.
2. **The navigator at 1280:** it sits in the 32px gutter (x 1243–1269, content ends at 1240). It fits, but with only 3px of air when a marker is scaled up. *Recommendation: keep it.* If it feels cramped, drop the marked marker's 1.15 scale rather than move it.
3. **No marker is lit at the very top of the page** (the banner and heading are not steps), which is the ref's behaviour. *Recommendation: keep it.*
4. **The latest-query card on the seed account shows no chips** (that query has no recorded materials). This is the data, not the page. *Recommendation: no change;* the Day one Example shows the chip order.

## 8. Deferrals and owners

- **Merge to main**: Nick (direct-to-main policy). Every dev line since qrd1 is unmerged.
- **Real drawings for the six slots**: illustrator, per the briefs in §6.
- **Prod**: Nick only. The first prod deploy also carries comps-v51's cover check.
- **The `todoNudgeClosePhase6` red**: owned by the To-do nudge work, not this page (red at baseline).

## Process note

While freeing my own stale test-slot claim (my stopped dev:emu, pid 50776), the slot had already passed to another session: pid 59369, `next-cell-pill-v1` in /Users/nickphysick/ScriptAlly-ncp1. `heavy-slot.mjs release` freed it and killed that run's process group. That session needs to re-run whatever it had in the slot. I could not identify it among the listed sessions, so I did not message it.
