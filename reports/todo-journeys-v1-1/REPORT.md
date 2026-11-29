# To-do journeys v1.1 — report

Branch `todo-journeys-v1-1`, from `e701b522d`: the line dev served (`…-dhv1-tjv1`, index-CkR6FVFL.js), which holds To-do journeys v1. Dev only, desktop only. Nothing merged to main; nothing to prod. Housekeeping untouched.

**Deployed to dev (hosting only):** `dev/bew33-…-dhv1-tjv1-ebv2-tj11` @ `e7e117c38`. That is the line dev then served (`…-tjv1-ebv2` @ `6a2cd7874`, index-CdSSLvG5.js: Dashboard Expected back v2 over v1) with this branch merged cleanly. Dev serves **index-BABEDjMe.js**, matching the build. K1–K8 on the merged tree: 13 of 13.

## False premises (against the code)

1. **The reply-time control on the To-do desk is not shared, but the slider inside it is.** The control was v1's own composition, used only by the send desk and the close desk. Its slider is the app's `WeekSlider`, used in about twenty places, the phone among them. Its capitals come from the shared form CSS (`forms.css`), not from the To-do desk. Restyling `WeekSlider` itself would change the phone, which this work may not touch, and would also change Record a response, Log a query, the Card journeys and the agent card. So **the slider is not forked:** `WsReplyTime` wraps the one `WeekSlider`. Inside the To-do card only, it hides the slider's label row and end words and draws the date, chip, marks and notch around it. `WeekSlider` looks unchanged everywhere else.
2. **The waiting line cannot always hold every disc 22px apart.** The harness has 52 tasks on Where to start's waiting line. At 1280 that needs about 1,120px, more than the line has. The spread falls back to the widest even gap that fits: 17.4px at 1280, measured. At 1512 it is 21.9px, and at 1920 a full 22px. No two discs sit on each other and each is its own click target (locked).
3. **"Esc stays on the finished task's place"** is how the corner card's Esc already behaved: dismissed, with the finished task held on the desk. The success screen keeps that.
4. **The corner card was only on the To-do desk**, so it is retired whole (below).

**One commit:** every phase touched `TodoWorkspace.tsx`, so the code is one commit, as the brief allows.

## What landed

Locks are in `tests/e2e/todoJourneys11.measure.ts` (K1–K8), run on the emulator harness.
- **Red first:** one mutation build (scratchpad `mutate11.py`, N1–N8) removed every fix, and all 12 tests went red, each on its own assertions.
- **Green:** the final runs, every lock passing.

| Phase | What | Lock |
|---|---|---|
| 1 · the waiting label | "Waiting on you for {n} days" to today; once the day is set, "Waited {n} days" from the ask to that day, "Waited 1 day", or "Sent the day {First} asked". Today, Yesterday, a calendar day and Change all re-read it. The chips are unchanged. | K1: Waited 143 → Yesterday 142 → the ask day "Sent the day Marcus asked"; Change back to waiting |
| 2 · reply time | `WsReplyTime`: one paper card, no capitals. "Reply expected by" plus the date (typewriter, 24px); the weeks chip; the 6px navy-to-stone track; the 22px white handle with a navy ring and a focus ring; marks 1, 4, 8, 12, 16, 20, 26 (or 1–12); the rust notch at the start ("Their usual" / "Usual for a {partial\|full\|revision}"); the "Remind me then" switch; "I don't know" / "Set a time"; "That's right" outlined, then "Set". "I don't know" shows "No date yet" and "?", dims the slider (inert) and hides the switch. Arrow keys move a week. The close desk uses it with "It comes back on", no switch and no "I don't know". | K2 at 1280, 1512, 1920: no uppercase or small-caps; the chip +1 and the date move on ArrowRight; "I don't know"; nothing past the card; no sideways scroll; Snooze and Dismiss in words |
| 3 · success screen | `WsSuccess` replaces the corner card on every To-do desk. It covers the desk's body below the navy bar (both columns, never the list). The ground is the new stage's band (sent: partial #e8c0af, full and revision #b9c9da; nudge: query sent #efe6d6; closed and turned down: #eceae6; giving it longer and own task: #f6f2ec). It washes out from Log it over 450ms. It shows the Courier, the rust stamp and day, a 38px typewriter line, a serif line, "Next: {short}" filled, and Undo. A 4.5s drain; hover or focus pauses it; Esc dismisses it; it is polite to screen readers. Reduced motion: a fade, the line still, and it still leaves at 4.5s. Undo returns to the desk with the answers intact. "I accepted" keeps the Signed screen. | K3: send, nudge and close each cover both columns and not the list, below the bar, on their token, text ≥4.5:1; hover holds past 4.5s; Undo leaves the history equal and the answers there. K4: left alone, gone at 4.5s, on to the next task. K8: yes is not this screen |
| 4 · Give it longer | "It comes back on {day}." / "It comes back on {date}" / the timeline point "Back on your list" (a ring, no nudge glyph) / no new bubble and no typing dots once chosen / "Set", "You're giving {First} longer.", "This comes back to your list on {date}." | K5, and J6 re-pointed |
| 5 · three fixes | Discs on the waiting line spread 22px (or the widest that fits), in order, each its own target and tooltip; the oldest keeps the group's label. Turned down driven end to end. Esc on Signed driven. | K6 at 3 sizes (and start v2's S2, red on the base in v1, **now green**); K7; K8 |
| 6 · fit | See below. | J9 and K2 |

