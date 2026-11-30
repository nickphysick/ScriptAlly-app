# Query card v169: report

Branch `query-card-v169`, cut from `325520779`, the commit dev's bundle named when work began (`…-rs161-tj122`). Not merged to main; prod untouched.

## False premises

1. **Responses does not open its own drawer.** Responses v16.1 (80bb96e8e, 30 Nov) already removed `RspPanel`; every door there calls `openQueryPanel`. Nothing to replace; E1 proves two of its doors.
2. **"No badge" on a pass** (Part D) contradicts the mock and the screens, where the pass keeps its status badge and loses only the inbound marker. T3 ("every reply … an inbound marker") contradicts both. Built as the screens: badge, no marker.
3. **"App-wide" against "nothing below 768px".** StatusDot and the stage table draw the phone too. The phone's Offer is frozen in `src/lib/phoneOffer.ts` / `.css` (duck egg and the star), read only below 768. D1 is proved everywhere else.
4. **The Offer step not yet reached**: the brief asks for the nib's outline, the mock fades the filled nib. Built as the brief: the outline (the same path's first sub-path).
5. **SHA256SUMS lists itself** (as the hash of an empty file), so that one line can never match. Every other file matched, and both normative hashes did.
6. **Notes order.** The mock lists notes newest first; the app's rule (v158) is oldest first, and the brief does not ask for a change. Left as built.
7. **Footer words.** The mock's "Send your full manuscript", "Record your answer" and "Greg passed" are not the app's ("Send your full", "Answer the offer", "Closed"). The brief asks for no footer copy change; left.
8. **The harness's own data** carries an Offer whose log holds only the query, so that card says "With you" with no date. Correct for what is recorded.
9. **qc168.measure.ts could not reach the card on dev** (it waits for grid cards the List no longer draws). Its opener is re-pointed at the row; L18 looks for the inline send composer that Card journeys v1 replaced and is red for that reason.

## Step 0

1. **The card:** `QcQueryCard149` renders `QcCard152` on a desktop, hosted by `QueryPanelHost`. Tracking: `Bubble` (QcBubble152) over lib/qcThread152. Header and strip: QcCard152 with `Track153`. Agent / Materials / Notes: `AgentTab158`, `MaterialsTab158`, `NotesTab158`. Footer: `Foot`. v167, v168, v168.1 and v168.2 are on the branch.
2. **Doors:** Queries list, `?q=`, Birds-eye's peek, the Dashboard (With you, the feed, Coming up), Search, the agent card (its query box and History), Responses (carousel, In their words, the collection), the Corkboard, Analytics' marks, Letters and Versions all call `openQueryPanel` or `?q=`: one host, one card. The To-do desk draws the shared card itself. **One fork: Pip**, which drew `QcOpenCard`. `QcOpenCard` stays: the phone draws it.
3. **Responses:** see premise 1. No new write.
4. **Copies:** the landing's card is `HeroCard` / `trackCard.*` and shares only the stage table; the preview card is `QcCard154` with `preview`, also used by Record a response and the card journeys.
5. **Marks:** `StatusDot`, the landing's `marketingMarks`, and two hand-drawn icons (the filter panel's line icon, Stage reached's star). Duck egg: see below.
6. **Journeys:** Record a response opens through `RespondStagesHost`; Mark sent, Close, Answer an offer and Reopen through `CardJourneyHost` (cardJourneySave). None changed. The Mark sent and Record a response saves are proved over the card (E1c).

No stop gate was met.

## What landed

| Part | Commit | |
|---|---|---|
| A | 8b0c44533 | Tracking: anchored thread, slip, tints, markers, path, mark behind, wait bar, arrival |
| B | 741bc758b | Header: capsule, 56px seal, who and since, discs, tab counts |
| C | 5a4ad6b87 | Agent, Materials, Notes in soft shades |
| D | 7699b0038 | Offer navy and nib; the Congratulations card; the pass |
| E | 472817c04 | Pip on the one card; the To-do desk's card fills its frame |
| F | d9841a72b | The landing's card; the preview card |
| G | this commit | Locks, captures, report, CLAUDE.md, decisions |

