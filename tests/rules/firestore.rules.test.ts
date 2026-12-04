/**
 * Firestore Security Rules — integration tests.
 *
 * Runs entirely against the local Firestore emulator (firebase emulators:exec --only firestore).
 * Zero contact with dev or prod data.
 *
 * Run:  npm run test:rules
 *
 * Coverage:
 *   - Ownership isolation: all per-user collections block cross-user reads/writes and unauthenticated access
 *   - Field validation: valid fixtures pass; invalid values and disallowed fields are rejected
 *   - affectedKeys: update attempts with fields outside the allowlist are rejected
 *   - communityAgents: intended model + open-create finding surfaced
 *   - notes / tasks / taskFlags / genreSuggestions: owner scoping, closed shapes, enum values and
 *     update allowlists — including the tasks committedDate update, FIXED and flipped to
 *     assertSucceeds on 6 Aug 2026 (it was a silent denial of every Today's-list commit; the
 *     round trip and a still-denied out-of-list field are both covered)
 *   - /test/connection: public read allowed, write blocked
 *   - /waitlist, /counters: hard deny
 *
 * FINDINGS:
 *   FINDING-1 (FIXED): communityAgents create/delete are now admin-only (isAdmin() UID in
 *     firestore.rules). Regular users can no longer inject agents into the shared pool; the client
 *     seed write (seedCommunityAgentsIfEmpty) no-ops for non-admin uids. Reads stay open, and the
 *     +1 contributedByCount popularity bump stays open but hard-narrowed (no other field, no jump).
 *   FINDING-2 (FIXED): resultingStatus in isValidActivity() now enforces the QueryStatus enum.
 *     Bogus values are rejected; the three flipped tests confirm this.
 */

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestContext,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  getDocs,
  collection,
  query,
  where,
} from 'firebase/firestore';
import { beforeAll, afterAll, afterEach, describe, it } from 'vitest';

// ─── Test environment ────────────────────────────────────────────────────────

const __dirname = dirname(fileURLToPath(import.meta.url));
const RULES_PATH = resolve(__dirname, '../../firestore.rules');
const PROJECT_ID = 'demo-scriptally-test';

