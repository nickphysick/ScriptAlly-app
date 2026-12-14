/**
 * Thread truth lock v1 · the send desk reads the thread (Nick, 14 Dec 2026: count an undated request from the day the card
 * draws, the import day). The day and materials themselves are locked by threadTruth.test.ts (Daniel's case, F2); these lock
 * the wiring that pass and run in the app: the To-do count and the open send desk both read the thread, and the desk's
 * thread is read after it is declared (a render-time read above its declaration compiles and throws — CLAUDE.md, TDZ).
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus, type Query } from "../types";
import { threadAskOf } from "./threadAsk";
import { sendAskMs } from "../components/todo/ws/wsStartDays";

vi.mock("./firebase", () => ({ db: {}, auth: {}, storage: {}, functions: {} }));

const src = (p: string) => readFileSync(p, "utf8");
const S = QueryStatus;
const at = (iso: string) => ({ toDate: () => new Date(iso), seconds: Math.floor(Date.parse(iso) / 1000) });
const Q = { id: "q", status: S.PARTIAL_REQUESTED, revisionRound: 1 } as unknown as Query;

describe("the send desk reads the thread", () => {
  it("threadAskOf: the last drawn step, when it is a request — its drawn day and its own materials", () => {
    const log = [
      { id: "a", data: { type: S.QUERIED, resultingStatus: S.QUERIED, createdAt: at("2026-06-01T10:00:00Z") } },
      { id: "b", data: { type: S.PARTIAL_REQUESTED, resultingStatus: S.PARTIAL_REQUESTED, createdAt: at("2026-06-25T20:49:46Z"), dateProvisional: true, materials: [{ kind: "letter", name: "L" }, { kind: "synopsis" }] } },
    ];
    const a = threadAskOf(log, Q);
    expect(a && new Date(a.ms).toISOString().slice(0, 10)).toBe("2026-06-25");
    expect(a?.mats.map((m) => m.kind)).toEqual(["letter", "synopsis"]);
    expect(a?.activityId).toBe("b");
  });

  it("threadAskOf: null when the thread stands on anything but a request", () => {
    const log = [
      { id: "a", data: { type: S.PARTIAL_REQUESTED, resultingStatus: S.PARTIAL_REQUESTED, createdAt: at("2026-06-01T10:00:00Z") } },
      { id: "b", data: { type: S.PARTIAL_SENT, resultingStatus: S.PARTIAL_SENT, createdAt: at("2026-06-05T10:00:00Z") } },
    ];
    expect(threadAskOf(log, { ...Q, status: S.PARTIAL_SENT } as Query)).toBeNull();
    expect(threadAskOf([], Q)).toBeNull();
  });

  it("sendAskMs: the thread's day first; without it the query's own date, as before", () => {
    const q = { ...Q, partialRequestedDate: "2026-11-18T12:00:00.000Z" } as Query;
    expect(sendAskMs(q, 0, Date.parse("2026-06-25T12:00:00Z"))).toBe(Date.parse("2026-06-25T12:00:00Z"));
    expect(sendAskMs(q, 0)).toBe(Date.parse("2026-11-18T12:00:00.000Z"));
    expect(sendAskMs(Q, 123)).toBe(123);
  });

  it("the To-do count reads the thread for a request with no date on the query, through deskCount's askOf", () => {
    const ws = src("src/components/todo/ws/wsShared.tsx");
    expect(ws).toContain("requestAskedAt(t.query) == null) out.push(t.query);");
    expect(ws).toContain("const asks = useThreadAsks(currentUser?.id, askQueries);");
    expect(ws.match(/deskCount\(t, \{[^}]*askOf[^}]*\}\)/g)?.length).toBe(2);
    expect(src("src/components/todo/ws/wsStartDays.ts")).toContain("sendAskMs(t.query, f.nowMs, f.askOf?.(t.query.id))");
  });

  it("the open send desk reads its own thread (qLog), in order: qLog, then jKind, then jAsk, then jCtx", () => {
    const tw = src("src/components/todo/ws/TodoWorkspace.tsx");
    const i = (s: string) => { const n = tw.indexOf(s); expect(n, s).toBeGreaterThan(-1); return n; };
    const qLog = i("const qLog = useQueryLog("), jKind = i("const jKind:"), jAsk = i("const jAsk = useMemo("), jCtx = i("const jCtx = useMemo(");
    expect(qLog < jKind && jKind < jAsk && jAsk < jCtx).toBe(true);
    expect(tw).toContain("ask: jAsk }");
    expect(tw).toContain("askMs: sendAskMs(jCtx.q, jCtx.nowMs, jCtx.ask?.ms)");
    expect(src("src/components/queries/centre/cjSend.tsx")).toContain("const ms = c.ask?.ms ?? requestAskedAt(q)");
  });
});