Every colour is a token. New in the table: `STAGE_TRACKING` (postmark, the mark behind, its day count). One value differs from the mock throughout because the table wins: blush and slate blue are the app's.

## Every surface changed for the navy Offer and the nib

- **Navy with cream:** the card's strip; the Queries list's current step; the grid card's band and track; Birds-eye's bars, their words and the peek's status; Responses' cards; Search's chip and peek; the filter panel's stage bar and labels, and the applied row; the Dashboard's With you head, How it's going bar and Coming up; the To-do list's avatars; a section's swatch; folded rows' discs.
- **Pale navy `#e4e8ee`:** every disc on the card's tabs and footer; the agent's offer bubble on the agent card's History; the Dashboard's lead panel and feed; Responses' words; the To-do desk's stage thread and timeline band (the desk's own bar is navy); Record a response's disc and the composer's tile; the agent card's shade.
- **Nib:** `StatusDot` everywhere it draws; the landing's glyph row and track; Stage reached; the filter panel's line icon.
- **Smallest size:** StatusDot never draws under 12px, and the smallest in use is 12. The silhouette in its ring reads there; the slit and hole are under half a pixel and close up. From about 18px they are clear.
- **Help Centre and founding welcome:** neither renders the card. The landing's other feature pictures are images and were not touched.

## Locks

`tests/e2e/qc169.measure.ts` and `qc169Phone.measure.ts`; ledgers (with each mutant's) in `ledger/`. Every lock was red under its own break, then green.

| Lock | Red under its break | Green |
|---|---|---|
| T1 | 4 readings | 9 |
| T2 | 7 | 15 |
| T3 | 22 | 23 |
| H1 | 29 | 70, at 1440 and 1366 |
| C1 | 7 | 18 |
| C2 | 18 | 32 |
| D1 | 3 rendered; the static half red on one planted hex | 10 |
| D2 | 6 | 10 |
| E1 | 15 | all doors, Pip, two journeys |
| P1 | red | 28 sheet states and 6 pages at 390, every element's markup and styles equal to the base build's |
| M1 | 5 | 12 |

Not driven by E1: the feed's "Open query" (no feed entry about a query on the harness account), Letters, Versions, Analytics' marks and the Corkboard. They call the same one function. The final green run began at load 6.2 (the guard covers failures; there were none).

## Captures

`captures/` follows the pack's names beside `design-refs/query-card-v169/screens/`; `offer/` is each surface with an Offer. The harness book differs from the mock's.

- **Revise and resubmit:** striped strip as before, capsule with the arrows; the reply is a slate airmail slip with the agent's words inside.
- **Resubmitted:** the slip stands above your revision; the mark rises at the foot.
- **Signed:** navy strip, "Signed 25 Nov", the offer card above your acceptance.
- **Several nudges:** the query stays the big one, nudges sit below it; no postmark anywhere.
- **Withdrawal:** grey strip; the agent's last ask keeps its slip.
- **Offer, then told others:** the offer card with the agent's words, your message beneath.
- **Undated steps:** no postmark, no wait lines, "With you" with no date.
- **A very long thread:** the fold as before; a very long name is cut to make room for who has it.
- **No materials:** no count on the tab, the ghost rows as v167.
- **Gone quiet:** the strip still fades to white (v157), so it is not flat there.

## For you to rule

1. Does the phone's Offer follow? If so, delete `src/lib/phoneOffer.ts` and `.css` and their readers.
2. A pass: badge (as the screens) or none (as Part D's words)?
3. Notes newest first, as the mock?
4. The gone-quiet strip still fades to white; the brief says the strip is flat.
5. `offer-hawk.png` is 245 KB, as supplied.
6. Initials in the small seals are 12px where the mock has 9.5 (nothing under 12px is the app's rule).
