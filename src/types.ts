/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserPlan {
  FREE = "Free",
  PRO = "Pro",
}

/**
 * The cadence a querying target runs on.
 *
 * ⚠️ NO QUARTER AND NO YEAR. The retired `goalPeriod` offered both; a target you cannot feel
 * yourself missing for eleven weeks is not a target, it is a note-to-self. The three that
 * survive are all short enough that the count on the card is about this stretch of work.
 */
export type GoalCadence = "week" | "fortnight" | "month";

/**
 * One declaration of intent, stamped with the day it starts applying.
 *
 * `target: null` + `cadence: null` is a REMOVAL — the writer took their target away. It is a
 * real entry rather than a deletion, because "there was a target until the 4th of August" and
 * "there was never a target" are different histories and the card reads periods in the past.
 *
 * `effectiveFrom` is a date-only "YYYY-MM-DD" in the Europe/London calendar, matching every
 * other day-granular field in the app (Note.dueDate and friends) — day-granular so a boundary
 * comparison is a string compare with no timezone drift.
 */
export interface QueryingGoalEntry {
  target: number | null;
  cadence: GoalCadence | null;
  effectiveFrom: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  plan: UserPlan;
  trialStartDate: string; // ISO String
  subscriptionStatus: "active" | "trialing" | "canceled" | "none";
  onboardingComplete?: boolean;
  /**
   * Where the writer is in their querying journey, captured on the onboarding welcome step.
   * Branch B reads it for its import default (early → add by hand; deep/interest → Smart Import),
   * and it is read from THIS stored field, not from onboarding's local state — which is the whole
   * reason it earns its place in the document.
   *
   * ⚠️ THERE IS NO `journeyStage`. A collapsed 3-way ("starting" | "querying" | "exploring") was
   * derived from this field and written to the profile in four places, and **nothing anywhere ever
   * read it** — not a component, not a selector, not a hook. It was a stored, rules-validated,
   * allowlisted, write-only field: three layers of ceremony around a value with no consumer, and a
   * standing invitation to build personalisation on data that had never been checked against
   * reality. If a collapsed view is wanted later it is one line off this field, at read time.
   */
  queryingStage?: "starting" | "early" | "deep" | "interest";
  // The writer's home market — ISO 3166-1 alpha-2 (e.g. "GB"). Seeded silently from the browser locale
  // at signup (never IP), defaults to "GB" at read time via getHomeCountry(), editable in settings.
  // Drives the home-vs-foreign distinction on the agent database. Absent === not set (never null/"").
  homeCountry?: string;
  // App theme. "cappuccino" (default) | "bold" | "editorial". Chosen in Settings → Preferences or
  // the rail-foot switcher (same field); the AppShell root applies .t-capp / .t-bold / .t-edn.
  // Absent === Cappuccino. NOTE: prod firestore.rules still enum-restrict this to the first two —
  // "editorial" persists only once the parked rules edit ships (see BUILD-REPORT.md).
  queriesTheme?: "cappuccino" | "bold" | "editorial";
  // The Package Workshop guided tour has been offered once. Set true when the tour ends (finish OR
  // skip) so it never auto-runs again; the help "?" re-runs it regardless. Absent === never seen.
  // NOTE: in the committed user-update allowlist (firestore.rules) — live behaviour tracks
  // whichever rules revision Nick last deployed, as with every rules-gated field.
  hasSeenTour?: boolean;
  // The user's own invented genres (the taxonomy's Personal tier — see src/lib/genres.ts). Each is
  // { id: "u:{uid}:{slug}", label }. Created only when a typed genre matches nothing canonical or
  // personal; capped at MAX_PERSONAL_GENRES. Stored here (not a subcollection) so it rides the
  // already-loaded user doc — no new page-load read. NOTE: in the committed user-update
  // allowlist (firestore.rules); live behaviour tracks the deployed rules revision.
  personalGenres?: { id: string; label: string }[];
  // Housekeeping rules the writer has muted app-wide ("Don't ask again → All of them"). Per-item
  // mutes live on a TaskFlag instead. Muting stops the reminder; it never deletes the underlying gap.
  mutedTaskRules?: string[];
  // tasks-pages P4/P5: the user's tag definitions (see TagDef).
  tags?: TagDef[];
  /* board-optimise P5: the four desk behaviours as ONE map (see lib/todoPrefs) — one allowlist
     entry, one write path, one place to look. Readers go through todoPrefs(), which is total. */
  todoPrefs?: {
    staleMonths?: number; goodDay?: number; rollForward?: boolean;
    /* v52 (7 Nov): when each rule in `mutedTaskRules` was switched off — rule → ISO time. A preference, never a source:
       a rule switched off before it existed simply has no date. Same unconstrained map, so NO rules change. */
    switchedOffAt?: Record<string, string>;
    /* To-do list v54 (D9): how a housekeeping batch opens once the writer has picked — "one" (one at a time) or "table"
       (all at once). Absent: under 8 queries opens one at a time, 8 or more the table. One leaf, NO rules change. */
    batchView?: "one" | "table";
    /* To-do list v55 (D6): the tray's grouping and whether it is collapsed to its strip. Absent: Category, open. One leaf
       each, beside batchView; the same unconstrained map, so NO rules change. Filters and search are never saved. */
    trayGrouping?: "category" | "urgency" | "when" | "agent" | "none";
    trayCollapsed?: boolean;
    /* The Noteboard's own preferences (paper run, Phase 2) — the map already carries nested
       sub-maps in live data (the To-do list's view prefs write `listView` here), so a page-scoped
       sub-map follows an established precedent. `dismissedExamples` = example-paper ids sent away
       for good; `order` = the writer's own arrangement of note ids (Phase 3 — the board falls
       back to createdAt for anything unlisted). Rules: `todoPrefs` is `is map`, unconstrained,
       so this ships with NO rules change — proven against the deployed ruleset before use. */
    /* Corkboard v1 (12 Oct) adds two keys beside them, additively and with NO rules change (the same
       unconstrained map): `layout` = where each note was pinned by hand — id → { x: its left edge as a
       fraction of the board's inner width, y: its top in px }, plus `__tasks` for the "Your tasks" card — and
       `view` = "free" | "tidy" (absent reads "free"). Both are preferences, never a source: read through
       `corkPrefs` (lib/corkboard), which is total. */
    noteboard?: {
      dismissedExamples?: string[]; order?: string[];
      layout?: Record<string, { x: number; y: number }>;
      /* Corkboard v2: "board" | "piles" ("free"/"tidy" are v1's and read as "board"); `sort` absent reads "new".
         `layout` and `dismissedExamples` are no longer read (left in place, not deleted). */
      view?: "free" | "tidy" | "board" | "piles";
      sort?: "mine" | "new" | "old" | "colour";
      /* Corkboard v2.1: tag ids of piles started here with no notes yet, so an empty pile stays listed. A tag id
         leaves when its pile gains a note or the writer removes the pile; the tag definition itself is never deleted. */
      started?: string[];
    };
    /* The Manuscripts landing's promo tiles, following the Noteboard's precedent exactly:
       `todoPrefs` is `is map` and unconstrained, so this page-scoped sub-map ships with NO rules
       change. ⚠️ PROVED, NOT INHERITED — `rulesProbe.mjs` writes this shape against the deployed
       ruleset, including the case that asserts the Noteboard's own sub-map survives the write,
       since the two share one field and a wholesale write would delete another page's prefs.
       `dismissedTiles` = promo ids sent away for good. Only `wordcount` and `packages` are
       dismissable; the versions tile hides on its own evidence (a second version exists). */
    manuscripts?: { dismissedTiles?: string[] };
    /* To-do v5.2 §H.3 — the Set aside popover's one-time explainer, seen (GOT IT), on the user so it never shows again
       on any device; the same unconstrained map, NO rules change, written as one leaf (updateUserPaths) */
    tray?: { explainedSetAside?: boolean };
    /* Housekeeping v2's own preferences (Contact list v13 P5) — the same page-scoped sub-map
       precedent, no rules change, proved by rulesProbe. Read through `contactPrefsOf` (total), and
       written ONLY by its dotted-path builders (lib/contactPrefs). `later` keys are
       "{agentId}:{gap}" → "YYYY-MM-DD"; `settled` holds "{agentId}:reply" ("Say it's not stated"). */
    contacts?: { later?: Record<string, string>; settled?: string[]; wishlistEvery?: number; wishlistNextOn?: string };
    /* Materials shelves v1 (11 Dec): the Materials page's shelves the writer has folded shut — shelf keys ("letters",
       "comps", "synopses", "supplementary"). Absent: all open. The same unconstrained map, one leaf, NO rules change.
       Read through lib/materialsLibrary `shutShelvesOf` (total). */
    materials?: { shut?: string[] };
    /* Submission packages v41 — the founding writer strip's dismissal, on the user so it stays hidden on every device;
       the same unconstrained map, NO rules change, written as one leaf (lib/packagesV41 FOUNDING_NOTE_PATH) */
    packages?: { foundingNoteHidden?: boolean };
  };
  /**
   * ⚠️ LEGACY, AND READ BY NOTHING. Superseded by `queryingGoals` below. Left in place rather
   * than migrated: the only values in the wild are a `quarter` cadence the new set does not
   * offer, so there is nothing here worth carrying forward. Deleting the fields would be a
   * destructive write for no gain; reading them would resurrect a cadence that no longer exists.
   */
  goalTarget?: number;
  /** Dashboard v105: the founding rank last celebrated (0 Egg … 5 QueryHawk); the celebration plays when the shown rank is higher. */
  foundingSeenTier?: number;
  goalPeriod?: "quarter" | "month" | "year";
  /**
   * Querying goals — an APPEND-ONLY list of intents, and the only thing about a goal that is
   * stored. No progress counter, no met flag, no period-close write, no cached history: every
   * one of those is derived from this list and the queries, at read time (lib/queryingGoals).
   *
   * ⚠️ APPEND, NEVER MUTATE. Changing a target appends a new entry; removing one appends a null
   * entry. That is what lets a PAST period be read with the target that was actually in force
   * while it ran — rewriting the last entry would silently restate history instead.
   *
   * Absent or empty === no target has ever been set.
   */
  queryingGoals?: QueryingGoalEntry[];
  // One-screen dashboard tour (§12): completion stamp (set on Finish OR Skip — skipping counts)
  // and the explicit dismissal. Day-7 chip visibility is DERIVED from the auth account's creation
  // time, never stored. Rules-gated like the goal fields.
  tourCompletedAt?: string;
  tourDismissed?: boolean;
  /* Settings → Notifications. ONE MAP (the todoPrefs precedent): one allowlist entry, one write
     path. Readers go through `notifyPrefs()`, which is total. Nothing sends email yet — see
     lib/accountPrefs. */
  /* Dashboard feed v1: `scout` — "Tell me when it's ready" on the dashboard's Scout card, one leaf (no rules change) */
  /* Comparable titles v30: `comps` — "Tell me when it's ready" on the comps page's Scout section, one leaf (no rules change) */
  notifyPrefs?: { nudges?: boolean; weeklyDigest?: boolean; discover?: boolean; scout?: boolean; comps?: boolean };
  /* Discover v1: the Scout's tuning — a lens and three switches, written leaf by leaf. Read through
     `discoverPrefs()` (lib/scout), which is total. */
  discoverPrefs?: { lens?: string; openOnly?: boolean; notOnList?: boolean; ukIreland?: boolean };
  /* ⚠️ ITS OWN FIELD, NOT A KEY IN `notifyPrefs` — a consent RECORD, with the moment it was made.
     UK PECR wants affirmative, evidenced and withdrawable; absent === never granted, and nothing
     but a person clicking may create it. Withdrawal REWRITES it with granted:false rather than
     deleting it, so the evidence that consent existed, and when it stopped, survives. */
  marketingConsent?: { granted: boolean; at: string };
  /* Settings → Preferences. IANA zone only; date format and week-start are deliberately absent —
     they would be display claims against 93 call sites that all render en-GB (lib/accountPrefs).
     Resolved at READ time (`resolveTimeZone`), never backfilled. */
  /** `clock`: a query's clock, in weeks (non-workspace v1, Phase 3 — read only through lib/queryClock). */
  workspacePrefs?: { timezone?: string; clock?: { replyWeeks?: number; nudgeAfterWeeks?: number; checkBackWeeks?: number; quietWeeks?: number } };
  /* Settings → Your data. The scheduled-deletion window: when it was asked for, and the date
     after which a purge job may run. ⚠️ NO SUCH JOB EXISTS — this records the request and the
     cancel path only (see lib/accountDeletion). */
  scheduledDeletion?: { requestedAt: string; purgeAfter: string };
  // The To-do board's first-visit spotlight tour has run (ISO timestamp; set on Done OR skip — the
  // hasSeenTour pattern). Absent === never seen; the ? popover's "Replay the tour" ignores it.
  // NOTE: in the committed user-update allowlist (firestore.rules); live behaviour tracks the
  // deployed rules revision (a denial is graceful — the tour just re-offers).
  tourSeenAt?: string;
}

