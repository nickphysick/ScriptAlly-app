/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v9 — the day-one example runs through the app's own model and comes out as the brief says.
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
import { factsCounts } from "../../../lib/versionsV6";
import { EXAMPLE_IN_USE, exampleModel } from "./versionsExample";

describe("Versions v9 — the example's fixed data", () => {
  it("three versions, named, worded and counted as the brief says", () => {
    const { ms, m } = exampleModel();
    expect(ms.title).toBe("The Glass Orchard");
    expect(m.live.map((v) => v.name)).toEqual(["Original", "Wedding first", "Shorter first chapter"]);
    expect(m.live.map((v) => (v.original ? ms.wordCount : v.wordCount))).toEqual([96000, 94200, 91600]);
    expect(m.live[1].changes).toEqual(["Moved the wedding to chapter one", "Cut the school flashback"]);
    expect(m.live[2].changes).toEqual(["Trimmed chapter one to 2,400 words", "Wrote a new first line", "Cut the weather opening"]);
    expect(m.inUse).toBe(EXAMPLE_IN_USE);
    expect(m.live[2].id).toBe(EXAMPLE_IN_USE);
    const c = m.live.map((v) => factsCounts(m.facts.get(v.id)!));
    expect(c.map((x) => `${x.more} of ${x.sent}`)).toEqual(["1 of 14", "3 of 12", "3 of 9"]);
    expect(c.map((x) => x.replied)).toEqual([9, 8, 4]);
    expect(c.map((x) => x.full)).toEqual([0, 1, 1]);
    expect(m.unrecorded.length).toBe(0);
  });
  it("never reads the writer's data or Firestore", () => {
    /* the code, not its header (which names what it never does) */
    const s = readFileSync("src/components/versions/v9/versionsExample.ts", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(s).not.toMatch(/useScriptAllyDb|firebase|firestore\/|getDoc|onSnapshot|Date\.now\(/);
  });
});
