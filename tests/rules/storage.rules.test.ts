/**
 * Cloud Storage Security Rules — integration tests.
 *
 * Runs entirely against the local Storage emulator (firebase emulators:exec --only firestore,storage).
 * Zero contact with dev or prod data.
 *
 * Run:  npm run test:rules
 *
 * ⚠️ THESE CANNOT BE RUN ON THE AUTHOR'S MACHINE AND HAVE NOT BEEN PROVED RED THERE. The emulator
 * is a JVM jar and there is no JRE here, so `npm run test:rules` dies before it starts — which is
 * equally true of the Firestore rules suite beside this one, and always has been. CI is the first
 * and only place either executes.
 *
 * ⚠️ SO A GREEN FIRST RUN IS SUSPECT, NOT REASSURING. A rule that passes without ever having failed
 * has been assumed, not tested. The mutation for each case is written at the case: apply it to
 * storage.rules, watch that one case go green, revert. Until someone has done that, these are
 * "written to be red", which is a weaker claim than "proved red" and should be reported as such.
 *
 * Coverage:
 *   - a valid file for its owner                → ALLOWED
 *   - 26 MB                                     → DENIED (cap is 25 MB)
 *   - a content type outside the allowlist      → DENIED
 *   - another user's path                       → DENIED
 *   - unauthenticated                           → DENIED
 *   - delete by the owner                       → ALLOWED  (the request.resource-is-null trap)
 *   - a path outside the attachments tree       → DENIED  (the terminal deny clause)
 */
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { beforeAll, afterAll, afterEach, describe, expect, it } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RULES_PATH = resolve(__dirname, '../../storage.rules');
const PROJECT_ID = 'demo-scriptally-test';

const ALICE = 'alice-uid';
const BOB = 'bob-uid';
const MS = 'ms-1';

/** Where Alice's files legitimately live. */
const alicePath = (name: string) => `users/${ALICE}/manuscripts/${MS}/attachments/${name}`;

const bytes = (n: number) => new Uint8Array(n);
const SMALL = bytes(1024);
/** One byte over the cap, so the test proves the BOUNDARY rather than that "huge" is refused. */
const OVER_CAP = bytes(25 * 1024 * 1024 + 1);

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    storage: {
      rules: readFileSync(RULES_PATH, 'utf8'),
      host: '127.0.0.1',
      port: 9199,
    },
  });
});

afterAll(async () => { await testEnv?.cleanup(); });
afterEach(async () => { await testEnv?.clearStorage(); });

/**
 * ⚠️ `ref.put()` RETURNS AN `UploadTask`, NOT A PROMISE. It is thenable, so it works at runtime and
 * fails to typecheck — `assertSucceeds`/`assertFails` take a `Promise`. `Promise.resolve` adopts a
 * thenable, so this is a type adaptation and not a behaviour change: the same rejection still
 * reaches the assertion.
 */
const upload = (
  ref: import('firebase/compat/app').default.storage.Reference,
  data: Uint8Array,
  contentType: string,
): Promise<unknown> => Promise.resolve(ref.put(data, { contentType }));

const asAlice = () => testEnv.authenticatedContext(ALICE).storage();
const asBob = () => testEnv.authenticatedContext(BOB).storage();
const asNobody = () => testEnv.unauthenticatedContext().storage();

