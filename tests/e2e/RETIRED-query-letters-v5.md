# Retired by Query letters v5 (2 Dec 2026)

Query letters v5 (branch `query-letters-v5`) replaced the v2 letter desk, where writers wrote and edited letter text,
with letters you track, not write. These tests and fixtures locked the desk and are retired with it. Their v5
replacements are named beside each.

## End-to-end measures
- `tests/e2e/queryLettersV2.measure.ts`: the v2 desk (list, writing, guard bar, beforeunload, "Show what changed", the
  loading harness QL2-F3). Replaced by `tests/e2e/queryLettersV5.measure.ts`.
- `tests/e2e/queryLettersV21.measure.ts`: v2.1's sent-letter text lock and "add the text once". There is no text to lock
  in v5.
- `tests/e2e/queryLettersV24.measure.ts`: v2.4's header, step and "No text saved". The header lock (top equal to the
  Query Centre's) moved to QL5-1.

## Fixtures (used only by the three above)
- `tests/e2e/seedQueryLetters.mjs`
- `tests/e2e/seedQueryLettersV21.mjs`
- `tests/e2e/seedQueryLettersV24.mjs`

v5's measure reads the committed harness snapshot (seed-ms-1, db60-pre) and seeds nothing.

## Unit and source tests
- `src/components/letters/ql24.test.ts`: the Top tip's removal. Its component, key and rules are long gone, and the
  stylesheet it read (`queryLetters.css`) is now only Submission packages'.
- `src/components/letters/qlRender.harness.test.tsx`: wrote the loading markup for QL2-F3. v5's loading state is locked
  by the page smoke (`queryLettersPageSmoke.test.tsx`, "loading").
- `src/lib/letterDiff.test.ts`, which went with `src/lib/letterDiff.ts` ("Show what changed").
- In `src/lib/queryLetters.test.ts`: `packageLetterDiffers`, `howSure` and `changedLine` went with the desk that
  showed them.
- `src/components/letters/queryLettersPageSmoke.test.tsx` was rewritten for v5, not retired.
