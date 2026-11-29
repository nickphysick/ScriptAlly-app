# Dashboard Expected back v2 — reply windows and agent policies (29 Nov 2026)

Ref: `design-refs/dashboard-expected-back-v2.html` (SHA256 8acf47f8…a1d7af, copied in from ~/Downloads by hash, enrolled in `.refhashes.json`). Branch `dashboard-expected-back-v2`, cut from the line dev served (`dev/…-dhv1-tjv1` @ e701b522d, `index-CkR6FVFL.js`). NOT merged.

## False premises
1. **"Reuse … the app's tooltip styling if one exists" / "Find the existing Expected back row tooltip".** It exists: Expected back already had a row tooltip (`cu-tip`, ComingUp.tsx: "Name, Agency" / "Stage d Mon · reply by Ddd d Mon"). It was extended, not duplicated. On the dev build it could run past the window: at 1728×1117 its bottom reached 1164.5px (EB-3b red ×3). It now never does.
2. **"Their policy" is three-valued in the data.** It is a boolean, `Agent.noResponseMeansNo`: true / false / absent. A query can override it (`Query.nrmnOverride`, set in the drawer). The three forms map one-to-one: true → No reply means no; false → Replies to everyone; absent (or anything not a boolean) → not recorded. ⚠️ `false` is also what some create paths write by default (Queries.tsx quick add, Onboarding), so "Replies to everyone" can show for an agent whose policy was never asked. The harness account: 5 true, 23 false, 25 absent (53 agents).
3. **"The With you task is the existing close task, not a nudge" — With you and To-do already did this.** `replyTask` (lib/taskPrecedence), which db.tsx's task generator calls, has always returned "close", never "nudge", for no reply means no. Measured on the dev build: EB-6 and EB-7 green before any change. **The surface that disagreed was the Query Centre**: `closeLeads` (lib/queryState) left an un-nudged, under-8-weeks Gone quiet query leading with **Nudge**. That reached the Next box, the row button, the card footer and the phone's sheet and lists. That is what Phase 3 changed.
4. **"14 days after the reply date … from dashboard-with-you-v1-1" is one rule for every surface.** The 14 days is (`pastGrace`). Nudge-or-close is not: the task side (`replyTask`) and the Query Centre's states (`queryState` / `closeLeads`) decide it separately. Two smaller divergences predate this branch and are left as they were:
   - the Query Centre counts the policy at the Queried stage only (Nick's v152.2 ruling), while `replyTask` counts it at every awaiting stage;
   - the `replyTaskFor` adapter ignores `nrmnOverride`, which db.tsx reads.
5. **Birds-eye "Needs action" shows the task.** It is a grouping (past the date), with no nudge or close verb. There is nothing for the rule to change there.
6. **"The 'Reply due' prefix is gone everywhere in this card" — and With you's wording must not change.** The old `cuWhen` also fed With you's empty panel ("Next reply expected: Name, in 6 days"). It stays for that one reader; Expected back's rows use `ebCap`.

## The policy field and its mapping
`ebPolicyOf(query, agent)` (lib/comingUp): `nrmnOverride` if it is a boolean, else `noResponseMeansNo`. true → `no`, false → `all`, else `un`. This is the same precedence as db.tsx's task. `ebPolicyLine` gives the ref's words; `EB_POLICY_ICON` gives ✕ / ✓ / ?. Values that don't fit: none found (non-booleans read as not recorded).

## The close rule, surface by surface (a Queried query, no reply means no, 14 days past its reply date)
| Surface | Reads | Before | After |
|---|---|---|---|
| With you | task (db.tsx → `replyTask`) | close task ("Consider closing"; its lead card's button "Close it") | unchanged |
| To-do | same task | Gone quiet row; close desk (Close it / Give it longer / … replied — no nudge) | unchanged |
| Query Centre Next box | `next169` ← stamped `closeLeads` | **Nudge** "quiet from today" | **Consider closing** "no reply in 2 wks" |
| Query Centre row button | `rowAct` ← `closeLeads` | **Nudge** | **Close it** |
| Query card footer | `qcFoot1522` ← `closeLeads` | button **Nudge**, link Close it | button **Close it**, link Nudge (from the code; not measured) |
| Phone query sheet / V3 lists | `stampRows` ← `closeLeads` | Nudge | Close it (same stamped row; unit-tested, not measured on a phone) |
| Birds-eye Needs action | grouping only (`isChase`) | in Needs action | unchanged (no verb) |
A "replies to everyone" query at the same point stays nudge due everywhere (measured: EB-6/7/8).

## Commits (branch `dashboard-expected-back-v2`)
- cb28eab2f Phase 1 — captions give the reply window
- dde14d4f1 Phase 2 — the row tooltip names the agent's reply policy
- b017ad758 Phase 3 — no reply means no is closed, not nudged
- Phase 4 — the measurement, fixture, report and decisions (this commit)

## Gates
| | Baseline (e701b522d) | After |
|---|---|---|
| tsc | 0 errors (needs `NODE_OPTIONS=--max-old-space-size=8192`; the default heap aborts with exit 134) | 0 |
| vite build | clean | clean |
| Vitest | 998 files, 14,056 passed, 0 failed | 1000 files, 14,073 passed, 0 failed (full suite after Phase 3); then the touched specs after Phase 4 |

## Measurement — tests/e2e/dashExpectedBack.measure.ts (its own account, tests/e2e/ebv2Fixture.mjs)
- **Green:** 1280×800 57 checks, 0 red; 1728×1117 57 checks, 0 red (`run-green.txt`, `ledger/green-*.json`).
  - Captions: Today, Tomorrow, Next 6 days, Next 13 days, Next 2 weeks (14), Next 3 weeks (18), Next 6 weeks (36), Was due yesterday, Was due 10 days ago. Bold at 600.
  - Every row's tooltip has the right policy, title, icon and sub-line. It is fixed, inside the window and uncut, and shows alongside the row tint (#faf8f5) and the cursor date line.
  - The tooltip closes on leave, opens on focus, and closes on Escape, blur and scroll.
  - Grace Tolland (no reply means no): close in With you, To-do (desk with no nudge) and the Next box. Imogen Hartley (replies to everyone): the nudge in all three.
- **Red first, on the dev build** (`red-before/`): 1280 had 57 checks with 20 red, and 1728 had 57 checks with 23 red.
  - EB-1 (old "Reply due" captions) and EB-2.
  - EB-3: no policy line.
  - EB-3b at 1728 ×3: the old tooltip past the window's bottom.
  - EB-5: no tooltip on focus.
  - EB-8: Grace's Next box said **Nudge**.
  - EB-4, EB-6 and EB-7 were green there, as expected.
- **Older dashboard specs run with it:** dashHover and dashWithYou are green, including WY-12 and CU-6b updated to the new words. dashComingUp has six reds: CU-5 ×2 (agents grid +5px on its stored baseline), CU-7 (the empty line from before v1.1) and CU-3b ×3 (Birds-eye bar shapes). **The same six are red on the dev build** (`red-before/dashComingUp-on-dev-build.txt`), so they predate this branch and are left alone.

## Deferred / for Nick
- With you's close task keeps its secondary **Log a nudge**, and the card footer's close keeps its **Nudge** link, for no-reply-means-no queries too. The brief puts the journey card on the do-not-touch list, and the ref's note ("nudging them goes against their own policy") suggests removing them. Your call.
- The policy-at-Queried-only difference between `queryState` and `replyTask`, and `replyTaskFor` ignoring `nrmnOverride`.
- `false` written by default at agent creation, so "Replies to everyone" may overstate what is known.
- dashComingUp's six older reds: refresh its locks.
