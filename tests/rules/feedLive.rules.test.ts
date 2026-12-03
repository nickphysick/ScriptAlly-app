/**
 * Feed live v1 — `recordedAt` on a feed row: when the writer logged it. Optional, a string of at most 64.
 *
 * ⚠️ `isValidActivity` checks the SHAPE of the keys it names and denies nothing it does not name, so a create carrying
 * `recordedAt` was never refused; the shape check is what is new there. The UPDATE allowlist (`affectedKeys().hasOnly`)
 * did refuse it. Against the rules before this pack (`SA_RULES_FILE=<old>`) three cases are red: the non-string, the
 * over-64 and the set that changes it (reports/feed-live-v1/REPORT.md).
 */
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { doc, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, afterEach, beforeAll, describe, it } from "vitest";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RULES_PATH = process.env.SA_RULES_FILE ? resolve(process.env.SA_RULES_FILE) : resolve(__dirname, "../../firestore.rules");
const U = "fl-writer";
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-scriptally-fl1",
    firestore: { rules: readFileSync(RULES_PATH, "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => { await env.cleanup(); });
afterEach(async () => { await env.clearFirestore(); });

const me = () => env.authenticatedContext(U).firestore();
const seed = (path: string, data: Record<string, unknown>) =>
  env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), path), data); });
const row = (extra: Record<string, unknown> = {}) => ({
  id: "a-1", userId: U, queryId: "q-1", manuscriptId: "ms-1", activityType: "Nudge Sent",
  description: "Nudge sent to Anna", date: "2026-12-01T12:00:00.000Z", details: "", ...extra,
});

describe("recordedAt on a feed row", () => {
  it("a create may carry it", async () => {
    await assertSucceeds(setDoc(doc(me(), `users/${U}/activities/a-1`), row({ recordedAt: "2026-12-03T21:03:00.000Z" })));
  });
  it("a create may omit it (an import's row, every older row)", async () => {
    await assertSucceeds(setDoc(doc(me(), `users/${U}/activities/a-1`), row()));
  });
  it("a non-string is denied", async () => {
    await assertFails(setDoc(doc(me(), `users/${U}/activities/a-1`), row({ recordedAt: 1764795780000 })));
  });
  it("over 64 characters is denied", async () => {
    await assertFails(setDoc(doc(me(), `users/${U}/activities/a-1`), row({ recordedAt: "x".repeat(65) })));
  });
  it("an edit that leaves it alone is allowed", async () => {
    await seed(`users/${U}/activities/a-1`, row({ recordedAt: "2026-12-03T21:03:00.000Z" }));
    await assertSucceeds(updateDoc(doc(me(), `users/${U}/activities/a-1`), { details: "Followed up by email" }));
  });
  it("a set over an existing row that changes it is not refused on that key", async () => {
    await seed(`users/${U}/activities/a-1`, row());
    await assertSucceeds(setDoc(doc(me(), `users/${U}/activities/a-1`), row({ recordedAt: "2026-12-03T21:03:00.000Z" })));
  });
});
