/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7, Phases 1–2 — locks on the plain header, the explainer card, the notice, the list, the open letter's
 * band and "The letter" tab (static markup and the stylesheets; the rendered page is measured in
 * tests/e2e/queryLettersV7.measure.ts). Replaces v6's qlv6Desk.test.tsx (its desk header, comps and letter-file blocks
 * are retired).
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { ComponentType, type ManuscriptVersion } from "../../../types";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { IncludesBlock, LetterTray, NOTHING_NOTED, type RowData } from "../v6/LettersV6";
import { COMPS_FIXED, COMPS_ONCE, CompsBlockV7, LetterBand, LetterFileBlockV7, NO_COMPS } from "./LettersV7";
import { MaterialsPageHeader } from "../../materials/MaterialsPageHeader";
import { ExplainerCard } from "../../materials/ExplainerCard";
import { EXPLAINER_HEADING, EXPLAINER_LINE } from "../QueryLettersPage";
import { closeExplainer, explainerClosed, explainerKey } from "../../../lib/explainerCard";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
const L = (id: string, name: string, x: Partial<ManuscriptVersion> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: name, fileAttached: false, createdDate: "2026-03-01", ...x }) as ManuscriptVersion;
const R = (id: string, name: string, sent = 0, more = 0): RowData => ({ letter: L(id, name), sent, more });
const noop = () => undefined;
const ref = <T,>() => ({ current: null }) as React.RefObject<T | null>;
const css6 = readFileSync("src/components/letters/v6/qlv6.css", "utf8");
const css7 = readFileSync("src/components/letters/v7/qlv7.css", "utf8");
const cssH = readFileSync("src/components/materials/materialsPageHeader.css", "utf8");
const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
const rule = (css: string, sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };

