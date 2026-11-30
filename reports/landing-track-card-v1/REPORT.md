# Landing track card v1 — report (30 Nov)

## False premises
1. Local `main` was 1,859 commits behind `origin/main` and has no stageColours.ts. The branch is cut from `origin/main` (7f70f99f7); every Step 0 check passes there.
2. The ref was not in the repo. It was in ~/Downloads/landing-track-card-v1-pack.zip; both hashes match and it is committed.
3. "Delete the October card's styles": five app components import `src/marketing/heroCard.css` and draw its `.mk-lc*` classes. Their rules stay (in the same order in the built CSS); every other rule is deleted.
4. The feature card did not loop: it played once and offered "Play again". It loops now, so that button is deleted.
5. No test reads HERO_SHADOW or HERO_FLY, and since waitlist v1 nothing on the page draws them. Both constants and files are kept, for Nick to rule on. (hawk-shadow.png has app readers; hawk-fly.webp has none.)
6. The prompt asks for MaterialIcon chips; the ref draws one paperclip and the words, and hides each chip's icon. The icons are in the markup and hidden, as in the ref. The ref's chapter chip uses its pages drawing; the hidden icon here is the app's `chapters`, and the full manuscript has none, as in the app.
7. The ref's quiet-footer button ("Record a response") has no outline: the lift dropped v168's `.rbtn.gh` rule. Built as the ref draws it.

## What read HeroCard / heroCard.css before
Sources: WaitlistParts.tsx (and through it FeatureRows, LandingPhone); heroCard.css also QcQueryCard149, QcRespondStages, QcCardJourney, QcLogStages, AgentCard24. Tests: marketingPageSmoke, marketingTokens, staleChunk, agentRef, landingCopy; e2e landingPerf, landingWaitlist, materialIcons, qcV142, publicPhonePolish. heroTrim, statusGlyphSeal and offerCopySweep do not read it.

## Commits (landing-track-card-v1)
- e926336e0 phase 1: the card
- 5f6ba8156 phase 2: the story
- 1ed04e249 phase 3: the cards behind; the October card removed
- 1bd8088e5 phase 3: the deletions that commit's path list left out
- 878cd40b5 phase 4: locks and measurements

## Deleted
The October card's markup, story, popover, flips and confetti; the hero pile's entrance, fly-past and cast shadow (dead since 31 Oct) and their rules; PHONE_STORY, HERO_PHONE_MS, HERO_PHONE_MS_FRONT, HERO_PHONE_TAGS, agentRef, askedLabel, flipTitles, HERO_AGENT_FIRST, REPLAY_LABEL, agentRef.test.ts; "Play again" and its rules. Locks that measured the October card: PERF-5 with its fixtures, QC142-L5 and L8 with its snapshot, the landing part of materialIcons.

## Locks and gates
- landingTrackCard.test.ts: 13/13. Red-before for the stage hex: red-before-stage-hex.txt (a planted #F1D9CF, 1 failed / 12 passed).
- Baseline tsc 0, build clean, src/marketing + 2 lib files 1317/1317. Each commit: tsc 0, build clean, src/marketing + src/lib green (9481/9481 at phase 4).
- Merged tree: tsc 0, build:dev clean, full suite 14128 passed, 0 failed, 4 skipped. It exited 1 on the known "[vitest-worker]: Timeout calling onTaskUpdate" (load average 94).
- Measured on the emulator bundle: landingTrackCard 6/6 (1512, 1280, 390), landingPerf 7/7, landingWaitlist 33/33. These ran on the branch's own bundle, not the merged dev bundle.
- It caught one real fault: on the phone the status word drew in Source Serif (waitlist.css's one-class reset). Every card rule is two classes now.
- Not run: the edited qcV142, materialIcons and publicPhonePolish specs (their edits only drop or rename selectors of the retired card).

## Pictures
before-1440.png and before-390.png are the October card at rest (the retired PERF-5 fixtures). after-<width>-<beat>.png and after-<width>-end.png; readings in geometry-*.json and beats-*.json.

## Where it differs from the ref, and why
- The day turns on the odometer (kept, as asked) instead of the ref's plain number.
- The thread is anchored to its foot instead of scrolled, so the end state is right with no script.
- Desktop hawk: the ref's place and size (about a fifth of the frame) rather than the old formula, which would have stood him over the footer button. Phone hawk: exactly as before, so he covers the end of the quote and part of the button, as he covered the old card.
- Phone fan: scale .64 at -7 and 5 degrees, so both back cards' words show and neither reaches the screen edge.
- The card's media rule at 1400px and below is not ported: the card is drawn to scale, so it keeps one layout.

## Dev
`dev/…-tj12-qld1-ltc1` (97c774043), merged on the branch dev was serving (524d64849; rebuilt first, hash identical). Served: index-EoQuBuKq.js. Hosting only. Not merged to main; prod untouched.

## Worktree
../ScriptAlly-ltc1 removed at the end of the session.

## v1.1: Nick's rulings (30 Nov)

- Phone hawk: 75px wide (was 140), standing in the gap right of the front card. LT-6 reads his drawn pixels at every beat: at 390 he is 10.4px or more from the footer button, 24.1px from the quote, and never on a message (0.8px at his nearest). At 82px he touched the button and LT-6 failed, so it can fail. Desktop is unchanged: 29.5px at 1512, 26px at 1280.
- "Record a response" (and "Reopen") have v168's outline; the source lock compares the rule with the app's `.qc152-rbtn.gh`. Point 7 and the phone-hawk difference above are superseded.
- HERO_SHADOW and HERO_FLY are deleted. `hawk-fly.webp` is deleted (no other reference). `hawk-shadow.png` is kept: Contact list, dashboard, Query Centre and phone headers draw it. Point 5 is superseded.
- Chip icons: left as built.
