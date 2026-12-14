# Contact list tidy v1 — report (14 Dec 2026)

**False premises.**
1. The filter panel's sections are not the ones the brief lists. There is no "Response policy" pill section and no "Profile" pill section. The built panel (`ContactViews`, contact-list-rows v1.3) has: the quick pairs, Minimum fit, Genres sought, Reply time, Location (a dropdown), and then two bottom pairs, "Always reply / Not always" and "Full profile / Has gaps". I kept the built sections and their order. The bubbles went on "Always reply" (solid) and "Not always" (dashed). ⚠️ "Not always" counts `noResponseMeansNo !== false`, so it includes agents with no policy recorded. The dashed bubble there means slightly more than "No response means no" does in the rows. **Nick to rule.**
2. The panel does not use `filterPanel.css`'s section classes. It has its own `.clr-*` sheet, `contactPanel.css`, scoped `.cl27 .fp.fp`. The tidy-up went there. `.fp-sw` and `.fp-tog` do exist in the shell sheet, and the switch rows reuse them.
3. The brief asks for a computed bottom border of 1.5px. Chromium computes and paints a 1.5px border as **1px**. I measured this at device pixel ratio 1 and at 2. The ref behaves the same way. The rule is written as 1.5px. T1 checks the written value plus the computed colour and style.
4. The "repo facts" were checked on `contact-list-rows-v1-3`. That branch is in the dev line except for two report-only commits, so this premise is fine.
5. The Reply time readout keeps the app's own words, e.g. "2–8 wks", not the ref's "Up to 8 weeks". The "Not known" switch still starts on once a range is set, as built.

**What changed.**
- `ContactRowParts.tsx`: `GenreLine` replaces `GenreLines`. It fits tags to one line by measuring the cell (a ResizeObserver on the line and on every tag, and again when fonts load). "+n" is a button with a tip and `aria-label`. New `PolicyMark` and `PolicyBubble`.
- `ContactSheet26.tsx`: `per` and its card-width observer are gone. The policy mark sits after the weeks.
- `contactListRows.css`: the quiet heading rule. The card has no rim and no frame line, radius 16. One-line typewriter tags. The tip. The policy mark. The policy line shows on no-hover devices only. The two-line genre rules are deleted.
- `ContactViews.tsx` and `contactPanel.css`: the tidied panel. The retired `.clr-pair`, `.clr-inc` and `.clr-rtv` rules are deleted.
- New: `tests/e2e/contactListTidy.measure.ts` (T1–T5) and its T5 baseline. `docs/decisions/contact-list.md`. The design ref (SHA256 4445a18d…be4, checked).

**Panel component:** `ContactViews` (`src/components/agents/contact/ContactViews.tsx`), which sits on the shared `shell/FilterPanel`.

**Locks retired or re-pointed.**
- Unit, `contactListRows.test.tsx`: the heading's slate tokens became the quiet rule. `data-per` became the one fitted line. `GenreLines`' "lines of per" test became `GenreLine` plus `PolicyMark`. The policy line test now expects the mark plus the hover rule.
- Unit, `contactQcLayout.test.tsx`: "count before word" became "word then count", plus the bubbles. The disabled "Not rated" and "Not known" pills became switch rows that are only drawn when they apply. Added: no tick on the book's genre, and "{n} chosen".
- e2e, `contactListRows.measure.ts`: M9 is now 16px at every tier. M11 is now one line, 24px Special Elite tags. `cmpCounts` skips a switch that isn't drawn. M17's third state presses the switch only when it is drawn. M31 and M33 say "absent", not "disabled". M31's readout is "4 stars and up".

**Measured (emulator, 19-agent fixture).**
- Tidy spec: T1 22/22, T2 228/228 (folded rows exist at both widths before the fold is asserted), T3 78/78, T4 14/14, T5 pixel-identical. T5 compares the Queries page's filter panel against a baseline built from the base commit c79038c68.
- `contactListRows.measure.ts` in full: everything green except three.
  - M20: its `.qc151.qc153` selector no longer finds the Queries panel. It was stale on the base already; T5 replaces it.
  - M5 and M23: Ferris's action reads "Record a response", where the lock wants "Nudge". This change touches no action code.
- Two faults were found and fixed while measuring:
  1. The fit oscillated, because a lone tag shrunk to its "…" was read as narrow. It is now measured at its natural width.
  2. The bottom pairs did not fit half the panel ("Not alwa…", "Full profi…"), so they are now wrapping pills. At 30px high they keep M36 green: the panel fits within 608px at 1440×900.
- Gates: tsc clean, build clean, Vitest on agents and shell 723/723 (baseline 722).

**Screenshots:** `page-1288.png`, `page-1680.png`, `tip-more-*.png`, `panel-rest-*.png`, `panel-3stars-*.png`, and `queries-panel-1440-before.png` / `-after.png`.

**Not done:** enrolling the ref in `design-refs/.refhashes.json` (optional). The M5/M23 nudge wording, which is outside this brief.
