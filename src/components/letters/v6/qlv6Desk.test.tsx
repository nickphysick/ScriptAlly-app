/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6, Phase 2 — locks on the list and the desk (static markup and the stylesheet; the rendered page is
 * measured in tests/e2e/queryLettersV6.measure.ts). Navy on a list row means selected, the pill means in use, the desk's
 * header is white; the desk header's actions; the inline rename; what it includes; comps as chips (fixed once sent); the
 * letter itself.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { ComponentType, type ManuscriptVersion } from "../../../types";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { CompsBlock, COMPS_FIXED_V6, DeskHead, IncludesBlock, LetterFileBlock, LetterTray, NO_COMPS, NOTHING_NOTED, type RowData } from "./LettersV6";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
const L = (id: string, name: string, x: Partial<ManuscriptVersion> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: name, fileAttached: false, createdDate: "2026-03-01", ...x }) as ManuscriptVersion;
const R = (id: string, name: string, sent = 0, more = 0): RowData => ({ letter: L(id, name), sent, more });
const noop = () => undefined;
const ref = <T,>() => ({ current: null }) as React.RefObject<T | null>;
const css = readFileSync("src/components/letters/v6/qlv6.css", "utf8");
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };

const tray = (p: Partial<React.ComponentProps<typeof LetterTray>> = {}) => renderToStaticMarkup(
  <LetterTray rows={[R("a", "Hook-first", 24, 9), R("b", "Voice-led", 2, 0), R("c", "Comps-forward")]} inUseId="b" selId="a" onSelect={noop} onNew={noop}
    unpicked={3} onPick={noop} retired={[R("r", "First attempt", 5)]} showRetired={false} onToggleRetired={noop} onBack={noop} {...p} />,
);

