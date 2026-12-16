/**
 * Query Centre v155 — the list's states: the shared panel, its placement on the page, and its stylesheet. The rendered
 * values are measured by tests/e2e/qc155.measure.ts; these read the source and the static markup.
 */
import React from "react";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { FirstPanel155 } from "./QcState155";
import { QC155_LOAD, qcLoadPhase } from "./useQcLoad";
import { QcHeader1531 } from "./QcHeader1531";

const DIR = new URL("./", import.meta.url);
const read = (f: string) => { try { return readFileSync(new URL(f, DIR), "utf8"); } catch { return ""; } };
const css = read("qcv155.css");
const page = read("QcPage151.tsx");
const queries = read("../../Queries.tsx");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "");
const rule = (sel: string): string => {
  for (const m of bare.matchAll(/([^{}]+)\{([^}]*)\}/g)) if (m[1].split(",").some((s) => s.trim() === sel)) return m[2];
  return "";
};

describe("v155 · the shared panel", () => {
  it("is styled as the ref's panel", () => {
    const p = rule(".qc151.qc153 .qc155-panel.qc155-panel");
    expect(p).toMatch(/padding:\s*34px 30px/);
    expect(p).toMatch(/border-radius:\s*16px/);
    expect(p).toMatch(/background:\s*#fff/);
    expect(p).toMatch(/box-shadow:\s*0 0 0 1px #e6dfd4/);
    expect(p).toMatch(/margin:\s*14px 0 18px/);
    const h = rule(".qc151.qc153 .qc155-panel .qc155-h.qc155-h");
    expect(h).toMatch(/font-family:\s*var\(--sp-type\)\s*!important/);
    expect(rule(".qc151.qc153 .qc155-panel .qc155-p.qc155-p")).toMatch(/font-family:\s*var\(--sp-serif\)/);
    expect(h).toMatch(/font-size:\s*26px/);
    expect(h).toMatch(/color:\s*#1c130f/);
    expect(rule(".qc151.qc153 .qc155-panel .qc155-p.qc155-p")).toMatch(/max-width:\s*60ch/);
    expect(rule(".qc151.qc153 .qc155-panel .qc155-p a")).toMatch(/text-underline-offset:\s*3px/);
  });
});

describe("v155 §1 · the quiet state on the page", () => {
  it("query list default v1 — the calm line opens the list, in place of v155's panel", () => {
    expect(page).not.toMatch(/QuietPanel155/);
    expect(page.indexOf('data-qld="calm"')).toBeLessThan(page.indexOf("p.sections.map((s)"));
  });
  it("is decided from the data (lib/qc155) and never while loading", () => {
    /* RE-POINTED (overnight fixes v1, Part 2): a failed read is decided first, then loading, as before */
    expect(queries).toContain('const state155: State155 | null = qcLoadFail ? { kind: "error", words: qcLoadFail.words, busy: qcLoadFail.busy, retry: qcLoadFail.retry }\n    : showGridSkeleton ? { kind: "loading", show: qcDesk && qcLoad.phase === "skeleton" }');
    expect(queries).toContain("state155={state155}");
  });
  it("its review aid is gated on the build mode at the call site", () => {
    expect(queries).toContain('import.meta.env.MODE !== "production" ? qcStateAid() : null');
  });
});

describe("v155 §2 · day one", () => {
  const html = renderToStaticMarkup(<FirstPanel155 onImport={() => {}} />);
  it("the panel's heading and body, exactly", () => {
    expect(html).toContain(">No queries yet.</h2>");
    const text = html.replace(/<[^>]+>/g, "");
    /* RE-POINTED (overnight fixes v1, 14 Nov ruling): the template's clause went with the template */
    expect(text).toContain("Log your first query and it will appear here, with the date a reply is expected. Already keeping a tracker somewhere? Bring it in with Smart import.");
    expect(text).not.toMatch(/template/i);
  });
  /* RE-POINTED (overnight fixes v1): one link now, the Import page; no download of the template */
  it("one link, to the Import page, and no template download", () => {
    expect(html).toMatch(/<a href="\/import"[^>]*>Bring it in with Smart import<\/a>/);
    expect(html.match(/<a\b/g) ?? []).toHaveLength(1);
    expect(html).not.toMatch(/pipeline-import-template|download=""/);
    expect(html).not.toMatch(/<(img|svg|button)\b/);
  });
  it("the header's title reads No queries yet at 0, and the count line otherwise", () => {
    const hd = (sent: number) => renderToStaticMarkup(<QcHeader1531 loading={false} onLog={() => {}} onRecord={() => {}} counts={{ ms: "The Salt Road", sent, active: 0, heardPct: 0 }} />);
    expect(hd(0)).toMatch(/data-qc151="title">No queries yet<\/h1>/);
    expect(hd(0)).toContain("The Salt Road");
    expect(hd(0)).toContain("+ Log a query");
    expect(hd(0)).toContain("Record a response");
    expect(hd(3)).toMatch(/data-qc151="title">3 queries sent<\/h1>/);
  });
  it("the list draws the panel and nothing else: no group headings, no rows, no no-match line", () => {
    const list = page.slice(page.indexOf('data-qc151="table"'));
    expect(page).toContain('const first155 = p.state155?.kind === "first";');
    /* Birds-eye first v1: the no-match line sits in the card (wrap169) so the navy bar stays over it */
    expect(list).toMatch(/: first155 \? <FirstPanel155 onImport=\{p\.onImport\} \/> : empty \? wrap169\(/);
  });
  it("the rail recedes and is inert, and Birds-eye gives way to the panel", () => {
    /* RE-POINTED (overnight fixes v1, Part 2): the rail is inert on day one and on a failed read alike */
    expect(page).toMatch(/data-qc153="rail-column"[^>]*inert=\{first155 \|\| !!error155 \|\| undefined\}/);
    expect(rule(".qc151.qc153 .qc153-railcol[data-qc155-inert]")).toMatch(/opacity:\s*0?\.4/);
    expect(rule(".qc151.qc153 .qc153-railcol[data-qc155-inert]")).toMatch(/pointer-events:\s*none/);
    expect(page).toContain("{birds && !first155 && !loading155 && !error155 ? (");
  });
  it("is decided from the manuscript's own rows, never the searched view, and never while loading", () => {
    expect(queries).toContain('qcLivingRows.length === 0 ? { kind: "first" }');
  });
  it("replaces the desktop's earlier empty page: the first-run branch is the phone's only", () => {
    expect(queries).not.toMatch(/<QcEmpty138[\s/>]|from "\.\/queries\/centre\/QcEmpty138"/);
    expect(queries).toMatch(/\{!qcLoad\.loading && !qcDesk && \(\(lhOverride === null && emptyKind === "first"\) \|\| lhOverride === 0\) \? \(/);
  });
});

describe("v155 §3 · the loading skeleton", () => {
  it("is not shown before 200ms, is shown after, and gives way the moment the data lands", () => {
    const T = QC155_LOAD;
    expect([T.delayMs, T.minMs]).toEqual([200, 0]);
    expect(qcLoadPhase({ ready: false, sinceMountMs: 0, skeletonForMs: null }, T)).toBe("blank");
    expect(qcLoadPhase({ ready: false, sinceMountMs: 199, skeletonForMs: null }, T)).toBe("blank");
    expect(qcLoadPhase({ ready: true, sinceMountMs: 199, skeletonForMs: null }, T)).toBe("content");
    expect(qcLoadPhase({ ready: false, sinceMountMs: 200, skeletonForMs: null }, T)).toBe("skeleton");
    expect(qcLoadPhase({ ready: true, sinceMountMs: 201, skeletonForMs: 1 }, T), "no floor: straight to the list").toBe("content");
  });
  it("the desktop page asks for those timings; every other reader keeps the hook's own", () => {
    expect(queries).toContain("useQcLoad(collectionsReady && activitiesReady, qcDesk ? QC155_LOAD : undefined)");
    expect(qcLoadPhase({ ready: false, sinceMountMs: 150, skeletonForMs: null })).toBe("skeleton");
  });
  /* RE-POINTED (v172.4): the card-grid skeleton (Skeleton155) is retired; the loading shell is QcSk172 on the list's own
     card and the panel's frame — its shape, inertness and "no figure" are qcv1724.test.tsx and tests/e2e L15 */
  it("the list is aria-busy while loading, and draws the skeleton only once it is due", () => {
    expect(page).toMatch(/data-qc151="table" data-qcv="list" aria-busy=\{loading155 \|\| undefined\}/);
    expect(page).toContain('const loading155 = p.state155?.kind === "loading";');
    /* RE-POINTED (overnight fixes v1, Part 2): the error is drawn first, then loading, then day one */
    expect(page).toMatch(/\{error155 \? <LoadFailed [^}]*\}[^\n]*\n\s+: loading155 \? \(sk172 \? wrap169\(<Skeleton172 \/>\) : null\) : first155/);
    expect(queries).toContain('showGridSkeleton ? { kind: "loading", show: qcDesk && qcLoad.phase === "skeleton" }');
  });
  it("no spinner on the page", () => {
    const code = (page + read("QcState155.tsx")).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toMatch(/spinner|role="progressbar"/i);
  });
});
