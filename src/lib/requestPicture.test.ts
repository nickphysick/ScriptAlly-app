/**
 * Asked again v1 — the request picture's eight rules (lib/requestPicture), on the reference's cases and Greg's thread as
 * stored on the dev account.
 */
import { describe, it, expect } from "vitest";
import { QueryStatus } from "../types";
import { requestPicture, requestMaterials, requestKindsOf, planRequestWrite, changedStepData, changedMsOf, withChangedNote, distinctKey } from "./requestPicture";

const S = QueryStatus;
let n = 0;
const step = (status: QueryStatus, iso: string, extra: Record<string, unknown> = {}) => ({ id: `s${++n}`, type: status, resultingStatus: status, createdAt: iso, ...extra });
const P10 = [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }];

describe("the request picture", () => {
  it("A · asks for more after a send: its own request, a request for more, following the send", () => {
    const t = [step(S.QUERIED, "2026-06-25T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z", { materials: P10 }),
      step(S.PARTIAL_SENT, "2026-10-14T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-11-18T12:00:00Z", { materials: [{ kind: "sample", unit: "pages", n: 50 }], replyNote: "Loved the opening" })];
    const p = requestPicture(t);
    expect(p.requests.map((r) => [r.kind, r.role, r.open])).toEqual([["partial", "first", false], ["partial", "more", true]]);
    expect(p.open?.followsId).toBe(t[2].id);
    expect(p.open?.mats).toEqual([{ kind: "sample", unit: "pages", n: 50 }]);
    expect(p.open?.note).toBe("Loved the opening");
    expect(p.folded.size).toBe(0);
  });

  it("C · a second request while the first is open changes it: first date kept, later materials, change date kept", () => {
    const t = [step(S.QUERIED, "2026-06-25T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z", { materials: P10 }),
      step(S.PARTIAL_REQUESTED, "2026-07-02T12:00:00Z", { materials: [{ kind: "sample", unit: "pages", n: 30 }, { kind: "synopsis" }] })];
    const p = requestPicture(t);
    expect(p.requests).toHaveLength(1);
    expect(p.open?.role).toBe("changed");
    expect(new Date(p.open!.askedMs).toISOString().slice(0, 10)).toBe("2026-06-28");
    expect(new Date(p.open!.changedMs!).toISOString().slice(0, 10)).toBe("2026-07-02");
    expect(p.open?.mats[0]).toMatchObject({ n: 30 });
    expect(p.open?.drawnId).toBe(t[2].id);
    expect([...p.folded]).toEqual([t[2].id]);
    expect(p.open?.twice).toBeNull();
  });

  it("rule 3 · a full asked for while a partial is owed replaces it: one request open, the later one", () => {
    const p = requestPicture([step(S.QUERIED, "2026-06-25T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z"), step(S.FULL_REQUESTED, "2026-07-10T12:00:00Z")]);
    expect(p.requests.map((r) => [r.kind, r.role, r.open])).toEqual([["partial", "first", false], ["full", "first", true]]);
  });

  it("D · the same request recorded twice on one day: one request, flagged; \"two different requests\" reads it by rule 2", () => {
    const t = [step(S.QUERIED, "2026-06-25T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-06-28T09:00:00Z", { materials: P10 }), step(S.PARTIAL_REQUESTED, "2026-06-28T17:00:00Z")];
    const p = requestPicture(t);
    expect(p.requests).toHaveLength(1);
    expect(p.open?.twice).toMatchObject({ keepId: t[1].id, dupId: t[2].id });
    expect(p.open?.role).toBe("first");
    expect(p.open?.mats).toEqual(P10);
    const q = requestPicture(t, { distinct: new Set([distinctKey(t[1].id, t[2].id)]) });
    expect(q.open?.twice).toBeNull();
    expect(q.open?.role).toBe("changed");
  });

  it("rule 1 · a pass, an offer or a withdrawal ends the open request; a send answers it", () => {
    for (const end of [S.REJECTED, S.OFFER, S.WITHDRAWN, S.PARTIAL_SENT]) {
      const p = requestPicture([step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z"), step(end, "2026-07-01T12:00:00Z")]);
      expect(p.open, end).toBeNull();
    }
  });

  it("rule 5 · text is never what was asked for: Greg's 18 Nov step names nothing, and its note is the reply's", () => {
    expect(requestMaterials({ askedFor: "test", materialsQuantity: "test", materialsType: "other", replyNote: "testing" })).toEqual({ mats: [], note: "testing" });
    expect(requestMaterials({ askedFor: "test" })).toEqual({ mats: [], note: "test" });
    expect(requestMaterials({ materials: [{ kind: "other", text: "a map" }, { kind: "synopsis" }] })).toEqual({ mats: [{ kind: "synopsis" }], note: "a map" });
    expect(requestMaterials({ materialsType: "pages", materialsQuantity: "50" })).toEqual({ mats: [{ kind: "sample", unit: "pages", n: 50 }], note: null });
    expect(requestMaterials({ materialsType: "pages", materialsQuantity: "0" })).toEqual({ mats: [], note: null });
  });

  it("rule 8 · a query counts once per kind, however many times that kind was asked for", () => {
    const t = [step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z"), step(S.PARTIAL_SENT, "2026-07-01T12:00:00Z"), step(S.PARTIAL_REQUESTED, "2026-08-01T12:00:00Z"), step(S.FULL_REQUESTED, "2026-09-01T12:00:00Z")];
    expect([...requestKindsOf(t)].sort()).toEqual(["full", "partial"]);
  });

  it("the write check (Part 3 rule 5) · a same-kind request while one is open is a change to it; text is a note", () => {
    const open = [step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z", { materials: P10 })];
    const w = planRequestWrite(open, { status: S.PARTIAL_REQUESTED, materials: [{ kind: "sample", unit: "pages", n: 30 }] });
    expect(w?.mode).toBe("change");
    expect(w?.mode === "change" ? w.stepId : null).toBe(open[0].id);
    expect(planRequestWrite(open, { status: S.FULL_REQUESTED })?.mode).toBe("new");
    expect(planRequestWrite(open, { status: S.PARTIAL_SENT })).toBeNull();
    /* answered: a new request (for more), never a change */
    expect(planRequestWrite([...open, step(S.PARTIAL_SENT, "2026-07-01T12:00:00Z")], { status: S.PARTIAL_REQUESTED })?.mode).toBe("new");
    /* free text: kept as the note, never a material */
    const t = planRequestWrite([], { status: S.PARTIAL_REQUESTED, askedFor: "test", materials: [{ kind: "other", text: "Author bio" }, ...P10], note: "Loved it" });
    expect(t?.mats).toEqual(P10);
    expect(t?.note).toBe("Loved it · Author bio · test");
  });

  it("rule 2, written · the open step changed in place: its first date and stage kept, the new materials, the change date in its note", () => {
    const prev = { type: S.PARTIAL_REQUESTED, resultingStatus: S.PARTIAL_REQUESTED, createdAt: "2026-06-28T12:00:00Z", note: "Partial requested by Greg",
      materialsType: "pages", materialsQuantity: "10", askedFor: "test", materials: P10 };
    const ms = new Date(2026, 6, 2, 12).getTime();
    const d = changedStepData(prev, { mats: [], note: "A call first" }, ms);
    expect(d).toEqual({ type: S.PARTIAL_REQUESTED, resultingStatus: S.PARTIAL_REQUESTED, createdAt: "2026-06-28T12:00:00Z",
      note: "Changed 2 Jul 2026. Partial requested by Greg", materials: [], replyNote: "A call first" });
    expect(changedMsOf(d.note)).toBe(ms);
    /* changed again: one change date, the latest */
    expect(withChangedNote(d.note, new Date(2026, 7, 9, 12).getTime())).toBe("Changed 9 Aug 2026. Partial requested by Greg");
    /* the picture reads it: the first date, a changed request, the change date, "didn't say" */
    const p = requestPicture([{ id: "r1", ...d }]);
    expect(p.open?.askedMs).toBe(Date.parse("2026-06-28T12:00:00Z"));
    expect([p.open?.role, p.open?.changedMs, p.open?.mats, p.open?.note]).toEqual(["changed", ms, [], "A call first"]);
  });

  it("subcollection docs ({ id, data }) read the same as loose events", () => {
    const t = [step(S.PARTIAL_REQUESTED, "2026-06-28T12:00:00Z", { materials: P10 })];
    const docs = t.map(({ id, ...data }) => ({ id, data }));
    expect(requestPicture(docs).open?.mats).toEqual(P10);
  });
});
