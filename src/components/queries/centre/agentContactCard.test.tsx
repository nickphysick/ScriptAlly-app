/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3 · Phase 4 — Add an agent's preview is the small contact card: key details only, one line each,
 * every fact the agent card's own (`placeOf`, `factBoxes`, `askList`), a drawing with nothing to press.
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { AgentContactCard } from "./AgentContactCard";
import { askList, factBoxes } from "../../../lib/agentCardV2";
import { placeOf } from "../../agents/contact/AgentCard262";
import { SubmissionMethod, SubmissionStatus, type Agent } from "../../../types";

const vera = { id: "vk", name: "Vera Kell", agency: "Kell Lit", email: "vera@kell.example", country: "GB", city: "London",
  submissionStatus: SubmissionStatus.OPEN, submissionMethod: SubmissionMethod.EMAIL, responseTimeWeeks: 6, genres: ["Crime", "Thriller"],
  materialsWanted: ["Query letter", "Synopsis", "First 3 chapters", "A writing CV"] } as unknown as Agent;
const html = (a: Agent, door: "open" | "closed" | null = "open") => renderToStaticMarkup(<AgentContactCard agent={a} door={door as never} standing="Not queried" />);
const text = (s: string) => s.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

describe("AgentContactCard", () => {
  it("rows Based in, Takes queries, Open to queries, Replies in, Genres, in that order", () => {
    const h = html(vera);
    const ks = [...h.matchAll(/data-aagc="row" data-k="([a-z]+)"/g)].map((m) => m[1]);
    expect(ks).toEqual(["place", "method", "door", "reply", "genres"]);
    const labels = [...h.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]);
    expect(labels).toEqual(["Based in", "Takes queries", "Open to queries", "Replies in", "Genres"]);
  });
  it("every value from the agent card's own builders", () => {
    const h = text(html(vera));
    const [reply, method, open] = factBoxes(vera, "open" as never);
    expect(h).toContain(placeOf({ country: "GB", city: "London" }).text);
    for (const v of [reply.value, method.value, open.value]) if (v) expect(h).toContain(v);
    expect(h).toContain("Crime, Thriller");
  });
  it("an unknown value reads 'Not known yet'", () => {
    const bare = { ...vera, country: "", city: "", responseTimeWeeks: undefined, genres: [], materialsWanted: [] } as unknown as Agent;
    const h = text(html(bare, null));
    expect((h.match(/Not known yet/g) ?? []).length).toBeGreaterThanOrEqual(4);
  });
  it("Asks for lists askList's items, 'A writing CV' with the paperclip", () => {
    const h = html(vera);
    const asks = h.slice(h.indexOf('data-aagc="asks"'));
    const items = [...asks.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
    const words = items.map((x) => x.replace(/<[^>]+>/g, ""));
    expect(words).toEqual(askList(vera).map((x) => x.label));
    expect(words).toHaveLength(4);
    expect(items[3]).toContain("A writing CV");
    expect(items[3]).toMatch(/<svg/);
    expect(items[3]).not.toMatch(/data-mi|data-material/);
  });
  it("stars only when rated", () => {
    expect(html(vera)).not.toContain('data-aagc="fit"');
    expect(html({ ...vera, starRating: 4 } as Agent)).toContain('data-aagc="fit"');
  });
  it("a drawing: aria-hidden, no tab stop, no button", () => {
    const h = html(vera);
    expect(h).toMatch(/^<div class="aagc" data-aagc="card" aria-hidden="true">/);
    expect(h).not.toMatch(/<button|<a |<input|tabindex/i);
  });
});

describe("Add an agent draws it (source)", () => {
  it("QcAddAgent: PreviewTilt over renderCard on review and added; CardFit is gone; the review's line", () => {
    const s = readFileSync(new URL("./QcAddAgent.tsx", import.meta.url), "utf8");
    expect(s).not.toMatch(/CardFit/);
    expect((s.match(/<PreviewTilt /g) ?? []).length).toBe(2);
    expect(s).toMatch(/This is what goes on \{poss\} card\./);
    expect(s).toMatch(/data-aag="done" data-pvt-space=""/);
    const host = readFileSync(new URL("./AddAgentPanel.tsx", import.meta.url), "utf8");
    expect(host).toMatch(/<AgentContactCard /);
    expect(host).not.toMatch(/PreviewAgentCard/);
  });
});
