/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * qcViewMemory — Query Centre v140 §F: grouping, sort and density per device (`qh.qc.view`, migrating v132's
 * `sa.qcList.v1` once); the filters (quick picks included), the search and the unpinned scroll for the visit
 * (`qh.qc.filters`). Both versioned and validated on read.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { emptyQc138Filters } from "./qc138";
import { QC_LIST_MEMORY_KEY, serialiseQcListMemory } from "./qcListMemory";
import {
  DEFAULT_QC_VIEW, DEFAULT_QC_VISIT, QC_VIEW_KEY, QC_VISIT_KEY, readQcView, readQcVisit, sanitiseQcView, sanitiseQcVisit,
  writeQcView, writeQcVisit,
} from "./qcViewMemory";

function memStore(broken = false): Storage {
  const m = new Map<string, string>();
  const no = () => { throw new Error("blocked"); };
  return {
    get length() { return m.size; },
    clear: () => (broken ? no() : m.clear()),
    getItem: (k: string) => (broken ? no() : m.get(k) ?? null),
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => (broken ? no() : void m.delete(k)),
    setItem: (k: string, v: string) => (broken ? no() : void m.set(k, String(v))),
  } as Storage;
}
const g = globalThis as unknown as { window?: { localStorage: Storage; sessionStorage: Storage } };
beforeEach(() => { g.window = { localStorage: memStore(), sessionStorage: memStore() }; });
afterEach(() => { delete g.window; });

describe("the view — per device (qh.qc.view)", () => {
  it("the keys", () => {
    expect(QC_VIEW_KEY).toBe("qh.qc.view.v2");
    expect(QC_VISIT_KEY).toBe("qh.qc.filters");
  });
  /* v141 §C — the default grouping moved from "Who it's with" (attention) to Status */
  /* v151 §5 — the first visit groups by "Who it's with" again (the Group button is navy only when it is not) */
  it("a first visit: Who it's with, due first, comfortable, List (v151 §5; was Status from v142 §A)", () => {
    expect(readQcView()).toEqual({ group: "attention", sort: { key: "due", reversed: false }, density: "comfortable", sort151: { key: "due", desc: false }, folds: {} });
  });
  it("v149 B5 — list only: a record still carrying v142's view keeps its other fields and is never written back", () => {
    g.window!.localStorage.setItem(QC_VIEW_KEY, JSON.stringify({ v: 1, group: "action", sort: { key: "due", reversed: false }, density: "compact", view: "cards" }));
    expect(readQcView()).toEqual({ group: "action", sort: { key: "due", reversed: false }, density: "compact", sort151: { key: "due", desc: false }, folds: {} });
    writeQcView({ density: "comfortable" });
    expect(JSON.parse(g.window!.localStorage.getItem(QC_VIEW_KEY)!)).not.toHaveProperty("view");
  });
  it("round-trips grouping, sort and density", () => {
    /* v141 §C — Status is the default now, so the round trip saves a grouping that is not (a saved choice is honoured) */
    writeQcView({ group: "action" });
    writeQcView({ sort: { key: "agent", reversed: true } });
    writeQcView({ density: "compact" });
    expect(readQcView()).toEqual({ group: "action", sort: { key: "agent", reversed: true }, density: "compact", sort151: { key: "due", desc: false }, folds: {} });
  });
  it("migrates sa.qcList.v1 once: its density moves in, the old key goes", () => {
    g.window!.localStorage.setItem(QC_LIST_MEMORY_KEY, serialiseQcListMemory({ density: "compact", group: "package" }));
    expect(readQcView()).toEqual({ ...DEFAULT_QC_VIEW(), density: "compact" });
    expect(g.window!.localStorage.getItem(QC_LIST_MEMORY_KEY)).toBeNull();
    expect(g.window!.localStorage.getItem(QC_VIEW_KEY)).not.toBeNull();
    /* qh.qc.view wins thereafter, even if the old key reappears */
    g.window!.localStorage.setItem(QC_LIST_MEMORY_KEY, serialiseQcListMemory({ density: "comfortable", group: "none" }));
    expect(readQcView().density).toBe("compact");
  });
  it("query list default v1 — a v1 record's grouping and sort are reset once; its density stays; a later choice is kept", () => {
    g.window!.localStorage.setItem("qh.qc.view", JSON.stringify({ v: 1, group: "none", sort: { key: "due", reversed: false }, density: "compact", sort151: { key: "stage", desc: true } }));
    expect(readQcView()).toEqual({ ...DEFAULT_QC_VIEW(), density: "compact" });
    expect(g.window!.localStorage.getItem("qh.qc.view")).toBeNull();
    writeQcView({ group: "none", sort151: { key: "stage", desc: true } });
    expect([readQcView().group, readQcView().sort151]).toEqual(["none", { key: "stage", desc: true }]);
  });
  it("the folds are remembered beside them; junk is dropped", () => {
    writeQcView({ folds: { close: true, closed: false } });
    writeQcView({ group: "status" });
    expect(readQcView().folds).toEqual({ close: true, closed: false });
    expect(sanitiseQcView({ v: 1, folds: { close: "yes", closed: true, x: true } })!.folds).toEqual({ closed: true });
  });
  it("another version, junk, or unknown values read as the defaults", () => {
    expect(sanitiseQcView({ v: 2, group: "status" })).toBeNull();
    expect(sanitiseQcView({ v: 1, group: "colour", sort: { key: "height", reversed: true }, density: "huge" })).toEqual(DEFAULT_QC_VIEW());
    g.window!.localStorage.setItem(QC_VIEW_KEY, "{");
    expect(readQcView()).toEqual(DEFAULT_QC_VIEW());
  });
  it("blocked storage: the defaults, and writes do not throw", () => {
    g.window = { localStorage: memStore(true), sessionStorage: memStore(true) };
    expect(readQcView()).toEqual(DEFAULT_QC_VIEW());
    expect(() => writeQcView({ group: "none" })).not.toThrow();
    expect(readQcVisit()).toBeNull();
    expect(() => writeQcVisit({ search: "x" })).not.toThrow();
  });
});

