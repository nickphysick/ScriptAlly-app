# Next cell pill v1 — the Next cell's action is the 28 Nov pill again

Nick, 4 Dec 2026, on the box that replaced it: "i didn't ask for those giant multi-lined cta buttons on the rows either."
Branch `next-cell-pill-v1`, cut from the dev line `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1` at `c68a39a12`. Dev only; not merged.

## Step 0

- **0.1 Served line.** `https://scriptally-dev.web.app/` served `index-lj9pFgO2.js` at the start, the bundle built from `…-qlh1` at `c68a39a12` (my own deploy earlier on 4 Dec, matched by rebuilding it then). The branch was cut from that tip in `../ScriptAlly-ncp1`.
- **0.2 Refs.** `next-cell-pill-v1-pack.zip` from ~/Downloads, unzipped into `design-refs/next-cell-pill-v1/`: `shasum -a 256 -c SHA256SUMS` passes on all four screens. Baseline gates on the base: tsc clean, `vite build` clean, Vitest 14,417 passed, 1 failed (`todoNudgeClosePhase6`, "Analytics reads the derived tasks…", known), 3 skipped.
- **0.3 Markup confirmed.** `QcNext172` drew `button.qld-nx` (`<b>` value, `<em>` reason inside) when `a.mode && a.you && !preview`, otherwise a `span` (`.qld-nx` if the writer's, bare if not); it is drawn by `QcRow170` (`.qr170-n`) and `QcCard173` (`.qc173-ft`). `queryListDefault.css` held the `.qld-nx` rules; `lib/nextCell172.ts` words the cell; `rowAct` (`lib/qc1512`) still returns a `tone` (`navy`, `nudge` or `plain`).
- **0.5 Readers of `.qld-nx`:** `__snapshots__/qcRow170Dom.test.tsx.snap`, `qcv173.css` (the preview's cursor), `queryListDefault.measure.ts` (the outline flag and its contrast), `qc172.measure.ts` (L-row words), `rs16.measure.ts` (R12's mutation, R12's row selector, R5's example), `dashExpectedBack.measure.ts` (EB-8), `dashNoReplyRule.measure.ts` (R-3). No other reader in `src/`, `tests/` or `functions/`.

### False premises and things found at Step 0

1. **The `nodate` pile ("Add a reply date") has no journey.** `nextCell172` gives it no `mode`, so on the base its box was a `span`, not a button; pressing it opened the query's panel through the row. The brief says "the five piles" are actions. Kept as it is (the journey a pill opens is out of scope): `nodate` draws the light pill as a **span**, like `preview`, and pressing it still opens the query's panel. Measured equal to the base.
2. **"Consider closing" is not only the List's word.** Birds-eye's bar words and the head of its tooltip's next line are this cell's value by design (`lib/birdsCard` `birdsWords` / `birdsFull`, locked equal by `birdsCard.test`). So Birds-eye's bar for a query in the `close` pile now says "Consider closing" too. Birds-eye's own card sentence ("… Gone quiet: nudge or close it.") is its own string and is unchanged. If Birds-eye's bar should keep "Gone quiet", that is a one-line split in `birdsCard.ts`, for a later round.
3. **The card footer in this fixture is the Responses page's.** The journey a pill opens draws its own card (`renderCard`), not `QcCard173`, so "an open card" is read on the Responses page's read-on carousel (`QcCard173`, pressable), at both sizes.
4. **The dev line did not have my campaigns-test fix** (`cfe30fd19`, on `query-list-headings-v1` only). Cherry-picked here as `2b0b24eb7` so the old `campaigns at …` test passes on this branch.
5. **CLAUDE.md says "direct-to-main only"; its deploy rules and this brief use branches.** Followed the brief, as on every dev-line round.

## 0.4 The 28 Nov code (the source of truth)

```tsx
// git show 34d00b24d~1:src/components/queries/centre/QcRow170.tsx, lines 50–57 and 89–94
  const a = next169(r, nowMs);
  const act = rowAct(r, nowMs);
  const mats = materialGroups(r.query, r.status, packageName, r.stageStartMs, nowMs);
  const [, setPop] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const stage = stageOf(r.status);
  const closed = stage === "closed";
  const tone = !act ? "none" : act.tone;
      <span className="qr170-n">
        {act && tone !== "plain" ? (
          <button type="button" className={`qr170-act t-${tone}`} onClick={(e) => { e.stopPropagation(); onAct(r.id, a.value === "Consider closing" ? "close" : act.mode); }}>{a.value}<span aria-hidden="true">→</span></button>
        ) : <b className="qr170-wait">{a.value}</b>}
        {a.line ? <em>{a.line}</em> : null}
      </span>
```

```css
/* git show 34d00b24d~1:src/components/queries/centre/qcv169.css — every rule on .qr170-n, .qr170-act, .qr170-act span, .t-navy, .t-nudge, .qr170-n em */
  .qr170-n { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0; }
  .qc151 .qr170-act { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 14px; border-radius: 16px; cursor: pointer; white-space: nowrap; font: 400 14px/1 var(--sp-type) !important; transition: background 0.12s, box-shadow 0.12s; }
  .qc151 .qr170-act span { font: 600 15px/1 var(--sp-serif) !important; }
  .qc151 .qr170-act.t-navy { background: #2a3a52; color: #fbf7f0; }
  .qc151 .qr170-act.t-navy:hover { background: #334763; }
  .qc151 .qr170-act.t-nudge { background: #fff; color: #2a3a52; box-shadow: inset 0 0 0 1.5px #c3cbd6; }
  .qc151 .qr170-act.t-nudge:hover { box-shadow: inset 0 0 0 1.5px #2a3a52; }
  .qc151 .qr170-act:focus-visible { outline: 2px solid #2a3a52; outline-offset: 2px; }
  .qc151 .qr170-wait { padding-left: 2px; font: 400 14px/1.2 var(--sp-type) !important; color: #5b4f47; }
  .qc151 .qr170-n em { padding-left: 2px; font: italic 400 12.5px/1.2 var(--sp-serif) !important; color: rgba(28, 19, 15, 0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
@media (min-width: 768px) and (max-width: 1399.98px) {   /* line 98 */
  .qc151 .qr170-act { padding: 0 11px; font-size: 13px !important; }
}
@media (min-width: 1400px) and (max-width: 1519.98px) {  /* line 173 */
  .qc151 .qr170-act { padding: 0 12px; font-size: 13.5px !important; }
}
@media (min-width: 768px) {   /* line 180, v173 */
  .qr170-n { align-items: center; text-align: center; }
  .qc151 .qr170-n em { padding-left: 0; }
}
@media (min-width: 768px) {   /* line 265 */
  .qr170-act > span { display: inline-block; transition: transform 0.25s; }
  .qr170:hover .qr170-act > span { transform: translateX(4px); }
}
@media (min-width: 768px) and (prefers-reduced-motion: reduce) {   /* line 280 */
  .qr170-act > span { transition: none; }
}
```

Restored value for value, with two differences from the brief's figures, both the old code's: the light pill's hover edge is `#2a3a52` only on a `button` (a span pill has no hover), and under reduced motion the arrow still moves 4px on hover but with **no transition** (`transition: none`), exactly as 28 Nov did; it does not stay still.

## What changed (commits on `next-cell-pill-v1`)

| Commit | What |
|---|---|
| `2b0b24eb7` | Cherry-pick of `cfe30fd19` (the old `campaigns at …` test runs over its own four campaigns). Test-only. |
| `69d7152d0` | **Phase 1.** `QcNext172` draws the pill: `button.qr170-act.t-navy|t-nudge` holding the action and `<span aria-hidden="true">→</span>`, the reason an `<em>` after it, both in `span.qld-pc`. With nothing to press (`preview`, or `nodate`) the same pill is a `span`. Tone from `rowAct(r, nowMs).tone`, passed by `QcRow170` and `QcCard173`. The `.qld-nx` box rules removed; the 28 Nov rules on the one selector both places share. qcRow170Dom's snapshot updated on purpose (12 action cells; every other line identical). Its message says "five" `.qld-nx` rules; there were four (corrected in Phase 2's message). |
| `8dc488520` | **Phase 2.** `close` pile: "Gone quiet" → "Consider closing" in `lib/nextCell172.ts` (the code and its header table). Readers moved: nextCell172.test, closeNrmn.test, the snapshot (4 cells), dashExpectedBack EB-8, dashNoReplyRule R-3 (these two also read the old box). |
| `5c2fa1689` | Phase 1 fix: `span.qld-pc` sets `text-align: center`, so the card's cell computes the same as the row's (rs16 R12 found the card at `left`, the row at `center`; nothing visible). |
| `43b028889` | Phase 1 fix: the reason never wraps. `text-wrap: wrap` (meant to undo the cell's `balance`) also reset the wrap mode, so the reason computed `white-space: normal`. Now `text-wrap: nowrap; white-space: nowrap`. Found in the ledger; now locked. |
| Phase 3 | This report, the measure, the readers of the box in `qc172` / `rs16` / `queryListDefault`, the refs, docs/decisions. |

## Tone given to each pile (measured, both sizes)

| Pile | Big line (example) | `rowAct` tone | Pill | Element |
|---|---|---|---|---|
| offer | Answer the offer | navy | navy | button |
| req | Send by 13 Nov / Send your partial | navy | navy | button |
| nodate | Add a reply date | nudge | light | **span** (no journey; see Step 0 item 1) |
| nudge | Nudge | nudge | light | button |
| close | Consider closing | nudge | light | button |

No pile that is an action today gets `plain` or no tone from `rowAct` in the four campaigns, so the "light where plain or none" fallback is drawn but not exercised here.

## Rows whose big line changed

Read off the rendered List, base build against this one, all four campaigns, both sizes: **8 rows, all in the `close` pile, all in `full`**; no other row's words changed. Reason lines: all 63 unchanged.

| Row | Pile | Base | Now | Reason (unchanged) |
|---|---|---|---|---|
| qld-full-18 | close | Gone quiet | Consider closing | 14 wks over · nudge or close |
| qld-full-17 | close | Gone quiet | Consider closing | 11 wks over · nudge or close |
| qld-full-16 | close | Gone quiet | Consider closing | 9 wks over · nudge or close |
| qld-full-15 | close | Gone quiet | Consider closing | 6 wks over · nudge or close |
| qld-full-14 | close | Gone quiet | Consider closing | 4 wks over · nudge or close |
| qld-full-21 | close | Gone quiet | Consider closing | 2 wks over · close it |
| qld-full-20 | close | Gone quiet | Consider closing | 12 days over · nudge or close |
| qld-full-19 | close | Gone quiet | Consider closing | no reply in 14 wks · nudge or close |

## Other surfaces that say "Gone quiet" for their own reasons (not in scope, unchanged)

The quiet setting and its help text (`settings/ClockTimeline`, `content/help/articles`); the To-do list (tray, desk, calendar, workspace, `todoWs`, `todoTray`, `todoCategory`…); the dashboard (`Dash58`, `Dash2Next`, `dashTodo`, `dashTaskCard`, `dashList`); the phone (`ResponsesPhone`, `YouV3`, `phoneV3/V5`, `queriesPhone`, `todoPhone`); older Query Centre cards and headers (`QcCard152`, `QcCard154`, `QcHeader149`, `QcWhere141`, `QcBand140`, `QcStatCards150`, `QcQueryCard149`, `qc150/151/153/154/1512/1522`, `queryState`, `qcSummary`); Birds-eye's own card sentence and scrub labels (`birdsCard`, `birdsWorld`, `deskBirds`); search, journey bars, ticket facts, the marketing track card, `types.ts`. Birds-eye's **bar** is the exception: it is this cell's value (Step 0 item 2).

## Measurement

`npm run e2e:emu` (emulator guard, test slot), `tests/e2e/queryListDefault.measure.ts` → `pill at 1440` and `pill at 1280`, four campaigns (one, week, fort, full; every fold opened). `NCP_BASELINE=1` recorded the base build (`c68a39a12`) first: `ledger/before-*.json`, `shots/before-*`. Without it every lock runs against that record: `ledger/after-*.json`, `shots/after-*`.

Read off the rendered page, at 1440 × 900 and 1280 × 800, on the row and on the card footer:

- **23 action pills per size, each one line, 32px, `white-space: nowrap`, no overflow (`scrollWidth − clientWidth` = 0), inside its column.** The longest, "Consider closing" and "Add a reply date", fit at both sizes.
- **Computed:** 1440 (the 1400–1519.98px band) `400 13.5px "Special Elite"`, padding `0 12px`; 1280 `400 13px`, padding `0 11px`; radius 16px; gap 8px; arrow `→`, `aria-hidden="true"`, `600 15px "Source Serif 4"`. Navy `rgb(42, 58, 82)` / `rgb(251, 247, 240)`, no shadow; light white / `rgb(42, 58, 82)`, `rgb(195, 203, 214) 0 0 0 1.5px inset`.
- **The reason:** outside the button, 4px under it, one line, italic 12.5px, `rgb(91, 79, 71)`; no reason in the fixture is long enough to need its ellipsis.
- **Row height:** no row taller than the same row on the base (0 rows changed height, at both sizes).
- **The card footer:** the Responses page's 8 read-on cards (7 navy, 1 light): every pill 32px, no clipping, reason outside; every footer 86px before and after (its `min-height`; the box and the pill both fit inside it). rs16 R12: the card's pill computes the same as the list row's for the same query, at rest, hovered and focused, at 1512 and 1280.
- **Journeys:** one row per pile in `full`; the press opens what the base's box opened, at both sizes: offer → the offer journey, req → the send journey, close → the close journey, nudge → neither a journey nor the panel (the same on the base), nodate → the query's panel (a span; the same on the base). Clicking the reason opens no journey (it falls through to the row, which opens the panel).
- **Keyboard:** from the row, Tab reaches the pill (2 stops: the materials tile comes first), and it shows `2px solid rgb(42, 58, 82)`, offset 2px.
- **Motion:** the arrow's transform is 4px across on row hover; under `prefers-reduced-motion: reduce` its transition is `0s`.
- **Contrast:** navy pill text on navy 10.77; light pill text on white 11.5; the reason on white 7.91.

### Existing locks

| File | Result |
|---|---|
| `queryListDefault.measure.ts` | 7/7 (campaigns ×2, memory/keyboard/contrast, headings ×2, pill ×2). The outline flag now reads "a pill" where it read the box's outline; the contrast reads each pill's text on its ground. |
| `rs16.measure.ts` | R1 11/11, R2 15/15, R3B, R4 3/3, R5 27/27, R6 18/18, R7 25/25, R9 8/8, R10 16/16, R11 6/6, SHOTS green; R12 26/26 (run on its own after the centring fix); R3 27/27 run on its own (see below); **R8 red on the base too**. R12's mutation, its row selector and its style reader (no `<b>` now; the reason is the button's sibling), R3's row reader and R5's example text moved to the pill. |
| `qc172.measure.ts` | L12 (the row-words lock) moved to the pill: 3/3; L1, L6–L11, L13–L21 green; **L2, L3, L4, L5 red on the base too**. |