/* ══ Phase 1 ══ */
describe("the plain Materials header", () => {
  const h = renderToStaticMarkup(<MaterialsPageHeader title="Query letters" line="Managing 3 different letters for Salt, 2 of them out with queries"
    primary={{ label: "+ New letter", onClick: noop, probe: "new" }} />);
  it("title, line and the solid navy + New letter; no secondary while none is passed", () => {
    expect(text(h)).toBe("Query letters Managing 3 different letters for Salt, 2 of them out with queries + New letter");
    expect(h).toMatch(/<h1 class="mph-h" data-mph="title"/);
    expect(h).toContain('class="mph-b mph-b--p" data-mph="new"');
    expect(h).not.toContain("mph-b--o");
  });
  it("the ref's .mh and .mb values: typewriter 56px, the line 20px, a 1px hairline, 45px buttons", () => {
    expect(rule(cssH, ".mph .mph-t > .mph-h")).toContain("font: 400 56px/1.05 var(--sp-type) !important");
    expect(rule(cssH, ".mph .mph-t > .mph-l")).toContain("font: 400 20px/1.3 var(--sp-serif)");
    expect(rule(cssH, ".mph")).toMatch(/align-items: flex-end;[\s\S]*border-bottom: 1px solid #d8cfc2/);
    expect(rule(cssH, ".mph .mph-b--p")).toContain("background: var(--sp-anthracite); color: #fff;");
  });
  it("the page uses it, and the navy header has left this page (OpenHeader and the Query Centre's sheets are not imported)", () => {
    expect(page).toContain("<MaterialsPageHeader");
    expect(page).not.toMatch(/OpenHeader|queries\/centre\/qcv/);
  });
});

describe("the explainer card", () => {
  const h = renderToStaticMarkup(<ExplainerCard label="Why" heading={EXPLAINER_HEADING} line={EXPLAINER_LINE} art={{ src: "/a.png", mirrored: true }} onClose={noop} />);
  it("the final words, the drawing mirrored, a close cross; no How it works when there is nothing to open", () => {
    expect(text(h)).toBe("Tried more than one letter? Keep them all here. Record which letter went with each query and you'll see which one agents ask to read more from, so you know which to keep sending.");
    expect(h).toContain('class="mex-img is-mirrored"');
    expect(h).toContain('data-mex="close" aria-label="Close"');
    expect(h).not.toContain('data-mex="how"');
    expect(rule(cssH, ".mex .mex-img.is-mirrored")).toContain("transform: scaleX(-1)");
  });
  it("the page leaves How it works out (no page guide exists for Query letters) and shows no card on day one", () => {
    expect(page).not.toContain("onHow=");
    expect(page).toContain("{!loading && n > 0 && !cardClosed ? (");
  });
  it("closing is remembered per writer per device", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    expect(explainerClosed("query-letters", "u1")).toBe(false);
    closeExplainer("query-letters", "u1");
    expect(store.get(explainerKey("query-letters", "u1"))).toBe("1");
    expect(explainerClosed("query-letters", "u1")).toBe(true);
    expect(explainerClosed("query-letters", "u2")).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe("the notice: a solid blush band, never hatched", () => {
  it("#f6e5dc with a 1px #e6c9ba inner line, and the white outline button", () => {
    expect(rule(css7, ".ql7p .ql7-nq")).toMatch(/background: #f6e5dc; box-shadow: inset 0 0 0 1px #e6c9ba;/);
    expect(css7 + css6 + cssH).not.toMatch(/repeating-linear-gradient/);
    expect(rule(css7, ".ql7p .ql7-b2")).toMatch(/background: #fff; color: var\(--sp-anthracite\); box-shadow: inset 0 0 0 1.5px var\(--sp-anthracite\)/);
  });
  it("shown only above zero, and it opens the existing Pick panel", () => {
    expect(page).toContain("const notice = noLetter > 0 ? noLetterNotice(noLetter) : null;");
    expect(page).toContain('data-ql7="pick" onClick={() => openJourney("pick")}');
  });
});

const tray = (p: Partial<React.ComponentProps<typeof LetterTray>> = {}) => renderToStaticMarkup(
  <LetterTray rows={[R("a", "Hook-first", 24, 9), R("b", "Voice-led", 2, 0), R("c", "Comps-forward")]} inUseId="b" selId="a" onSelect={noop} onNew={noop}
    retired={[R("r", "First attempt", 5)]} showRetired={false} onToggleRetired={noop} onBack={noop} {...p} />,
);
describe("the list: navy means selected, the pill means in use; the round plus; no note", () => {
  it("one row per letter: the name and its line, the selected one pressed", () => {
    const h = tray();
    const t = text(h);
    expect(t).toContain("Hook-first 9 of 24 asked for more");
    expect(t).toContain("Voice-led In use 0 of 2 asked for more");
    expect(h).toMatch(/data-ql6="row" data-id="a" aria-pressed="true"/);
  });
  it("the selected row is navy with cream words and a navy pointer", () => {
    expect(rule(css6, '.ql6p .ql6-vr[aria-pressed="true"]')).toMatch(/background: var\(--ql6-navy\); color: var\(--ql6-cream\)/);
  });
  it("a round 48px navy plus labelled New letter, then the retired fold; no dashed row, no note", () => {
    const h = tray();
    expect(h).toMatch(/<button type="button" class="ql6-plus" data-ql6="new-row" aria-label="New letter" data-tip="New letter">/);
    expect(h).not.toContain("+ New letter");
    expect(h).not.toContain("no-letter");
    expect(text(h)).toContain("1 retired letter");
    expect(rule(css7, ".ql7p .ql6-plus")).toMatch(/width: 48px; height: 48px;[\s\S]*border-radius: 50%;[\s\S]*background: var\(--sp-anthracite\)/);
  });
});

/* ══ Phase 2 ══ */
const band = (p: Partial<React.ComponentProps<typeof LetterBand>> = {}) => renderToStaticMarkup(
  <LetterBand name="Hook-first" inUse={false} tab="letter" rename={null} penRef={ref<HTMLButtonElement>()} onTab={noop} onUse={noop}
    onRenameStart={noop} onRenameChange={noop} onRenameSave={noop} onRenameCancel={noop} onRetire={noop} {...p} />,
);
describe("the navy band", () => {
  it("not in use: the cream disc, the name, the outline Use for new queries, the control, Rename and Retire", () => {
    const h = band();
    expect(text(h)).toBe("Hook-first Use for new queries The letter Results");
    expect(h).toMatch(/data-ql6="rename-pen" data-tip="Rename" aria-label="Rename"/);
    expect(h).toMatch(/data-ql6="retire" data-tip="Retire this letter" aria-label="Retire this letter"/);
  });
  it("in use: the cream pill and no Retire", () => {
    const h = band({ inUse: true });
    expect(text(h)).toContain("In use for new queries");
    expect(h).not.toContain('data-ql6="retire"');
  });
  it("the segmented control: The letter then Results, as tabs", () => {
    const h = band({ tab: "results" });
    expect(h).toMatch(/role="tablist"[^>]*data-ql7="seg"/);
    expect(h).toMatch(/aria-selected="false" data-ql7="seg-b" data-t="letter">The letter<\/button><button[^>]*aria-selected="true" data-ql7="seg-b" data-t="results">Results/);
  });
  it("renaming: a field, a tick and a cross; an empty name is refused", () => {
    const h = band({ rename: { value: "", err: "Give the letter a name." } });
    expect(h).toContain('data-ql6="rename-input"');
    expect(h).toContain('aria-invalid="true"');
    expect(text(h)).toContain("Give the letter a name.");
    expect(page).toContain('if (!next) { setRename({ ...rename, err: "Give the letter a name." }); return; }');
    expect(page).toContain("useEffect(() => { if (!rename && penBack.current) { penBack.current = false; penRef.current?.focus(); } }, [rename]);");
  });
  it("the band and the control are the Dashboard chart card's (tokens, not the ref's hexes)", () => {
    expect(rule(css7, ".ql7p .ql7-band")).toMatch(/background: var\(--sp-anthracite\)/);
    expect(rule(css7, ".ql7p .ql7-tog")).toMatch(/border-radius: var\(--sp-vsw-r\)/);
    expect(rule(css7, ".ql7p .ql7-tog button")).toMatch(/height: var\(--sp-vsw-opt-h\);[\s\S]*border-radius: var\(--sp-vsw-opt-r\)/);
    expect(page).toContain('className="ql7-desk sp-rc"');
    expect(page).toContain('className="ql7-in sp-rc-in"');
  });
  it("the page opens on The letter, keeps the tab between letters, and resets it on a fresh visit", () => {
    expect(page).toContain('const [tab, setTab] = useState<LetterTab>("letter");');
    expect(page).toContain('useEffect(() => { if (!active) setTab("letter"); }, [active]);');
    expect(page).not.toMatch(/setTab\("letter"\)[^;]*\[sel\]/);
  });
});

const inc = renderToStaticMarkup(
  <IncludesBlock items={["Opens with the hook", "Short bio to close"]} adding={false} draft="" inputRef={ref<HTMLInputElement>()}
    onDraft={noop} onStartAdd={noop} onAdd={noop} onCloseAdd={noop} onRemove={noop} />,
);
describe("The letter: three small banded cards", () => {
  it("what it includes: the ordered list with solid navy discs and + Add to the list", () => {
    expect(text(inc)).toContain("What it includes Opens with the hook Short bio to close + Add to the list");
    expect(rule(css6, ".ql6p .ql6-parts li::before")).toMatch(/background: var\(--ql6-navy\); color: var\(--ql6-cream\)/);
    expect(NOTHING_NOTED).toMatch(/^Nothing noted yet\./);
  });
  it("the first card's band is blue-grey, the others sand, read from the Dashboard's stage colours", () => {
    expect(rule(css7, ".ql7p .ql7-dab > .ql6-pn:first-child > .ql6-ph")).toContain("background: var(--ql7-blue)");
    expect(rule(css7, ".ql7p .ql7-dab > .ql6-pn > .ql6-ph")).toContain("background: var(--ql7-sand)");
    expect(page).toContain('"--ql7-blue": STAGE_COLOURS.full.bandRequested, "--ql7-sand": STAGE_COLOURS.queried.band');
  });
  it("at a desk of 860 or less the first card spans the row", () => {
    expect(css7).toMatch(/@container ql7desk \(max-width: 860px\) \{[\s\S]*?\.ql7-dab > \.ql6-pn:first-child \{ grid-column: 1 \/ -1; \}/);
  });
});

const cmp = (p: Partial<React.ComponentProps<typeof CompsBlockV7>> = {}) => renderToStaticMarkup(
  <CompsBlockV7 named={[{ id: "c1", title: "Salt Road" }, { id: "c2", title: "Harbour Lights", media: "tv" }]} fixed={false} once={false}
    options={[{ key: "k3", title: "The Quiet Ledger" }, { key: "k4", title: "Glass" }]} popOpen={false} ticked={new Set()}
    popRef={ref<HTMLDivElement>()} addRef={ref<HTMLButtonElement>()}
    onTogglePop={noop} onPick={noop} onTick={noop} onSaveTicked={noop} onRemove={noop} {...p} />,
);
describe("comps it mentions", () => {
  it("chips with crosses, the count in the band, + Add a comp", () => {
    const h = cmp();
    expect((h.match(/data-ql6="chip-rm"/g) ?? []).length).toBe(2);
    expect(h).toMatch(/data-ql6="comps-count">2</);
    expect(text(h)).toContain("+ Add a comp");
  });
  it("gone out with comps recorded: no crosses, no add, the fixed line", () => {
    const h = cmp({ fixed: true });
    expect(h).not.toContain('data-ql6="chip-rm"');
    expect(h).not.toContain('data-ql6="comp-add"');
    expect(text(h)).toContain(COMPS_FIXED);
  });
  it("gone out with none recorded: a multi-select with ticks, the one line, and Save comps (nothing written until Save)", () => {
    const h = cmp({ named: [], once: true, popOpen: true, ticked: new Set(["k4"]) });
    expect(text(h)).toContain(NO_COMPS);
    expect(h).toMatch(/role="checkbox" aria-checked="false" data-ql7="tick" data-key="k3"/);
    expect(h).toMatch(/role="checkbox" aria-checked="true" data-ql7="tick" data-key="k4"/);
    expect(text(h)).toContain(`${COMPS_ONCE} Save comps`);
    expect(COMPS_ONCE).toBe("You can't change these once saved, because this letter has already gone out.");
    expect(h).not.toContain('data-ql6="comp-pick"');
    /* the page writes compIds only in saveTicked (and v6's single pick for a letter not yet out) */
    const once = page.slice(page.indexOf("const tick = "), page.indexOf("const saveTicked"));
    expect(once).not.toContain("updateVersion");
    expect(page).toContain("const selOnce = selLetter ? !letterRecorded(selLetter) && letterSent(selLetter.id, queries as Query[], versions, packages) : false;");
  });
});

describe("Attachments (v6's The letter itself, renamed)", () => {
  it("empty: the dashed box", () => {
    const t = text(renderToStaticMarkup(<LetterFileBlockV7 file={null} at={null} onAttach={noop} onRemove={noop} />));
    expect(t).toBe("Attachments Attach a copy of this letter Word or PDF, so it’s here when you need it");
  });
  it("attached: the name, Attached {date}, a cross and Replace it", () => {
    const h = renderToStaticMarkup(<LetterFileBlockV7 file="Hook-first.docx" at="3 Aug" onAttach={noop} onRemove={noop} />);
    expect(text(h)).toBe("Attachments Hook-first.docx Attached 3 Aug Replace it");
    expect(h).toContain('data-ql6="lf-rm"');
  });
});
