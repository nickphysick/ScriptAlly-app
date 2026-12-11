/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card thread v1 — roles169: the newest full step on either side is in focus, every earlier one is past; a holding
 * reply is never in focus and never moves the focus; the agent's latest offer or pass keeps its own role.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { inFocus169, roles169 } from "./qcard169";
import type { ThreadItem } from "./qcThread152";

type K = "nudge" | "reply" | "told" | null;
const msg = (key: string, side: "me" | "them", status: QueryStatus | null, kind: K = null): ThreadItem => ({
  t: "msg", key, side, status, kind, title: key, date: "1 Jan", dated: true, chips: [], via: null, stamp: "1 Jan", dayMs: 0,
  tint: null, grey: false, sub: null, quote: null, follows: null, nth: null,
});
const wait = (key: string): ThreadItem => ({ t: "wait", key, label: "3 days later", tip: null, side: "them" });
const Q = (k = "q") => msg(k, "me", QueryStatus.QUERIED);
const roles = (items: ThreadItem[]) => Object.fromEntries(roles169(items));
const focused = (items: ThreadItem[]) => [...roles169(items)].filter(([, r]) => inFocus169(r)).map(([k]) => k);

describe("Query card thread v1 · roles169", () => {
  it("the lone query is in focus", () => {
    expect(roles([Q()])).toEqual({ q: "now" });
  });
  it("the agent's request newest: theirs is in focus, the query is past", () => {
    expect(roles([Q(), wait("w"), msg("pr", "them", QueryStatus.PARTIAL_REQUESTED)])).toEqual({ q: "past", pr: "now" });
  });
  it("your send newest: yours is in focus, their request is past", () => {
    const t = [Q(), msg("pr", "them", QueryStatus.PARTIAL_REQUESTED), msg("ps", "me", QueryStatus.PARTIAL_SENT)];
    expect(roles(t)).toEqual({ q: "past", pr: "past", ps: "now" });
    expect(focused(t)).toEqual(["ps"]);
  });
  it("exactly one step is in focus however long the thread", () => {
    const t = [Q(), msg("n1", "me", null, "nudge"), msg("pr", "them", QueryStatus.PARTIAL_REQUESTED), msg("ps", "me", QueryStatus.PARTIAL_SENT),
      msg("fr", "them", QueryStatus.FULL_REQUESTED), msg("fs", "me", QueryStatus.FULL_SENT)];
    expect(focused(t)).toEqual(["fs"]);
    expect([...roles169(t).values()].filter((r) => r === "past")).toHaveLength(5);
  });
  it("a holding reply is never in focus and never moves it", () => {
    const t = [Q(), msg("pr", "them", QueryStatus.PARTIAL_REQUESTED), msg("ps", "me", QueryStatus.PARTIAL_SENT), msg("hold", "them", null, "reply")];
    expect(roles(t)).toEqual({ q: "past", pr: "past", ps: "now" });
    expect(roles169(t).has("hold")).toBe(false);
    /* a lone query with a holding reply after it is still the lone query in focus */
    expect(roles([Q(), msg("hold", "them", null, "reply")])).toEqual({ q: "now" });
  });
  it("the newest nudge is in focus as a nudge (it quotes its query)", () => {
    expect(roles([Q(), msg("n1", "me", null, "nudge"), msg("n2", "me", null, "nudge")])).toEqual({ q: "past", n1: "past", n2: "nudge" });
  });
  it("the agent's latest offer keeps its role and is never in focus; a later step of yours is", () => {
    expect(roles([Q(), msg("o", "them", QueryStatus.OFFER)])).toEqual({ q: "past", o: "offer" });
    expect(focused([Q(), msg("o", "them", QueryStatus.OFFER)])).toEqual([]);
    expect(roles([Q(), msg("o", "them", QueryStatus.OFFER), msg("t", "me", null, "told")])).toEqual({ q: "past", o: "offer", t: "now" });
  });
  it("the agent's latest pass keeps its role; an earlier offer is past", () => {
    expect(roles([Q(), msg("p", "them", QueryStatus.REJECTED)])).toEqual({ q: "past", p: "pass" });
    expect(roles([Q(), msg("o", "them", QueryStatus.OFFER), msg("fr", "them", QueryStatus.FULL_REQUESTED)])).toEqual({ q: "past", o: "past", fr: "now" });
  });
  it("an empty thread has no roles", () => {
    expect(roles169([]).size).toBe(0);
  });
});