const ALICE = 'alice-uid';
const BOB   = 'bob-uid';
// MUST match the isAdmin() UID literal in firestore.rules and ADMIN_UID in src/lib/seedCommunityAgents.ts.
const ADMIN = 'r8kbaKbmguNfaoJTb9wH4BetJab2';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(RULES_PATH, 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

// ─── Context helpers ──────────────────────────────────────────────────────────

const adminCtx   = () => testEnv.authenticatedContext(ADMIN);
const aliceCtx   = () => testEnv.authenticatedContext(ALICE);
const bobCtx     = () => testEnv.authenticatedContext(BOB);
const unauthed   = () => testEnv.unauthenticatedContext();

// Write data that bypasses rules (admin SDK path — for pre-seeding update tests)
const asAdmin = (fn: (ctx: ReturnType<typeof testEnv.unauthenticatedContext>) => Promise<void>) =>
  testEnv.withSecurityRulesDisabled(fn);

// ─── Valid fixture factories ──────────────────────────────────────────────────

const validUser = (uid = ALICE) => ({
  id: uid,
  name: 'Alice Writer',
  email: 'alice@example.com',
  plan: 'Free',
  trialStartDate: '2026-01-01T00:00:00.000Z',
  subscriptionStatus: 'trialing',
});

const validManuscript = (uid = ALICE) => ({
  id: 'ms-1',
  userId: uid,
  title: 'My Novel',
  genre: 'Literary Fiction',
  ageCategory: 'Adult',
  wordCount: 90000,
  logline: 'A story.',
  comps: [],
  status: 'Querying',
  statusChangedDate: '2026-01-01T00:00:00.000Z',
});

const validVersion = (uid = ALICE) => ({
  id: 'v-1',
  manuscriptId: 'ms-1',
  userId: uid,
  componentType: 'Query Letter',
  versionName: 'QL v1',
  fileAttached: false,
  createdDate: '2026-01-01T00:00:00.000Z',
});

const validPackage = (uid = ALICE) => ({
  id: 'pkg-1',
  manuscriptId: 'ms-1',
  userId: uid,
  packageName: 'Package A',
  queryLetterVersionId: 'v-1',
  synopsisVersionId: 'v-2',
  samplePagesVersionId: 'v-3',
  status: 'Active',
  createdDate: '2026-01-01T00:00:00.000Z',
});

const validAgent = (uid = ALICE) => ({
  id: 'agent-1',
  userId: uid,
  name: 'Sarah Latham',
  agency: 'Curtis Brown',
  email: '',
  website: '',
  genres: [],
  mswlNotes: '',
  starRating: 3,
  submissionStatus: 'Open',
  responseTimeWeeks: 12,
  noResponseMeansNo: false,
  submissionMethod: 'Email',
  materialsWanted: [],
  dateAdded: '2026-01-01T00:00:00.000Z',
  lastCheckedDate: '2026-01-01T00:00:00.000Z',
  notes: '',
});

const validQuery = (uid = ALICE) => ({
  id: 'q-1',
  userId: uid,
  manuscriptId: 'ms-1',
  agentId: 'agent-1',
  packageId: 'pkg-1',
  status: 'Queried',
  sendMethod: 'Email',
});

const validActivity = (uid = ALICE) => ({
  id: 'act-1',
  userId: uid,
  queryId: 'q-1',
  manuscriptId: 'ms-1',
  activityType: 'Status Changed',
  description: 'Status changed to Queried',
  date: '2026-01-01T00:00:00.000Z',
  details: '',
});

const validNestedActivity = () => ({
  type: 'status_change',
  createdAt: '2026-01-01T00:00:00.000Z',
  note: 'Status changed',
});

/**
 * The nested store's CURRENT full shape — every field any live writer sets, derived by reading the
 * write paths rather than assumed from the audit:
 *   type/resultingStatus/createdAt/note/queryId/agentName/manuscriptTitle
 *       db.tsx logDoc (:2152), updateQueryStatus (:2340), recordMaterialsSent (:2463),
 *       saveQueryEdits.ts (:126), smartImportCommit.ts (:216)
 *   dateProvisional  smartImportCommit.ts:222 (true) - saveQueryEdits.ts:161 (false on a date edit)
 *   reminderDate     logNudge.ts:133
 *   replyWeeks       agentReply.ts (read from legacy rows; new rows write replyDate)
 */
const currentNestedActivity = () => ({
  type: 'Partial Requested',
  resultingStatus: 'Partial Requested',
  createdAt: '2026-01-01T00:00:00.000Z',
  note: 'Agent asked for the first fifty pages',
  queryId: 'q-1',
  agentName: 'Eleanor Hart',
  manuscriptTitle: 'My Novel',
  dateProvisional: false,
  reminderDate: '2026-02-01T00:00:00.000Z',
  replyWeeks: 8,
});

/**
 * The MIGRATION-HEAL shape — four fields, no queryId/agentName/manuscriptTitle
 * (migrateDerivedStatus.ts:117). One of exactly two shapes ever written across all 117 revisions
 * of the four writer files, so this is what older rows on a real account look like.
 *
 * IT MUST STAY *EDITABLE*, not merely creatable. saveQueryEdits.ts:167 patches rungs with
 * batch.update, and db.tsx's move (:3084) and correction-restore (:2985) write back whatever they
 * read — so an allowlist narrower than real data denies those paths on legacy rows, silently.
 */
const legacyNestedActivity = () => ({
  type: 'Queried',
  resultingStatus: 'Queried',
  createdAt: '2026-01-01T00:00:00.000Z',
  note: 'Status reconciled during derived-status migration',
});

/**
 * `type` IS NOT A QueryStatus AND MUST NEVER TAKE THE ENUM CHECK. Four non-enum values are
 * load-bearing — 'Nudge sent' (logNudge.ts:86), 'Holding reply' (agentReply.ts LEGACY_HOLDING_NESTED_TYPE),
 * 'Offer accepted'/'Offer declined' (offerDecision.ts:28-29) — and QueryTimeline.tsx:280,304
 * FILTERS on them to render the nudge and holding-reply rows. Enum-constraining `type` would deny
 * every nudge, holding reply and offer decision AND blank those rows. The enum belongs on
 * `resultingStatus`, which these two shapes correctly omit (neither is status-bearing).
 */
const nudgeNestedActivity = () => ({
  type: 'Nudge sent',
  createdAt: '2026-01-01T00:00:00.000Z',
  note: 'Follow-up reminder set for 1 Feb',
  queryId: 'q-1',
  agentName: 'Eleanor Hart',
  reminderDate: '2026-02-01T00:00:00.000Z',
});

const holdingReplyNestedActivity = () => ({
  type: 'Holding reply',
  createdAt: '2026-01-01T00:00:00.000Z',
  note: 'They expect to reply within 8 weeks',
  queryId: 'q-1',
  agentName: 'Eleanor Hart',
  replyWeeks: 8,
});


const validJournalEntry = (uid = ALICE) => ({
  id: 'je-1',
  userId: uid,
  queryId: 'q-1',
  entryText: 'This rejection hurts.',
  createdAt: '2026-01-01T00:00:00.000Z',
});

const validDismissedTask = (uid = ALICE) => ({
  id: 'dt-1',
  userId: uid,
  taskType: 'nudge_overdue',
  relatedRecordId: 'q-1',
  dismissedDate: '2026-01-01T00:00:00.000Z',
  dismissType: 'permanent',
});

// isValidUserNote uses the `== null` pattern for dueDate/doneAt, which ERRORS on an absent key —
// so the valid shape carries both keys explicitly (null when dateless), exactly as the app writes.
const validUserNote = (uid = ALICE) => ({
  id: 'note-1',
  userId: uid,
  text: 'Ring the bookshop about the launch table.',
  colour: 'sage',
  dueDate: null,
  done: false,
  doneAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

// Minimal valid UserTask — every optional field (detail, completedAt, record scope, dueDate,
// surfaceOffset, committedDate) is guarded by hasAny in the rules, so absence is fine.
const validUserTask = (uid = ALICE) => ({
  id: 'task-1',
  userId: uid,
  text: 'Follow up with the printers',
  done: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const validTaskFlag = (uid = ALICE) => ({
  id: 'full_requested__q-1',
  userId: uid,
  taskType: 'full_requested',
  queryId: 'q-1',
  snoozeCount: 0,
});

const validGenreSuggestion = (uid = ALICE) => ({
  id: `${uid}__cosy-horror`,
  normalisedLabel: 'cosy-horror',
  label: 'Cosy Horror',
  userId: uid,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const validCommunityAgent = () => ({
  id: 'ca-1',
  name: 'Jane Doe',
  agency: 'BigLit Agency',
  email: '',
  website: '',
  genres: [],
  mswlNotes: '',
  starRating: 3,
  submissionStatus: 'Open',
  responseTimeWeeks: 12,
  noResponseMeansNo: false,
  submissionMethod: 'Email',
  materialsWanted: [],
  dateAdded: '2026-01-01T00:00:00.000Z',
  lastCheckedDate: '2026-01-01T00:00:00.000Z',
  notes: '',
  contributedByCount: 0,
  lastVerifiedDate: '2026-01-01T00:00:00.000Z',
  dataSource: 'seed',
  communityQueryCount: 0,
});

// ─── /test/connection ─────────────────────────────────────────────────────────

describe('/test/connection', () => {
  it('allows unauthenticated read', async () => {
    const db = unauthed().firestore();
    await assertSucceeds(getDoc(doc(db, 'test', 'connection')));
  });

  it('blocks unauthenticated write', async () => {
    const db = unauthed().firestore();
    await assertFails(setDoc(doc(db, 'test', 'connection'), { ok: true }));
  });
});

// ─── /users/{userId} ──────────────────────────────────────────────────────────

describe('/users/{userId}', () => {
  it('owner can create their doc', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(setDoc(doc(db, 'users', ALICE), validUser(ALICE)));
  });

  it('owner can read their doc', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(getDoc(doc(db, 'users', ALICE)));
  });

  it('owner can delete their doc', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(deleteDoc(doc(db, 'users', ALICE)));
  });

  it('owner can update allowed fields (name, onboardingComplete)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE), {
        ...validUser(ALICE),
        name: 'Alice Updated',
        onboardingComplete: true,
      })
    );
  });

  it('owner can set onboardingComplete: false', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE), {
        ...validUser(ALICE),
        onboardingComplete: false,
      })
    );
  });

  it('rejects onboardingComplete with a non-boolean', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE), { ...validUser(ALICE), onboardingComplete: 'yes' })
    );
  });

  it('rejects update with a field outside the affectedKeys allowlist', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    // `isAdmin` is not in the allowlist — update must be rejected
    await assertFails(
      updateDoc(doc(db, 'users', ALICE), {
        ...validUser(ALICE),
        isAdmin: true,
      })
    );
  });

  /**
   * ⚠️ A CLIENT MAY NOT CHANGE ITS OWN `plan`, and these are the tests that say so.
   *
   * `plan` is allowlisted and `isValidUser` checks only that the VALUE is 'Free' | 'Pro' — so
   * 'Pro' was a perfectly legal write from the browser, and two surfaces made it for real (the
   * public /pricing page's upgrade button, and the CSV importer's `user` row type). The guard is
   * an equality clause: `incoming().plan == existing().plan`.
   *
   * ⚠️ THE VALID-VALUE CASE IS THE ONE THAT MATTERS. A test asserting only that an INVALID plan
   * is rejected would pass just as happily with the guard deleted, because `isValidUser` already
   * rejects it. Free → Pro is the write that has to fail.
   */
  it('rejects a plan change, even to a valid plan value', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE)); // seeded 'Free'
    });
    const db = aliceCtx().firestore();
    await assertFails(updateDoc(doc(db, 'users', ALICE), { plan: 'Pro' }));
  });

  it('rejects a plan change smuggled alongside an allowlisted field', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(updateDoc(doc(db, 'users', ALICE), { name: 'Alice Author', plan: 'Pro' }));
  });

  it('rejects a downgrade too — the direction is not the point, the writer is', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), { ...validUser(ALICE), plan: 'Pro' });
    });
    const db = aliceCtx().firestore();
    await assertFails(updateDoc(doc(db, 'users', ALICE), { plan: 'Free' }));
  });

  it('still allows an ordinary update that carries an UNCHANGED plan', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    // The counterpart: the guard must not break whole-document writes, which is why it is an
    // equality clause rather than a removal of `plan` from the allowlist.
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE), { name: 'Alice Author', plan: 'Free' }));
  });

  it('still allows an update that touches only allowlisted fields', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE), { name: 'Alice Author' }));
  });

  // ── Smart Import entitlement subdoc: users/{uid}/private/entitlement is owner-readable but
  //    NO client can write or delete it (server/admin-SDK only). ──
  it('owner can read their entitlement subdoc', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'private', 'entitlement'), { smartImportFreeUsed: true });
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(getDoc(doc(db, 'users', ALICE, 'private', 'entitlement')));
  });

  it('client cannot create the entitlement subdoc', async () => {
    const db = aliceCtx().firestore();
    await assertFails(setDoc(doc(db, 'users', ALICE, 'private', 'entitlement'), { smartImportFreeUsed: true }));
  });

  it('client cannot update the entitlement subdoc', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'private', 'entitlement'), { smartImportFreeUsed: true });
    });
    const db = aliceCtx().firestore();
    await assertFails(updateDoc(doc(db, 'users', ALICE, 'private', 'entitlement'), { smartImportFreeUsed: false }));
  });

  it('client cannot delete the entitlement subdoc (survives a user-doc delete-recreate)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'private', 'entitlement'), { smartImportFreeUsed: true });
    });
    const db = aliceCtx().firestore();
    await assertFails(deleteDoc(doc(db, 'users', ALICE, 'private', 'entitlement')));
  });

  it('blocks cross-user read of the entitlement subdoc', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'private', 'entitlement'), { smartImportFreeUsed: true });
    });
    const db = bobCtx().firestore();
    await assertFails(getDoc(doc(db, 'users', ALICE, 'private', 'entitlement')));
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    const db = bobCtx().firestore();
    await assertFails(getDoc(doc(db, 'users', ALICE)));
  });

  it('blocks cross-user write', async () => {
    const db = bobCtx().firestore();
    await assertFails(setDoc(doc(db, 'users', ALICE), validUser(ALICE)));
  });

  it('blocks unauthenticated read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE));
    });
    await assertFails(getDoc(doc(unauthed().firestore(), 'users', ALICE)));
  });

  it('blocks unauthenticated write', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'users', ALICE), validUser(ALICE))
    );
  });
});

