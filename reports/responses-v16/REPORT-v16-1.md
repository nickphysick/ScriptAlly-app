# Responses v16.1 — Responses opens the standard query card, and RspPanel retires

Branch `responses-v16-1`, from `3b32ba140` (what dev served: v16's own deploy) fast-forwarded to `a8c141047` (its report). Not merged to main.

## 1. False premises

1. **"Subscribe to the panel store as the Dashboard does."** The Dashboard does not subscribe to it and shows no selected state. The Query Centre
   (`Queries.tsx`) is the only subscriber; Responses now subscribes the same way (`useSyncExternalStore`).
2. **"The journey is the standard card journey over the standard card."** `openQueryPanel(id, origin, request)` hands a Send, Offer or Close to its
   journey, which opens over the PAGE in the journey's own panel, with no card behind it (Card journeys v1's rule, in `queryPanelStore`). That is
   what the Dashboard's Next up does today, so it is what Responses does. Only a nudge steps into the card.
3. **"`RspPanel` … no other page imports it":** true of components. Four tests and the `pc3` measure read it (§5), and the shortcut sheet bound
   J/K/↑/↓ to it.
4. **The list's Next button "class and states" were not enough for identical computed styles.** The button's font and line height were inherited
   from the page, and the reason's max-width came from a Queries-only rule. They are stated in the shared rule now; nothing painted changed (R8: 0).

Everything else in Step 0 held: the three openers did open `RspPanel` by `?answer=`, and the card the Dashboard opens is the Query Centre's
(`QueryPanelHost` + `QcCard152`, composed once by the always-mounted `Queries.tsx`; `QcOpenCard` is the older open card).

## 2. What RspPanel did, and what covers it now

| RspPanel | Standard card |
|---|---|
| J / K / ↑ / ↓ along the collection | Not covered. The card has its own ‹ ›, which step the Query Centre's order, not the collection's. Keys removed. |
| `?answer=` deep link | Old links still open (once, then the parameter is replaced away). No new link is made. |
| Browser Back closes it | Not covered: on every page but Queries the card is not in the URL. |
| `claimRightPanel` / `releaseRightPanel` | Covered (`QueryPanelHost` claims `"query"`). |
| Focus return | Partly: the host focuses `query-row-{id}`, which is the carousel's card even when a note or a row was the opener. The page's own return stays and prefers the opener. |
| The desk dimming | Covered (`SidePanel`). |
| Its own journey slot | Covered (the card's slot; Send, Offer and Close open over the page). |
| "Edit the response" | Covered by the card's own edit on the closing entry. |
| "Open in the Query Centre" | Not offered by the card on other pages. |

**Origin:** `"other"`. The card behaves differently only for `"agent"`, so `"responses"` would have been a name nothing reads; the store is untouched.

## 3. Commits

`7aed38fad` A · `7c9e447c4` B · `7980bddb4` C · `0249057ea` the inherited values · the locks · `3a49e026b` merge of the dev line (landing only).

**B:** `RspPanel.tsx` deleted; `responses5.css` lost `.rsp5-layer`, `.rsp5-disc`, `.rsp5-sb`, every `.rsp5-d*` and the `--r5-*` tokens only they read;
`respDown`/`respUp` left the shortcut registry. `queryPanelHost.css` had nothing of RspPanel's. `RspCarousel.tsx` stays: `STEP_WORD` is read by
In their words, `cardAct` by the phone. `RightPanelOwner`'s `"answer"` is now unused and left: the store was not to be touched.
**C:** the cell is one part, `QcNext172`, drawn by `QcRow170` and `QcCard173`, over one rule in `queryListDefault.css`. The list row's DOM is unchanged.

## 4. Baseline against after

The base's `src`, `tests` and `functions` are byte-identical to `fd0887fe4` (`git diff` empty), measured the same day, so its figures are the baseline.

| Gate | Baseline | After |
|---|---|---|
| tsc / build | 0 / green | 0 / green |
| Vitest | 14129 pass, 4 skipped | 14129 pass, 4 skipped (one fewer for RspPanel's own door, one more from the merge) |
| rs15 | A1G, G1, N1 red | the same three |
| rs16 | R1–R8 green | R1–R12 and R3B green |
| Queries list, 1512 | | DOM byte-identical, 0 of 19.3M pixels differ |

rs15 was run before the last merge, which touched only `src/marketing`.

## 5. Re-pointed

- **rs16 R3** — its panel half is now **R3B** (three openers: root, tabs, dim, selected, Esc, focus; and a note whose query also has a carousel card).
  R3 keeps the words, the list's agreement, the journey and the keyboard. **R5** — the button's element.
- **rs15 P1** — the standard card's root and tabs; no `?answer=`.
- **recordResponse1, recordResponse2** — RspPanel's door is out of the census. **stageColours.test** — its strip. **pc3** — its Responses block
  (it waited for `QcCard154`, which v16 removed from the page, so it was already stale).
- R3B's first mutation did not turn it red. It was replaced, and the new one does.

## 6. Screens (1512)

`shots-v161/carousel-card-1512.png` · `shots-v161/open-the-card-1512.png` · `shots-v161/collection-row-1512.png`

## 7. Not covered

- A nudge or close button on the carousel: the seed has none (all four your-move cards are a send or an offer).
- The card's ‹ › from a collection row step the Query Centre's order. Changing the set is the card's, which was not to be touched.

## 8. Deployed

https://scriptally-dev.web.app serves `index-DQd1M0Yn.js`, `release:"a93279c85"`, branch `…-tj121-rs16-ltc11-rs161` (it contains `2a77954ef`, what dev
served before). Hosting only. The next dev deploy builds on it.
