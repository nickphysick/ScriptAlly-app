/**
 * Query letters v6, Phase 1 — a letter's three new fields: `includes` (what it includes, in order: a list, at most 24),
 * `letterFile` (its own copy, BY NAME ONLY, at most 256, as Query.sentLetterFile) and `letterFileAt` (when, at most 64).
 *
 * ⚠️ PROVED RED FIRST. `SA_RULES_FILE=<the rules before v6>` runs this same file against the old ruleset; every "allowed"
 * case must fail there (the update allowlist's `hasOnly` denied all three). The refusals pass on both: they are the
 * wrong-typed values, which the new validator must still refuse.
 */
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { deleteField, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RULES_PATH = process.env.SA_RULES_FILE ? resolve(process.env.SA_RULES_FILE) : resolve(__dirname, "../../firestore.rules");
const U = "qlv6-writer";
const PATH = `users/${U}/versions/let-1`;
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-scriptally-qlv6",
    firestore: { rules: readFileSync(RULES_PATH, "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => { await env.cleanup(); });
afterEach(async () => { await env.clearFirestore(); });

const me = () => env.authenticatedContext(U).firestore();
const letter = (extra: Record<string, unknown> = {}) => ({
  id: "let-1", userId: U, manuscriptId: "ms-1", componentType: "Query Letter", versionName: "Hook-first",
  fileAttached: false, createdDate: "2026-12-05T10:00:00.000Z", contentType: "ref", notes: "Opens on the hook.", ...extra,
});
const seed = (data: Record<string, unknown>) => env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), PATH), data); });

describe("allowed: the three fields on update (the allowlist carries them)", () => {
  it("writes the includes list, and the old notes stay", async () => {
    await seed(letter());
    await assertSucceeds(updateDoc(doc(me(), PATH), { includes: ["Opens on the hook.", "Short bio"] }));
    let after: Record<string, unknown> | undefined;
    await env.withSecurityRulesDisabled(async (c) => { after = (await getDoc(doc(c.firestore(), PATH))).data(); });
    expect(after?.notes).toBe("Opens on the hook.");
    expect(after?.includes).toEqual(["Opens on the hook.", "Short bio"]);
  });
  it("writes an empty list (recorded: nothing noted)", async () => {
    await seed(letter({ includes: ["A"] }));
    await assertSucceeds(updateDoc(doc(me(), PATH), { includes: [] }));
  });
  it("attaches a letter file by name with its day", async () => {
    await seed(letter());
    await assertSucceeds(updateDoc(doc(me(), PATH), { letterFile: "Hook-first.docx", letterFileAt: "2026-12-05T10:00:00.000Z" }));
  });
  it("a name of exactly 256 is allowed", async () => {
    await seed(letter());
    await assertSucceeds(updateDoc(doc(me(), PATH), { letterFile: "x".repeat(256), letterFileAt: "2026-12-05T10:00:00.000Z" }));
  });
  it("removes the file (both fields deleted)", async () => {
    await seed(letter({ letterFile: "a.pdf", letterFileAt: "2026-12-05T10:00:00.000Z" }));
    await assertSucceeds(updateDoc(doc(me(), PATH), { letterFile: deleteField(), letterFileAt: deleteField() }));
  });
});

describe("refused: wrong-typed or oversized values", () => {
  const bad: [string, Record<string, unknown>][] = [
    ["includes as a string", { includes: "Opens on the hook" }],
    ["includes with 25 items", { includes: Array.from({ length: 25 }, (_, i) => `part ${i}`) }],
    ["letterFile as a number", { letterFile: 42 }],
    ["letterFile of 257", { letterFile: "x".repeat(257) }],
    ["letterFileAt as a number", { letterFileAt: 1733392800000 }],
    ["letterFileAt of 65", { letterFileAt: "x".repeat(65) }],
  ];
  for (const [name, fields] of bad) {
    it(`update: ${name}`, async () => {
      await seed(letter());
      await assertFails(updateDoc(doc(me(), PATH), fields));
    });
    it(`create: ${name}`, async () => {
      await assertFails(setDoc(doc(me(), PATH), letter(fields)));
    });
  }
  it("an unlisted field is still denied: the allowlist is intact", async () => {
    await seed(letter());
    await assertFails(updateDoc(doc(me(), PATH), { notAField: true }));
  });
});