// ─── /users/{userId}/manuscripts ─────────────────────────────────────────────

describe('/users/{userId}/manuscripts', () => {
  it('owner can create a valid manuscript', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'manuscripts', 'ms-1'), validManuscript(ALICE))
    );
  });

  it('rejects manuscript with an invalid status', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'manuscripts', 'ms-1'), {
        ...validManuscript(ALICE),
        status: 'Under Offer', // not a valid enum value
      })
    );
  });

  it('owner can list manuscripts', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(getDocs(collection(db, 'users', ALICE, 'manuscripts')));
  });

  it('rejects update with disallowed field', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'manuscripts', 'ms-1'), validManuscript(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'manuscripts', 'ms-1'), {
        ...validManuscript(ALICE),
        userId: BOB, // userId not in affectedKeys — also breaks isValidManuscript userId check
      })
    );
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'manuscripts', 'ms-1'), validManuscript(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'manuscripts', 'ms-1')));
  });

  it('blocks unauthenticated read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'manuscripts', 'ms-1'), validManuscript(ALICE));
    });
    await assertFails(getDoc(doc(unauthed().firestore(), 'users', ALICE, 'manuscripts', 'ms-1')));
  });

  it('the notes subcollection is RETIRED — even the owner is denied, all ops (Tier 2 · Phase 6)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'manuscripts', 'ms-1'), validManuscript(ALICE));
      // A legacy note, seeded rules-free — the orphaned data the retirement leaves in place.
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'manuscripts', 'ms-1', 'notes', 'n-1'), {
        text: 'a legacy jotting',
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    });
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'manuscripts', 'ms-1', 'notes', 'n-2'), {
        text: 'a new jotting',
        createdAt: '2026-01-01T00:00:00.000Z',
      })
    );
    await assertFails(getDoc(doc(db, 'users', ALICE, 'manuscripts', 'ms-1', 'notes', 'n-1')));
    await assertFails(deleteDoc(doc(db, 'users', ALICE, 'manuscripts', 'ms-1', 'notes', 'n-1')));
  });

  /**
   * ⚠️ `setting` AND `series` — the Manuscripts page's hero facts (v12), under Nick's ruling of
   * 25 Sep: optional strings at logline's cap (2048), cleared by omitting the key, and nothing else
   * joins the allowlist with them.
   *
   * ⚠️ BOTH HALVES WERE WRONG BEFORE, IN OPPOSITE DIRECTIONS, AND BOTH ARE ASSERTED. An UPDATE
   * carrying either key was DENIED by the allowlist — the affectedKeys gotcha, which is why the edit
   * dialog shipped writing them as a separate second write — while a CREATE carrying either was
   * ACCEPTED with no type check at all, because `isValidManuscript` had no clause for them and no
   * trailing hasOnly. Run against the pre-ruling rules, every case below except the coverUrl
   * witness is red.
   */
  describe('setting and series (Manuscripts v12 hero facts)', () => {
    const msDoc = (ctx: RulesTestContext, id = 'ms-1') =>
      doc(ctx.firestore(), 'users', ALICE, 'manuscripts', id);
    const seed = (extra: Record<string, unknown> = {}) =>
      asAdmin(async (ctx) => {
        await setDoc(msDoc(ctx), { ...validManuscript(ALICE), ...extra });
      });

    for (const field of ['setting', 'series'] as const) {
      it(`an update adding ${field} is allowed`, async () => {
        await seed();
        await assertSucceeds(updateDoc(msDoc(aliceCtx()), { [field]: 'West Cork, today' }));
      });

      it(`an update clearing ${field} by omitting the key is allowed`, async () => {
        await seed({ [field]: 'West Cork, today' });
        await assertSucceeds(updateDoc(msDoc(aliceCtx()), { [field]: deleteField() }));
      });

      it(`${field} at logline's cap (2048) is allowed, and one character past it is denied`, async () => {
        await seed();
        const ctx = aliceCtx();
        await assertSucceeds(updateDoc(msDoc(ctx), { [field]: 'x'.repeat(2048) }));
        await assertFails(updateDoc(msDoc(ctx), { [field]: 'x'.repeat(2049) }));
      });

      it(`a non-string ${field} is denied — on update AND on create`, async () => {
        await seed();
        const ctx = aliceCtx();
        await assertFails(updateDoc(msDoc(ctx), { [field]: 42 }));
        await assertFails(
          setDoc(msDoc(ctx, 'ms-2'), { ...validManuscript(ALICE), id: 'ms-2', [field]: 42 })
        );
      });
    }

    it("both facts ride ONE write beside a base-field edit — the edit dialog's single payload", async () => {
      await seed();
      await assertSucceeds(
        updateDoc(msDoc(aliceCtx()), {
          title: 'Harbour of Glass',
          setting: 'West Cork, today',
          series: 'The Harbour books',
        })
      );
    });

    it('the allowlist grew by exactly these two — a declared-but-unlisted field (coverUrl) is still denied', async () => {
      await seed();
      await assertFails(updateDoc(msDoc(aliceCtx()), { coverUrl: 'https://example.com/cover.jpg' }));
    });
  });

  /**
   * Comparable titles v46 — the manuscript's period and setting, which comps are matched against. Closed sets for
   * the period and the kind of place, a capped string for the country; each cleared by omitting the key.
   */
  describe('period and setting (Comparable titles v46)', () => {
    const msDoc = (ctx: RulesTestContext, id = 'ms-1') =>
      doc(ctx.firestore(), 'users', ALICE, 'manuscripts', id);
    const seed = (extra: Record<string, unknown> = {}) =>
      asAdmin(async (ctx) => {
        await setDoc(msDoc(ctx), { ...validManuscript(ALICE), ...extra });
      });

    it('all three ride one update, and each clears by omitting the key', async () => {
      await seed();
      const ctx = aliceCtx();
      await assertSucceeds(updateDoc(msDoc(ctx), { period: 'Contemporary', settingCountry: 'Ireland', settingKind: 'Coastal' }));
      await assertSucceeds(updateDoc(msDoc(ctx), { period: deleteField(), settingCountry: deleteField(), settingKind: deleteField() }));
    });

    it('a period or a kind of place outside its set is denied', async () => {
      await seed();
      const ctx = aliceCtx();
      await assertFails(updateDoc(msDoc(ctx), { period: 'Medieval' }));
      await assertFails(updateDoc(msDoc(ctx), { settingKind: 'Mountain' }));
    });

    it('a country past 80 characters, or not a string, is denied', async () => {
      await seed();
      const ctx = aliceCtx();
      await assertSucceeds(updateDoc(msDoc(ctx), { settingCountry: 'x'.repeat(80) }));
      await assertFails(updateDoc(msDoc(ctx), { settingCountry: 'x'.repeat(81) }));
      await assertFails(updateDoc(msDoc(ctx), { settingCountry: 42 }));
    });
  });
});

// ─── /users/{userId}/versions ────────────────────────────────────────────────

describe('/users/{userId}/versions', () => {
  it('owner can create a valid version', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'versions', 'v-1'), validVersion(ALICE))
    );
  });

  it('rejects version with invalid componentType', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'versions', 'v-1'), {
        ...validVersion(ALICE),
        componentType: 'Cover Letter', // not a valid enum value
      })
    );
  });

  it('blocks cross-user write', async () => {
    await assertFails(
      setDoc(doc(bobCtx().firestore(), 'users', ALICE, 'versions', 'v-1'), validVersion(ALICE))
    );
  });

  it('blocks unauthenticated read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'versions', 'v-1'), validVersion(ALICE));
    });
    await assertFails(getDoc(doc(unauthed().firestore(), 'users', ALICE, 'versions', 'v-1')));
  });
});

// ─── /users/{userId}/packages ────────────────────────────────────────────────

