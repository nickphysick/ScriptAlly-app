# Desktop Birds-eye v1.4.1

Branch `desktop-birds-eye-world-v1-4-1`, cut from 191eb5678 (v1.4 on it). Dev: `index-BjIBRAUH.js`, release b2549bd87, pushed as
`dev/line-tsv3-dbw14-dbw141` (the running chain of names passed GitHub's 255-byte limit). Not merged.

## Not done
The writer's own 30-query campaign was not read: the harness signs in to live dev, but as its own account (88 queries). So which of
those 30 differed is not named, and its opening span was not measured. Everything below marked live is the harness account.

## Step 0
- **The opening.** Not a saved zoom (nothing is stored) and not the long-campaign path. The page stays mounted, so a zoom lived on
  after the page was left: See it all (or 0, or the replay) and then another page and back gave fit all. Reproduced on live dev v1.4:
  84 days on a first visit; 1,092 days after fit all, page left and back; and after a close zoom it came back 137 weeks past today.
- **29 and 30.** The header counts every query (`queriesSent`); Birds-eye counted those with a dated history. The one is a query with no date.
- **12 and 15.** Birds-eye's groups were the phone's: day one past the date, undated queries in a group of their own or nowhere, a
  logged nudge ignored. The panel's are `stand172`: 14 days' grace, reply date needed and undated gone quiet in Needs action.

## Measured (before → after)
| | 1440 | 1280 |
|---|---|---|
| live, words in / before / after the bar: opening | 69/0/19 → 69/0/19 | 69/0/19 → 69/0/19 |
| live, fit all | 2/86/0 → 20/68/0 | 1/87/0 → 13/75/0 |
| live, close | 68/0/20 → 68/0/20 | 68/0/20 → 68/0/20 |
| seeded, opening (32 → 33 queries) | 29/1/2 → 30/1/2 | 28/2/2 → 30/1/2 |
| seeded, fit all | 9/17/6 → 22/11/0 | 5/17/10 → 19/14/0 |
| seeded, close | 29/0/3 → 29/1/3 | 28/0/4 → 29/1/3 |

Piles, panel and Birds-eye (live / seeded, both sizes): Needs action 66 = 66 / 23 = 23 (before: 61); offer 2 = 2 / 2 = 2; materials 14 = 14 / 5 = 5;
reply date needed 4 = 4 / 4 = 4; nudge due 2 = 2 / 4 = 4; consider closing 44 = 44 / 8 = 8; no action needed 4 = 4 / 6 = 6; closed 18 = 18 / 4 = 4.
Header and band: 88 = 88 / 33 = 33 (one with no dates).

Opening: 84 days, 8.6 weeks before and 3.4 after, today at 72%, on a first visit, after fit all or a close zoom or mid-replay with the page left,
after the List, after a reload, and filtered to one pile. 3 queries (seeded): fit all, 177 / 180 days, today at 37%.

1–13 days over: live, Elinor Hale (13): "They reply by 18 Nov" → List "Reply was due 18 Nov · 13 days over", bar "Reply was due 18 Nov".
Seeded: Oskar Nyman (13) "Reply was due 18 Nov", Bea Achterberg (1) "Reply was due 30 Nov", both places.

Callers of `nextCell172`: the List row (QcRow170), the Responses card and its example (QcCard173), Birds-eye's bar, tooltip and card. All read it right.

Specs: V141 31 readings live (per size), 33 seeded, 0 red; run on v1.4 live it was 17 of 23 red. V14 178 at each size, 0 red. Fit and World
green (before the last two CSS lines). Responses v16: R8 red, its snapshot predates the navy Offer (v169); the rest green.

Gates: tsc and build clean before and after; Vitest 14,163 → 14,169, 0 failed.

## Chosen differently
- Sub-headings follow the brief's (the List's) order; the panel's ring puts Nudge due before Reply date needed.
- A dated request's first part is "Send by 12 Dec"; only an undated one says "Send your partial".
- The toolbar's search still flies to a row and narrows nothing in Birds-eye, so while it is typed in, the panel counts only its matches.
- The bars are unchanged: hatched from day one past the date, so a row in No action needed can be hatched. The hawk's one-liners too.
- The slide-out card keeps its own wording.
