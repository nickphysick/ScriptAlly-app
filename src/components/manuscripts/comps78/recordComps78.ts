/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 4 — WHAT "SAVE" DOES IN CHOOSE ITS COMPS, in order, with the page's own writers injected
 * (the page passes its `commit`, `ensureIds` and the store's `updateVersion`), so the order and the stops are testable.
 *
 *   1. Comps added in step 1 or given details in step 2: ONE comps write (`commit`) of the list with those changes — new
 *      comps through `normalizeComp` / `withCompIds` / `withCompAdded` with `source: "user"`, details through
 *      `withCompEdited`. Refused: stop, and nothing is written to the letter.
 *      Nothing added or completed: the comps the letter will name are given ids first (`ensureIds`, the page's
 *      `saveLetter` step), and only when one of THOSE has none.
 *   2. The letter's record: `updateVersion(letterId, { compIds })`, the ids in pick order. Refused: say so; the comps
 *      written in 1 stay.
 *
 * ⚠️ NO NEW COUNTING RULE AND NO NEW STORED SHAPE: the comps are `CompTitle`s through the app's own helpers, and the letter
 *    gets the same `compIds` list the old picker wrote. Undo is the page's (it puts the letter's record back exactly).
 */
import type { CompMedia, CompTitle } from "../../../types";
import { normalizeComp, withCompAdded, withCompEdited } from "../../../lib/comps";
import { compKey, withCompIds } from "../../../lib/compUsage";

/** a comp on the list, picked by its key; or a comp added in step 1 (title and type only, plus any details given) */
export type Pick78 = { kind: "old"; key: string } | { kind: "new"; tmp: string; title: string; media: CompMedia };
/** step 2's answers for one picked comp (only the missing fields) */
export interface Fill78 { publisher?: string; year?: number }

export interface RecordPlan78 {
  letterId: string;
  picks: readonly Pick78[];
  /** by an old comp's key or a new comp's `tmp` */
  fills: Readonly<Record<string, Fill78>>;
}

export interface RecordDeps78 {
  /** the list as it stands now (the page's `compsRef.current`) */
  comps: () => CompTitle[];
  /** show the list, write it, and on a refusal put it back and say so; true when it stood */
  commit: (next: CompTitle[]) => Promise<boolean>;
  /** give the comps at these indices ids first, in one write, only when one of them has none; null when refused */
  ensureIds: (at: number[]) => Promise<CompTitle[] | null>;
  /** the letter's record; an error message, or null */
  updateVersion: (letterId: string, ids: string[]) => Promise<string | null>;
}

export type RecordResult78 =
  | { status: "saved"; ids: string[]; titles: string[]; had: string[] | null }
  | { status: "refused"; stage: "comps" | "letter"; error?: string };

const clean = (f?: Fill78): Fill78 => {
  const out: Fill78 = {};
  if (f?.publisher?.trim()) out.publisher = f.publisher.trim();
  if (typeof f?.year === "number" && Number.isFinite(f.year)) out.year = f.year;
  return out;
};

export async function recordComps78(plan: RecordPlan78, deps: RecordDeps78, had: string[] | null): Promise<RecordResult78> {
  const cur = deps.comps();
  const at = (k: string) => cur.findIndex((c, i) => compKey(c, i) === k);
  const olds = plan.picks.filter((p): p is Extract<Pick78, { kind: "old" }> => p.kind === "old");
  const news = plan.picks.filter((p): p is Extract<Pick78, { kind: "new" }> => p.kind === "new");
  const filled = olds.filter((p) => Object.keys(clean(plan.fills[p.key])).length > 0);

  let list: CompTitle[];
  const newIds = new Map<string, string>();
  if (news.length || filled.length) {
    /* details first, in place (positions do not move), then every comp given an id, then the new ones appended */
    let next = [...cur];
    for (const p of filled) {
      const i = at(p.key);
      if (i >= 0) next = withCompEdited(next, i, { title: next[i].title, ...clean(plan.fills[p.key]) });
    }
    next = withCompIds(next);
    for (const n of news) {
      const [made] = withCompIds([normalizeComp({ title: n.title.trim(), media: n.media, ...clean(plan.fills[n.tmp]), source: "user" })]);
      newIds.set(n.tmp, made.id!);
      next = withCompAdded(next, made);
    }
    if (!(await deps.commit(next))) return { status: "refused", stage: "comps" };
    list = next;
  } else {
    const w = await deps.ensureIds(olds.map((p) => at(p.key)).filter((i) => i >= 0));
    if (!w) return { status: "refused", stage: "comps" };
    list = w;
  }

  /* the ids in pick order: an old comp keeps its place in the list, so its index finds it */
  const ids: string[] = [];
  const titles: string[] = [];
  for (const p of plan.picks) {
    if (p.kind === "old") {
      const i = at(p.key);
      const c = i >= 0 ? list[i] : undefined;
      if (c?.id) { ids.push(c.id); titles.push(c.title); }
    } else {
      const id = newIds.get(p.tmp);
      const c = id ? list.find((x) => x.id === id) : undefined;
      if (c?.id) { ids.push(c.id); titles.push(c.title); }
    }
  }
  const err = await deps.updateVersion(plan.letterId, ids);
  if (err) return { status: "refused", stage: "letter", error: err };
  return { status: "saved", ids, titles, had };
}