describe('/users/{userId}/packages', () => {
  it('owner can create a valid package', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'packages', 'pkg-1'), validPackage(ALICE))
    );
  });

  it('rejects package with invalid status', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'packages', 'pkg-1'), {
        ...validPackage(ALICE),
        status: 'Draft', // not a valid enum value
      })
    );
  });

  // Submission packages v39 (L2): a package's colour is one of eight keys, stored by key, never a hex; filing, so a
  // package that has gone out can still be re-coloured.
  it('v39: accepts each of the eight colour keys, and refuses any other value', async () => {
    const db = aliceCtx().firestore();
    for (const colour of ['harbour', 'lake', 'teal', 'pine', 'indigo', 'plum', 'slate', 'charcoal']) {
      await assertSucceeds(setDoc(doc(db, 'users', ALICE, 'packages', `pkg-${colour}`), { ...validPackage(ALICE), id: `pkg-${colour}`, colour }));
    }
    for (const colour of ['red', '#1d4b63', 'Harbour', '', 7]) {
      await assertFails(setDoc(doc(db, 'users', ALICE, 'packages', 'pkg-bad'), { ...validPackage(ALICE), id: 'pkg-bad', colour }));
    }
  });

  it('v39: a sent package can be re-coloured, but only to one of the eight', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'packages', 'pkg-1'), { ...validPackage(ALICE), firstSentAt: '2026-10-01T00:00:00.000Z' });
    });
    const ref = doc(aliceCtx().firestore(), 'users', ALICE, 'packages', 'pkg-1');
    await assertSucceeds(updateDoc(ref, { colour: 'plum' }));
    await assertFails(updateDoc(ref, { colour: 'crimson' }));
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'packages', 'pkg-1'), validPackage(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'packages', 'pkg-1')));
  });
});

// ─── /users/{userId}/agents ──────────────────────────────────────────────────

describe('/users/{userId}/agents', () => {
  it('owner can create a valid agent', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE))
    );
  });

  it('rejects agent with invalid submissionStatus', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        ...validAgent(ALICE),
        submissionStatus: 'Maybe',
      })
    );
  });

  // Edit Agent · Prompt 1 — "Not set" response time (the relaxed isValidAgent rule).
  it('accepts an agent created with responseTimeWeeks ABSENT ("Not set")', async () => {
    const db = aliceCtx().firestore();
    const { responseTimeWeeks, ...noResponseTime } = validAgent(ALICE);
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), noResponseTime)
    );
  });

  it('accepts an update that deleteField()s responseTimeWeeks ("Not set")', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        responseTimeWeeks: deleteField(),
      })
    );
  });

  it('still rejects a non-negative-int violation when responseTimeWeeks IS present', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        ...validAgent(ALICE),
        responseTimeWeeks: -3,
      })
    );
  });

  it('rejects an UPDATE that sets an invalid submissionStatus', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        submissionStatus: 'Maybe',
      })
    );
  });

  it('the STRIPPED pinned flag is denied on update (off-allowlist since Tier 3+4 · Phase 9)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), { pinned: true })
    );
  });

  it('rejects agent with invalid requeryPreference', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        ...validAgent(ALICE),
        requeryPreference: 'never',
      })
    );
  });

  it('owner can update allowed fields', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        ...validAgent(ALICE),
        notes: 'Great agent.',
        starRating: 5,
      })
    );
  });

  it('rejects update that changes userId (not in affectedKeys)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE));
    });
    const db = aliceCtx().firestore();
    // `userId` is not in the agent update affectedKeys list
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'agents', 'agent-1'), {
        ...validAgent(ALICE),
        userId: BOB,
      })
    );
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'agents', 'agent-1')));
  });

  it('blocks unauthenticated write', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'users', ALICE, 'agents', 'agent-1'), validAgent(ALICE))
    );
  });
});

// ─── /users/{userId}/queries ─────────────────────────────────────────────────

describe('/users/{userId}/queries', () => {
  it('owner can create a valid query', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'queries', 'q-1'), validQuery(ALICE))
    );
  });

  it('rejects query with camelCase status (enum must be exact)', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'queries', 'q-1'), {
        ...validQuery(ALICE),
        status: 'partialRequested', // camelCase — should be 'Partial Requested'
      })
    );
  });

  it('rejects query with invalid sendMethod', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'queries', 'q-1'), {
        ...validQuery(ALICE),
        sendMethod: 'Fax',
      })
    );
  });

  it('owner can update rejectedDate as an ISO string (the derived close-by-rejection date)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1'), validQuery(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'queries', 'q-1'), { rejectedDate: '2026-03-01T10:00:00.000Z' })
    );
  });

  it('rejects a non-string rejectedDate', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1'), validQuery(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'queries', 'q-1'), { rejectedDate: 42 })
    );
  });

  it('owner can update query status', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1'), validQuery(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'queries', 'q-1'), {
        ...validQuery(ALICE),
        status: 'Full Requested',
      })
    );
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1'), validQuery(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'queries', 'q-1')));
  });

  it('blocks unauthenticated read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1'), validQuery(ALICE));
    });
    await assertFails(getDoc(doc(unauthed().firestore(), 'users', ALICE, 'queries', 'q-1')));
  });

  describe('/queries/{queryId}/activity (nested)', () => {
    it('owner can create nested activity', async () => {
      const db = aliceCtx().firestore();
      await assertSucceeds(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          validNestedActivity()
        )
      );
    });

    it('blocks cross-user nested activity read', async () => {
      await asAdmin(async (ctx) => {
        await setDoc(
          doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          validNestedActivity()
        );
      });
      await assertFails(
        getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'))
      );
    });

    /*
     * ─── The authoritative store's shape (audit, 26 Aug 2026) ────────────────────────────
     * This subcollection is what recomputeQuery derives status and every pipeline date from
     * (subcollectionDocToDerivable, recomputeQuery.ts:31). Its validator checked three fields,
     * restricted no keys, and never looked at resultingStatus — while the DISPLAY projection
     * beside it (/users/{uid}/activities) enforced the full ten-value enum. The store that
     * DECIDES status was the loose one; the store that merely SHOWS it was strict.
     */

    it('rejects an unknown field on create', async () => {
      const db = aliceCtx().firestore();
      await assertFails(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          { ...validNestedActivity(), bogus: 1 }
        )
      );
    });

    it('rejects an unknown field on update', async () => {
      await asAdmin(async (ctx) => {
        await setDoc(
          doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          validNestedActivity()
        );
      });
      await assertFails(
        updateDoc(
          doc(aliceCtx().firestore(), 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          { bogus: 1 }
        )
      );
    });

    it('rejects a resultingStatus outside the QueryStatus enum', async () => {
      const db = aliceCtx().firestore();
      await assertFails(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          { ...validNestedActivity(), resultingStatus: 'Offer Pending' }
        )
      );
    });

    it('rejects a non-string type', async () => {
      const db = aliceCtx().firestore();
      await assertFails(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          { ...validNestedActivity(), type: 7 }
        )
      );
    });

    it('rejects a non-string resultingStatus', async () => {
      const db = aliceCtx().firestore();
      await assertFails(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          { ...validNestedActivity(), resultingStatus: 7 }
        )
      );
    });

    it('allows the current full shape — every field a live writer sets', async () => {
      const db = aliceCtx().firestore();
      await assertSucceeds(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nested-1'),
          currentNestedActivity()
        )
      );
    });

    it('allows a legacy migration-heal row to be created AND edited', async () => {
      await asAdmin(async (ctx) => {
        await setDoc(
          doc(ctx.firestore(), 'users', ALICE, 'queries', 'q-1', 'activity', 'act-legacy-1'),
          legacyNestedActivity()
        );
      });
      const db = aliceCtx().firestore();
      await assertSucceeds(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-legacy-2'),
          legacyNestedActivity()
        )
      );
      // The saveQueryEdits patch shape (:155-167) applied over a legacy row — the exact path an
      // over-narrow allowlist would deny silently.
      await assertSucceeds(
        updateDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-legacy-1'),
          { type: 'Partial Requested', resultingStatus: 'Partial Requested', dateProvisional: false }
        )
      );
    });

    it('allows the nudge and holding-reply shapes — their non-enum type is load-bearing', async () => {
      const db = aliceCtx().firestore();
      await assertSucceeds(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-nudge-1'),
          nudgeNestedActivity()
        )
      );
      await assertSucceeds(
        setDoc(
          doc(db, 'users', ALICE, 'queries', 'q-1', 'activity', 'act-holding-1'),
          holdingReplyNestedActivity()
        )
      );
    });

  });
});

// ─── /users/{userId}/activities ──────────────────────────────────────────────