/**
 * The genre promotion queue (taxonomy Tier 3, src/lib/genres.ts). One doc per (user, normalised
 * label) — several users independently inventing the same genre is the signal to promote it to
 * canonical; a single typo is not. Nick-only read (the admin queue ranks by distinct-user count);
 * a user may only create their own. Written when a personal genre is first created.
 */
export interface GenreSuggestion {
  id: string;
  normalisedLabel: string; // matchKey form — the grouping key
  label: string;           // the user's display spelling (first writer's)
  userId: string;
  createdAt: string;       // ISO
}

/**
 * Smart Import entitlement usage — stored in the ADMIN-ONLY subdoc `users/{uid}/private/entitlement`,
 * written ONLY by the smartImportMap function via the admin SDK. The client may read it (to derive
 * entitlement state — see src/lib/smartImportEntitlement.ts) but can never write or delete it
 * (firestore.rules: `allow read: if isOwner; allow write: if false`). It lives in a subcollection
 * so it survives a delete-recreate of the user doc — making the free-once gate tamper-proof.
 * Absent fields read as "not used".
 */
export interface SmartImportUsage {
  smartImportFreeUsed?: boolean;        // lifetime free-once flag (Free tier)
  smartImportLastUsedMonth?: string;    // "YYYY-MM" (UTC) of the most recent Pro import
  /** Plan rules v1 — a founding writer: everything, no trial clock, no upgrade prompts. Server-written only (foundingStats'
   *  backstop, scripts/founding-flag.mjs, the dev backfill). Absent reads as not founding; `false` is an explicit unmark. */
  founding?: boolean;
  /** When the flag was set (a Firestore server timestamp). */
  foundingSince?: unknown;
  /** Who set it: "invite" | "waitlist" | "admin" | "backfill". */
  foundingSource?: string;
}

export enum ManuscriptStatus {
  DRAFTING = "Drafting",
  REVISING = "Revising",
  READY_TO_QUERY = "Ready to Query",
  QUERYING = "Querying",
  SHELVED = "Shelved",
  ON_SUBMISSION = "On Submission",
}

/** The kind of work a comp is — a book, or a screen/other title that can only carry tone. */
export type CompMedia = "book" | "film" | "tv" | "other";

/**
 * Comparable titles v46 — the matching details. A comp and a manuscript can each carry a period and a setting (a
 * country in the writer's words and a kind of place); a comp also carries how well known it is and the five things
 * only the writer can judge. All of it is used for matching only (lib/compMatch.ts) and every field is optional:
 * a comp stored before v46 simply has none of them, and a field not filled in on either side is never shared.
 */
export type StoryPeriod = "Contemporary" | "Historical" | "Future";
export type SettingKind = "Coastal" | "City" | "Rural" | "Island";
/** "Few people have heard of it" / "It did well" / "It's a household name" */
export type CompFame = "low" | "mid" | "big";
/** The writer's own calls: what the comp shares with the book that no field can tell. Absent reads as false. */
export interface CompShares {
  readership?: boolean;
  premise?: boolean;
  voice?: boolean;
  tone?: boolean;
  themes?: boolean;
}

/**
 * The catalogue check standing behind a comp's ✓ VERIFIED chip.
 *
 * ⚠️ THERE IS NO `verified` BOOLEAN ANYWHERE, AND ITS ABSENCE IS THE WHOLE MECHANISM. A stored
 * boolean is a trust claim with nothing behind it — whoever writes it merely asserts the check
 * happened, and the Scout card's footer ("EVERY TITLE CHECKED AGAINST A REAL CATALOGUE — NOTHING
 * INVENTED") then rests on an assertion rather than on evidence. The PRESENCE of this record IS the
 * claim, so the chip cannot render without the thing it is claiming. `verified` is derived at
 * render by `isVerified()` (src/lib/comps.ts) and stored nowhere.
 *
 * ⚠️ WRITTEN BY EXACTLY ONE PATH: `suggestionToComp`, copying a record the Scout payload validator
 * already accepted. Never the manual form, never an import, never by hand — a manual comp has no
 * record and therefore no chip, and that is correct rather than a gap to fill later.
 *
 * `checkedAt` is an ISO string, the house convention for dates on this document (cf.
 * `statusChangedDate`). `externalId` is OMITTED when the catalogue gave none — never null.
 */
export interface CompVerification {
  /** The catalogue that answered, e.g. "Google Books". */
  catalogue: string;
  /** ISO string. */
  checkedAt: string;
  /** The catalogue's own identifier for the title, when it gave one. */
  externalId?: string;
}

/**
 * One comparable title on a manuscript's comp shelf. `source` records how it arrived —
 * 'user' (typed, imported or added by hand) or 'suggested' (accepted from the Scout).
 * Presentation facts (the derived role, the query line, the recency flag) are computed at render
 * from these stored fields — never stored. See src/lib/compsPage.ts for the derivations.
 *
 * The comps-page v2 fields (publisher/media/matchAxis) are ADDITIVE and read with defaults: an
 * absent `media` reads as "book". Optional fields are OMITTED when empty (never written as
 * undefined/null — Firestore rejects undefined inside a map). Which comps a query letter mentions
 * is the LETTER's record (`ManuscriptVersion.compIds`), never a flag here (comps v25).
 */
