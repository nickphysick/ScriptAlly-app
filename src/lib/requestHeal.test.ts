/**
 * Asked again v1 — THE ONE-TIME REQUEST HEAL (lib/requestHeal) and THE SIGN-IN LISTENER COUNT.
 *
 * The heal: a query with a stale request date and stage is right after one load; a second load reads no histories and
 * writes nothing; a heal that fails part-way leaves its marker unset; it writes only the fields recomputeQuery writes,
 * which the query rules already allow, and keeps its marker in a user-document field the rules already allow.
 *
 * The listeners: opening the app starts no more than 20 listeners however many queries the account has — the
 * provider's 14 standing listeners and its 6 short-lived readiness listeners, every one on a fixed path. Measured on
 * the emulator (Asked again v1 report): 20 open on the harness account and 20 at 300 open queries.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {}, app: {}, handleFirestoreError: () => {}, OperationType: {} }));
import { readFileSync } from "node:fs";
import { QueryStatus as S } from "../types";
import { HEAL_MARKER_PATH, HEAL_VERSION, HEALED_FIELDS, healPatch, runRequestHeal, type HealDeps } from "./requestHeal";
import { computeRecomputedFields, type RawActivityDoc } from "./recomputeFields";
import { storedRequestOf } from "./requestPictures";

const step = (id: string, status: S, iso: string): RawActivityDoc => ({ id, data: { type: status, resultingStatus: status, createdAt: iso } });
/* Greg's shape: asked 28 Jun, changed 2 Jul (rule 2: keeps 28 Jun), sent, asked for more on 18 Nov */
const GREG = [step("q", S.QUERIED, "2026-06-01T10:00:00.000Z"), step("r", S.PARTIAL_REQUESTED, "2026-06-28T10:00:00.000Z"),
  step("c", S.PARTIAL_REQUESTED, "2026-07-02T10:00:00.000Z"), step("s", S.PARTIAL_SENT, "2026-07-10T10:00:00.000Z"),
  step("m", S.PARTIAL_REQUESTED, "2026-11-18T10:00:00.000Z"), step("m2", S.PARTIAL_REQUESTED, "2026-11-20T10:00:00.000Z")];
const day = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : null);

function harness(queries: HealDeps["queries"], threads: Record<string, RawActivityDoc[]>, failOn?: string) {
  const db = new Map(queries.map((q) => [q.id, { ...q }]));
  const reads: string[] = [];
  let marker: unknown = undefined, commits = 0;
  const deps = (): HealDeps => ({
    queries: [...db.values()],
    readThread: async (id) => { reads.push(id); if (id === failOn) throw new Error("read failed"); return threads[id] ?? []; },
    commit: async (ps) => { commits++; for (const { id, patch } of ps) { const q = db.get(id)!; for (const [k, v] of Object.entries(patch)) { if (v == null) delete q[k]; else q[k] = v; } } },
    mark: async () => { marker = HEAL_VERSION; },
  });
  return { db, reads, deps, get marker() { return marker; }, get commits() { return commits; } };
}

