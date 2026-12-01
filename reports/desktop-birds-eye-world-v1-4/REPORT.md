# Desktop Birds-eye world v1.4 — report (1 Dec 2026)

Ref `design-refs/desktop-birds-eye-world-v11.html` (SHA256 7749ec06…18b7, verified; it arrived in the Downloads pack).
Branch `desktop-birds-eye-world-v1-4`, cut from what dev served (aed14ab91, …-thk1-qc169). Not merged to main.

## Step 0
- v1.3 (c215d843a) and query-list-default-v1 (524d64849) are both on dev's line. The classifier used is that line's `stand172`, and the words are its `nextCell172`. Neither was edited.
- Birds-eye can call both unforked: the page already holds the List's rows (`qcById`).
- The landing hero's column, hover row and card are `.mk-bef-*` in `src/marketing/waitlist.css` on main.

### False premises
1. **The List's words are not the brief's examples.** "Send the partial by 12 Dec" is "Send by 12 Dec · in 3 days" there; "No reply date set" is "Add a reply date · sent 15 Nov"; "Passed 24 Nov" is "Closed · 24 Nov". Birds-eye says what the List says, both lines joined with " · ".
2. **The landing hover's blush is stated, not a token** (#fbf3ee), so the brief's #fbf4f1 is used. Its rust is a token: `--mk-rust` #a2452a (the ref drew #a4523a).
3. **No reply-date journey exists on the desktop** for one query. The app's way is the agent's response time, so that is what "Add a reply date" opens.
4. **v1.3 missed offers with an answer-by date**: they ran past today (95px at arrival). Fixed here, desktop only.
5. **At 1280 the card is 832px**, so the column is the 200px one.

## Measured (merged build, emulator; 178 readings at each size, 0 red)
32 queries: offer 2, materials 5, no date 3, nudge 4, consider closing 8, within window 6, closed 4. Second campaign: 3.

| | 1440 × 900 | 1280 × 800 |
|---|---|---|
| Column | 250px on all 32 rows | 200px on all 32 rows |
| 600px drag | chart moves 600, column 0 | chart moves 600, column 0 |
| Column pixels at 4 scrolls (arrival, close, today under it) | identical | identical |
| Words, arrival: in / before / after | 29 / 1 / 2 | 28 / 2 / 2 |
| Words, fit all | 9 / 17 / 6 | 5 / 17 / 10 |
| Words, close | 29 / 0 / 3 | 28 / 0 / 4 |
| Opening view | 84 days, today at 72% | 84 days, today at 72% |
| 3-query campaign | fit all | fit all |
| Fit all, nearest start to the column | 28.9px | 28.1px |
| "← Today" chip | 10px right of the column | 10px right |
| Sliding words | 30px in (16 + 14) | 30px in |

- **Words:** all 32 bars equal the List's Next cell at seven zoom states. Ten are side by side in `ledger/*.json` (`words-arrival.ten`).
- **Marks** under words: .14 at most; every other mark at full strength.
- **Past today:** 0 pixels; words right of today only after a bar that ends there.
- **Hover** (from a bar and from a name): blush rgb(251,244,241), a 3px rgb(162,69,42) edge, every part −2px, no other row changes; reduced motion 0px.
- **Contrast:** ink on every colour under words 10.81:1 or better (hatch white 18.3); body on white 8.2. Words never sit on an offer's navy.
- **Card**, one query per state (1440):

| State | Sentence | Button → journey opened |
|---|---|---|
| Materials | Partial requested on 27 October. **Send it by 10 November**, 3 wks ago. | Mark partial sent → Mark sent |
| Offer | Offer received on 22 November. **Answer the offer**, and tell the others. | Answer the offer → Offer |
| Waiting | Queried on 2 October. **They reply by 18 November**, 13 days over. | Record a response → Response |
| Nudge due | Queried on 12 September. Their reply was due 4 November, **4 wks over**. | Log a nudge → the card's nudge |
| Gone quiet (no reply means no) | Queried on 22 September. Their reply was due 16 November. **Gone quiet**: close it. | Close it → Close |
| No reply date | Queried on 22 October. **No reply date set**, so we can’t tell you when to nudge. | Add a reply date → the agent's response time |
| Closed | Passed on 26 November, after 135 days. | Open query card |

- **Red before:** `v12pad` turns V14-6 red in six zoom states at both sizes; `lowcol` turns the column's pixel check red.
- **Phone:** no phone file in the diff. Its suite shows 2 red of 96 (BW-29), and the same two on dev without v1.4. BW-6, red before, is green.

## Found by the rendered run and fixed
The marks' base style lost in an edit; the offer past today; the opening zoom set from half-loaded rows; a brand-new campaign with 12-week reply dates opening zoomed; the today line through the 1px between column cells; gridlines through a heading's soft foot over the column.

## Chosen differently
- **72% is of the chart**, right of the column, so 12 weeks is 8.6 before and 3.4 after today.
- **"Less than 12 weeks"** is the first query to today: reply dates of a brand-new campaign can themselves run 12 weeks on.
- **Words on an offer** end before its navy.
- **"Nudge or close"** opens whichever the List's own button leads with; where no reply means no, it says and opens "Close it".
- **Within-window but past its date** (the List's 14 days' grace): "…, N days over".
- **Rows are 50–64px, bars 26–34** (the ref's), since the column's two lines need them. The ref's growth of rows to fill a short list, its "How to read this" note and its empty state were not in the brief and were not built.
- **The tooltip is unchanged.**
- **Phase 1's commit carries the whole stylesheet**, the hover's included.
- **Before hover / card screens** are v1.3's report's (the capture stopped before them).
- **The v1.2 desktop and v1.3 specs are retired** into `deskBirdsV14.measure.ts`.
