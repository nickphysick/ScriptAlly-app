/**
 * Asked again v1.2 · Part 2 — "How much more" (design-refs/how-much-more-v1), drawn. The rules are lib/howMuchMore's (its
 * own table, generated-threads and readback locks); this locks the control the writer sees and where it is mounted:
 *   - the ref's layout and copy: the label, The next | Up to, a typed number, the unit (the app's own menu, never a
 *     native <select>), Common pills by mode and unit, the tinted panel with the line and its key, the link, the picks;
 *   - "Up to" in pages and chapters reads "page" / "chapter", before the number;
 *   - no query letter pill and no "the rest" pill; "again" on a material already sent;
 *   - the response journey draws it on a request for more on the desktop only, and the phone keeps its own screens.
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryStatus as S } from "../../../types";
import { howMuchMore, sentSoFar } from "../../../lib/howMuchMore";
import { HmmPanel, QcHowMuchMore, hmmFresh, hmmInput, type HmmAnswers } from "./QcHowMuchMore";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

const st = (id: string, status: S, d: number, extra: Record<string, unknown> = {}) =>
  ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(Date.UTC(2026, 6, d, 12)).toISOString(), ...extra } });
const SENT = sentSoFar([st("a0", S.QUERIED, 1), st("a1", S.PARTIAL_SENT, 2, { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] })]);
const WC = 86000; // about 344 pages
const draw = (a: Partial<HmmAnswers> = {}) => {
  const v = { ...hmmFresh(), ...a };
  const r = howMuchMore(hmmInput(v, "Greg", SENT, WC));
  return renderToStaticMarkup(<QcHowMuchMore first="Greg" sent={SENT} wordCount={WC} value={v} result={r} onChange={() => {}} />).replace(/&#x27;|&rsquo;/g, "’");
};
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("How much more — the control, drawn", () => {
  it("the next 50 pages: the label, the switch, the number then the unit, Common pills, the panel, the line, the key", () => {
    const h = draw();
    const t = text(h);
    expect(t).toContain("How much more");
    expect(t).toMatch(/The next .*Up to/);
    expect(h).toMatch(/data-hmm="number"[^>]*value="50"/);
    expect(h.indexOf('data-hmm="number"')).toBeLessThan(h.indexOf('data-hmm="unit"'));
    expect(t).toMatch(/Common 20 pages 50 pages 100 pages/);
    expect(t).toContain("Greg will have 60 of about 344 pages");
    expect(h).toContain('data-hmm="line"');
    expect(t).toMatch(/Already sent: pages 1 to 10/);
    expect(t).toMatch(/This request: pages 11 to 60/);
    expect(t).toContain("+ Greg asked for something else too");
    expect(h).not.toMatch(/<select/);
  });
  it("Up to, in pages: the unit reads “page” and stands before the number; the pills are page 30, 50, 100", () => {
    const h = draw({ mode: "upto", n: 60 });
    expect(h.indexOf('data-hmm="unit"')).toBeLessThan(h.indexOf('data-hmm="number"'));
    expect(text(h)).toMatch(/Common page 30 page 50 page 100/);
    expect(text(h)).toMatch(/data-unit="pages"|page/);
  });
  it("words: the pills by mode; chapters: no total and no line", () => {
    expect(text(draw({ unit: "words", n: 5000 }))).toMatch(/Common 5,000 words 10,000 words/);
    expect(text(draw({ mode: "upto", unit: "words", n: 10000 }))).toMatch(/Common 10,000 words 20,000 words/);
    const ch = draw({ unit: "chapters", n: 3 });
    expect(text(ch)).toMatch(/Common 1 chapter 2 chapters 3 chapters/);
    expect(ch).not.toContain('data-hmm="line"');
  });
  it("blocked (up to page 8): the panel says why; Log it is off (the journey's foot reads `blocked`)", () => {
    const r = howMuchMore(hmmInput({ ...hmmFresh(), mode: "upto", n: 8 }, "Greg", SENT, WC));
    expect(r.blocked).toBe(true);
    expect(text(draw({ mode: "upto", n: 8 }))).toContain("Greg already has up to page 10. Pick a later page.");
  });
  it("“Greg also asked for”: Author bio, Synopsis (again: it went), Something else; no query letter, no “the rest”", () => {
    const h = draw({ open: true });
    const t = text(h);
    expect(t).toContain("Greg also asked for");
    expect(t).toMatch(/Author bio Synopsis again Something else/);
    expect(t).not.toMatch(/query letter|the rest/i);
    const o = text(draw({ open: true, other: true }));
    expect(draw({ open: true, other: true })).toContain('placeholder="What was it? For example, a series outline"');
    expect(o).not.toContain("+ Greg asked for something else too");
  });
  it("the To-do desk's panel reads “Once sent, Greg will have …”", () => {
    const r = howMuchMore(hmmInput(hmmFresh(), "Greg", SENT, WC));
    expect(text(renderToStaticMarkup(<HmmPanel r={r} first="Greg" once />))).toContain("Once sent, Greg will have 60 of about 344 pages");
  });
});

describe("How much more — where it is mounted", () => {
  const src = readFileSync(join(__dirname, "QcRespondStages.tsx"), "utf8");
  it("the journey draws it on a request for more, on the desktop only (the phone keeps its own entry screens)", () => {
    expect(src).toMatch(/const isMore = !p\.phone && s\.kind === "pr" && [^\n]*SENT_STAGES\.has/);
    expect(src).toMatch(/if \(isMore\) return \([\s\S]{0,400}<QcHowMuchMore /);
  });
  it("it builds on the sample picker's parts and the app's own menu", () => {
    const c = readFileSync(join(__dirname, "QcHowMuchMore.tsx"), "utf8");
    expect(c).toMatch(/import \{ TypedWhole \} from "\.\.\/\.\.\/queryActions\/controls"/);
    expect(c).toMatch(/MenuField/);
  });
});