describe('Storage rules — manuscript attachments', () => {
  /** MUTATION: none needed — this is the case that must stay green. If it fails, the others prove nothing. */
  it('allows the owner to upload a valid file', async () => {
    await assertSucceeds(
      upload(asAlice().ref(alicePath('draft.pdf')), SMALL, 'application/pdf')
    );
  });

  /** MUTATION to prove red: raise `withinSize()` to `<= 26 * 1024 * 1024`. */
  it('denies a file one byte over 25 MB', async () => {
    await assertFails(
      upload(asAlice().ref(alicePath('huge.pdf')), OVER_CAP, 'application/pdf')
    );
  });

  /** MUTATION to prove red: add `'application/zip'` to the allowlist. */
  it('denies a content type outside the allowlist', async () => {
    await assertFails(
      upload(asAlice().ref(alicePath('archive.zip')), SMALL, 'application/zip')
    );
  });

  /** MUTATION to prove red: change `isOwner()` to `request.auth != null`. */
  it("denies writing into another user's path", async () => {
    await assertFails(
      upload(asBob().ref(alicePath('sneak.pdf')), SMALL, 'application/pdf')
    );
  });

  /** MUTATION to prove red: change `isOwner()` to `true`. */
  it('denies an unauthenticated upload', async () => {
    await assertFails(
      upload(asNobody().ref(alicePath('anon.pdf')), SMALL, 'application/pdf')
    );
  });

  /** MUTATION to prove red: change `isOwner()` to `request.auth != null`. */
  it("denies reading another user's file", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await upload(ctx.storage().ref(alicePath('private.pdf')), SMALL, 'application/pdf');
    });
    await assertFails(asBob().ref(alicePath('private.pdf')).getDownloadURL());
  });

  /**
   * ⚠️ THE TRAP THIS FILE EXISTS FOR AS MUCH AS THE CAPS. On a delete `request.resource` is NULL, so
   * folding the size and type checks into one `allow write` denies EVERY delete while every upload
   * keeps working — a failure that reads as a client bug.
   *
   * MUTATION to prove red: replace the two `allow create, update` / `allow delete` lines with a
   * single `allow write: if isOwner() && withinSize() && allowedType();`.
   */
  it('allows the owner to delete their own file', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await upload(ctx.storage().ref(alicePath('bin.pdf')), SMALL, 'application/pdf');
    });
    await assertSucceeds(asAlice().ref(alicePath('bin.pdf')).delete());
  });

  /** MUTATION to prove red: change the terminal clause to `allow read, write: if request.auth != null`. */
  it('denies a path outside the attachments tree, even for the owner', async () => {
    await assertFails(
      upload(asAlice().ref(`users/${ALICE}/loose.pdf`), SMALL, 'application/pdf')
    );
  });
});

/** Comparable titles v46 §5: a comp's cover, a JPEG thumbnail of at most 100 KB, the owner's alone. */
describe('Storage rules — comp covers', () => {
  const coverPath = (uid: string, name: string) => `users/${uid}/compCovers/${name}.jpg`;
  const COVER_CAP = 100 * 1024;

  /** MUTATION: none needed — the case that must stay green. */
  /** The cap is UNDER 100 KB (`< 100 * 1024`): one byte under is the largest allowed. */
  it('allows the owner to upload a JPEG one byte under 100 KB', async () => {
    await assertSucceeds(upload(asAlice().ref(coverPath(ALICE, 'cv_a')), bytes(COVER_CAP - 1), 'image/jpeg'));
  });

  /** MUTATION to prove red: raise the cap to `<= 100 * 1024`. */
  it('denies a cover of exactly 100 KB', async () => {
    await assertFails(upload(asAlice().ref(coverPath(ALICE, 'cv_b')), bytes(COVER_CAP), 'image/jpeg'));
  });

  /** MUTATION to prove red: change the type check to `contentType.matches('image/.*')`. */
  it('denies anything but a JPEG', async () => {
    await assertFails(upload(asAlice().ref(coverPath(ALICE, 'cv_c')), SMALL, 'image/png'));
  });

  /** MUTATION to prove red: drop `request.auth.uid == userId` from `create`. */
  it("denies writing a cover into another user's folder", async () => {
    await assertFails(upload(asBob().ref(coverPath(ALICE, 'cv_d')), SMALL, 'image/jpeg'));
  });

  /** MUTATION to prove red: change `read` to `request.auth != null`. */
  it("denies reading another user's cover", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await upload(ctx.storage().ref(coverPath(ALICE, 'cv_e')), SMALL, 'image/jpeg');
    });
    await assertFails(asBob().ref(coverPath(ALICE, 'cv_e')).getDownloadURL());
    await assertSucceeds(asAlice().ref(coverPath(ALICE, 'cv_e')).getDownloadURL());
  });

  /** MUTATION to prove red: replace `create` and `delete` with one `allow write` carrying the size and type checks. */
  it('allows the owner to delete their cover ("Remove it")', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await upload(ctx.storage().ref(coverPath(ALICE, 'cv_f')), SMALL, 'image/jpeg');
    });
    await assertSucceeds(asAlice().ref(coverPath(ALICE, 'cv_f')).delete());
  });

  /** MUTATION to prove red: drop `&& resource == null` from `create` (seen red, 4 Dec: the emulator then lets it overwrite). */
  it('denies overwriting a cover (every cover is a new file)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await upload(ctx.storage().ref(coverPath(ALICE, 'cv_g')), SMALL, 'image/jpeg');
    });
    await assertFails(upload(asAlice().ref(coverPath(ALICE, 'cv_g')), SMALL, 'image/jpeg'));
  });
});

