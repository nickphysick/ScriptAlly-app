/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD "WITH YOU" + "EXPECTED BACK" v1 (29 Nov; ref design-refs/dashboard-with-you-expected-back-v4.html) — what
 * the left column's first card holds. With you (Next up until 29 Nov) is the writer's move; Expected back
 * (lib/comingUp) is the agent's. ⚠️ ONE JOB PER CARD: nothing shows in both.
 *
 *   which    every task Next up had (`dashList` through Dashboard v3's `withoutContradictions`), unchanged in logic —
 *            past-date queries (nudge, close) included — EXCEPT the "Coming up" fallback (`dashList`'s `coming` group:
 *            the next dated events, shown when there is no work). Those are reply dates, Expected back's job, so the card
 *            shows its empty panel in their place (Phase 3).
 *   ids      the query each task is about (its drawer door's `queryId`): Expected back leaves every one of them out.
 */
import type { ListItem, ListPlan } from "./dashList";
import type { NextKind } from "./nextUp";
import { spanDays } from "./phoneV5";

export const WY_TITLE = "With you";
/** v1.1 — the head's one link, both cards: "See all N →", N the card's total (Source Serif 600, right) */
export const seeAllN = (n: number): string => `See all ${n} →`;
/** …split so the "→" is drawn in a span of its own and can step on hover (Dashboard hover v1); the text is unchanged */
export const seeAllParts = (n: number): [string, string] => { const s = seeAllN(n); return [s.slice(0, -1), s.slice(-1)]; };
/** the empty panel (Phase 3): the card's last fallback, after its tasks, housekeeping and agents ready to query */
export const WY_NOTHING = "Nothing for you to do.";
export const WY_NEXT_LEAD = "Next reply expected: ";

/** With you's tasks, in the plan's order (the journey card's lead first) */
export function withYouItems(plan: ListPlan): readonly ListItem[] {
  return plan.groups[0]?.key === "coming" ? [] : plan.items;
}

/** the query a task is about, or null (housekeeping, an agent ready to query, a set-up step) */
export function queryIdOf(it: ListItem): string | null {
  return it.action.kind === "drawer" ? it.action.request.queryId ?? null : null;
}

/** every query With you holds: Expected back never shows one of these */
export function withYouIds(items: readonly ListItem[]): Set<string> {
  const ids = new Set<string>();
  for (const it of items) { const id = queryIdOf(it); if (id) ids.add(id); }
  return ids;
}

/** a row's task, in bold: the short verbs the app already uses (todoLedger, the Query Centre's phrases) */
export const WY_VERB: Record<Exclude<NextKind, "other">, string> = {
  partial: "Send partial", full: "Send full", revision: "Resubmit R&R", nudge: "Nudge", quiet: "Consider closing",
  offer: "Review offer", tell: "Tell the others",
};

/** a row's timing, in three parts: muted, bold (600 ink), muted. `d` is the task's date in days from today, or null */
export type WyWhen = [string, string, string];
export function wyWhen(d: number | null): WyWhen {
  if (d == null) return ["no date", "", ""];
  if (d < 0) return ["", spanDays(-d), " ago"];
  if (d === 0) return ["", "today", ""];
  if (d === 1) return ["", "tomorrow", ""];
  return ["in ", spanDays(d), ""];
}
