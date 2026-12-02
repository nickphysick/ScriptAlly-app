/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3 · Phase 1 — asks parity: the agent card's "Something else" reaches the query. Before this,
 * `guidelineAsk` read letter, synopsis and sample only, so "I sent what {First} asks for" dropped the fourth ask.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("../firebase", async () => (await import("../../test/pageSmoke")).firebaseMock());
import { guidelineAsk, type PackageCard } from "./packages";
import { askFill, askItems, planOf, sod, whatWent, type LogAnswers, type PlanContext, type StagePackage } from "./logStages";
import { logPayload } from "./logSave";
import { buildCardView } from "../../components/queries/centre/qcCardView";
import { stampedCardRows } from "../../components/queries/centre/qcCardView";
import { ActivityType, QueryStatus, SubmissionMethod, SubmissionStatus, type Activity, type Agent, type Query } from "../../types";

const NOW = new Date(2026, 11, 2, 15).getTime();
const ASKS = ["Query letter", "Synopsis", "First 3 chapters", "A writing CV"];
const vera = { id: "vk", name: "Vera Kell", agency: "Kell Lit", email: "", submissionStatus: SubmissionStatus.OPEN, submissionMethod: SubmissionMethod.EMAIL,
  materialsWanted: ASKS, responseTimeWeeks: 8, noResponseMeansNo: false } as unknown as Agent;
const d = { letter: "lb", synopsis: "s1", book: "v2" };

describe("guidelineAsk reads the card's fourth ask", () => {
  it("all four: other is the writer's words and the ask is stated", () => {
    const a = guidelineAsk(vera);
    expect(a.other).toBe("A writing CV");
    expect(a.stated).toBe(true);
  });
  it("only 'A writing CV' is still stated", () => {
    const a = guidelineAsk({ ...vera, materialsWanted: ["A writing CV"] } as unknown as Agent);
    expect(a.other).toBe("A writing CV");
    expect(a.stated).toBe(true);
  });
});

describe("askItems and askFill carry it", () => {
  it("four items, the fourth 'A writing CV'", () => {
    const items = askItems(guidelineAsk(vera));
    expect(items).toHaveLength(4);
    expect(items[3]).toBe("A writing CV");
  });
  it("no packages: the pieces carry other", () => {
    const f = askFill(guidelineAsk(vera), [], d);
    expect(f?.kind).toBe("pieces");
    expect(f?.pieces.other).toBe("A writing CV");
  });
  it("a package that would otherwise match exactly still gives pieces while the card has a 'Something else'", () => {
    const card = { id: "p1", name: "Full", ql: true, syn: true, qlVersion: "Letter B", synVersion: "One-page", qlId: "lb", synId: "s1", bookVersion: "Version 2", other: null, edition: 1, summary: "" } as unknown as PackageCard;
    const pk: StagePackage = { id: "p1", name: "Full", active: false, card, pieces: [] };
    const a = guidelineAsk(vera);
    expect(askFill({ ...a, other: "" }, [pk], d)?.kind).toBe("pkg");
    const f = askFill(a, [pk], d);
    expect(f?.kind).toBe("pieces");
    expect(f?.pieces.other).toBe("A writing CV");
  });
  it("none on the card: the pieces object has no other key", () => {
    const f = askFill(guidelineAsk({ ...vera, materialsWanted: ASKS.slice(0, 3) } as unknown as Agent), [], d);
    expect(f?.kind).toBe("pieces");
    expect(f && "other" in f.pieces).toBe(false);
  });
});

const ctx: PlanContext = { manuscriptId: "m1", agents: [vera], packages: [], letters: [{ id: "lb", name: "Letter B" }], synopses: [{ id: "s1", name: "One-page synopsis" }], bookVersions: [] };
const base: LogAnswers = { agentId: "vk", sent: sod(NOW), via: SubmissionMethod.EMAIL, packageId: null, letterId: "lb", synopsisId: "s1",
  sample: { unit: "chapters", amt: 3, bookVersionId: null }, other: "A writing CV", notes: [] };

describe("the save and What went", () => {
  it("logPayload: materialsWanted ends 'A writing CV'; sentMaterials ends 'Also: A writing CV'", () => {
    const { payload, summary } = logPayload(planOf(base, ctx, "q1", false, NOW)!);
    const mw = payload.materialsWanted as unknown[];
    expect(mw[mw.length - 1]).toBe("A writing CV");
    expect(summary).toMatch(/Also: A writing CV$/);
  });
  it("an empty box sends nothing", () => {
    const { payload } = logPayload(planOf({ ...base, other: "   " }, ctx, "q1", false, NOW)!);
    expect(payload.materialsWanted as unknown[]).not.toContain("   ");
    expect((payload.materialsWanted as unknown[]).length).toBe(3);
  });
  it("a package send's materialsWanted is unchanged by the fourth ask", () => {
    const card = { id: "p1", name: "Full", ql: true, syn: true, qlVersion: "Letter B", synVersion: "One-page", qlId: "lb", synId: "s1", bookVersion: null, other: null, edition: 1, summary: "" } as unknown as PackageCard;
    const c2: PlanContext = { ...ctx, packages: [{ id: "p1", name: "Full", active: false, card, pieces: [] }] };
    const plan = planOf({ ...base, packageId: "p1", other: "A writing CV" }, c2, "q1", false, NOW)!;
    expect(plan.pkCard?.id).toBe("p1");
    const mw = logPayload(plan).payload.materialsWanted as unknown[];
    expect(mw.slice(0, 2)).toEqual(["Query Letter", "Synopsis"]);
    expect(mw).toHaveLength(3);
    expect(mw).not.toContain("A writing CV");
  });
  it("whatWent: four items, the fourth with kind null", () => {
    const w = whatWent(planOf(base, ctx, "q1", false, NOW)!);
    expect(w).toHaveLength(4);
    expect(w[3]).toEqual({ name: "A writing CV", kind: null });
  });
});

describe("the card's thread names the extra by its words", () => {
  it("the query step's chips end 'A writing CV', never 'Also'", () => {
    const plan = planOf(base, ctx, "q1", false, NOW)!;
    const { payload, summary } = logPayload(plan);
    const q = Object.fromEntries(Object.entries({ ...payload, id: "q1", userId: "u", status: QueryStatus.QUERIED, sentMaterials: summary }).filter(([, v]) => v !== undefined)) as unknown as Query;
    const act = { id: "act-1", userId: "u", queryId: "q1", manuscriptId: "m1", activityType: ActivityType.QUERY_SENT, description: "", date: new Date(NOW).toISOString(),
      details: summary, resultingStatus: QueryStatus.QUERIED, eventKey: "query_sent" } as unknown as Activity;
    const [row] = stampedCardRows([q], [vera], [act], 8, NOW);
    const v = buildCardView({ row, q, ag: vera, ms: null, events: [], packages: [], queries: [q], manuscripts: [], nowMs: NOW, quietWeeks: 8, desk: true, free: false });
    const step = v.v152!.steps.find((s) => s.status === QueryStatus.QUERIED && !s.kind)!;
    const labels = step.chips.map((c) => (c as { label: string }).label);
    expect(labels[labels.length - 1]).toBe("A writing CV");
    expect(labels).not.toContain("Also");
    expect(v.sent.map((x) => x.label)).not.toContain("Also");
  });
});