export interface CompTitle {
  /**
   * A stable id (`cmp_` + random), given on the comp's first write and never reused within a
   * manuscript. Query letters name comps by it (`ManuscriptVersion.compIds`). Absent on a comp stored
   * before comps v25 until its next write; reads never depend on it (`compKey` in lib/compUsage).
   */
  id?: string;
  title: string;
  author?: string;
  /** Imprint / label / studio. Optional. */
  publisher?: string;
  year?: number;
  note?: string;
  /** Absent === "book". */
  media?: CompMedia;
  /** Free-text comp axis, e.g. "tone · atmosphere" — set by the writer or the Scout. */
  matchAxis?: string;
  /**
   * RETIRED (comps v25). Nothing reads or writes it: which comps a letter mentions is the letter's
   * `compIds`. Declared only because stored documents may still carry it; a comp loses it on its next write.
   */
  inQuery?: boolean; // retired
  source?: "user" | "suggested";
  /** The catalogue check behind the ✓ VERIFIED chip. Absent on every manual comp, by design. */
  verification?: CompVerification;
  /* ── Comparable titles v46: matching details, every one optional and omitted when empty (lib/compMatch.ts) ── */
  /** A canonical genre id (lib/genres.ts CANONICAL_GENRES). */
  genre?: string;
  /** The app's age categories (lib/ageCategories). Books only. */
  ageCategory?: string;
  /** About how many words. Books only. */
  wordCount?: number;
  period?: StoryPeriod;
  /** The country it is set in, in the writer's own words. */
  settingCountry?: string;
  settingKind?: SettingKind;
  fame?: CompFame;
  shares?: CompShares;
  /** A 240px-wide JPEG thumbnail in Cloud Storage under the writer's own path (lib/compCover.ts). Books only. */
  coverUrl?: string;
}

/**
 * ⚠️ THE WORD "VERSION" MEANS TWO DIFFERENT THINGS IN THIS REPO, AND THIS IS THE OTHER ONE.
 *
 * `ManuscriptVersion` (below) is a MATERIAL — a query letter, a synopsis, a set of sample pages —
 * living in the `users/{uid}/versions` subcollection. A `BookVersion` is a named ordering or
 * revision of the BOOK: "Prologue-first", "Worldbuilding-first", "Post-R&R". They are unrelated,
 * and a sample material REFERENCES a book version (`ManuscriptVersion.bookVersionId`).
 *
 * ⚠️ SO THE STORED FIELD IS `bookVersions`, NOT `versions` — a DELIBERATE DEVIATION from the pack's
 * D1 wording, recorded rather than made quietly. `versions` is not free: it is already the name of
 * the material-version prop on `ManuscriptDossier`, `ManuscriptPackagesPane`, `PackageModal` and
 * `TrackingBand` — including the very component that hosts the new panel, where `manuscript.versions`
 * and `versions` would have sat three lines apart meaning different things. The writer-facing word
 * stays "version" everywhere in the UI, per the ref; only the identifier is disambiguated.
 *
 * Append-only, on the pattern `User.queryingGoals` already ships: entries are added, never removed,
 * and the shape is owned by one module (lib/bookVersions.ts) rather than by the rules.
 */
export type BookVersionKind = "initial" | "reordering" | "revision";

export interface BookVersion {
  id: string;
  name: string;
  kind: BookVersionKind;
  /** Date-only "YYYY-MM-DD", London calendar — day-granular, like every other dated field here. */
  createdDate: string;
  /** The writer's own words about what changed. Absent means unwritten, never "". */
  note?: string;
  /**
   * The activity that prompted this version — an R&R. Absent on every version nobody asked for.
   * ⚠️ IT IS A LINK, NOT A CAUSE: nothing derives state from it, and a version whose activity has
   * since been deleted simply stops offering the link (see `rrLink` in lib/bookVersions.ts).
   */
  fromActivityId?: string;
  /** The book's length at this version, where the writer gave one (manuscripts v21). Absent on every
   *  version saved before it, and never restated from the manuscript's own count. */
  wordCount?: number;
  /* ══ Versions v2 (design-refs/versions-v2, D1) — additive; an old record keeps reading (lib/bookVersions
     `readVersions`): no `num` reads as its save order, no `parentId` as the version saved before, and a `note`
     with no `changes` as `changes: [note]`. `kind` is still stored and is read by no Versions v2 surface. ══ */
  /** The display number: Original is 0, the rest 1, 2, 3… in save order. NEVER reused, even after a delete. */
  num?: number;
  /** The version this one starts from. Absent only on Original (and on a pre-v2 first version). One parent each,
   *  so the versions are always a tree. */
  parentId?: string;
  /** "What changed": 1–8 items of 1–80 characters. Required on every version except Original. */
  changes?: string[];
  /** The auto-created Original: exactly one per manuscript once any v2 version exists. */
  original?: true;
  /** Archived: off the list and out of comparisons; its queries and totals stay. */
  archived?: true;
  /** Date-only "YYYY-MM-DD", London calendar. Present only with `archived`. */
  archivedDate?: string;
}

export interface Manuscript {
  id: string;
  userId: string;
  title: string;
  genre: string; // primary genre
  subGenres?: string[]; // additional genres beyond the primary; existing records read as []
  ageCategory: string;
  wordCount: number;
  logline: string;
  /**
   * Where the story is set, in the writer's own words — "West Cork, today" (the Manuscripts-v12
   * hero's 2×2 facts grid). Absent means unwritten (the hero renders "Not recorded" with an Add
   * button, never a dash); cleared by OMITTING the key (`deleteField()`), the `elevatorPitch`
   * convention — never `""`, and never `undefined`, which this app's Firestore rejects outright.
   *
   * ⚠️ RULES: a string at logline's cap (2048), in the manuscript update allowlist and type-checked
   * on create and update since 19f8fba9 (Nick's ruling, 25 Sep; tests/rules proves both halves). A
   * database enforces what was last DEPLOYED to it, not this repo — check the deploy before
   * trusting a write.
   */
  setting?: string;
  /** The series this book belongs to, if any — the same conventions and rules as `setting`. */
  series?: string;
  /**
   * Comparable titles v46 — what comps are matched against: the period, the country it is set in (the writer's own
   * words) and the kind of place. Cleared by OMITTING the key (`deleteField()`), the `setting` convention. In the
   * manuscript update allowlist since comps v46.
   */
  period?: StoryPeriod;
  settingCountry?: string;
  settingKind?: SettingKind;
  /**
   * The pitch shelf's two stored pieces, beside the `logline` above. Derived helpers live in
   * src/lib/manuscriptPitch.ts; the shelf's fourth card (Synopsis) stores NOTHING here — it surfaces
   * a `ManuscriptVersion` with `componentType: SYNOPSIS`, which is that prose's single home.
   *
   * ⚠️ ABSENT MEANS UNWRITTEN, AND THAT IS NOT THE SAME SHAPE AS `logline`'S EMPTINESS. `logline` is
   * required and empties to `""`; these two are cleared by OMITTING the key (`deleteField()`), never
   * by storing `""`. The asymmetry is real — `isValidManuscript` demands `logline is string` — and
   * `manuscriptPitch.ts` resolves both through one `has()` so no caller has to know.
   *
   * ⚠️ NEITHER KEY IS IN THE FIRESTORE UPDATE ALLOWLIST YET, so a write carrying one is SILENTLY
   * DENIED (the affectedKeys gotcha) until the rules deploy. Draft rule in
   * reports/manuscripts-reframe.md.
   */
  elevatorPitch?: string;
  backCoverBlurb?: string;
  /**
   * The writer's own working synopsis, edited in place on the book profile's Overview.
   *
   * ⚠️ THIS IS NOT THE PACKAGES SYNOPSIS MATERIALS, AND NO RELATIONSHIP BETWEEN THEM IS ASSERTED.
   * Those are `ManuscriptVersion` documents with `componentType: SYNOPSIS` — the "One-page" and
   * "Two-page" items — reached through a package's `synopsisVersionId`. Nothing on the manuscript
   * has ever referenced one, and this field does not either. Whether this is the master those
   * derive from or a genuinely separate scratch copy is an OPEN PRODUCT QUESTION; the surface says
   * "working copy" and builds no edge, so either answer is still available.
   *
   * ⚠️ CLEARED BY OMITTING THE KEY (`deleteField()`), never by storing `""` — the convention
   * `elevatorPitch` and `backCoverBlurb` already follow, so "never written" and "written and then
   * emptied" do not become the same stored state.
   */
  synopsis?: string;
  // The manuscript's cover image (the panel selector's 30x40 slot renders it framed; absent shows
  // the illustrated mark, unframed). ⚠️ NOTHING WRITES THIS YET — the slot was built to accept an
  // image ahead of upload landing, so the field is a forward declaration only. TODO(cover-upload):
  // the manuscript-update allowlist in firestore.rules needs this key BEFORE any write is wired,
  // or the write is silently denied (the affectedKeys gotcha).
  coverUrl?: string;
  // Structured comps — the comp shelf is the single editing home. Stray dev docs may still carry
  // the legacy string `comparableTitles`; read through manuscriptComps() (src/lib/comps.ts), which
  // parses it at read time. The legacy field is never written back.
  comps: CompTitle[];
  status: ManuscriptStatus;
  shelvedReason?: string;
  statusChangedDate: string; // ISO String
  notes?: string;
  // Optional/legacy — read defensively by the activity backfill (`ms.createdDate || now`); not written
  // by the current create path, so it's effectively always absent today.
  createdDate?: string;
  // Lifecycle overlay (independent of `status`): a shelved manuscript is hidden from the Log-a-Query
  // picker and new-query suggestions, but keeps all queries/stats/history. Reversible (Reactivate).
  // Absent === not shelved. Deliberately NOT folded into `status` so the workflow status is preserved.
  shelved?: boolean;
  // The user-chosen default submission package for this manuscript — exactly one, never auto-promoted.
  // Pre-fills `packageId` on a newly logged query. Absent === no active package yet. Resolve via
  // resolveActivePackage() (returns null when it points at a retired/missing/cross-manuscript package).
  activePackageId?: string;
  /**
   * Named orderings and revisions of this book — append-only; see `BookVersion` above for why the
   * key is not `versions`. Absent means the writer has never named one, which is the ordinary case:
   * a manuscript with fewer than two shows NONE of this feature (no panel, no dropdown, no chip).
   *
   * ⚠️ VERSIONS ARE NOT MANUSCRIPTS. They must never count against the free tier's one-manuscript
   * limit (D6) — orderings of one book are one book. Locked in bookVersions.test.ts.
   */
  bookVersions?: BookVersion[];
  /** Submission packages v26 — the named extras its packages can send (see `PackageExtra`). Absent = none yet. */
  extras?: PackageExtra[];
  /**
   * Versions v2 (D2) — the version new queries go out with ("In use"). Exactly one once any version exists, set in
   * ONE write that replaces the previous value. Absent on a pre-v2 manuscript; `lib/versionsV2.inUseId` then reads
   * the active package's version, else the newest live version.
   */
  inUseBookVersionId?: string;
  /**
   * Query letters v1 (6 Nov) — the letter new queries go out with when they are not sent as a package. Absent until the
   * writer chooses one; `lib/queryLetters.inUseLetter` then reads the active package's letter, else the newest live
   * letter. No backfill. Rules: `isValidId`, and the manuscript update allowlist.
   */
  inUseLetterId?: string;
  /** Versions v2 (D1) — the highest version number ever given, so a number is never reused after a delete. */
  bookVersionSeq?: number;
}