describe('/users/{userId}/activities', () => {
  it('owner can create a valid activity', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE))
    );
  });

  it('rejects activity with invalid activityType', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), {
        ...validActivity(ALICE),
        activityType: 'Email Sent', // not a valid enum value
      })
    );
  });

  it('owner can update allowed activity fields', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), {
        ...validActivity(ALICE),
        description: 'Updated description',
      })
    );
  });

  it('rejects activity update with a bogus resultingStatus (enum enforced — FINDING-2 fixed)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), {
        ...validActivity(ALICE),
        resultingStatus: 'not-a-real-status',
      })
    );
  });

  it('accepts activity update with a valid resultingStatus enum value', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), {
        ...validActivity(ALICE),
        resultingStatus: 'Queried',
      })
    );
  });

  it('accepts activity update with resultingStatus: "Revise & Resubmit" (ampersand in enum)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), {
        ...validActivity(ALICE),
        resultingStatus: 'Revise & Resubmit',
      })
    );
  });

  it('rejects activity update with field outside affectedKeys allowlist', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'activities', 'act-1'), {
        ...validActivity(ALICE),
        secretField: 'injected',
      })
    );
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'activities', 'act-1')));
  });

  it('blocks unauthenticated write', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'users', ALICE, 'activities', 'act-1'), validActivity(ALICE))
    );
  });
});

// ─── /users/{userId}/activity (RETIRED legacy store — Tier 3 · Phase 7) ──────

describe('/users/{userId}/activity (retired legacy store)', () => {
  const legacyDoc = () => ({
    type: 'status_change',
    createdAt: '2026-01-01T00:00:00.000Z',
    note: 'Status changed',
  });

  it('the store is retired — even the OWNER is denied, all ops (default-deny)', async () => {
    await asAdmin(async (ctx) => {
      // A legacy row, seeded rules-free — the orphaned data the retirement leaves in place.
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'activity', 'tl-1'), legacyDoc());
    });
    const db = aliceCtx().firestore();
    await assertFails(setDoc(doc(db, 'users', ALICE, 'activity', 'tl-2'), legacyDoc()));
    await assertFails(getDoc(doc(db, 'users', ALICE, 'activity', 'tl-1')));
    await assertFails(deleteDoc(doc(db, 'users', ALICE, 'activity', 'tl-1')));
  });

  it('cross-user and unauthenticated access stay denied too', async () => {
    await assertFails(
      setDoc(doc(bobCtx().firestore(), 'users', ALICE, 'activity', 'tl-1'), legacyDoc())
    );
    await assertFails(getDoc(doc(unauthed().firestore(), 'users', ALICE, 'activity', 'tl-1')));
  });
});

// ─── /users/{userId}/journalEntries ──────────────────────────────────────────

describe('/users/{userId}/journalEntries', () => {
  it('owner can create a valid journal entry', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'journalEntries', 'je-1'), validJournalEntry(ALICE))
    );
  });

  it('rejects journal entry with empty entryText', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'journalEntries', 'je-1'), {
        ...validJournalEntry(ALICE),
        entryText: '', // minimum 1 char
      })
    );
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'journalEntries', 'je-1'), validJournalEntry(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'journalEntries', 'je-1')));
  });
});

// ─── /users/{userId}/dismissedTasks ─────────────────────────────────────────

describe('/users/{userId}/dismissedTasks', () => {
  it('owner can create a valid dismissed task', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'dismissedTasks', 'dt-1'), validDismissedTask(ALICE))
    );
  });

  it('rejects dismissedTask with invalid dismissType', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'dismissedTasks', 'dt-1'), {
        ...validDismissedTask(ALICE),
        dismissType: 'ignore', // not a valid enum value
      })
    );
  });

  it('blocks cross-user write', async () => {
    await assertFails(
      setDoc(doc(bobCtx().firestore(), 'users', ALICE, 'dismissedTasks', 'dt-1'), validDismissedTask(ALICE))
    );
  });
});

// ─── /users/{userId}/notes (desk notes / dated tasks) ───────────────────────

describe('/users/{userId}/notes', () => {
  it('owner can create a valid note (dueDate/doneAt present as null — the app always writes them)', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(setDoc(doc(db, 'users', ALICE, 'notes', 'note-1'), validUserNote(ALICE)));
  });

  it('rejects a note with an invalid colour (enum is pink | sage | yellow)', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'notes', 'note-1'), { ...validUserNote(ALICE), colour: 'butter' })
    );
  });

  it('rejects a note with a field outside the closed shape', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'notes', 'note-1'), { ...validUserNote(ALICE), pinned: true })
    );
  });

  it('a create MISSING the dueDate key is denied — the `== null` pattern needs the key present', async () => {
    // Documents the sharp edge (see isValidUserTask's completedAt comment in firestore.rules):
    // rules error on absent-key access, so the app writes dueDate: null for dateless notes.
    const db = aliceCtx().firestore();
    const { dueDate, ...missingDueDate } = validUserNote(ALICE);
    await assertFails(setDoc(doc(db, 'users', ALICE, 'notes', 'note-1'), missingDueDate));
  });

  it('owner can update allowlisted fields (text · done · doneAt · updatedAt)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'notes', 'note-1'), validUserNote(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'notes', 'note-1'), {
        text: 'Ring the bookshop — table confirmed.',
        done: true,
        doneAt: '2026-01-02T09:00:00.000Z',
        updatedAt: '2026-01-02T09:00:00.000Z',
      })
    );
  });

  it('rejects an update touching createdAt (outside the update allowlist)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'notes', 'note-1'), validUserNote(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'notes', 'note-1'), { createdAt: '2020-01-01T00:00:00.000Z' })
    );
  });

  it('owner can list their notes', async () => {
    await assertSucceeds(getDocs(collection(aliceCtx().firestore(), 'users', ALICE, 'notes')));
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'notes', 'note-1'), validUserNote(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'notes', 'note-1')));
  });

  it('blocks unauthenticated write', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'users', ALICE, 'notes', 'note-1'), validUserNote(ALICE))
    );
  });
});

// ─── /users/{userId}/tasks (UserTask — the canonical stored to-do object) ───