**Fixed on the way:**
- **The success screen ignored a hover** (no `pointerenter` comes, because it appears under the pointer on Log it). Measured, then fixed with pointer over/move and a `:hover` check.
- **At 1280, Snooze and Dismiss had vanished** (a v1 bug): v1's quiet footer hid their icons and an older narrow-column rule hid their words. They are now words in every column, with the narrow footer tightened. Measured: nothing past its edge.

## Where the reply-time control appears

`WsReplyTime` is on the To-do desk's send step three (partial, full, revision) and on the close desk's "How much longer?". `WeekSlider` itself is unchanged in all its other places.

## Retired with the corner card

- `WsCorner.tsx` and `nudgeCorner`.
- todoStart.css's corner-card block (`.twc-*`).
- start v2's S7–S9, now K3 and K4.
- S12's fourth side-by-side, which has no built pair now.
- The unit spec on its words, now re-pointed to the success screen.
- The own task's Done stamp on the slip.

## Fit, send desk with step three open

| Size | Control's height | Room above the footer | Questions column |
|---|---|---|---|
| 1280×800 | 277px (it wraps in the ~408px column) | −358px | scrolls 410px inside the desk, footer pinned |
| 1512×982 | 177px | −44px | scrolls 60px, footer pinned |
| 1920×1080 | 148px | **75px** | no scroll |

The page never scrolls. Below 1400 the card column is 380px. The brief expected the redrawn control to be shorter than v1's; at 1512 and 1920 it is, but at 1280 it is not: it wraps in the narrow column, and the desk scrolls 410px against v1's 349px. v1's rule (the column scrolls, the footer pinned) holds.

## The two known-red tests

- **Where to start's overlapping discs (start v2 S2):** green.
- **Card journeys' Revise & Resubmit case:** not touched. `WeekSlider` is unchanged, so no journey suite shares anything changed here. Still known red.

## Went in as proposed (not individually ruled)

- **Success stamps and lines:**
  - Sent / "Your {kind} is with {First}." / "{First}'s reply is expected by {d Mon}." or "There's no reply date yet."
  - Nudged / "Your nudge is with {First}." / "{First}'s next reminder is {d Mon}."
  - Logged / "You turned {First}'s offer down." / "{First}'s query is closed. {n} queries are still with agents."
  - Closed / "{First}'s query is closed." / "It's marked as no reply. {n} queries are still with agents."
  - Set / "You're giving {First} longer." / "This comes back to your list on {d Mon}."
  - Done / "Ticked off." / "{n} of your own tasks left."
- **Next label:** "Next: {short}" ("Jonathan's full", "Nudge William", an own task's words).
- **Timing:** 4.5 seconds, paused by hover or focus. Esc stays on the finished task's place.
- **Slider:** the week marks above; the notch at the starting value.
- **Waiting label:** "Waited {n} days" and "Sent the day {First} asked".
- **Discs:** the 22px spread.
- **Own task:** the stamp is removed from the slip.

## Not built, and why

- Nothing in the brief is unbuilt.
- The stamp's day is the day the answer was dated (sent, nudged, told), else today.