export enum ComponentType {
  QUERY_LETTER = "Query Letter",
  SYNOPSIS = "Synopsis",
  SAMPLE_PAGES = "Sample Pages",
  FULL_MANUSCRIPT = "Full Manuscript",
}

/**
 * A file kept with a manuscript. The BLOB lives in Cloud Storage at `storagePath`; this record is
 * the index entry the page lists, and it is a separate write that can succeed or fail on its own.
 *
 * ⚠️ TOP-LEVEL AT `users/{uid}/attachments/{id}`, mirroring versions and packages — NOT a
 * subcollection under the manuscript. `cascade.ts`'s `CascadeDoc.col` is a union of top-level
 * collections, and the manuscripts/{id}/notes subcollection was retired and default-denied.
 */
export interface Attachment {
  id: string;
  userId: string;
  manuscriptId: string;
  /** As the writer named it. NOT the document id — see `newAttachmentId`. */
  fileName: string;
  size: number;
  contentType: string;
  /** Composed only by `attachmentStoragePath`; the rules check it character for character. */
  storagePath: string;
  uploadedAt: string;
}

export interface ManuscriptVersion {
  id: string;
  manuscriptId: string;
  userId: string;
  componentType: ComponentType;
  versionName: string; // e.g. "QL v1", "QL v2"
  fileAttached: boolean; // attachment mock flag
  fileName?: string;
  createdDate: string; // ISO String
  /**
   * Query Letter versions only: the ids of the comps this letter mentions (comps v25).
   * ABSENT means "not recorded". `[]` means "recorded: mentions none". At most 12 (firestore.rules).
   */
  compIds?: string[];
  /**
   * Query letters v6 (5 Dec): what goes into the letter, in order ("Opens with the hook", "Short bio to close"). Absent means
   * not recorded, and the page shows the old `notes` ("How it's structured") as its one item until the first edit writes
   * this list. `notes` is never deleted. At most 24 items (firestore.rules); the client caps each at 2,000 characters.
   */
  includes?: string[];
  /** Query letters v6: a copy of the letter kept on the letter, BY NAME ONLY (at most 256), as `Query.sentLetterFile` is. */
  letterFile?: string;
  /** Query letters v6: when `letterFile` was attached (ISO). */
  letterFileAt?: string;
  contentDraft?: string; // the pasted/typed text body (reused as the v1 "Paste" content for text mode)
  // Authoring fields (redesign). `contentType` selects the mode: 'text' uses contentDraft, 'link' uses
  // contentLink; 'file' is reserved (v1 renders Attach-file as a disabled "coming soon" — no Storage).
  notes?: string;
  /**
   * ⚠️ `"ref"` IS THE FLOW PACK'S **NAME ONLY** MODE AND IS NOT `"link"`. `link` was a URL to
   * somewhere the text lives; `ref` records that the material exists elsewhere and names the file it
   * is in — the writer keeps a Word document and wants the register to say so. They are different
   * facts, so `ref` is added rather than `link` being quietly repurposed: reusing it would relabel
   * every stored URL as a filename on the day the register shipped.
   *
   * `file` stays reserved — ATTACH FILE renders visible-but-disabled (D2) because there is no
   * Firebase Storage in this app yet. See F-A.
   */
  contentType?: "text" | "link" | "file" | "ref";
  contentLink?: string;
  /**
   * Which BOOK version these pages come from (D2) — see `BookVersion`. **Sample pages only**: a
   * letter or a synopsis does not excerpt an ordering of the book, so the field is never offered on
   * one, and `bookVersionOf()` in lib/bookVersions.ts is the single reader that enforces it.
   *
   * ⚠️ THE APP RECORDS THE CLAIM; IT CANNOT VERIFY THE TEXT (D14). Nothing here checks that the
   * pasted pages match the named version, and nothing ever will — the modal says so in as many
   * words. Reported, not guaranteed.
   */
  bookVersionId?: string;
  /**
   * Put away — the archive model (broadsheet Ruling 2), and the reason there is no blocked delete.
   *
   * ⚠️ AN ARCHIVED MATERIAL STAYS RESOLVABLE BY EVERY PACKAGE THAT USES IT. That is the entire
   * point: the materials band lists Active only, while a package's slots resolve against the FULL
   * version list, so putting a letter away never turns a package that holds it into a package
   * missing one. Filtering both against the same set would make archiving indistinguishable from
   * deleting, which is the thing it exists to avoid.
   *
   * ⚠️ ABSENT MEANS ACTIVE — no backfill. See RecordStatus.
   */
  status?: RecordStatus;
  /**
   * Words in `contentDraft`, counted at WRITE time (flow pack D1).
   *
   * ⚠️ STORED, WHERE THE REST OF THIS PAGE DERIVES — and the exception is deliberate. Everything the
   * tracking dashboard shows is derived at read because it is a MEASUREMENT of live data that must
   * never drift from its source. A word count is not that: it is a property of one immutable blob of
   * text the writer pasted, it cannot change without an edit that rewrites it anyway, and deriving it
   * meant re-counting every material's whole body on every render of the register. `versionMeta()`
   * still derives it for legacy records that predate this field, so nothing is orphaned.
   *
   * Absent for `ref` and `file` materials — there is no text to count, and a stored `0` would state
   * that a document contains no words rather than that we have not read it (`deleteField()` on unset,
   * never a zero placeholder).
   */
  wordCount?: number;
  /**
   * Query letters v1 (6 Nov), letters only: the letter this one was written from ("A copy of …"), and what is different
   * from it, as one to eight short lines (as Versions' `BookVersion.parentId` / `changes`). Both absent on a letter
   * written before the page, and on a letter started from a blank page or a file (no parent).
   */
  parentId?: string;
  changes?: string[];
}

/**
 * Whether a record is in the working set or has been put away.
 *
 * ⚠️ ONE VOCABULARY FOR TWO COLLECTIONS, AND IT WAS ALREADY HALF WRITTEN. `SubmissionPackage.status`
 * has carried this exact union inline since the Package Builder; the broadsheet's archive model
 * needed the same idea for materials, so the union is NAMED rather than typed a second time. A
 * second inline copy is how two collections end up with "Retired" and "Archived" meaning the same
 * thing, and every filter then has to know which one it is looking at.
 *
 * ⚠️ ABSENT MEANS ACTIVE. Every material and every package written before this field existed has no
 * `status`, and backfilling one would be a write across the whole collection to state a default the
 * readers can already infer. `isRetired()` in lib/packagesOverview.ts is the one place that decides.
 */
export type RecordStatus = "Active" | "Retired";

/** One edition of a package, as it was: what it contained and when it started. */
export interface PackageEdition {
  n: number;
  /** Date-time the edition started (its package's createdDate for the 1st). */
  startedAt: string;
  /** Readable contents, e.g. "Query letter v3 · Synopsis v2 · Fast-paced opening". */
  summary: string;
  /** The material version ids it held — letter, then synopsis. */
  versions: string[];
  /** The slots themselves, so a past edition can be offered exactly (§A4). */
  queryLetterVersionId: string;
  synopsisVersionId: string;
  bookVersionId?: string;
  otherMaterials?: string;
  /** Submission packages v26 — the named extras it held (ids on the manuscript's `extras`). Their NAMES are in
   *  `otherMaterials` and in `summary`, frozen with the edition. Absent on an edition written before extras. */
  extraIds?: string[];
}

/**
 * Submission packages v26 — the twelve icons a package can wear, so it can be spotted in the Query Centre.
 * Outside the slot freeze, like the name and the note: an icon is filing, not a claim about what went.
 */
export const PACKAGE_ICONS = ["box", "crown", "globe", "flag", "feather", "flask", "star", "bolt", "heart", "compass", "pen", "key"] as const;
export type PackageIcon = typeof PACKAGE_ICONS[number];
/** Submission packages v39 — a package's colour, by key (lib/packagesV39 holds the names and hexes). The rules hold the same eight. */
export const PACKAGE_COLOUR_KEYS = ["harbour", "lake", "teal", "pine", "indigo", "plum", "slate", "charcoal"] as const;
export type PackageColour = typeof PACKAGE_COLOUR_KEYS[number];

/**
 * Submission packages v26 — a named extra: whatever an agency asks for that is not a letter, a synopsis or pages
 * ("Author bio", "Marketing plan"). Saved on the MANUSCRIPT so every one of its packages can tick it.
 * ⚠️ It replaces `SubmissionPackage.otherMaterials` as free text: a package ticks extras by id, and its
 *    `otherMaterials` is kept as the ticked extras' NAMES, joined — the one string the send flow, the edition
 *    engine and every query's frozen summary already read. So a query records which extras went, by name, as
 *    they were called on the day, and ticking one on a sent package starts its next edition.
 * `files` waits for Firebase Storage on dev (Phase 5 is stopped): absent until then.
 */