describe("the visit — for the session (qh.qc.filters)", () => {
  it("nothing stored: null (the page starts unfiltered, at the top)", () => {
    expect(readQcVisit()).toBeNull();
  });
  it("round-trips the filters (quick picks included), the search and the scroll, each write merging", () => {
    const f = { ...emptyQc138Filters(), stages: [QueryStatus.QUERIED], past: true, you: true, sent: ["pkg-1"] };
    writeQcVisit({ filters: f });
    writeQcVisit({ search: "vale" });
    writeQcVisit({ scroll: 812.4 });
    expect(readQcVisit()).toEqual({ filters: f, search: "vale", scroll: 812 });
  });
  it("unknown statuses, wrong types and another version are refused", () => {
    expect(sanitiseQcVisit({ v: 2, search: "x" })).toBeNull();
    const r = sanitiseQcVisit({ v: 1, filters: { stages: ["Queried", "Nonsense", 3], past: "yes", sent: [1, "", "p"] }, search: 7, scroll: -4 });
    expect(r).toEqual({ ...DEFAULT_QC_VISIT(), filters: { ...emptyQc138Filters(), stages: [QueryStatus.QUERIED], sent: ["p"] } });
  });
});

/* v172 — the smart filter panel's choices ride with the visit's filters: absent stays absent, a stored one comes back
   made safe (lib/smart172 sanitiseSmart172) */
describe("v172 · the visit remembers the smart panel", () => {
  it("absent stays absent; a stored panel comes back, a bad field falls back", async () => {
    const { sanitiseQcVisit } = await import("./qcViewMemory");
    const { EMPTY172 } = await import("./smart172");
    const base = { v: 1, filters: {}, search: "", scroll: 0 };
    expect(sanitiseQcVisit(base)?.smart).toBeUndefined();
    const smart = { ...EMPTY172, hide: ["window"], stage: [1], countries: ["GB"] };
    expect(sanitiseQcVisit({ ...base, smart })?.smart).toEqual(smart);
    expect(sanitiseQcVisit({ ...base, smart: { ...smart, mats: "maybe" } })?.smart).toEqual({ ...smart, mats: "any" });
  });
});
