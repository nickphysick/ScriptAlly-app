/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list v26 (design-refs/contact-list-v26/) — the address book, a simpler page. The pure half:
 *
 *   Part A   the header's sentence figures and the List health ring's geometry and colours
 *   Part C/D the GROUPS the list draws — one function, read by the index row AND the group headings, so the index
 *            always names exactly the groups the list is drawing, in the same order; and how the list opens
 *            (Contact list tidy v2: None, Queried or not, Query status, Location — Letter and the sort-led margin retired)
 *   Part E   the four quick picks (the shared `QUICK_PICKS` plus Missing details), one at a time
 *
 * Nothing here is stored. Every figure is the page's own facts (`AgentFacts`) or Housekeeping's own model.
 */
import type { AgentFacts, ContactFilters, SortKey, StatusKey } from "./contactList";
import { QUICK_PICKS, STATUS_CHOICES, isQueried } from "./contactList";
import { GROUP26_KEYS, type Group26Key } from "./contactListMemory";
import { countryName, normaliseCountry } from "./territory";

/* ══ Part A · the header ═════════════════════════════════════════════════════════════════════════════════════════ */

/** "{n} agents on file. You've queried {q}, and {y} are waiting on you." — over every agent, never the filtered view */
export interface HeaderFigures { n: number; q: number; y: number }
export function headerFigures(facts: readonly Pick<AgentFacts, "stand">[]): HeaderFigures {
  let q = 0, y = 0;
  for (const x of facts) {
    if (x.stand !== "none") q += 1;
    if (x.stand === "you") y += 1;
  }
  return { n: facts.length, q, y };
}

/** the ring: 124px, a 46-unit viewBox, stroke 4 — the arc is the score's share of the circle, from 12 o'clock */
export const RING26 = { px: 124, box: 46, stroke: 4 } as const;
export const RING26_R = (RING26.box - RING26.stroke) / 2;
export const RING26_C = 2 * Math.PI * RING26_R;
/** the arc's length in viewBox units for a score (clamped 0–100) */
export const ringArc = (pct: number): number => (Math.max(0, Math.min(100, pct)) / 100) * RING26_C;
/* QC layout v1 — v26's on-navy ring colours (`ring26Colours`, `RING26_TRACK`) are retired: the navy ring is the brand's
   pair turned for the navy (`NAVY_RING`, ContactHealth26) at every score */

/* ══ Part E · the quick picks ════════════════════════════════════════════════════════════════════════════════════ */

/** Missing details — Housekeeping's own gap rule for each agent (`AgentFacts.gaps`, `hasMissingDetails`), a pick over the
 *  same `ContactFilters.missing` field the v25.4 toggle wrote */
export type Pick26Key = "you" | "ready" | "wait" | "missing";
export interface Pick26 { key: Pick26Key; title: string; line: string; on: (f: ContactFilters) => boolean; set: (f: ContactFilters, on: boolean) => ContactFilters }
const shared = (k: "you" | "ready" | "wait"): Pick26 => { const p = QUICK_PICKS.find((q) => q.key === k)!; return { key: k, title: p.title, line: p.line, on: p.on, set: p.set }; };
export const MISSING_PICK: Pick26 = {
  key: "missing", title: "Missing details", line: "Agents with gaps in their profile",
  on: (f) => !!f.missing, set: (f, v) => ({ ...f, missing: v }),
};
/** the menu's four, in its order: three of the shared `QUICK_PICKS` (Open to submissions is the Submissions box, not a
 *  pick here), then Missing details */
export const PICKS26: readonly Pick26[] = [shared("you"), shared("ready"), shared("wait"), MISSING_PICK];
/** which pick is on (the first that reads on), or null */
export const pickOn = (f: ContactFilters): Pick26Key | null => PICKS26.find((p) => p.on(f))?.key ?? null;
/** radio, one at a time: the others are cleared, then this one is set — and a second click on the one that is on
 *  clears it */
export function applyPick(f: ContactFilters, k: Pick26Key): ContactFilters {
  const target = PICKS26.find((p) => p.key === k)!;
  if (target.on(f)) return target.set(f, false);
  let g = f;
  for (const p of PICKS26) if (p.key !== k && p.on(g)) g = p.set(g, false);
  return target.set(g, true);
}

/* ══ Part C/D · the groups the list draws ════════════════════════════════════════════════════════════════════════ */

/** Contact list tidy v2 — the Group menu's four, in its order: None, Queried or not, Query status, Location (Location is
 *  offered only when the agents are in two or more countries: `groupOptions`). Letter, and v26's Status (the four sets),
 *  are retired. */
export type Group26 = Group26Key;
export const GROUP26: readonly Group26[] = GROUP26_KEYS;
export const GROUP26_OPTIONS: readonly { key: Group26; label: string; line: string }[] = [
  { key: "none", label: "None", line: "One list, in the order you sort by" },
  { key: "queried", label: "Queried or not", line: "Not yet queried, then queried" },
  { key: "status", label: "Query status", line: "One group a stage: not queried first, closed last" },
  { key: "location", label: "Location", line: "One group a country, yours first" },
];
/** the menu's options for this list: Location only when its agents are in two or more countries */
export const groupOptions = (countries: number): readonly { key: Group26; label: string; line: string }[] =>
  GROUP26_OPTIONS.filter((o) => o.key !== "location" || countries >= 2);