export interface PackageExtra {
  id: string;
  name: string;
  files?: MaterialFile[];
  /* Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, brief 2 Phase 5) — a supplementary material's
     own fields, all optional and never back-filled: an extra with only a name shows its name as its kind
     (lib/materialsLibrary `supKindOf`). The rules check `extras` only as a list of at most 60, so NO rules change. */
  /** "Author bio" | "Pitch sheet" | "Chapter outline" | "Series overview", or the writer's own words; at most 60 characters */
  kind?: string;
  /** what the writer wrote or pasted; at most 20,000 characters */
  text?: string;
  /** ISO time of the last save from the supplementary panel */
  updatedAt?: string;
}

/** An attached file (Submission packages v26, Phase 5 — not yet live: Storage is not set up on dev). */
export interface MaterialFile {
  name: string;
  size: number;
  path: string;
  addedAt: string;
}

export interface SubmissionPackage {
  id: string;
  manuscriptId: string;
  userId: string;
  packageName: string;
  /**
   * The three version slots. `""` is the UNFILLED sentinel — never an absent key, because
   * `isValidPackage` requires all three to be present. Single source: `UNFILLED_SLOT` /
   * `isSlotFilled` in `lib/packageMetrics.ts`.
   *
   * ⚠️ NONE IS REQUIRED TO EXIST (Submission packages v26, 25 Oct). A package can start empty ("Start from:
   * Empty") and be filled by dragging pieces in; it reads "Needs a letter" until it has one, and "Ready" once it
   * has a letter and a version. Letter-only and letter-plus-synopsis are still real submission shapes. The rule
   * used to require `queryLetterVersionId.size() >= 1` on create; it now only enforces the keys' presence.
   */
  queryLetterVersionId: string;
  synopsisVersionId: string;
  samplePagesVersionId: string;
  /**
   * Which ordering of the book this package is testing — a `BookVersion.id` on the manuscript.
   *
   * ⚠️ OPTIONAL, PERMANENTLY (D3). Every package written before this field has none, and a package
   * that has already gone out cannot gain one: `firestore.rules` freezes a sent package's slots, so
   * the writer cannot go back and say which shape it carried. `Not recorded` is therefore a
   * standing bucket rather than a transitional one, and every derivation downstream — the ledger,
   * `Requests by opening`, `Who holds what` — has to render it as its own row rather than folding
   * it into a known version or into a zero.
   *
   * ⚠️ THIS IS THE EDGE. Versions Part C wired sample material to version and left packages
   * version-blind; that edge moves here. A package's scorecard is now its own version's scorecard,
   * read directly rather than aggregated through whatever sample happened to be in the sample slot.
   */
  bookVersionId?: string;
  /**
   * The writer's own margin note about this package (Part F, D23).
   *
   * ⚠️ ONE NOTE, NOT A THREAD, and not timestamped entries. A log of notes would be a second
   * activity feed — the app already has one of those, and the Noteboard is where thinking out loud
   * belongs. This is a single field a writer overwrites.
   *
   * ⚠️ AND IT IS EDITABLE FOREVER, INCLUDING ON A SENT PACKAGE (D24) — which is why it is
   * deliberately OUTSIDE the freeze in `firestore.rules`. The three slots are frozen because a
   * package's CONTENTS are a claim about what an agent received; a note is not a claim about
   * anything the agent saw. It is the writer's own margin, and freezing it would mean a writer
   * could never record what they learned from the send that froze it.
   *
   * Absent means unwritten. Cleared by omitting the key, never by storing `""` — the convention
   * `otherMaterials` and `elevatorPitch` already follow.
   */
  note?: string;
  /** ISO stamp of the last note edit — the drawer's footer states it. Absent while there is no note. */
  noteEditedAt?: string;
  /**
   * ⚠️ THE LOCK, AND THE ONE PLACE THIS FEATURE STORES WHAT IT WOULD RATHER DERIVE.
   *
   * ISO stamp of the first time a query went out carrying this package. Absent = never sent = the
   * slots are freely editable. Present = the contents are frozen, and `Duplicate & edit` is the way
   * to a different combination.
   *
   * ⚠️ WHY STORED. Sent-ness is "some query holds this `packageId` and has gone out", and enforcement
   * has to happen in the Firestore rules — which can `get()` a document by path but cannot QUERY a
   * collection, and there is no reverse index from a package to its queries. So the derived form is
   * not expressible in the one place it must be enforced. The rule reads this field on `existing()`;
   * the app is its single writer.
   *
   * ⚠️ AND IT IS PERMANENT. A package that has gone to twelve agents cannot become editable again by
   * deleting the queries — what those agents received is a fact about the world, not about the
   * records still in the app. The cost is that a MIS-ATTACH also locks; `Duplicate & edit` is the
   * answer the design gives, and the alternative (clearing the stamp when the last attachment goes)
   * is a proposal in the report rather than a decision taken here.
   */
  firstSentAt?: string;
  /**
   * SUBMISSION PACKAGES v40: the package this one was made from ("New package from this"). Set on create only — the
   * rules keep it out of every update — so a copy and its original stay a pair, and Tracking & performance's Tests
   * can compare them. Absent on every package made from scratch.
   */
  copiedFromId?: string;
  /**
   * PACKAGE EDITIONS (docs/contracts/package-editions.md §C2, Part B 28 Sep). `edition` is the
   * current one, from 1; `editions` keeps every one oldest first, for ever, so a past edition can be
   * shown and offered in corrections. A change to a SENT package's contents — its letter, its
   * synopsis, its book version or its other materials — starts the next edition; a rename, the note,
   * or which package is "used for new queries" never does. Absent on a package written before
   * editions: read through `lib/packageEditions`, which treats it as its 1st edition.
   */
  edition?: number;
  editions?: PackageEdition[];
  /** When it was retired. `status` stays the switch; this is the date the card states. */
  retiredAt?: string;
  /**
   * ⚠️ FREE TEXT, AND DELIBERATELY NOT A FOURTH SLOT. One line per package for whatever an agency
   * asks for that is not one of the three above — a chapter outline, a pitch document, a writing CV.
   * It is prose the writer typed, NOT a reference to a saved `ManuscriptVersion`, so it cannot be
   * compared between packages, counted, ranked, or offered in a dropdown. Everything that
   * aggregates on this page keys off a version id; this has none, and that is why "Requests by
   * material" can never include it. Rendered in Caveat and only when filled, so it reads as a note
   * rather than as a fourth material.
   *
   * ⚠️ ABSENT WHEN EMPTY — omitted on create, `deleteField()` on update. Firestore rejects
   * `undefined`, and a stored `""` would be a claim that the writer answered the question.
   */
  otherMaterials?: string;
  /** Submission packages v26 — the named extras it sends, by id (the manuscript's `extras`). Contents, so frozen
   *  with the slots once sent; `otherMaterials` carries their names. Absent = written before extras. */
  extraIds?: string[];
  /** Submission packages v26 — its icon. Absent reads as "box". */
  icon?: PackageIcon;
  /** Submission packages v39 — its colour, by key. Absent reads as "harbour" (lib/packagesV39.colourOf). Filing, like the
   *  name and the icon: outside the lock. */
  colour?: PackageColour;
  status: RecordStatus;
  createdDate: string; // ISO String
}

export enum SubmissionStatus {
  OPEN = "Open",
  CLOSED = "Closed",
  UNKNOWN = "Unknown",
}

export enum SubmissionMethod {
  EMAIL = "Email",
  ONLINE_FORM = "Online Form",
  QUERY_MANAGER = "Query Manager",
  POST = "Post",
  /** Add agent v1 — any other way in ("Agency portal", …): the words are `Agent.submissionMethodOther` */
  OTHER = "Other",
}

/** One repeatable social handle on an agent — platform label + handle/URL. */
export interface AgentSocial {
  platform: string; // e.g. "X / Twitter", "Bluesky", "QueryTracker", "TikTok", "Other"
  handle: string; // handle or profile URL
}

