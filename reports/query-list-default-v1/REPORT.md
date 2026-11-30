# Query list default v1 (amendment v1.1)

Branch `query-list-default-v1`, cut from `…-tjv1-ebv2-tj11-eb21-tj12` (c50e05071). Ref sha256 1dcff829…2adb6, matched.

| | Baseline | Final |
|---|---|---|
| tsc | 0 errors | 0 errors |
| build | clean | clean |
| Vitest | all passed, exit 0 | 14,118 passed, 0 failed (baseline 14,104) |

## Campaigns (identical at 1440×900 and 1280×800; panel counts = List counts in every group)
Ledgers: `ledger/after-1440.json`, `after-1280.json`. Shots: `before-*`, `after-*`.

| Campaign | Groups, in order | Calm line | Folded |
|---|---|---|---|
| one | No action needed 1 | Nothing needs you right now. The first reply due is Harriet's, by 25 Jan. | none |
| week | No action needed 3 | … Callum's, by 8 Jan. | none |
| fort | Materials requested 1 · No action needed 5 · Closed 1 | none | Closed |
| full (32) | Offer 2 · Materials 5 · Reply date needed 3 · Nudge 4 · Consider closing 8 · No action needed 6 · Closed 4 | none | Consider closing, Closed |

First three rows per group (full):
- Offer: Callum Reid, received 21 Nov · Harriet Vance, received 27 Nov
- Materials: Eleanor Voss, 9 Nov · Rosalind Ashby, 24 Nov · Daniel Orourke, 1 Dec
- Reply date needed: Theo Abara, sent 21 Oct · Priya Kapoor, 15 Nov · Sam Okonjo, 18 Nov
- Nudge: Jonathan Marsh, 4 wks over · Noah Bright, 3 · Ana Kovic, 2
- Consider closing: Lucy Penrose, 14 wks over · Mira Stone, 11 · Edda Grey, 9
- No action needed: Oskar Nyman, 17 Nov · Bea Achterberg, 29 Nov · Clara Whitlock, 18 Dec
- Closed: Wren Salter, 25 Nov · Ida Crane, 31 Oct · Ravi Menon, 1 Oct

fort: Materials: Samuel Osei, 13 Dec. No action needed: Callum Reid 1 Jan · Eleanor Voss 6 Jan · Daniel Orourke 9 Jan. Closed: Imogen Hartley 27 Nov. week: Callum Reid 8 Jan · Harriet Vance 19 Jan · Rosalind Ashby 22 Feb. one: Harriet Vance 25 Jan.

Red before (same fixture, base build): Group Action, Sort Next due ↑, one "Action needed" group, "Nothing needs you today." panel.

Memory: a v1 record (None, Where it stands) opens once on What's next, Next ↑; a later choice (None, Agent) survives a reload; a fold opened by keyboard survives a reload, and focus goes to its other button.
Contrast on white: Next text 18.27, its line 7.91, the outline 11.50.

## Next text, before → after, 88 harness queries
NEXT-BEFORE-AFTER.md: 76 change in words, 3 change pile (Nudge due → Consider closing: "no reply means no" agents 14+ days over; the old row already said Consider closing).

## Chosen, with the reason
- "Panel's classifier unchanged" and "logged nudges and the quiet setting move into it" pull apart: boundaries are unchanged at the default 4 weeks; the panel used a fixed 28 days, it now reads the setting. "No reply means no" and reply entries came with it, so the row and the card's footer agree.
- Consider closing says "close it", not "nudge or close", where no reply means no (no nudge is offered there).
- Days 1–13 past a reply date: No action needed, "They reply by 17 Nov / 13 days over". The calm line can name such a passed date.
- Send-by with no date: "Send your partial / asked N ago". Gone quiet with no date: "no reply in N wks · nudge or close".
- Dates ahead show no year within about 11 months.
- The panel keeps its own order (Nudge due before Reply date needed); its layout was not to change.
- The calm line shows only on the whole list under What's next, never over a filter or a search.
- The old quiet panel appeared nowhere else.

## Left
- Birds-eye counts Needs action from one day over; the List from 14 (out of scope).
- Other pages (To-do, agent card, search, phone) still read a due reminder as a nudge (v161). The journey's landing preview (CardJourneyHost) does too.
- The footer words durations in days ("27 days ago") where the row says weeks.
- Older specs that read the retired row button or group keys (beyond qc172, dashNoReplyRule, dashExpectedBack) were only moved to the new storage key.

## qc172.measure.ts
16 of 21 locks pass in the run, plus L17 whose expectations were this round's old wording (moved; not re-run). L2–L5 fail on the retired Birds-eye timeline (`data-qc150='birds'`, not mounted on the desktop since Desktop Birds-eye world v1), as they read a surface this round does not touch; L4's and L5's List-side checks pass.