/** how many countries the agents are in (an agent with no readable country is in none) */
export const countriesOf = (facts: readonly AgentFacts[]): number =>
  new Set(facts.map((x) => normaliseCountry(x.agent.country)).filter((c): c is string => !!c)).size;

/** a group heading's mark: the dotted navy ring (not yet queried), the solid navy disc (queried), a status's own
 *  StatusDot, or a country's flag */
export type GroupMark = { kind: "nq" } | { kind: "queried" } | { kind: "stage"; stage: StatusKey } | { kind: "flag"; code: string } | { kind: "nloc" } | { kind: "none" };
export type SectionKind = "group" | "all";
export interface Section {
  key: string;
  kind: SectionKind;
  /** the heading's (and the index entry's) words: "Not yet queried", "Partial requested", "United States" */
  label: string;
  mark: GroupMark;
  ids: string[];
}

/** the "No location" group's words: an agent whose country is not on file */
export const NO_LOCATION = "No location";

/**
 * THE ONE PARTITION of the already-sorted list (so each group keeps the chosen order inside it — a heading's sort sorts
 * inside every group). The groups, in their fixed order:
 *   queried    Not yet queried, then Queried (`isQueried`, the panel's own quick-pick test)
 *   status     one per status, in the app's stage order (`STATUS_CHOICES`): Not queried first, Closed last
 *   location   one per country, the writer's home country first, then A to Z by name; an agent with no country last
 * Empty groups are hidden. When only one group would show (or the list is ungrouped), the result is ONE section of kind
 * "all": no headings at all.
 */
export function sections(sorted: readonly AgentFacts[], group: Group26, home?: string): Section[] {
  const all = (): Section[] => [{ key: "all", kind: "all", label: "", mark: { kind: "none" }, ids: sorted.map((x) => x.agent.id) }];
  if (group === "none") return all();
  let groups: Section[];
  switch (group) {
    case "queried":
      groups = [
        { key: "g:nq", kind: "group", label: "Not yet queried", mark: { kind: "nq" }, ids: sorted.filter((x) => !isQueried(x)).map((x) => x.agent.id) },
        { key: "g:q", kind: "group", label: "Queried", mark: { kind: "queried" }, ids: sorted.filter(isQueried).map((x) => x.agent.id) },
      ];
      break;
    case "status":
      groups = STATUS_CHOICES.map((c) => ({ key: `g:${c.key}`, kind: "group" as const, label: c.label, mark: c.key === "none" ? { kind: "nq" as const } : { kind: "stage" as const, stage: c.key },
        ids: sorted.filter((x) => x.status14 === c.key).map((x) => x.agent.id) }));
      break;
    case "location": {
      const h = normaliseCountry(home);
      const codes = [...new Set(sorted.map((x) => normaliseCountry(x.agent.country)).filter((c): c is string => !!c))];
      const name = (c: string) => countryName(c) ?? c;
      codes.sort((a, b) => Number(b === h) - Number(a === h) || name(a).localeCompare(name(b)));
      groups = codes.map((c) => ({ key: `g:${c}`, kind: "group" as const, label: name(c), mark: { kind: "flag" as const, code: c },
        ids: sorted.filter((x) => normaliseCountry(x.agent.country) === c).map((x) => x.agent.id) }));
      const none = sorted.filter((x) => !normaliseCountry(x.agent.country)).map((x) => x.agent.id);
      if (none.length) groups.push({ key: "g:-", kind: "group", label: NO_LOCATION, mark: { kind: "nloc" }, ids: none });
      break;
    }
    default: {
      const unhandled: never = group;
      return unhandled;
    }
  }
  const shown = groups.filter((g) => g.ids.length > 0);
  return shown.length > 1 ? shown : all();
}

/**
 * B2 — how the list opens when nothing is remembered (`ListView.chosen` false): with agents both queried and not, grouped
 * Queried or not and sorted by Fit, highest first (Fit's own tie-breaks: `sortFacts`); with every agent queried, or none,
 * ungrouped and A to Z by surname. Read over EVERY agent, never the filtered view. Fit needs a rating to sort by: with no
 * agent rated the heading is disabled, so the list opens A to Z inside its groups instead.
 */
export function openingView(all: readonly Pick<AgentFacts, "standing" | "agent">[]): { group: Group26; sort: SortKey; reversed: boolean } {
  const q = all.filter(isQueried).length;
  if (q === 0 || q === all.length) return { group: "none", sort: "surname", reversed: false };
  const rated = all.some((x) => typeof x.agent.starRating === "number" && x.agent.starRating > 0);
  return { group: "queried", sort: rated ? "rating" : "surname", reversed: false };
}