export interface Agent {
  id: string;
  userId: string;
  name: string;
  agency: string;
  /** Add agent v1 — the writer has said they can't find the agency: set only on a named agent with no agency, and
   *  cleared when an agency is typed. Absent is the ordinary case. Never `false`: absence says it. */
  agencyUnknown?: true;
  email: string;
  website: string;
  // Optional location — simple stored fields (added in the v12 Edit Agent revision). The flag-icon
  // picker + territory tags are a later enhancement; these just hold the agent's country/city.
  country?: string;
  city?: string;
  twitter?: string;
  bluesky?: string;
  instagram?: string;
  // Arbitrary, repeatable social handles from the Add-Agent form. The four known platforms
  // (X / Twitter, Bluesky, Instagram) are ALSO mirrored into the discrete fields above for
  // back-compat with the agent-database display; QueryTracker / TikTok / Other live here only.
  socials?: AgentSocial[];
  genres: string[]; // multi-select genres
  mswlNotes: string;
  starRating?: 1 | 2 | 3 | 4 | 5; // absent = UNRATED — a distinct fact from any rating; never store 0
  submissionStatus: SubmissionStatus;
  // Absent = NOT STATED (a distinct fact from any number; the === 0 convention is retired —
  // absence, like starRating). Stored unit is weeks; a units picker is a follow-up.
  responseTimeWeeks?: number;
  // Absent = not stated; true = no response means rejection/close; false = they reply either way.
  noResponseMeansNo?: boolean;
  submissionMethod: SubmissionMethod;
  /** Add agent v1 — the words for `SubmissionMethod.OTHER` ("Agency portal"), up to 40 characters; absent = not given */
  submissionMethodOther?: string;
  materialsWanted: string[]; // e.g. ["Query Letter", "Synopsis", "First 10 pages"]
  dateAdded: string; // ISO String
  lastCheckedDate: string; // ISO string — when the writer last VERIFIED these details are still
  // accurate ("last checked", never "last edited"). Stamped at creation, because creating the
  // record is verifying it; edits must not move it. A deliberate "mark as checked" act is the
  // only other legitimate writer (UI not yet built — Tier 2).
  notes: string;
  agentNotes?: string;
  // Standing disposition set when logging a rejection: would you query this agent again (different MS)?
  requeryPreference?: "yes" | "maybe" | "no";
  // Set on agents created via Smart Import; surfaces them in the agent database for completion.
  importedNeedsReview?: boolean;
  // Lifecycle overlay, separate from `submissionStatus` (the agent's own open/closed availability):
  // a set-aside agent is one YOU'RE not pursuing — dropped from "who to query next" and the idle
  // bucket/Agents stat card, but all queries + history kept. Reversible (Bring back). Absent === active.
  setAside?: boolean;
  // Pinned to the top of the agents list (a "Pinned" group above every sort). Pure list ordering —
  // (Agent.pinned is STRIPPED — Tier 3+4 · Phase 9: never written by any UI, read only by the
  // retired agentsPage grouping. pinnedNoteId below is the live pinning concept. Legacy stored
  // values are inert: the type's absence means no typed path can carry the key any more.)
  // Agent photo, stored inline as a data URL (centre-cropped square, 256×256, JPEG q0.82 ≈ 15–30KB).
  // Deliberately NOT Firebase Storage — the agent doc carries it. Absent === the initials avatar.
  image?: string;
  // Contact list v11 (25 Sep): the date their list reopens, as the writer recorded it (the
  // editor's Closed state reveals the field; REMIND ME reads it). Absent = not recorded.
  reopensOn?: string;
  // When the writer last CHECKED the wishlist — wishlist-specific on purpose: `lastCheckedDate`
  // claims the whole record was verified, and "checked the wishlist" must not assert the email
  // and the window were too. Stamped when the wishlist is edited or CHECKED is pressed; absent =
  // never, which NEVER counts as stale (v11 §10).
  mswlCheckedAt?: string;
  // The note pinned to this agent's card, referencing a doc id in the per-agent `notes`
  // subcollection. One pin max. Absent — or dangling, once that note is deleted — means the card
  // preview falls back to the latest note.
  pinnedNoteId?: string;
  // DENORMALISED display cache — a deliberate, documented exception to derived-over-stored. The
  // card face shows a note preview, but notes live in a subcollection, so deriving it per card
  // would mean one listener per card. Safe because there is exactly ONE writer (the Agent list's
  // buffered Done commit, which posts/deletes notes through the same path), nothing derives
  // correctness from it (no status, count or task rule reads it), and it is a cache, not a fact.
  // Self-heals: opening an agent and pressing Done recomputes it against the resolved notes.
  // "" means "no notes"; absent means "never computed" (legacy/imported rows repair on next edit).
  notePreview?: string;
  // Provenance for ASSISTED-FILL values, keyed by the agent field they describe (mswlNotes /
  // responseTimeWeeks / materialsWanted): where the value was found + when. Written ONLY when a
  // found value is saved unedited, so a found fact is never indistinguishable from one the writer
  // verified/typed. NOTE: rides a parked firestore.rules edit (isValidAgent + the agent-update
  // allowlist) — saves carrying it are silently denied until that deploy lands (Nick's).
  fieldSources?: Record<string, { source: string; foundAt: string }>;
}

export interface CommunityAgent {
  id: string;
  name: string;
  agency: string;
  email: string;
  website: string;
  // Optional location — ISO 3166-1 alpha-2 `country` (see src/lib/territory.ts) + display-only
  // `city`. Absent === unknown (never null/""); populated during curation, never fabricated.
  country?: string;
  city?: string;
  twitter?: string;
  bluesky?: string;
  instagram?: string;
  genres: string[];
  mswlNotes: string;
  starRating: 1 | 2 | 3 | 4 | 5;
  submissionStatus: SubmissionStatus;
  responseTimeWeeks: number;
  noResponseMeansNo: boolean;
  submissionMethod: SubmissionMethod;
  materialsWanted: string[];
  dateAdded: string;
  lastCheckedDate: string;
  notes: string;
  agentNotes?: string;
  contributedByCount: number;
  lastVerifiedDate: string;
  dataSource: "seed" | "community";
  communityQueryCount: number;
}

/**
 * A material sent with a query, recording WHAT was sent — not just a label.
 * `type` + `quantity` turn "Sample Pages" into "50 pages" / "3 chapters" / "10,000 words".
 * Stored alongside legacy plain-string entries in the same array (backward-compatible union);
 * a structured item with no type/quantity is equivalent to its bare label.
 */
export interface QueryMaterial {
  material: string; // canonical name, e.g. "Query Letter" | "Synopsis" | "Sample Pages"
  type?: "pages" | "words" | "chapters" | "other";
  quantity?: number | string; // number for pages/words/chapters; free text when type === "other"
  /** To-do list v54 (D7): a sample from further in — where it started, and in which unit. ABSENT for a sample from the
   *  opening, so every earlier record and every new opening sample are the same shape. Read and written only through
   *  lib/sentSample (`sampleOfMaterials`, `sampleToMaterial`). */
  from?: number;
  fromUnit?: "chapter" | "page" | "word";
}

export enum QueryStatus {
  QUERIED = "Queried",
  PARTIAL_REQUESTED = "Partial Requested",
  PARTIAL_SENT = "Partial Sent",
  FULL_REQUESTED = "Full Requested",
  FULL_SENT = "Full Sent",
  REVISE_RESUBMIT = "Revise & Resubmit",
  OFFER = "Offer",
  REJECTED = "Rejected",
  WITHDRAWN = "Withdrawn",
  NO_RESPONSE = "No Response",
  /**
   * Query actions v1 (K6) — the revised manuscript has gone back after a revise-and-resubmit. The
   * agent's court, like Full Sent; a status of its own so the record says "resubmitted" rather
   * than folding a second read into a first.
   */
  RESUBMITTED = "Resubmitted",
  /** Query actions v1 (K6) — the writer accepted this agent's offer. Terminal. */
  SIGNED = "Signed",
}

export interface Query {
  id: string;
  userId: string;
  manuscriptId: string;
  agentId: string;
  packageId: string; // Links to active SubmissionPackage
  status: QueryStatus;
  dateSent?: string; // ISO String; absent for provisional (undated) imported queries
  personalisationNotes: string;
  sendMethod: SubmissionMethod;
  nudgeDate?: string; // ISO String or date (when they plan to nudge)
  lastNudgeSentDate?: string; // ISO String when they actually nudged
  responseDeadline?: string; // Computed or explicit response expectation date (ISO String)
  materialsWanted?: (string | QueryMaterial)[]; // Materials sent with the query. Legacy entries are plain strings ("Sample Pages"); new entries are structured QueryMaterial ("50 pages"). Backward-compatible union — readers must route every item through formatQueryMaterial().
  ifNoResponse?: string; // Preference if no response by deadline: "Remind me to nudge" | "Mark as no response automatically" | "Do nothing"
  partialRequestedDate?: string;
  partialSentDate?: string;
  fullRequestedDate?: string;
  fullSentDate?: string;
  rejectedDate?: string; // DERIVED by recomputeQuery (sole writer): when the query closed by
  // rejection — the final rung's time as ISO; absent otherwise, and for provisional-dated
  // imports. Feeds the packageMetrics reply-time maths (Tier 3 · Phase 3).
  rejectionType?: string; // Edit-form rejection category, e.g. "Form rejection"
  agentComments?: string; // Edit-form free-text notes about the agent's response

  // Written by RecordResponseModal on a Revise & Resubmit — the agent's revision guidance.
  rrNotes?: string;

  // Written by RecordResponseModal when logging a rejection
  rejectionFeedbackType?: "form" | "standard" | "detailed";
  rejectionFeedbackText?: string;
  rejectionReflection?: string; // private — never shown in stats
  rejectionLesson?: string; // "anything you'd do differently?" — private note to future self
  rejectedFromStatus?: QueryStatus; // the status held immediately before rejection (e.g. Full Sent → "full declined")

  // Written by recordResponse (the single response path) and validated by the Firestore rules, but
  // previously undeclared here. The date-like fields hold Firestore Timestamps at runtime and are
  // read through date-coercion helpers, so they're typed loosely; the rest are strings.
  responseReceivedAt?: any; // Timestamp | string — DERIVED by recomputeQuery (sole writer): when
  // the agent FIRST acted, from the earliest incoming rung of the activity log. Absent when no
  // dated response exists. Legacy stamped values heal on the query's next recompute.
  lastStatusChange?: any; // Timestamp | string — DERIVED by recomputeQuery (sole writer): the
  // most recent status-bearing rung's own time; absent for provisional-dated imports. Legacy
  // stamped values heal on the query's next recompute (Tier 3 · Phase 4).
  expectedSendDate?: any; // Timestamp | string — partial/full: when the materials are due out
  sendReminderDate?: any; // Timestamp | string — self-reminder to send materials / resubmit
  offerDate?: any; // Timestamp | string
  offerResponseDeadline?: any; // Timestamp | string
  /** v152.2 §7 — a pass taken off as recorded by mistake: the reply date restarts from this day (YYYY-MM-DD), not the send */
  replyRestartedOn?: string;
  offerNotes?: string;
  closingReason?: string; // internal token: noResponseAfterWindow | withdrew | agentClosedSubmissions | other
  closingNotes?: string;
  materialsRequestedType?: string; // pages | words | chapters | other
  materialsRequestedQuantity?: string | number;
  fullVersionSent?: string; // Full Requested — which draft of the full is going out