Red on the base build as well, run there in a disposable worktree at `c68a39a12` (so not this change): qc172 **L2** (Birds-eye bar hover times out), **L3** (the overdue chip's click times out), **L4** (Birds-eye reads no groups), **L5** (Birds-eye's "not dated" count 0 against the panel's 4); rs16 **R8** (each row's DOM against its 30 Nov capture: the first difference is a step's colour, `--c`, not the Next cell).

R3 failed once in the combined run before any check: its seed script got `auth/invalid-email`, because `queryListDefault.measure.ts`'s `afterAll` puts back an `SA_E2E_EMAIL` that was never set (`process.env.X = undefined` stores the string "undefined") and the next file in the worker inherits it. Run on its own, R3 is 27/27. Not fixed here (a harness fault older than this round).

## Shots

`shots/` — `before-*` is the base build (`c68a39a12`), `after-*` this branch, at 1440 and 1280:
- `*-list-{one,week,fort,full}-{1440,1280}.png`: the whole List card, every fold open (the window made tall for the shot, then put back);
- `*-responses-card-{1440,1280}.png`: the Responses page's first read-on card (`QcCard173`, the card footer).

## Gates

- **Baseline** (base `c68a39a12`): tsc clean; `vite build` clean; Vitest 14,417 passed, 1 failed (`todoNudgeClosePhase6`), 3 skipped (1,038 files).
- **Per commit:** tsc clean, build clean, the touched specs green (each commit message lists them).
- **Final** (tip `43b028889` plus this commit's test-only changes): tsc clean; `vite build` clean; Vitest 14,417 passed, 1 failed (`todoNudgeClosePhase6`, as on the base), 3 skipped (1,038 files). The measures: above.

## Chosen here, not in the brief

1. **`nodate` is a span pill**, light, with the arrow: it has no journey, so it is drawn like `preview` and the row's own click opens the panel, as on the base (Step 0 item 1).
2. **Hover only on a `button`**: the navy ground and the light pill's dark edge change on hover of a button, not of a span pill.
3. **The arrow slides on the card too** when the card is pressable (`.qc173:not([data-preview]):hover`), so the card's pill behaves as the row's; a preview card's arrow stays put.
4. **The reason under reduced motion**: as 28 Nov, the arrow's transition is removed; the 4px offset on hover is kept (the old code did not remove it).
5. **The measure lives in `queryListDefault.measure.ts`** (it already seeds the four campaigns): `pill at 1440` / `pill at 1280`, `NCP_BASELINE=1` for the base.
6. **The campaigns-test fix was cherry-picked** (`2b0b24eb7`) so this file's existing locks pass on this line.

## Left

- qc172 L2–L5 and rs16 R8 are red on the base and here (above); not touched.
- `queryListDefault.measure.ts`'s `afterAll` leaks `SA_E2E_EMAIL="undefined"` into the next file in a combined run (above).
- Birds-eye's bar now says "Consider closing" for the `close` pile with this cell; if it should keep "Gone quiet", that is a split in `lib/birdsCard.ts` (Step 0 item 2).
- No query in the four campaigns gets `plain` or no tone from `rowAct` while being an action, so the light fallback for those is drawn but unmeasured.
- No reason in the fixture is long enough to show the ellipsis; the rule is locked by its computed `white-space: nowrap`, not by a seen ellipsis.

## Deploy (dev hosting only)

- **What dev served before:** `index-CmPoGjsw.js`. Dev had moved since Step 0 (another session's deploy at 17:57): the line `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2` at `a4ae0d8bf` (comps v51 and Materials overview v2 over my `…-qlh1`). Confirmed by rebuilding that tip in a clean scratch checkout: `index-CmPoGjsw.js`.
- **The new line:** `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1` = that tip + `next-cell-pill-v1` (`668bbc204`), merge `c0701d69c`, no conflicts. On it: tsc clean; nextCell172, closeNrmn, birdsCard, nudgeCloseOneRule, qcRow170Dom, qcv1723, stageColours 98/98. Pushed; built from the clean pushed tip (`npm run build:dev`).
- **Deployed:** `firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`, guarded on dev still serving `index-CmPoGjsw.js`. **Dev now serves `index-7b4EQl7d.js`**, the hash of that build. Its Query Centre chunk (`AppRoot-fzVZC8Cp.js`) carries `qld-pc` and "Consider closing" and no `.qld-nx`; its CSS carries the pill's rules. Hosting only: no rules, no functions, nothing to prod.
- The branch's `cfe30fd19` (on `query-list-headings-v1`) is not on the served line; its cherry-pick `2b0b24eb7` is.
