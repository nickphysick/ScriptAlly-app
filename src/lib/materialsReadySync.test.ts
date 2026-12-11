/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v4 (11 Dec) — `materialsReady` must come true on an account with an EMPTY collection.
 *
 * Found measuring the Overview's "no manuscript" state: on a reload the persisted cache already holds a synced, empty
 * result, so each reader's first snapshot is that cached empty one (rightly refused by `snapshotIsLoaded`), and the
 * server's confirmation changes metadata only, which a listener without `includeMetadataChanges` is never told. The
 * Overview's skeleton then stayed up for ever — on any account with no packages, no versions, no activity yet.
 * The fix: beside each of the six readers, a listener on the SAME collection with `includeMetadataChanges` that hears
 * the server's confirmation, sets that read's bit, and stops. The readers themselves are unchanged.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = readFileSync(fileURLToPath(new URL("./db.tsx", import.meta.url)), "utf8");

describe("materialsReady hears the server confirm an empty collection", () => {
  const at = src.indexOf("const MAT_SYNC");
  const block = at < 0 ? "" : src.slice(at, src.indexOf("\n\n", at));
  it("one confirmation listener per materials read, with the read's own bit", () => {
    expect(at).toBeGreaterThan(0);
    for (const [c, bit] of [["manuscripts", 1], ["agents", 2], ["queries", 4], ["versions", 8], ["packages", 16], ["activities", 32]] as const) {
      expect(block, c).toContain(`["${c}", ${bit}]`);
    }
  });
  it("listens with includeMetadataChanges, sets the bit only on a server (not cached) snapshot, then stops", () => {
    expect(block).toContain("{ includeMetadataChanges: true }");
    expect(block).toMatch(/if \(!snap\.metadata\.fromCache[^\n]*matLoaded\(bit\)/);
    expect(block).toMatch(/matLoaded\(bit\);\s*stop\(\)/);
  });
  it("is torn down on sign-out and on unmount", () => {
    expect(src.match(/stopMatSync\(\);/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });
  it("the readers keep their own rule: a cached empty snapshot is still not loaded", () => {
    expect(src).toContain("!snap.metadata?.fromCache || (snap.size ?? 0) > 0;");
  });
});

/* Found measuring (MOV-HOLD): registered before the readers, the confirmation listeners went out on the channel first,
   so on a slow network the user document and every reader queued behind them and sign-in stayed busy. They are
   registered after every reader, so the order the app asks for its data is what it was. */
describe("the confirmation listeners come after every reader", () => {
  it("MAT_SYNC is set up below the user document, the entitlement and each collection reader", () => {
    const at = src.indexOf("const MAT_SYNC");
    expect(at).toBeGreaterThan(0);
    for (const r of ["unsubUser = onSnapshot", "unsubEntitlement = onSnapshot", "unsubManuscripts = onSnapshot", "unsubVersions = onSnapshot",
      "unsubPackages = onSnapshot", "unsubAgents = onSnapshot", "unsubQueries = onSnapshot", "unsubActivities = onSnapshot", "unsubTaskFlags = onSnapshot"]) {
      const i = src.indexOf(r);
      expect(i, r).toBeGreaterThan(0);
      expect(i, `${r} before MAT_SYNC`).toBeLessThan(at);
    }
  });
});