describe('/users/{userId}/tasks', () => {
  it('owner can create a valid minimal task', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(setDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE)));
  });

  it('owner can create a task WITH dueDate, surfaceOffset and committedDate (all in the create shape)', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), {
        ...validUserTask(ALICE),
        dueDate: '2026-02-14',
        surfaceOffset: 'day-before',
        committedDate: '2026-02-13',
      })
    );
  });

  it('rejects a create with an invalid surfaceOffset (enum is on-day | day-before | week-before)', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { ...validUserTask(ALICE), surfaceOffset: 'fortnight-before' })
    );
  });

  it('rejects a create with a non-string committedDate', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { ...validUserTask(ALICE), committedDate: 42 })
    );
  });

  it('rejects a create with a field outside the closed shape', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { ...validUserTask(ALICE), priority: 'high' })
    );
  });

  it('owner can update allowlisted fields (text · done · completedAt · updatedAt)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), {
        text: 'Printers chased.',
        done: true,
        completedAt: '2026-01-03T12:00:00.000Z',
        updatedAt: '2026-01-03T12:00:00.000Z',
      })
    );
  });

  /* ⚠️ FLIPPED (To-do list v50, 6 Nov 2026): the link was create-only input; the workspace links and unlinks an existing
     task ("+ Link an agent or query", the chip's ✕), so queryId and agentId are updatable now. */
  it('allows an update linking a task to a query and an agent (To-do v50)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { queryId: 'q-9', agentId: 'a-9', updatedAt: '2026-11-06T10:00:00.000Z' })
    );
  });

  it('allows a checklist of steps, and refuses a non-list or more than 50 (To-do v50)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { steps: [{ text: 'Reread it', done: true }, { text: 'Cut the second half', done: false }], updatedAt: '2026-11-06T10:00:00.000Z' })
    );
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { steps: 'Reread it', updatedAt: '2026-11-06T10:00:00.000Z' })
    );
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { steps: Array.from({ length: 51 }, (_, i) => ({ text: `Step ${i}`, done: false })), updatedAt: '2026-11-06T10:00:00.000Z' })
    );
  });

  /* ⚠️ REVERSED BY CORKBOARD v2 (6 Nov, Nick's ruling): a note's link (agent, query or manuscript) can change after
     it is made, so the three link fields are updatable. This case used to assert the opposite ("record scope is
     create-only input"). */
  it('Corkboard v2: an update may change or clear the link (queryId · agentId · manuscriptId)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), { ...validUserTask(ALICE), agentId: 'a-1' });
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { queryId: 'q-9', agentId: deleteField() }));
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { manuscriptId: 'ms-2', queryId: deleteField() }));
    await assertFails(updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { agentId: 7 }));
  });

  /* CB14 — the five papers and pin to top, with the old three still valid */
  it('Corkboard v2: accepts the five papers and the old three, refuses anything else', async () => {
    const db = aliceCtx().firestore();
    for (const colour of ['butter', 'blush', 'powder', 'sand', 'stone', 'yellow', 'pink', 'sage']) {
      await assertSucceeds(setDoc(doc(db, 'users', ALICE, 'tasks', `t-${colour}`), { ...validUserTask(ALICE), id: `t-${colour}`, colour }));
    }
    await assertFails(setDoc(doc(db, 'users', ALICE, 'tasks', 't-green'), { ...validUserTask(ALICE), id: 't-green', colour: 'green' }));
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { colour: 'powder' }));
    await assertFails(updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { colour: 'chartreuse' }));
  });

  it('Corkboard v2: pinned is a bool, on create and on update', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(setDoc(doc(db, 'users', ALICE, 'tasks', 't-pin'), { ...validUserTask(ALICE), id: 't-pin', pinned: true }));
    await assertFails(setDoc(doc(db, 'users', ALICE, 'tasks', 't-pin2'), { ...validUserTask(ALICE), id: 't-pin2', pinned: 'yes' }));
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE, 'tasks', 't-pin'), { pinned: deleteField() }));
    await assertSucceeds(updateDoc(doc(db, 'users', ALICE, 'tasks', 't-pin'), { pinned: true }));
  });

  /**
   * ⚠️ WAS A KNOWN BUG — FIXED AND FLIPPED (6 Aug 2026).
   *
   * committedDate is client-updated post-create: Today's-list commit/uncommit (ToDoPage
   * toggleToday) and FocusFlow's Monday seeding both route through db.tsx updateUserTask. The
   * allowlist omitted it, so every one of those writes was denied SILENTLY — updateUserTask
   * swallowed the error and the optimistic patch rolled back on the next snapshot, which is the
   * worst shape a permission bug can take: committing a task to Today appeared to work, then
   * quietly undid itself.
   *
   * Held for two days behind two artefact locks pinning the old string. All three halves landed
   * together, and this assertion is the one that matters — it proves the WRITE succeeds, not
   * merely that a string appears in a file.
   */
  it("a Today's-list commit — update {committedDate, updatedAt} — is ALLOWED", async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), {
        committedDate: '2026-08-04',
        updatedAt: '2026-08-04T10:00:00.000Z',
      })
    );
  });

  it('…and UNCOMMITTING — clearing committedDate — is allowed too (the round trip, not half of it)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), {
        ...validUserTask(ALICE), committedDate: '2026-08-04',
      });
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), {
        committedDate: deleteField(),
        updatedAt: '2026-08-04T11:00:00.000Z',
      })
    );
  });

  it('a field OUTSIDE the allowlist is still denied — the list did not become permissive', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertFails(
      updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { userId: BOB })
    );
  });

  it('blocks cross-user read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE));
    });
    await assertFails(getDoc(doc(bobCtx().firestore(), 'users', ALICE, 'tasks', 'task-1')));
  });

  it('blocks unauthenticated write', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'users', ALICE, 'tasks', 'task-1'), validUserTask(ALICE))
    );
  });
});

// ─── /users/{userId}/taskFlags (stances on derived tasks) ───────────────────

describe('/users/{userId}/taskFlags', () => {
  it('owner can create a valid flag', async () => {
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'taskFlags', 'full_requested__q-1'), validTaskFlag(ALICE))
    );
  });

  it('rejects a flag with a field outside the closed shape', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'taskFlags', 'full_requested__q-1'), { ...validTaskFlag(ALICE), sneaky: true })
    );
  });

  it('rejects a negative snoozeCount', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'taskFlags', 'full_requested__q-1'), { ...validTaskFlag(ALICE), snoozeCount: -1 })
    );
  });

  it('rejects a committedDate over 16 chars (date-only strings, never datetimes)', async () => {
    const db = aliceCtx().firestore();
    await assertFails(
      setDoc(doc(db, 'users', ALICE, 'taskFlags', 'full_requested__q-1'), {
        ...validTaskFlag(ALICE),
        committedDate: '2026-08-04T10:00:00.000Z', // 24 chars — the field is "YYYY-MM-DD"
      })
    );
  });

  it('owner can full-overwrite with committedDate — the upsert path derived tasks commit through', async () => {
    // Contrast with the tasks suite's KNOWN BUG: derived-task Today commits go through
    // upsertTaskFlag's whole-doc setDoc, whose closed shape includes committedDate — so THIS
    // path works today while the stored-task update path is denied.
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'taskFlags', 'full_requested__q-1'), validTaskFlag(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(
      setDoc(doc(db, 'users', ALICE, 'taskFlags', 'full_requested__q-1'), {
        ...validTaskFlag(ALICE),
        committedDate: '2026-08-04',
      })
    );
  });

  it('owner can list and delete their flags', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'taskFlags', 'full_requested__q-1'), validTaskFlag(ALICE));
    });
    const db = aliceCtx().firestore();
    await assertSucceeds(getDocs(collection(db, 'users', ALICE, 'taskFlags')));
    await assertSucceeds(deleteDoc(doc(db, 'users', ALICE, 'taskFlags', 'full_requested__q-1')));
  });

  it('blocks cross-user write', async () => {
    await assertFails(
      setDoc(doc(bobCtx().firestore(), 'users', ALICE, 'taskFlags', 'full_requested__q-1'), validTaskFlag(ALICE))
    );
  });

  it('blocks unauthenticated read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'taskFlags', 'full_requested__q-1'), validTaskFlag(ALICE));
    });
    await assertFails(getDoc(doc(unauthed().firestore(), 'users', ALICE, 'taskFlags', 'full_requested__q-1')));
  });
});

// ─── /communityAgents ────────────────────────────────────────────────────────

describe('/communityAgents', () => {
  it('signed-in user can read community agents', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertSucceeds(getDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1')));
  });

  it('signed-in user can list community agents', async () => {
    await assertSucceeds(getDocs(collection(aliceCtx().firestore(), 'communityAgents')));
  });

  /**
   * FINDING-1 (FIXED): communityAgents.create is now admin-only. A regular signed-in user can no
   * longer inject agents into the shared pool; only the admin UID may create. Reads stay open so
   * everyone's Discover list still works, and the +1 contributedByCount bump stays open (below).
   */
  it('[FINDING-1] regular signed-in user CANNOT create a community agent (admin-only)', async () => {
    await assertFails(
      setDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), validCommunityAgent())
    );
  });

  it('[FINDING-1] admin user CAN create a community agent', async () => {
    await assertSucceeds(
      setDoc(doc(adminCtx().firestore(), 'communityAgents', 'ca-1'), validCommunityAgent())
    );
  });

  it('[FINDING-1] regular user can still READ the pool after the lock', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertSucceeds(getDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1')));
  });

  it('blocks unauthenticated create (defence in depth)', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'communityAgents', 'ca-1'), validCommunityAgent())
    );
  });

  it('regular signed-in user can increment contributedByCount by exactly 1 (popularity bump kept)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertSucceeds(
      updateDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), {
        contributedByCount: 1,
      })
    );
  });

  it('blocks regular user from incrementing contributedByCount by more than 1', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertFails(
      updateDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), {
        contributedByCount: 5, // +5 — only +1 is allowed
      })
    );
  });

  it('blocks regular user from setting an arbitrary contributedByCount', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), {
        ...validCommunityAgent(),
        contributedByCount: 10,
      });
    });
    await assertFails(
      updateDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), {
        contributedByCount: 9999, // arbitrary jump — must be rejected
      })
    );
  });

  it('blocks signed-in user from decrementing contributedByCount', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), {
        ...validCommunityAgent(),
        contributedByCount: 5,
      });
    });
    await assertFails(
      updateDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), {
        contributedByCount: 4, // decrement — must be rejected
      })
    );
  });

  it('blocks signed-in user from updating any field other than contributedByCount', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertFails(
      updateDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), {
        name: 'Replaced Name', // only contributedByCount updates are allowed
      })
    );
  });

  it('blocks signed-in user from bumping count AND editing another field together', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertFails(
      updateDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'), {
        contributedByCount: 1,
        name: 'Sneaky Edit', // piggy-backing another field onto the +1 — must be rejected
      })
    );
  });

  it('blocks regular signed-in user from deleting a community agent (admin-only)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertFails(
      deleteDoc(doc(aliceCtx().firestore(), 'communityAgents', 'ca-1'))
    );
  });

  it('admin user CAN delete a community agent', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertSucceeds(
      deleteDoc(doc(adminCtx().firestore(), 'communityAgents', 'ca-1'))
    );
  });

  it('blocks unauthenticated read', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'communityAgents', 'ca-1'), validCommunityAgent());
    });
    await assertFails(getDoc(doc(unauthed().firestore(), 'communityAgents', 'ca-1')));
  });
});