  // Display-only revision counter — derived from the activity log by recomputeQuery (1 + count
  // of R&R → Full Sent resubmissions). DELIBERATELY separate from `status`: the "(v2)" marker is
  // rendered from this, never folded into the status string, so every `status === FULL_SENT`
  // comparison keeps working. Absent or 1 means the first/only send; >= 2 renders "(v2)" etc.
  revisionRound?: number;

  // Derived by recomputeQuery: true once any agent-acting activity (partial/full/R&R/offer/
  // rejected received) exists in the log. THE source for "Responses Received" — boolean, so each
  // query counts at most once regardless of pipeline stage. Absent on un-migrated docs.
  hasAgentResponded?: boolean;

  /* ⚠️ QUERY ACTIONS v1 (27 Sep) — every field below is written by the query drawer and is FLAT,
     because a nested map meets the nested-allowlist denial in firestore.rules. Absent means "not
     recorded", never a default. See reports/query-actions-v1/RECON.md §2. */
  /**
   * Versions v2 (D3) — the BOOK version recorded for this query: stamped when it is logged (the package's version,
   * else the manuscript's in-use one), or set by "Which version went?" / Change. Absent on every query logged before
   * v2 and on imports; `lib/versionsV2.resolveQueryVersion` then works it out (D4) or reports it unrecorded.
   *
   * ⚠️ REVERSES "NOTHING HERE IS STORED ON A QUERY" (queryVersions.ts D5), by the Versions v2 ruling. And it is
   * PAYLOAD, NEVER A DETERMINANT: `recomputeQuery` does not read it.
   */
  bookVersionId?: string;
  /** What went out, as it went out (P4): never read back from the live package. */
  sentPackageId?: string;
  sentMaterials?: string;
  sentVersions?: string[];
  /** Query letters v5 — the file of the letter this query went with, kept BY NAME ONLY (no upload; the file stays where
   *  the writer keeps it). Optional; absent means none noted. firestore.rules: string, at most 256. */
  sentLetterFile?: string;
  /* PACKAGE EDITIONS (docs/contracts/package-editions.md §C3, 28 Sep) — how the materials were
     recorded, for life. Flat, like everything above. Absent on a query written before editions:
     read through `sentRecordOf` (lib/queryActions/sentRecord.ts), which is the one reader and
     supplies the migration's own defaults, so an unmigrated query reads exactly as a migrated one. */
  /** `'package'` · `'individual'` · `'unrecorded'` (imported, or not known). */
  sentHow?: "package" | "individual" | "unrecorded";
  /** Set only when `sentHow === 'package'`, beside `sentPackageId`. */
  sentPackageEdition?: number;
  /** Set only when `sentHow === 'individual'` and the writer started from a package, then changed a piece. */
  basedOnPackageId?: string;
  basedOnPackageEdition?: number;
  /** For "based on" only: `"Sample: first 3 chapters → first 10 pages"`. */
  sentChanges?: string[];
  /** Set when the writer corrected what was sent; `sentCorrectedFrom` is the old summary. */
  sentCorrectedAt?: string;
  sentCorrectedFrom?: string;
  /** The package's name as it was on the day it was sent — set only when `sentHow === 'package'`
      (Part B; before it the name rode in `sentMaterials`' prefix, which readers fall back to). */
  sentPackageName?: string;
  /** The label of the last materials sent, e.g. "First 50 pages" — the date is the rung's. */
  lastSentLabel?: string;
  /** Logged as a second query to an agent this book was sent to before. */
  requery?: boolean;
  /** A requested partial's section: where it starts, in which unit, and whether a synopsis too. */
  requestFrom?: number;
  requestFromUnit?: "chapter" | "page" | "word";
  requestSynopsis?: boolean;
  /** "Consider closing on" — after a nudge. `no_response_close` derives from it. */
  closePlan?: string;
  /** This query's own answer to "does no reply mean no?", overriding the agent's guidelines. */
  nrmnOverride?: boolean;
  /** On each OTHER live query when one agent offers: the offering query, told?, and their reply. */
  offerRefQueryId?: string;
  offerTold?: boolean;
  offerReply?: "wait" | "full" | "aside" | "offer";
  offerToldOn?: string;
  /** The offer call. */
  offerCall?: "none" | "booked" | "done";
  offerCallOn?: string;
  /** Closed as withdrawn with a reminder to tell the agent; false until they are told. */
  withdrawTold?: boolean;
  /** Closed because the agent stopped taking queries: when to look again. */
  agentRecheckOn?: string;
}

/**
 * The drawer's structured event keys (brief K5). Stamped on every Activity the query drawer writes,
 * in BOTH stores, so a label is read from the key rather than matched out of a sentence. Older rows
 * carry none and fall back to text matching.
 */
export type EventKey =
  | "query_sent" | "requery_sent"
  | "partial_requested" | "full_requested" | "rr_requested"
  | "partial_sent" | "full_sent" | "resubmitted"
  | "pass" | "offer" | "offer_call" | "offer_accepted" | "offer_declined" | "signed"
  /** Query Centre v152.1: you told other agents about an offer (a step, never a status; Nick wants it in the feed) */
  | "offer_told"
  | "nudge_sent"
  | "closed_no_reply" | "withdrawn" | "withdrawn_on_offer" | "closed_agent_gone"
  | "late_reply_reopened" | "entry_corrected"
  /** import review v1: the import's one feed event (lib/importEvent) — about a manuscript, never a query */
  | "imported";

export enum ActivityType {
  STATUS_CHANGED = "Status Changed",
  NUDGE_SENT = "Nudge Sent",
  // The writer's OFFER DECISIONS (journey-logic pass P3 — Nick's Option A). ACCEPTED is
  // non-status (the query keeps its historical OFFER status); DECLINED carries
  // resultingStatus WITHDRAWN so recomputeQuery — the single writer of derived state —
  // closes the query from the one honest log node.
  OFFER_ACCEPTED = "Offer Accepted",
  OFFER_DECLINED = "Offer Declined",
  QUERY_SENT = "Query Sent",
  MATERIALS_SENT = "Materials Sent",
  AGENT_ADDED = "Agent Added",
  AGENT_UPDATED = "Agent Updated",
  AGENT_DELETED = "Agent Deleted",
  MANUSCRIPT_ADDED = "Manuscript Added",
  MANUSCRIPT_UPDATED = "Manuscript Updated",
  MANUSCRIPT_DELETED = "Manuscript Deleted",
}

export interface Activity {
  id: string;
  userId: string;
  queryId: string;
  manuscriptId: string;
  activityType: ActivityType;
  description: string;
  date: string; // ISO String
  details: string; // details about selection ("QL v2 + Syn v4", agent quote, etc.)
  // The QueryStatus this event produced, stamped at append time by every status-bearing write
  // (query sent, response recorded, materials sent). Query status/dates/flags are DERIVED from
  // these by recomputeQuery — never from parsing description strings. Absent on non-status
  // events (agent added, nudge, …) and on pre-migration records.
  resultingStatus?: QueryStatus;
  /** The id of this row's entry in the query's own log, where the two ids differ (fix-delete-entry). */
  logEntryId?: string;
  /**
   * Which BOOK version this send carried (D3) — see `BookVersion`. Present only on a `Full Sent` /
   * `Partial Sent` event; no other activity type takes one.
   *
   * ⚠️ PAYLOAD, NEVER A DETERMINANT. `recomputeQuery` does not read it and must not: a version
   * annotates an event, it does not decide a status. That is the whole reason the feature could be
   * built without touching the derivation.
   */
  bookVersionId?: string;
  /** Query actions v1 — see `EventKey`. */
  eventKey?: EventKey;
  /* ── Feed wording v1: the subject a housekeeping row is about, CARRIED, never parsed out of `description` ──
     All optional and born ABSENT (never null or ""): every row written before this pack has none. */
  /** the agent's name (absent when the agent has none), or the manuscript's title */
  subjectName?: string;
  /** the agent's agency; absent on a manuscript row */
  subjectAgency?: string;
  /** a rename: the name (or title) before the save */
  previousName?: string;
  /** a delete: how many queries went with it; absent at zero */
  removedQueries?: number;
  /** an update: the GROUPS the save changed (lib/feedChange), never field names */
  changed?: string[];
  /** an update that moved a status: the new value ("Open", "Closed", "Ready to Query") */
  changedTo?: string;
  /** one row for a sweep of several agents: how many */
  batchCount?: number;
  /** Feed wording v1.1: the agent a housekeeping row is about, by id, so the feed can link the name to its card (never
   *  found from the name). Absent on every row written before, and on manuscript rows (they carry `manuscriptId`). */
  subjectId?: string;
  /** Feed wording v1.1: a "told other agents" step's feed row carries its count, as its log step does (never read back
   *  out of `description`). Absent on every told row written before. */
  toldCount?: number;
  /**
   * Feed live v1: the moment the writer did this in the app, a full ISO datetime. Stamped ONCE, at create, by the one
   * helper (lib/recordedAt `recordedNow`) on every LIVE write; an edit or a correction never changes it, and a HISTORIC
   * write (an import, a backfill) never has one. The feed places and clocks a row by it (`feedAt`).
   * ⚠️ PLACEMENT ONLY: nothing derives a query's status or dates from it — `date` stays the real day.
   */
  recordedAt?: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  queryId: string;
  entryText: string;
  createdAt: string; // ISO String
}

