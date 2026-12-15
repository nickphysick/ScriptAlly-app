import { describe, expect, it } from "vitest";
import { headerFigures, ringArc, RING26_C } from "./contactV26";

describe("v26 A — the header's figures", () => {
  it("counts every agent, the queried and the waiting-on-you", () => {
    const f = headerFigures([{ stand: "you" }, { stand: "agent" }, { stand: "none" }, { stand: "closed" }, { stand: "you" }]);
    expect(f).toEqual({ n: 5, q: 4, y: 2 });
  });
});

describe("v26 A — the List health ring", () => {
  it("the arc is the score's share of the circle, clamped", () => {
    expect(ringArc(0)).toBe(0);
    expect(ringArc(100)).toBeCloseTo(RING26_C);
    expect(ringArc(50)).toBeCloseTo(RING26_C / 2);
    expect(ringArc(140)).toBeCloseTo(RING26_C);
  });
});

import { emptyContactFilters } from "./contactList";
import { GROUP26_OPTIONS, PICKS26, applyPick, countriesOf, groupOptions, openingView, pickOn, sections } from "./contactV26";

describe("v26 E — the quick picks, one at a time", () => {
  it("are Your move, Ready to query, Waiting to hear back, Missing details", () => {
    expect(PICKS26.map((p) => p.title)).toEqual(["Your move", "Ready to query", "Waiting to hear back", "Missing details"]);
  });
  it("a pick clears the others; a second click clears it", () => {
    let f = applyPick(emptyContactFilters(), "you");
    expect(pickOn(f)).toBe("you");
    f = applyPick(f, "missing");
    expect(pickOn(f)).toBe("missing");
    expect(f.action).toBe(false);
    expect(f.missing).toBe(true);
    f = applyPick(f, "missing");
    expect(pickOn(f)).toBe(null);
    expect(f).toEqual(emptyContactFilters());
  });
  it("the Group menu is Letter, Status, No grouping", () => {
    /* RE-POINTED by Contact list tidy v2 (B1): exactly these four; Letter and Status retired */
    expect(GROUP26_OPTIONS.map((g) => g.label)).toEqual(["None", "Queried or not", "Query status", "Location"]);
  });
});

/* RE-POINTED by Contact list tidy v2 (B1, B2): the four groupings over the sorted list, empty groups hidden, one group
   alone drawn with no heading; and how the list opens with nothing remembered */
describe("tidy v2 — the groups and the opening", () => {
  const fx = (id: string, surname: string, status14: string, extra: { country?: string; starRating?: number } = {}) => ({
    agent: { id, name: `Ann ${surname}`, agency: "", ...extra }, standing: { kind: status14 === "none" ? "none" : "querying" }, stand: status14 === "none" ? "none" : "agent", status14,
  }) as never;
  const L = (s: ReturnType<typeof sections>) => s.map((x) => `${x.label}:${x.ids.join("")}`);
  it("Queried or not: Not yet queried, then Queried, each in the list's own order", () => {
    const xs = [fx("a", "Abara", "fs"), fx("b", "Blake", "none"), fx("c", "Cole", "queried"), fx("d", "Dunn", "none")];
    const s = sections(xs, "queried");
    expect(L(s)).toEqual(["Not yet queried:bd", "Queried:ac"]);
    expect(s.map((x) => [x.kind, x.mark.kind])).toEqual([["group", "nq"], ["group", "queried"]]);
  });
  it("one group alone, or None: a single section with no heading", () => {
    expect(sections([fx("a", "Abara", "fs"), fx("c", "Cole", "queried")], "queried").map((x) => x.kind)).toEqual(["all"]);
    expect(sections([fx("a", "Abara", "fs"), fx("b", "Blake", "none")], "none").map((x) => [x.kind, x.ids.join("")])).toEqual([["all", "ab"]]);
  });
  it("Query status: one group a stage in the app's order, Not queried first, Closed last, empty ones hidden", () => {
    const xs = [fx("a", "Abara", "closed"), fx("b", "Blake", "fs"), fx("c", "Cole", "none"), fx("d", "Dunn", "pr"), fx("e", "Eade", "fs")];
    const s = sections(xs, "status");
    expect(L(s)).toEqual(["Not queried:c", "Partial requested:d", "Full sent:be", "Closed:a"]);
    /* Not queried has no StatusDot: its mark is the same dotted ring as Not yet queried */
    expect(s.map((x) => x.mark)).toEqual([{ kind: "nq" }, { kind: "stage", stage: "pr" }, { kind: "stage", stage: "fs" }, { kind: "stage", stage: "closed" }]);
  });
  it("Location: home first, then A to Z by name; no country last", () => {
    const xs = [fx("a", "Abara", "fs", { country: "US" }), fx("b", "Blake", "none", { country: "IE" }), fx("c", "Cole", "queried", { country: "GB" }), fx("d", "Dunn", "none")];
    expect(L(sections(xs, "location", "GB"))).toEqual(["United Kingdom:c", "Ireland:b", "United States:a", "No location:d"]);
    expect(L(sections(xs, "location", "US"))[0]).toBe("United States:a");
    expect(sections(xs, "location", "GB")[0].mark).toEqual({ kind: "flag", code: "GB" });
  });
  it("Location is offered only with agents in two or more countries", () => {
    expect(groupOptions(1).map((o) => o.key)).toEqual(["none", "queried", "status"]);
    expect(groupOptions(2).map((o) => o.key)).toEqual(["none", "queried", "status", "location"]);
    expect(countriesOf([fx("a", "A", "fs", { country: "GB" }), fx("b", "B", "fs", { country: "gb" }), fx("c", "C", "fs")])).toBe(1);
  });
  it("the opening: both kinds → Queried or not by Fit; all queried, or none, → ungrouped A to Z; nobody rated → A to Z in groups", () => {
    expect(openingView([fx("a", "A", "fs", { starRating: 4 }), fx("b", "B", "none")])).toEqual({ group: "queried", sort: "rating", reversed: false });
    expect(openingView([fx("a", "A", "fs", { starRating: 4 }), fx("b", "B", "queried")])).toEqual({ group: "none", sort: "surname", reversed: false });
    expect(openingView([fx("a", "A", "none", { starRating: 4 })])).toEqual({ group: "none", sort: "surname", reversed: false });
    expect(openingView([fx("a", "A", "fs"), fx("b", "B", "none")])).toEqual({ group: "queried", sort: "surname", reversed: false });
    expect(openingView([])).toEqual({ group: "none", sort: "surname", reversed: false });
  });
});