describe("the list: navy means selected, the pill means in use", () => {
  it("one row per letter: the name and its line, the selected one pressed", () => {
    const h = tray();
    const t = text(h);
    expect(t).toContain("Hook-first 9 of 24 asked for more");
    expect(t).toContain("Voice-led In use 0 of 2 asked for more");
    expect(t).toContain("Comps-forward Not sent yet");
    expect(h).toMatch(/data-ql6="row" data-id="a" aria-pressed="true"/);
    expect(h).toMatch(/data-ql6="row" data-id="b" aria-pressed="false"/);
  });
  it("the letter in use carries the pill and the navy disc whether or not it is selected", () => {
    for (const selId of ["a", "b"]) {
      const h = tray({ selId });
      const b = h.slice(h.indexOf('data-id="b"'), h.indexOf('data-id="c"'));
      expect(b).toContain('data-ql6="in-use"');
      expect(b).toContain('data-on="true"');
      expect((h.match(/data-ql6="in-use"/g) ?? []).length).toBe(1);
    }
  });
  it("the selected row is navy with cream words and a navy pointer; the desk's header is white", () => {
    expect(rule('.ql6p .ql6-vr[aria-pressed="true"]')).toMatch(/background: var\(--ql6-navy\); color: var\(--ql6-cream\)/);
    expect(rule('.ql6p .ql6-vr[aria-pressed="true"]::after')).toMatch(/border-left-color: var\(--ql6-navy\)/);
    expect(rule(".ql6p .ql6-dh")).toMatch(/background: #fff;/);
    expect(rule(".ql6p .ql6-dh")).not.toMatch(/navy|anthracite/);
  });
  it("then the dashed New letter row, the white note and the retired fold", () => {
    const t = text(tray());
    expect(t).toContain("+ New letter 3 queries have no letter recorded. Pick their letters 1 retired letter");
    expect(t).not.toContain("First attempt");
    const open = text(tray({ showRetired: true }));
    expect(open).toContain("First attempt 5 sent Bring back");
  });
  it("no note when every query has its letter", () => expect(tray({ unpicked: 0 })).not.toContain('data-ql6="no-letter"'));
  it("one query: the singular", () => expect(text(tray({ unpicked: 1 }))).toContain("1 query has no letter recorded."));
});

const head = (p: Partial<React.ComponentProps<typeof DeskHead>> = {}) => renderToStaticMarkup(
  <DeskHead letter={L("a", "Hook-first")} inUse={false} rename={null} penRef={ref<HTMLButtonElement>()} onUse={noop}
    onRenameStart={noop} onRenameChange={noop} onRenameSave={noop} onRenameCancel={noop} onRetire={noop} {...p} />,
);
describe("the desk's header", () => {
  it("not in use: the standard primary Use for new queries, Rename and Retire as icon buttons with a label on hover", () => {
    const h = head();
    expect(h).toMatch(/<button type="button" class="sp-btn sp-btn--fill ql6-b1" data-ql6="use">Use for new queries<\/button>/);
    expect(h).toMatch(/data-ql6="rename-pen" data-tip="Rename" aria-label="Rename"/);
    expect(h).toMatch(/data-ql6="retire" data-tip="Retire this letter" aria-label="Retire this letter"/);
  });
  it("in use: the navy pill, Rename, and no Retire", () => {
    const h = head({ inUse: true });
    expect(text(h)).toContain("In use for new queries");
    expect(h).not.toContain('data-ql6="use"');
    expect(h).not.toContain('data-ql6="retire"');
    expect(h).toContain('data-ql6="rename-pen"');
  });
  it("renaming: the name is a field in the heading's face and size, with a tick and a cross", () => {
    const h = head({ rename: { value: "Hook-first", err: null } });
    expect(h).toMatch(/<input class="ql6-dh-n ql6-rn-in" data-ql6="rename-input" aria-label="Letter name"[^>]*value="Hook-first"/);
    expect(h).toContain('data-ql6="rename-ok"');
    expect(h).toContain('data-ql6="rename-no"');
    expect(h).not.toContain('data-ql6="desk-name"');
  });
  it("an empty name is refused, and says so", () => {
    const h = head({ rename: { value: "", err: "Give the letter a name." } });
    expect(h).toContain('aria-invalid="true"');
    expect(text(h)).toContain("Give the letter a name.");
    const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
    expect(page).toContain('if (!next) { setRename({ ...rename, err: "Give the letter a name." }); return; }');
    expect(page).toContain("useEffect(() => { if (!rename && penBack.current) { penBack.current = false; penRef.current?.focus(); } }, [rename]);");
  });
});

const inc = (p: Partial<React.ComponentProps<typeof IncludesBlock>> = {}) => renderToStaticMarkup(
  <IncludesBlock items={["Opens with the hook", "Short bio to close"]} adding={false} draft="" inputRef={ref<HTMLInputElement>()}
    onDraft={noop} onStartAdd={noop} onAdd={noop} onCloseAdd={noop} onRemove={noop} {...p} />,
);
describe("what it includes", () => {
  it("an ordered list, a remove cross on each, then + Add to the list", () => {
    const h = inc();
    expect(h).toMatch(/<ol class="ql6-parts"/);
    expect((h.match(/data-ql6="part-rm"/g) ?? []).length).toBe(2);
    expect(text(h)).toContain("What it includes Opens with the hook Short bio to close + Add to the list");
  });
  it("the numbered discs are solid navy", () => expect(rule(".ql6p .ql6-parts li::before")).toMatch(/background: var\(--ql6-navy\); color: var\(--ql6-cream\)/));
  it("adding: an input and Add", () => {
    const h = inc({ adding: true });
    expect(h).toContain('data-ql6="part-input"');
    expect(h).toMatch(/data-ql6="part-add">Add</);
    expect(h).not.toContain('data-ql6="part-start"');
  });
  it("nothing noted", () => expect(text(inc({ items: [] }))).toContain(NOTHING_NOTED));
});

const cmp = (p: Partial<React.ComponentProps<typeof CompsBlock>> = {}) => renderToStaticMarkup(
  <CompsBlock named={[{ id: "c1", title: "Salt Road" }, { id: "c2", title: "Harbour Lights", media: "tv" }]} fixed={false}
    options={[{ key: "k3", title: "The Quiet Ledger" }]} popOpen={false} popRef={ref<HTMLDivElement>()} addRef={ref<HTMLButtonElement>()}
    onTogglePop={noop} onPick={noop} onRemove={noop} {...p} />,
);
describe("comps it mentions: chips, no covers", () => {
  it("one chip per comp with its icon and a cross, a count, and + Add a comp", () => {
    const h = cmp();
    expect((h.match(/data-ql6="chip"/g) ?? []).length).toBe(2);
    expect((h.match(/data-ql6="chip-rm"/g) ?? []).length).toBe(2);
    expect(h).toMatch(/data-ql6="comps-count">2</);
    expect(text(h)).toContain("+ Add a comp");
    expect(h).not.toMatch(/<img|ql6-cv|cover/i);
  });
  it("the add chip opens the comps not already on the letter", () => {
    const t = text(cmp({ popOpen: true }));
    expect(t).toContain("From your library The Quiet Ledger");
  });
  it("a letter that has gone out: chips without crosses, and the one plain line in place of the add chip", () => {
    const h = cmp({ fixed: true });
    expect(h).not.toContain('data-ql6="chip-rm"');
    expect(h).not.toContain('data-ql6="comp-add"');
    expect(text(h)).toContain(COMPS_FIXED_V6);
    expect(COMPS_FIXED_V6).toBe("Comps are fixed once a letter has gone out.");
  });
  it("none yet", () => expect(text(cmp({ named: [] }))).toContain(NO_COMPS));
  it("the page reads comps v25's rule as it is (letterFixed), and does not relax it", () => {
    const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
    expect(page).toContain("const selFixed = selLetter ? letterFixed(selLetter, queries as Query[], versions, packages) : false;");
    expect(readFileSync("src/lib/db.tsx", "utf8")).toContain("if (letter && letterFixed(letter, queries, versions, packages)) {");
  });
});

describe("the letter itself", () => {
  it("empty: the dashed box", () => {
    const t = text(renderToStaticMarkup(<LetterFileBlock file={null} at={null} onAttach={noop} onRemove={noop} />));
    expect(t).toContain("The letter itself Attach a copy of this letter Word or PDF, so it’s here when you need it");
  });
  it("attached: the navy tile, the name, Attached {date}, a cross and Replace it", () => {
    const h = renderToStaticMarkup(<LetterFileBlock file="Hook-first.docx" at="3 Aug" onAttach={noop} onRemove={noop} />);
    expect(text(h)).toContain("Hook-first.docx Attached 3 Aug");
    expect(h).toContain('data-ql6="lf-rm"');
    expect(text(h)).toContain("Replace it");
    expect(rule(".ql6p .ql6-lf-i")).toMatch(/background: var\(--ql6-navy\)/);
  });
});

describe("no hatched pink ground, no founding band on this page", () => {
  it("the v6 sheet draws no stripes, and the page renders no band", () => {
    expect(css).not.toMatch(/repeating-linear-gradient/);
    const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
    expect(page).not.toMatch(/UnpickedBand|Founding|founding/);
  });
});