/**
 * A user-authored note — the first STORED, user-originated object in the app (everything in the
 * to-do system is otherwise derived). Lives in its own owner-scoped collection and is read by the
 * desk, the To-do list and (later) Fortnight from that single source — never denormalised onto
 * query/agent records.
 *
 * Dates are ISO strings (matching the rest of the per-user collections), split by granularity:
 *  · dueDate — date-only "YYYY-MM-DD" (BrandDatePicker-native). Optional; with one, the note is also
 *    a To-do task. Day-granular so overdue/due-today is a clean string compare, no timezone drift.
 *  · createdAt / updatedAt / doneAt — full ISO datetime strings (new Date().toISOString()).
 * Every ACTIVE (not-done) note lives on the desk — there is no separate "pinned" flag.
 */
/* ⚠️ THE DASHBOARD DESK NOTES (`Note`, the separate `notes` collection, NotesLab) keep their own three papers: their
   rules require one of these three on every write. Corkboard v2 gave the Corkboard's notes (`UserTask`) five new
   papers; the old three are kept here as `LegacyNoteColour` and read through lib/noteboard's one mapping. */
export type LegacyNoteColour = "pink" | "sage" | "yellow";
export type DeskNoteColour = LegacyNoteColour;
/** Corkboard v2: the five papers, Butter · Blush · Powder · Sand · Stone. No green: the brand has none. */
export type NoteColour = "butter" | "blush" | "powder" | "sand" | "stone";
/** What a stored note may carry: a new paper, or one of the old three (mapped when read, never rewritten). */
export type StoredNoteColour = NoteColour | LegacyNoteColour;

export interface Note {
  id: string;
  userId: string;
  text: string;
  colour: DeskNoteColour;
  dueDate: string | null; // "YYYY-MM-DD" — optional; with a date the note is also a task
  done: boolean;
  doneAt: string | null; // full ISO datetime, stamped on completion
  createdAt: string; // full ISO datetime
  updatedAt: string; // full ISO datetime
}

export interface DismissedTask {
  id: string;
  userId: string;
  taskType: string;
  relatedRecordId: string;
  dismissedDate: string; // ISO String
  resurfaceDate?: string; // ISO String
  dismissType: "permanent" | "fixed snooze" | "custom date";
}

/**
 * ⚠️ WHY A TASK WAS RAISED, RECORDED WHERE IT IS RAISED (QC-chassis round, Phase 2).
 *
 * `nudge_overdue` has TWO feeders and one type: a first chase, and a check-in the writer booked
 * on a query they have already nudged. The second is not a nudge at all — it is a silence the app
 * has chased once — and the five categories put it in Gone quiet rather than Nudges.
 *
 * ⚠️ THE DISCRIMINATOR IS RECORDED, NOT RE-INFERRED. It lives on the QUERY (`lastNudgeSentDate`),
 * and every surface that wanted the distinction was going to have to reach for the query and work
 * it out again — the same fact derived in four places, which is how two of them come to disagree.
 * The derivation that raises the task has the query in hand and knows the answer; it says so here,
 * once, and the card carries it.
 *
 * Absent is a legitimate reading, not a gap: most task types have exactly one reason for existing
 * and say nothing. A consumer treats absence as "no distinction to draw".
 */
export type TaskReason =
  /** `nudge_overdue` raised on a query never chased — the ordinary first nudge */
  | "nudge-first"
  /** `nudge_overdue` on a query already chased — the writer's booked check-in came round */
  | "nudge-again"
  /** `no_response_close` — the stated window passed and nothing came back */
  | "no-reply";

export interface Task {
  id: string;
  priority: "urgent" | "overdue" | "suggested";
  title: string;
  description: string;
  manuscriptTitle: string;
  context: string;
  relatedRecordId: string;
  taskType: string;
  actionLabel: string;
  actionPath: string; // routing state context
  /** why this task exists, where its type alone cannot say — see `TaskReason` */
  reason?: TaskReason;
}

/**
 * TaskFlag — the user's STANCE on a DERIVED task (snooze / commit / skip / resolve). Never a task
 * itself (that's `UserTask`); never a copy of the derived task — it points at one by its components.
 * The doc id is a deterministic composite of {taskType, queryId|agentId, rule}, but those stay
 * FIELDS too, so a future change to id-derivation is a migration, not an extinction. Absorbs the
 * old `dismissedTasks` collection. Dates are ISO strings (codebase convention).
 */
export interface TaskFlag {
  id: string;
  userId: string;
  taskType: string;
  queryId?: string;
  agentId?: string;
  rule?: string; // housekeeping rule key (batch fixes)
  snoozedUntil?: string; // ISO — hidden until this instant (a far-future value = muted indefinitely)
  snoozeCount: number;
  committedDate?: string; // "YYYY-MM-DD" — Today's list. A POINTER, never a copy.
  skippedAt?: string; // ISO
  resolvedAt?: string; // ISO — when the gap was closed (feeds "cleared today")
}

/**
 * UserTask — a task the WRITER wrote (the only stored, user-originated to-do object). Lives in the
 * generic `users/{uid}/tasks` collection so the To-do "Your tasks" column AND the per-record
 * "View tasks" popover (Queries Hub / Contact List) read ONE store. Owner is nullable — an
 * unattached task floats — so at most one of queryId/agentId/manuscriptId is set (all optional).
 */
/**
 * The two NATURES of a user-created item are DERIVED from `dueDate`: absent = a NOTE (pinned,
 * dateless, nothing chases you), present = a TASK (dated, joins the work). `surfaceOffset` is an
 * IN-APP surfacing lead — how early a dated task joins Today's list, derived at render from
 * dueDate. It is NOT a notification: there is no reminder delivery (no push, no email); nothing
 * fires, it only decides when the card appears on Today's list.
 */
export type SurfaceOffset = "on-day" | "day-before" | "week-before";

/* ⚠️ TAGS (tasks-pages P4 types · P5 model). User-owned labels applied to notes and tasks.
   Labels are LOWERCASE, no spaces, unique per user; colour comes from the FIXED palette of the
   existing family tones — assigned at creation, changeable, never free-form. Owned on the USER
   doc (the mutedTaskRules pattern: small, listener-free); items carry tag IDS. Deleting a tag
   detaches it from items and never deletes the items. */
export type TagColour = "pink" | "sage" | "butter" | "latte" | "parchment";

export interface TagDef {
  id: string;
  label: string;
  colour: TagColour;
}

export interface UserTask {
  id: string;
  userId: string;
  text: string;
  // notes-and-tasks: the optional detail line beneath the title (task detail / a note's second line).
  detail?: string;
  done: boolean;
  completedAt?: string; // ISO — stamped when done
  createdAt: string; // ISO
  updatedAt: string; // ISO
  queryId?: string;
  agentId?: string;
  manuscriptId?: string;
  // notes-and-tasks: the in-app surfacing lead for a dated task — how early it joins Today's list
  // (on the day / a day early / a week early). Derived-over-stored at render; NEVER a notification.
  surfaceOffset?: SurfaceOffset;
  // tasks-pages P4/P5: applied tag IDS (the defs live on the user doc). Survive note↔task
  // conversion untouched — the date is the door, the tags are the luggage.
  tags?: string[];
  /* The note's paper — one of the three the Noteboard offers. Reuses `NoteColour`, which the
     dashboard post-its have used since they shipped; the mockup's three colours are that union
     exactly, and a second union naming the same three would be two lists to keep in step.
     ⚠️ OPTIONAL, AND ABSENCE IS NOT A COLOUR. A note written before the field existed has none,
     and yellow is applied when it is READ (lib/noteboard.noteColour) rather than written to it —
     a migration would be inventing a choice the writer never made. Meaningless on a dated task;
     nothing outside the Noteboard reads it. */
  colour?: StoredNoteColour;
  /* Corkboard v2: kept first on the Corkboard, in every sort and on top of its pile. Optional; absent = not pinned. */
  pinned?: boolean;
  /* board-optimise P7: minutes from the fixed ladder (lib/todoEstimate) — the pack's one
     addition to user-facing task state, justified in that file's head. Optional; absent means
     absent, and the Today head sums only what carries one. */
  estimateMin?: number;
  // The day a reminder resurfaces — ISO date, NO time ("YYYY-MM-DD"). Every Stage-6 reminder (door
  // check-back, nudge remind-me, response-window) is a date-triggered task, so this is load-bearing,
  // not decoration: unset = a plain to-do; set = surfaces (and renders overdue) on that day. Dates
  // are INPUT, not derived state — nothing auto-fires; a due date only surfaces, never writes.
  dueDate?: string;
  // Today's-list commitment — ISO date-only "YYYY-MM-DD". The task's OWN scheduling on its own
  // document (never a taskFlag — those are stances on DERIVED tasks). Set = committed to that day's
  // list (rolls over once if the day passes); absent = not committed. Input, never derived.
  committedDate?: string;
  /* To-do list v50 — the task's checklist, in order: each step's words and whether it is ticked. Optional; absent
     means no steps. The workspace's "Add a step" appends, a tick flips `done`, and the footer counts them. The whole
     list is written each time (a list, never a map keyed by index, so an order change cannot corrupt it). */
  steps?: TaskStep[];
}

/** To-do list v50 — one step on an own task's checklist */
export interface TaskStep { text: string; done: boolean }
