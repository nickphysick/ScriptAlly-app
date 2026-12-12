/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query stage source v1 · Part C — the repair's plan (src/lib/recomputeRepair), which tests/e2e/recomputeAccount.mts
 * prints on a dry run and writes on a real one: the log's stage where the stored one contradicts it, nothing on a second
 * run, and nothing for a query whose log has no stage to derive from.
 */
import { describe, it, expect } from "vitest";
import { planQueryRepair } from "./recomputeRepair";

/* ── Part C — the repair's plan ─────────────────────────────────────────────────────────────────────────────────── */
describe("Part C — planQueryRepair", () => {
  const ts = (iso: string) => ({ seconds: Date.parse(iso) / 1000, nanoseconds: 0 });
  /* seed-pkgq-3 as the harness held it on 12 Dec: Full Requested stored, three Full Sent steps in its log */
  const log = [
    { id: "act-status-full-requested-seed-pkgq-3", data: { type: "Full Requested", resultingStatus: "Full Requested", createdAt: ts("2026-06-20T00:00:00.000Z") } },
    { id: "Nk9zo4VtYu2ECbvP9RIq", data: { type: "Full Sent", resultingStatus: "Full Sent", createdAt: ts("2026-08-21T15:19:44.953Z") } },
    { id: "EKpkqWuDzN6clY0wxdhS", data: { type: "Full Sent", resultingStatus: "Full Sent", createdAt: ts("2026-08-21T15:25:53.186Z") } },
    { id: "y2DFko5GuMtJD8IYo02k", data: { type: "Full Sent", resultingStatus: "Full Sent", createdAt: ts("2026-08-23T19:17:18.907Z") } },
  ];
  const stored = { status: "Full Requested", fullRequestedDate: "2026-06-20T00:00:00.000Z", responseReceivedAt: "2026-06-20T00:00:00.000Z" };
  it("a stored stage the log contradicts plans the log's stage", () => {
    const p = planQueryRepair(stored, log);
    expect(p.kind).toBe("change");
    if (p.kind !== "change") return;
    expect(p.patch.status).toBe("Full Sent");
    expect(p.changes.find((c) => c.field === "status")).toEqual({ field: "status", from: "Full Requested", to: "Full Sent" });
  });
  it("idempotent: the repaired document plans nothing", () => {
    const p = planQueryRepair(stored, log);
    if (p.kind !== "change") throw new Error("expected a change");
    const after: Record<string, unknown> = { ...stored };
    for (const [k, v] of Object.entries(p.patch)) { if (v == null) delete after[k]; else after[k] = v; }
    expect(planQueryRepair(after, log).kind).toBe("same");
  });
  it("a query with no status-bearing step is left alone", () => {
    expect(planQueryRepair({ status: "Full Requested" }, []).kind).toBe("no-history");
    expect(planQueryRepair({ status: "Queried" }, [{ id: "n", data: { type: "Nudge sent", createdAt: "2026-09-21T09:26:14.865Z" } }]).kind).toBe("no-history");
  });
});
