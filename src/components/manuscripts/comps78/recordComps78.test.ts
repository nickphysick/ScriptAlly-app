/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 4 — the order and the stops of Choose its comps' Save (comps78/recordComps78), with the
 * page's writers replaced by recorders. Checks d and e at the unit level, and the two red-before proofs:
 *   d  two ready comps picked → the letter's `compIds` is exactly those two ids; "It didn't mention any" → `[]`
 *   e  a book with no publisher completed in step 2, and a film added with a year → ONE comps write carrying both, then
 *      the letter; the comps write refused → nothing written to the letter
 */
import { describe, expect, it } from "vitest";
import type { CompTitle } from "../../../types";
import { recordComps78, type RecordDeps78 } from "./recordComps78";

const LIST: CompTitle[] = [
  { id: "cmp_a", title: "Ready One", author: "A", publisher: "Faber", year: 2022, source: "user" },
  { id: "cmp_b", title: "Ready Two", author: "B", publisher: "Orion", year: 2023, source: "user" },
  { id: "cmp_c", title: "No Publisher", author: "C", year: 2021, source: "user" },
];

function deps(o: { commitOk?: boolean; letterErr?: string | null } = {}) {
  let list = LIST.map((c) => ({ ...c }));
  const calls = { commit: [] as CompTitle[][], ensure: [] as number[][], letter: [] as { letterId: string; ids: string[] }[] };
  const d: RecordDeps78 = {
    comps: () => list,
    commit: async (next) => { calls.commit.push(next); if (o.commitOk === false) return false; list = next; return true; },
    ensureIds: async (at) => { calls.ensure.push(at); return list; },
    updateVersion: async (letterId, ids) => { calls.letter.push({ letterId, ids }); return o.letterErr ?? null; },
  };
  return { d, calls };
}

describe("recordComps78 — Choose its comps' Save", () => {
  it("d: two ready comps → the letter records exactly those two ids, in pick order, with no comps write", async () => {
    const { d, calls } = deps();
    const r = await recordComps78({ letterId: "let-1", picks: [{ kind: "old", key: "cmp_b" }, { kind: "old", key: "cmp_a" }], fills: {} }, d, null);
    expect(calls.letter).toEqual([{ letterId: "let-1", ids: ["cmp_b", "cmp_a"] }]);
    expect(calls.commit).toHaveLength(0);
    expect(r).toMatchObject({ status: "saved", ids: ["cmp_b", "cmp_a"], titles: ["Ready Two", "Ready One"] });
  });

  it("d: \"It didn't mention any\" → the letter records an empty list", async () => {
    const { d, calls } = deps();
    const r = await recordComps78({ letterId: "let-1", picks: [], fills: {} }, d, null);
    expect(calls.letter).toEqual([{ letterId: "let-1", ids: [] }]);
    expect(r).toMatchObject({ status: "saved", ids: [] });
  });

  it("e: a publisher given in step 2 and a film added with a year → ONE comps write with both, then the letter", async () => {
    const { d, calls } = deps();
    const r = await recordComps78({
      letterId: "let-1",
      picks: [{ kind: "old", key: "cmp_c" }, { kind: "new", tmp: "t1", title: "  Night Ferry ", media: "film" }],
      fills: { cmp_c: { publisher: "Picador" }, t1: { year: 2024 } },
    }, d, null);
    expect(calls.commit).toHaveLength(1);
    const written = calls.commit[0];
    expect(written).toHaveLength(4);
    expect(written[2]).toEqual({ id: "cmp_c", title: "No Publisher", author: "C", year: 2021, publisher: "Picador", source: "user" });
    const made = written[3];
    expect(made).toMatchObject({ title: "Night Ferry", media: "film", year: 2024, source: "user" });
    expect(made.id).toMatch(/^cmp_/);
    expect(calls.letter).toEqual([{ letterId: "let-1", ids: ["cmp_c", made.id] }]);
    expect(r).toMatchObject({ status: "saved", titles: ["No Publisher", "Night Ferry"] });
  });

  it("e: the comps write refused → nothing is written to the letter", async () => {
    const { d, calls } = deps({ commitOk: false });
    const r = await recordComps78({ letterId: "let-1", picks: [{ kind: "old", key: "cmp_c" }], fills: { cmp_c: { publisher: "Picador" } } }, d, null);
    expect(calls.commit).toHaveLength(1);
    expect(calls.letter).toHaveLength(0);
    expect(r).toEqual({ status: "refused", stage: "comps" });
  });

  it("the letter refused → says so; the comps written first stay", async () => {
    const { d, calls } = deps({ letterErr: "Couldn’t save." });
    const r = await recordComps78({ letterId: "let-1", picks: [{ kind: "new", tmp: "t1", title: "X", media: "tv" }], fills: { t1: { year: 2020 } } }, d, null);
    expect(calls.commit).toHaveLength(1);
    expect(r).toEqual({ status: "refused", stage: "letter", error: "Couldn’t save." });
  });
});