/**
 * ══ DEV: `storage.dev.rules` (deployed by `firebase.dev.json`) — comp covers only (Comparable titles v46) ═══════════════
 *
 * ⚠️ IN THIS FILE, AFTER THE PROD CASES, ON PURPOSE: the Storage emulator holds ONE ruleset, and Vitest runs files in
 *    parallel, so a second file loading other rules would race the cases above. This block loads the dev rules in its
 *    own `beforeAll`, after every prod case has run.
 * ⚠️ EVERY CASE IS PROVED RED HERE, ON EVERY RUN: "red first" loads the rules with one named fault at a time and requires
 *    that case to FAIL under it (and the fault's text to appear exactly once).
 * ⚠️ THE COVERS BLOCK MUST MATCH storage.rules' character for character: "the covers block is…" holds it.
 */
describe('Storage rules — DEV file (storage.dev.rules)', () => {
  const DEV_RULES = readFileSync(resolve(__dirname, '../../storage.dev.rules'), 'utf8');
  const PROD_RULES = readFileSync(RULES_PATH, 'utf8');
  const cover = (uid: string, name: string) => `users/${uid}/compCovers/${name}.jpg`;
  const attachment = (uid: string) => `users/${uid}/manuscripts/ms-1/attachments/draft.pdf`;
  const KB = 1024;

  let env: RulesTestEnvironment;
  const load = async (rules: string) => {
    if (env) await env.cleanup();
    env = await initializeTestEnvironment({ projectId: PROJECT_ID, storage: { rules, host: '127.0.0.1', port: 9199 } });
  };

    type Ref = import('firebase/compat/app').default.storage.Reference;
  const put = (ref: Ref, data: Uint8Array, contentType: string): Promise<unknown> => Promise.resolve(ref.put(data, { contentType }));
  const as = (uid: string | null) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).storage();
  const seeded = async (path: string, type = 'image/jpeg') => {
    await env.withSecurityRulesDisabled(async (ctx) => { await put(ctx.storage().ref(path), bytes(KB), type); });
  };

  /** Each case resolves when the rules behave, rejects when they do not. */
  const CASES: Record<string, () => Promise<void>> = {
    'the owner can upload a JPEG cover': async () => { await assertSucceeds(put(as(ALICE).ref(cover(ALICE, 'a')), bytes(KB), 'image/jpeg')); },
    'the owner can read their cover': async () => { await seeded(cover(ALICE, 'b')); await assertSucceeds(as(ALICE).ref(cover(ALICE, 'b')).getDownloadURL()); },
    'the owner can delete their cover': async () => { await seeded(cover(ALICE, 'c')); await assertSucceeds(as(ALICE).ref(cover(ALICE, 'c')).delete()); },
    "another signed-in writer cannot read it": async () => { await seeded(cover(ALICE, 'd')); await assertFails(as(BOB).ref(cover(ALICE, 'd')).getDownloadURL()); },
    "another signed-in writer cannot write into the owner's covers": async () => { await assertFails(put(as(BOB).ref(cover(ALICE, 'e')), bytes(KB), 'image/jpeg')); },
    "another signed-in writer cannot delete it": async () => { await seeded(cover(ALICE, 'f')); await assertFails(as(BOB).ref(cover(ALICE, 'f')).delete()); },
    'a signed-out request cannot read it': async () => { await seeded(cover(ALICE, 'g')); await assertFails(as(null).ref(cover(ALICE, 'g')).getDownloadURL()); },
    'a signed-out request cannot write one': async () => { await assertFails(put(as(null).ref(cover(ALICE, 'h')), bytes(KB), 'image/jpeg')); },
    'a non-JPEG (PNG) is refused': async () => { await assertFails(put(as(ALICE).ref(cover(ALICE, 'i')), bytes(KB), 'image/png')); },
    'a 150 KB file is refused': async () => { await assertFails(put(as(ALICE).ref(cover(ALICE, 'j')), bytes(150 * KB), 'image/jpeg')); },
    'exactly 100 KB is refused; one byte under is allowed': async () => {
      await assertFails(put(as(ALICE).ref(cover(ALICE, 'k')), bytes(100 * KB), 'image/jpeg'));
      await assertSucceeds(put(as(ALICE).ref(cover(ALICE, 'k2')), bytes(100 * KB - 1), 'image/jpeg'));
    },
    'an existing cover cannot be overwritten': async () => { await seeded(cover(ALICE, 'l')); await assertFails(put(as(ALICE).ref(cover(ALICE, 'l')), bytes(KB), 'image/jpeg')); },
    "a write to the attachments path is refused, even for its owner": async () => { await assertFails(put(as(ALICE).ref(attachment(ALICE)), bytes(KB), 'application/pdf')); },
    "the attachments path cannot be read, even by its owner": async () => { await seeded(attachment(ALICE), 'application/pdf'); await assertFails(as(ALICE).ref(attachment(ALICE)).getDownloadURL()); },
    'any other path is refused': async () => { await assertFails(put(as(ALICE).ref(`users/${ALICE}/loose.jpg`), bytes(KB), 'image/jpeg')); },
  };

  /** The fault each case exists to catch: [find, replace] in storage.dev.rules. */
  const OWNER_CREATE = 'allow create: if request.auth != null && request.auth.uid == userId';
  const OWNER_READ = 'allow read: if request.auth != null && request.auth.uid == userId;';
  const OWNER_DELETE = 'allow delete: if request.auth != null && request.auth.uid == userId;';
  const ATTACH_DENY = "match /users/{userId}/manuscripts/{manuscriptId}/attachments/{fileName} {\n      allow read, write: if false;";
  const FAULTS: Record<string, [string, string]> = {
    'the owner can upload a JPEG cover': [OWNER_CREATE, 'allow create: if false && request.auth.uid == userId'],
    'the owner can read their cover': [OWNER_READ, 'allow read: if false;'],
    'the owner can delete their cover': [OWNER_DELETE, 'allow delete: if false;'],
    "another signed-in writer cannot read it": [OWNER_READ, 'allow read: if request.auth != null;'],
    "another signed-in writer cannot write into the owner's covers": [OWNER_CREATE, 'allow create: if request.auth != null'],
    "another signed-in writer cannot delete it": [OWNER_DELETE, 'allow delete: if request.auth != null;'],
    'a signed-out request cannot read it': [OWNER_READ, 'allow read: if true;'],
    'a signed-out request cannot write one': [OWNER_CREATE, 'allow create: if true'],
    'a non-JPEG (PNG) is refused': ["request.resource.contentType == 'image/jpeg'", "request.resource.contentType.matches('image/.*')"],
    'a 150 KB file is refused': ['request.resource.size < 100 * 1024', 'request.resource.size < 200 * 1024'],
    'exactly 100 KB is refused; one byte under is allowed': ['request.resource.size < 100 * 1024', 'request.resource.size <= 100 * 1024'],
    'an existing cover cannot be overwritten': ['        && resource == null\n', ''],
    "a write to the attachments path is refused, even for its owner": [ATTACH_DENY, ATTACH_DENY.replace('if false;', 'if request.auth != null;')],
    "the attachments path cannot be read, even by its owner": [ATTACH_DENY, ATTACH_DENY.replace('if false;', 'if request.auth != null;')],
    'any other path is refused': ["match /{allPaths=**} {\n      allow read, write: if false;", "match /{allPaths=**} {\n      allow read, write: if true;"],
  };

  describe('Storage rules (dev) — comp covers only', () => {
    for (const [name, run] of Object.entries(CASES)) it(name, run);

    it("the covers block is storage.rules' covers block, character for character", () => {
      const block = (s: string) => { const i = s.indexOf('    // ══ Comparable titles v46 §5'); return s.slice(i, s.indexOf('\n    }\n', i) + 7); };
      expect(block(DEV_RULES).length).toBeGreaterThan(400);
      expect(block(DEV_RULES)).toBe(block(PROD_RULES));
    });
  });

  describe('Storage rules (dev) — red first: each case fails under its fault', () => {
    afterAll(async () => { await load(DEV_RULES); });
    it('every case has a fault', () => { expect(Object.keys(FAULTS).sort()).toEqual(Object.keys(CASES).sort()); });
    for (const [name, [find, replace]] of Object.entries(FAULTS)) {
      it(`RED: ${name}`, async () => {
        expect(DEV_RULES.split(find).length - 1, `the fault's text appears once in storage.dev.rules`).toBe(1);
        await load(DEV_RULES.replace(find, replace));
        try {
          await expect(CASES[name](), 'the case stayed green under its fault').rejects.toThrow();
        } finally {
          await env.clearStorage();
        }
      });
    }
  });

  beforeAll(async () => { await testEnv?.cleanup(); testEnv = undefined as unknown as RulesTestEnvironment; await load(DEV_RULES); });
  afterAll(async () => { await env?.cleanup(); });
  afterEach(async () => { await env?.clearStorage(); });
});