// ─── /genreSuggestions (taxonomy promotion queue) ────────────────────────────

describe('/genreSuggestions', () => {
  it('signed-in user can create their OWN suggestion', async () => {
    await assertSucceeds(
      setDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), validGenreSuggestion(ALICE))
    );
  });

  it("rejects a suggestion carrying someone else's userId", async () => {
    await assertFails(
      setDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), {
        ...validGenreSuggestion(ALICE),
        userId: BOB,
      })
    );
  });

  it('rejects a suggestion with a field outside the closed shape', async () => {
    await assertFails(
      setDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), {
        ...validGenreSuggestion(ALICE),
        source: 'app',
      })
    );
  });

  it('rejects a label over 64 chars', async () => {
    await assertFails(
      setDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), {
        ...validGenreSuggestion(ALICE),
        label: 'x'.repeat(65),
      })
    );
  });

  it('the creator CANNOT read their own suggestion back (reads are admin-only — privacy)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), validGenreSuggestion(ALICE));
    });
    await assertFails(getDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`)));
  });

  it('admin CAN read the queue', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), validGenreSuggestion(ALICE));
    });
    await assertSucceeds(getDoc(doc(adminCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`)));
  });

  it('non-admin cannot update or delete; admin can delete (promote/dismiss)', async () => {
    await asAdmin(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), validGenreSuggestion(ALICE));
    });
    await assertFails(
      updateDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), { label: 'Cosier Horror' })
    );
    await assertFails(deleteDoc(doc(aliceCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`)));
    await assertSucceeds(deleteDoc(doc(adminCtx().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`)));
  });

  it('blocks unauthenticated create', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'genreSuggestions', `${ALICE}__cosy-horror`), validGenreSuggestion(ALICE))
    );
  });
});

// ─── /waitlist and /counters (hard deny) ─────────────────────────────────────

describe('/waitlist and /counters', () => {
  it('signed-in user cannot read from /waitlist', async () => {
    await assertFails(getDoc(doc(aliceCtx().firestore(), 'waitlist', 'entry-1')));
  });

  it('signed-in user cannot write to /waitlist', async () => {
    await assertFails(
      setDoc(doc(aliceCtx().firestore(), 'waitlist', 'entry-1'), { email: 'x@example.com' })
    );
  });

  it('signed-in user cannot read from /counters', async () => {
    await assertFails(getDoc(doc(aliceCtx().firestore(), 'counters', 'stats')));
  });

  it('signed-in user cannot write to /counters', async () => {
    await assertFails(
      setDoc(doc(aliceCtx().firestore(), 'counters', 'stats'), { total: 99 })
    );
  });

  it('unauthenticated user cannot read from /waitlist', async () => {
    await assertFails(getDoc(doc(unauthed().firestore(), 'waitlist', 'entry-1')));
  });

  it('unauthenticated user cannot write to /counters', async () => {
    await assertFails(
      setDoc(doc(unauthed().firestore(), 'counters', 'stats'), { total: 0 })
    );
  });
});

// Dashboard v59 — the founding writer panel's weekly pulse. Written only by the `sendWeeklyPulse`
// callable (Admin SDK); a writer reads their own weeks, an admin reads all, and no client writes.
describe('/betaPulse', () => {
  const seed = async (id: string, uid: string) => asAdmin(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'betaPulse', id), { uid, week: '2026-W42', mood: 3 });
  });

  it('the owner reads their own week', async () => {
    await seed(`${ALICE}_2026-W42`, ALICE);
    await assertSucceeds(getDoc(doc(aliceCtx().firestore(), 'betaPulse', `${ALICE}_2026-W42`)));
  });

  it('another writer cannot read it', async () => {
    await seed(`${ALICE}_2026-W42`, ALICE);
    await assertFails(getDoc(doc(bobCtx().firestore(), 'betaPulse', `${ALICE}_2026-W42`)));
  });

  it('an unauthenticated caller cannot read it', async () => {
    await seed(`${ALICE}_2026-W42`, ALICE);
    await assertFails(getDoc(doc(unauthed().firestore(), 'betaPulse', `${ALICE}_2026-W42`)));
  });

  it('an admin reads any writer\'s week', async () => {
    await seed(`${ALICE}_2026-W42`, ALICE);
    await assertSucceeds(getDoc(doc(adminCtx().firestore(), 'betaPulse', `${ALICE}_2026-W42`)));
  });

  it('no client writes, not even the owner, and not an admin', async () => {
    await assertFails(setDoc(doc(aliceCtx().firestore(), 'betaPulse', `${ALICE}_2026-W42`), { uid: ALICE, week: '2026-W42', mood: 4 }));
    await assertFails(setDoc(doc(adminCtx().firestore(), 'betaPulse', `${ALICE}_2026-W42`), { uid: ALICE, week: '2026-W42', mood: 4 }));
    await assertFails(setDoc(doc(unauthed().firestore(), 'betaPulse', 'x_2026-W42'), { uid: 'x', week: '2026-W42', mood: 1 }));
  });
});

/* ══ Versions v2 (design-refs/versions-v2, D1–D3, D9) ═════════════════════════════════════════════════════════════ */
describe('Versions v2 — the new manuscript and query fields', () => {
  const msDoc = (ctx: RulesTestContext, id = 'ms-1') => doc(ctx.firestore(), 'users', ALICE, 'manuscripts', id);
  const qDoc = (ctx: RulesTestContext, id = 'q-1') => doc(ctx.firestore(), 'users', ALICE, 'queries', id);
  const seedMs = () => asAdmin(async (ctx) => { await setDoc(msDoc(ctx), validManuscript(ALICE)); });
  const seedQ = () => asAdmin(async (ctx) => { await setDoc(qDoc(ctx), { ...validQuery(ALICE), id: 'q-1' }); });

  it('a manuscript may set and clear its in-use version, in one write with its versions', async () => {
    await seedMs();
    const ctx = aliceCtx();
    await assertSucceeds(updateDoc(msDoc(ctx), {
      bookVersions: [{ id: 'bv-o', name: 'Original', kind: 'initial', createdDate: '2026-10-23', num: 0, original: true }],
      inUseBookVersionId: 'bv-o', bookVersionSeq: 1,
    }));
    await assertSucceeds(updateDoc(msDoc(ctx), { inUseBookVersionId: deleteField(), bookVersionSeq: deleteField() }));
  });

  it('an in-use id must be an id, and the sequence an int from 0 to 10000', async () => {
    await seedMs();
    const ctx = aliceCtx();
    await assertFails(updateDoc(msDoc(ctx), { inUseBookVersionId: 'not an id!' }));
    await assertFails(updateDoc(msDoc(ctx), { inUseBookVersionId: 42 }));
    await assertFails(updateDoc(msDoc(ctx), { bookVersionSeq: -1 }));
    await assertFails(updateDoc(msDoc(ctx), { bookVersionSeq: 10001 }));
    await assertFails(updateDoc(msDoc(ctx), { bookVersionSeq: 1.5 }));
    await assertSucceeds(updateDoc(msDoc(ctx), { bookVersionSeq: 10000 }));
  });

  it('the version list stays capped at 50 (MAX_BOOK_VERSIONS)', async () => {
    await seedMs();
    const v = (i: number) => ({ id: `bv-${i}`, name: `V${i}`, kind: 'revision', createdDate: '2026-10-23', num: i });
    await assertSucceeds(updateDoc(msDoc(aliceCtx()), { bookVersions: Array.from({ length: 50 }, (_, i) => v(i)) }));
    await assertFails(updateDoc(msDoc(aliceCtx()), { bookVersions: Array.from({ length: 51 }, (_, i) => v(i)) }));
  });

  it('a query may be created with, updated to and cleared of a book version', async () => {
    const ctx = aliceCtx();
    await assertSucceeds(setDoc(qDoc(ctx, 'q-2'), { ...validQuery(ALICE), id: 'q-2', bookVersionId: 'bv-1' }));
    await seedQ();
    await assertSucceeds(updateDoc(qDoc(ctx), { bookVersionId: 'bv-2' }));
    await assertSucceeds(updateDoc(qDoc(ctx), { bookVersionId: deleteField() }));
  });

  it('a query book version must be an id', async () => {
    await seedQ();
    const ctx = aliceCtx();
    await assertFails(updateDoc(qDoc(ctx), { bookVersionId: 'bv 1' }));
    await assertFails(updateDoc(qDoc(ctx), { bookVersionId: 7 }));
    await assertFails(updateDoc(qDoc(ctx), { bookVersionId: 'x'.repeat(129) }));
  });
});