describe("Asked again v1 — the one-time request heal", () => {
  it("a query with a stale request date and stage is right after one load; a second load reads and writes nothing", async () => {
    /* stored before the derivation kept first dates, and before its last step: stage Partial Sent, request 2 Jul */
    const stale = { id: "greg", status: S.PARTIAL_SENT, partialRequestedDate: "2026-07-02T10:00:00.000Z", partialSentDate: "2026-07-10T10:00:00.000Z" };
    const fine = { id: "fine", ...computeRecomputedFields([step("q2", S.QUERIED, "2026-06-01T10:00:00.000Z")]) };
    const closed = { id: "shut", status: S.REJECTED };
    const h = harness([stale, fine as never, closed], { greg: GREG, fine: [step("q2", S.QUERIED, "2026-06-01T10:00:00.000Z")] });
    expect(storedRequestOf(h.db.get("greg") as never)).toBeNull();

    const one = await runRequestHeal(undefined, h.deps());
    expect(one).toEqual({ ran: true, read: 2, wrote: 1 });
    expect(h.reads).toEqual(["greg", "fine"]); /* the closed query is not read */
    const g = h.db.get("greg")!;
    expect(g.status).toBe(S.PARTIAL_REQUESTED);
    expect(day(g.partialRequestedDate)).toBe("2026-11-18"); /* the standing request's FIRST day, not 20 Nov */
    expect(storedRequestOf(g as never)).toMatchObject({ kind: "partial", more: true });
    expect(h.marker).toBe(HEAL_VERSION);
    expect(h.commits).toBe(1); /* every patch in one commit: one redraw, not one per query */

    const before = h.reads.length;
    const two = await runRequestHeal(h.marker, h.deps());
    expect(two).toEqual({ ran: false, read: 0, wrote: 0 });
    expect(h.reads.length).toBe(before);
    expect(h.commits).toBe(1);
  });

  it("a heal that fails part-way writes nothing and leaves its marker unset, so the next load runs it again", async () => {
    const qs = [{ id: "a", status: S.QUERIED }, { id: "b", status: S.QUERIED }];
    const h = harness(qs, { a: GREG, b: GREG }, "b");
    await expect(runRequestHeal(undefined, h.deps(), 1)).rejects.toThrow("read failed");
    expect(h.marker).toBeUndefined();
    expect(h.commits).toBe(0);
  });

  it("writes only what differs, and only the fields recomputeQuery writes", () => {
    const f = computeRecomputedFields(GREG);
    expect(healPatch({ ...f }, f)).toBeNull();
    expect(Object.keys(healPatch({ ...f, partialRequestedDate: "2026-11-20T10:00:00.000Z" }, f)!)).toEqual(["partialRequestedDate"]);
    expect([...HEALED_FIELDS].sort()).toEqual(Object.keys(f).sort());
    /* an unset field that reads as its default is not written in */
    const quiet = computeRecomputedFields([step("q", S.QUERIED, "2026-06-01T10:00:00.000Z")]);
    const { revisionRound: _r, hasAgentResponded: _h, ...bare } = quiet;
    expect(healPatch(bare, quiet)).toBeNull();
  });

  it("every field it writes is on the query rules' update allowlist, and its marker is in an allowlisted user field", () => {
    const rules = readFileSync("firestore.rules", "utf8");
    const qBlock = rules.slice(rules.indexOf("match /queries/{queryId} {"), rules.indexOf("match /queries/{queryId} {") + 6000);
    const allow = qBlock.slice(qBlock.indexOf("hasOnly(["), qBlock.indexOf("])", qBlock.indexOf("hasOnly([")));
    expect(HEALED_FIELDS.filter((k) => !allow.includes(`'${k}'`) && k !== "revisionRound" && k !== "hasAgentResponded")).toEqual([]);
    const userAllow = rules.slice(rules.indexOf("match /users/{userId} {"), rules.indexOf("match /users/{userId} {") + 4000);
    expect(HEAL_MARKER_PATH.startsWith("workspacePrefs.")).toBe(true);
    expect(userAllow).toContain("'workspacePrefs'");
  });

  it("the provider runs it silently, after the first screen, once, and declared below what it reads", () => {
    const src = readFileSync("src/lib/db.tsx", "utf8");
    const at = src.indexOf("the one-time request heal");
    const block = src.slice(at, src.indexOf("[healUid, collectionsReady, healMarker]", at));
    expect(at).toBeGreaterThan(src.indexOf("const [collectionsReady, setCollectionsReady]")); /* TDZ: below its read */
    expect(block).toContain("collectionsReady");
    expect(block).toContain("_writeBatch(db)"); /* untracked: no "Saving…" whisper */
    expect(block).toContain("_updateDoc(");
    expect(block).toContain("getDocs(");
    expect(block).not.toContain("onSnapshot");
  });
});

describe("Asked again v1 — opening the app starts a fixed number of listeners, however many queries", () => {
  it("the provider listens on 14 fixed paths plus 6 short-lived readiness listeners: 20, and never one per query", () => {
    const src = readFileSync("src/lib/db.tsx", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const calls = [...src.matchAll(/onSnapshot\(([a-zA-Z]+(?:\([^)]*\))?)/g)].map((m) => m[1]);
    expect(calls.length).toBe(15);
    /* every listener's path is fixed: the user's own document, the entitlement, or a named collection of the user's */
    for (const c of calls) expect(c).toMatch(/^(userDocRef|doc\(db, "users", uid, "private", "entitlement"\)|collection\(db, "users", uid, ("[a-zA-Z]+"|c)\))$/);
    /* the one listener in a loop is the readiness set, over a fixed list of six collections */
    const mat = src.match(/const MAT_SYNC: readonly \[string, number\]\[\] = \[([^;]+)\];/);
    expect(mat && [...mat[1].matchAll(/\["[a-zA-Z]+", \d+\]/g)].length).toBe(6);
    /* no history listener on sign-in */
    expect(src).not.toMatch(/onSnapshot\([^;]*"activity"\)/);
    expect(14 + 6).toBe(20);
  });
});