// Dashboard v77 — the founding writer card's record. Written only by the `sendBetaFeedback` callable
// (Admin SDK); Nick sets `status`, `title` and `statusAt` by hand in the console. A writer reads their
// OWN feedback (one doc, or a list filtered to their uid); an admin reads all; no client writes.
describe('/betaFeedback', () => {
  const seed = async (id: string, uid: string) => asAdmin(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'betaFeedback', id), { uid, kind: 'An idea', message: 'A bulk nudge', createdAt: new Date() });
  });

  it('the owner can get one of their own', async () => {
    await seed('fb-alice-1', ALICE);
    await assertSucceeds(getDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1')));
  });

  it('the owner can list their own, filtered to their uid', async () => {
    await seed('fb-alice-1', ALICE);
    await seed('fb-bob-1', BOB);
    await assertSucceeds(getDocs(query(collection(aliceCtx().firestore(), 'betaFeedback'), where('uid', '==', ALICE))));
  });

  it('another signed-in writer is denied a get', async () => {
    await seed('fb-alice-1', ALICE);
    await assertFails(getDoc(doc(bobCtx().firestore(), 'betaFeedback', 'fb-alice-1')));
  });

  it('another signed-in writer is denied a list (of the collection, or of someone else\'s uid)', async () => {
    await seed('fb-alice-1', ALICE);
    await assertFails(getDocs(collection(bobCtx().firestore(), 'betaFeedback')));
    await assertFails(getDocs(query(collection(bobCtx().firestore(), 'betaFeedback'), where('uid', '==', ALICE))));
  });

  it('an unauthenticated caller can read nothing', async () => {
    await seed('fb-alice-1', ALICE);
    await assertFails(getDoc(doc(unauthed().firestore(), 'betaFeedback', 'fb-alice-1')));
    await assertFails(getDocs(collection(unauthed().firestore(), 'betaFeedback')));
  });

  it('an admin reads any', async () => {
    await seed('fb-alice-1', ALICE);
    await assertSucceeds(getDoc(doc(adminCtx().firestore(), 'betaFeedback', 'fb-alice-1')));
  });

  it('no client writes: not the owner, not an admin, not a stranger', async () => {
    await assertFails(setDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-new'), { uid: ALICE, kind: 'An idea', message: 'x' }));
    await assertFails(setDoc(doc(adminCtx().firestore(), 'betaFeedback', 'fb-new'), { uid: ALICE, kind: 'An idea', message: 'x' }));
    await assertFails(setDoc(doc(unauthed().firestore(), 'betaFeedback', 'fb-new'), { uid: 'x', kind: 'An idea', message: 'x' }));
    await seed('fb-alice-1', ALICE);
    await assertFails(updateDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1'), { status: 'built' }));
    await assertFails(deleteDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1')));
  });
});

// Your notes v1 — a note's thread. Written only by callables; the parent note's owner (or an admin) reads it.
describe('/betaFeedback/{id}/thread', () => {
  const seed = async () => asAdmin(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'betaFeedback', 'fb-alice-1'), { uid: ALICE, kind: 'An idea', message: 'A bulk nudge', createdAt: new Date() });
    await setDoc(doc(ctx.firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm1'), { from: 'founder', text: 'Thank you', at: new Date() });
  });
  it('the owner of the note reads its thread (one message, and the list)', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm1')));
    await assertSucceeds(getDocs(collection(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread')));
  });
  it('another writer cannot read it', async () => {
    await seed();
    await assertFails(getDoc(doc(bobCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm1')));
    await assertFails(getDocs(collection(bobCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread')));
    await assertFails(getDocs(collection(unauthed().firestore(), 'betaFeedback', 'fb-alice-1', 'thread')));
  });
  it('an admin reads it', async () => {
    await seed();
    await assertSucceeds(getDocs(collection(adminCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread')));
  });
  it('no client writes: not the owner, not an admin', async () => {
    await seed();
    await assertFails(setDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm2'), { from: 'writer', text: 'x', at: new Date() }));
    await assertFails(setDoc(doc(adminCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm2'), { from: 'founder', text: 'x', at: new Date() }));
    await assertFails(updateDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm1'), { text: 'edited' }));
    await assertFails(deleteDoc(doc(aliceCtx().firestore(), 'betaFeedback', 'fb-alice-1', 'thread', 'm1')));
  });
});

// Dashboard v105 — the celebration's seen-mark: the owner may write foundingSeenTier, an integer 0–5, and nothing else may.
describe('/users foundingSeenTier (DB105 A2)', () => {
  const seed = () => asAdmin(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users', ALICE), validUser(ALICE)); });
  it('the owner writes an integer 0–5', async () => {
    await seed();
    for (const v of [0, 1, 5]) await assertSucceeds(updateDoc(doc(aliceCtx().firestore(), 'users', ALICE), { foundingSeenTier: v }));
  });
  it('refuses anything else', async () => {
    await seed();
    for (const v of [6, -1, 2.5, '2', null, true]) await assertFails(updateDoc(doc(aliceCtx().firestore(), 'users', ALICE), { foundingSeenTier: v }));
  });
  it('another writer cannot set it', async () => {
    await seed();
    await assertFails(updateDoc(doc(bobCtx().firestore(), 'users', ALICE), { foundingSeenTier: 1 }));
  });
});

// Dashboard v93 — the founding card's contributions. Written only by the foundingStats functions (Admin SDK); a writer
// reads their OWN doc; an admin reads all; no client writes.
describe('/foundingStats', () => {
  const statsDoc = (ctx: RulesTestContext, uid: string) => doc(ctx.firestore(), 'foundingStats', uid);
  const seed = (uid: string) => asAdmin(async (ctx) => {
    await setDoc(statsDoc(ctx, uid), { contributions: 6, waiting: 1, tier: 'archivist', peakTier: 'archivist', nextTier: 'scout', toNext: 2, topPct: null });
  });

  it('the owner reads their own', async () => {
    await seed(ALICE);
    await assertSucceeds(getDoc(statsDoc(aliceCtx(), ALICE)));
  });
  it('another writer cannot read it', async () => {
    await seed(ALICE);
    await assertFails(getDoc(statsDoc(bobCtx(), ALICE)));
    await assertFails(getDocs(collection(bobCtx().firestore(), 'foundingStats')));
  });
  it('signed out cannot read it', async () => {
    await seed(ALICE);
    await assertFails(getDoc(statsDoc(unauthed(), ALICE)));
  });
  it('an admin reads it', async () => {
    await seed(ALICE);
    await assertSucceeds(getDoc(statsDoc(adminCtx(), ALICE)));
  });
  it('no client writes, not even the owner', async () => {
    await assertFails(setDoc(statsDoc(aliceCtx(), ALICE), { contributions: 99 }));
    await seed(ALICE);
    await assertFails(updateDoc(statsDoc(aliceCtx(), ALICE), { contributions: 99 }));
    await assertFails(deleteDoc(statsDoc(aliceCtx(), ALICE)));
    await assertFails(setDoc(statsDoc(adminCtx(), ALICE), { contributions: 99 }));
  });
});
