/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list rows v1 — the row's cells, from the rendered markup and the helpers' own answers. Geometry (the columns'
 * widths, centring, hover) is not claimed here: it is measured on the rendered page, tests/e2e/contactListRows.measure.ts.
 */
import { describe, expect, it } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { ContactSheet26, abroadOf, replyWindowWords } from "./ContactSheet26";
import { emptyContactFilters, type AgentFacts } from "../../../lib/contactList";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const noop = () => {};
const fx = (id: string, agent: Record<string, unknown> = {}, o: Partial<AgentFacts> = {}): AgentFacts => ({
  agent: { id, name: `Ann ${id}`, agency: `${id} Literary`, ...agent } as AgentFacts["agent"], stand: "none", standing: { kind: "none" },
  status14: "none", genres: [], gaps: 0, door: "open", openKey: "open", q: null, loc: "London", ...o,
} as unknown as AgentFacts);
const sheet = (pool: AgentFacts[]) => renderToStaticMarkup(
  <ContactSheet26 pool={pool} all={pool} group="none" sortKey="surname" reversed={false} onSort={noop} filters={emptyContactFilters()}
    onFilters={noop} onClearAll={noop} search="" onSearch={noop} genreWord={(g) => g} genreHit={() => false} openId={null} onOpen={noop}
    onExport={noop} gapsOf={() => null} onFill={noop} onClearFilters={noop} homeCountry="GB" onAddDetail={noop} />);
const row = (h: string, id: string) => h.slice(h.indexOf(`data-id="${id}"`), h.indexOf('data-clr="chev"', h.indexOf(`data-id="${id}"`)));

describe("Contact list rows v1 · Phase 1 — the columns and cells", () => {
  it("the headings: Agent · Fit · Genres sought · Response time · Query status, each with its short word where it has one", () => {
    const h = sheet([fx("a")]);
    expect([...h.matchAll(/data-clr-h="(\w+)"/g)].map((m) => m[1])).toEqual(["agent", "fit", "genres", "policy", "status"]);
    expect(h).toContain('<span data-clr-hl="l">Genres sought</span><span data-clr-hl="s">Genres</span>');
    /* RE-POINTED by Contact list tidy v2: "Response policy" is renamed "Response time" (still sorted by reply time) */
    expect(h).toContain('<span data-clr-hl="l">Response time</span><span data-clr-hl="s">Response</span>');
    expect(h).not.toContain("Response policy");
    expect(h).not.toContain("What they want");
  });
  it("every row: six cells in the headings' order", () => {
    const h = sheet([fx("a"), fx("b", { genres: ["Crime"] })]);
    for (const id of ["a", "b"]) expect([...row(h, id).matchAll(/role="cell"[^>]*data-clr="(\w+)"/g)].map((m) => m[1])).toEqual(["agent", "fit", "genres", "policy", "status"]);
  });
  it("the agency line is the agency alone; a flag only abroad, titled city and country", () => {
    const h = sheet([fx("home", { city: "Leeds", country: "GB" }), fx("away", { city: "New York", country: "US" }), fx("bare", { country: "United States" })]);
    expect(row(h, "home")).toContain('<span data-cl26="agency" title="home Literary">home Literary</span></small>');
    expect(row(h, "home")).not.toMatch(/Leeds|London|data-clr="flag"/);
    expect(row(h, "away")).toMatch(/class="clr-flag fi fi-us" data-clr="flag" role="img" title="New York, United States"/);
    expect(row(h, "bare")).toMatch(/data-clr="flag" role="img" title="United States"/);
    expect(abroadOf({ country: "GB", city: "Leeds" }, "GB")).toBeNull();
    expect(abroadOf({ country: "", city: "Paris" }, "GB")).toBeNull();
    expect(abroadOf({ country: "IE", city: "Dublin" }, "GB")?.title).toBe("Dublin, Ireland");
  });
  it("Fit is the writer's stars, out of the name line; unrated is a quiet dash titled Not rated yet", () => {
    const h = sheet([fx("r", { starRating: 4 }), fx("u")]);
    expect(row(h, "r")).toMatch(/data-clr="fit"[^>]*><span class="clp2-fit"[^>]*data-n="4"/);
    expect(row(h, "r")).not.toContain("clp2-nl");
    expect(row(h, "u")).toContain('<span class="clr-dash" data-clr="unrated" role="img" title="Not rated yet" aria-label="Not rated yet">–</span>');
  });
  it("Genres sought: one fitted line then +n; none on file is \"+ Add genres\", never \"No genres yet\"", () => {
    const h = sheet([fx("three", { genres: ["Crime", "Noir", "Gothic"] }), fx("none")]);
    /* RE-POINTED by Contact list tidy v1: ONE line, fitted on the page (before measuring, every tag is drawn); no `per` */
    expect(row(h, "three")).toMatch(/class="clr-gline1" data-clr="gline" data-total="3" data-shown="3"/);
    expect(h).not.toContain("data-per");
    expect(row(h, "none")).toContain('<button type="button" class="clr-add" data-clr="add" data-k="genres">+ Add genres</button>');
    expect(h).not.toContain("No genres yet");
  });
  /* RE-POINTED by Contact list tidy v2: the policy's speech-bubble mark, its tip and the no-hover policy line are retired —
     the cell is the reply window alone, or the prompt to add it (the agent card still shows the policy) */
  it("Response time: Up to n weeks (1 week), or + Add reply time — and nothing else, whatever the policy", () => {
    expect([replyWindowWords(1), replyWindowWords(8), replyWindowWords(0), replyWindowWords(undefined)]).toEqual(["Up to 1 week", "Up to 8 weeks", null, null]);
    const h = sheet([fx("w", { responseTimeWeeks: 6, noResponseMeansNo: true }), fx("a", { noResponseMeansNo: false }), fx("n")]);
    expect(row(h, "w")).toContain('data-clr="policy"><b>Up to 6 weeks</b></span>');
    expect(row(h, "a")).toContain('data-k="reply">+ Add reply time</button></b></span>');
    expect(row(h, "n")).toContain('data-k="reply">+ Add reply time</button></b></span>');
    expect(h).not.toMatch(/policy-mark|policy-line|clr-pm|Always replies|No response means no/);
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/\.clr-pm|clr-pol > small|@media \(hover: hover\)/);
    expect(read("./ContactRowParts.tsx")).not.toMatch(/PolicyMark|PolicyBubble|POLICY_WORDS/);
  });
  it("the columns are the card's container query, fixed widths, spare width last — never fr shares between columns", () => {
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toContain(".cl26-card { container: clr / inline-size; }");
    /* RE-POINTED by v1.2: Query status takes the spare width; the › is a fixed 30 (22 below 980) */
    expect(css).toContain("grid-template-columns: 290px 90px minmax(0, 360px) 180px minmax(220px, 1fr) 30px;");
    /* RE-POINTED by v1.2.1 (4.4): the tiers at 1100 and 900, the middle tier's own columns */
    expect(css).toMatch(/@container clr \(width < 1100px\) \{\s*\.cl26-card \.cl26-row, \.cl26-card \.cl26-th \{ grid-template-columns: 232px 72px minmax\(170px, 260px\) 160px minmax\(176px, 1fr\) 30px; column-gap: 16px; \}/);
    expect(css).toMatch(/@container clr \(width < 900px\) \{\s*\.cl26-card \.cl26-row, \.cl26-card \.cl26-th \{ grid-template-columns: 228px 64px minmax\(0, 1fr\) 138px 156px 22px; column-gap: 14px; \}/);
  });
});

import { sortFacts, HEADING_SORTS } from "../../../lib/contactList";
import { sections } from "../../../lib/contactV26";
import { FIND_AGENT } from "./ContactBar";

describe("Contact list rows v1 · Phase 3 — sorting and search", () => {
  const st = (id: string, stand: AgentFacts["stand"], status14: string, agent: Record<string, unknown> = {}) =>
    fx(id, { name: `Ann ${id}`, ...agent }, { stand, status14 } as Partial<AgentFacts>);
  it("the headings that sort: Agent, Fit, Response time, Query status — and not Genres sought", () => {
    expect(HEADING_SORTS).toEqual(["surname", "rating", "reply", "status"]);
    const h = sheet([fx("a", { starRating: 3 })]);
    expect([...h.matchAll(/data-clr-h="(\w+)"[^>]*>\s*<button[^>]*data-key="(\w+)"/g)].map((m) => `${m[1]}:${m[2]}`)).toEqual(["agent:surname", "fit:rating", "policy:reply", "status:status"]);
    expect(h).toMatch(/data-clr-h="agent"[^>]*aria-sort="ascending"/);
    expect(h).toMatch(/data-clr-h="genres"[^>]*><span data-clr-hl/);
  });
  it("Fit is disabled, and says why, while no agent is rated", () => {
    expect(sheet([fx("a")])).toMatch(/data-key="rating" disabled="" title="Fit sorts once you’ve rated your agents"/);
    expect(sheet([fx("a", { starRating: 2 })])).not.toMatch(/data-key="rating" disabled/);
  });
  it("Query status: your move first (furthest along first), then the rest by furthest along, closed last; reversed turns the whole key", () => {
    const xs = [st("pass", "closed", "closed"), st("nq", "none", "none"), st("wait", "agent", "queried"), st("fsent", "agent", "fs"),
      st("nudge", "you", "queried"), st("part", "you", "pr"), st("full", "you", "fr")];
    expect(sortFacts(xs, "status").map((x) => x.agent.id)).toEqual(["full", "part", "nudge", "fsent", "wait", "nq", "pass"]);
    expect(sortFacts(xs, "status", true).map((x) => x.agent.id)).toEqual(["pass", "nq", "wait", "fsent", "nudge", "part", "full"]);
  });
  /* RE-POINTED by Contact list tidy v2: the Letter grouping and the sort-led sections (ratings, stages, Nudge due) are
     retired. A heading's sort now sorts INSIDE every group: each group keeps the sorted list's order */
  it("a heading's sort sorts inside every group (Queried or not, by Fit)", () => {
    const q = (id: string, r?: number) => fx(id, r ? { starRating: r } : {}, { rating: r, stand: "agent", standing: { kind: "querying" }, status14: "queried" } as unknown as Partial<AgentFacts>);
    const n = (id: string, r?: number) => fx(id, r ? { starRating: r } : {}, { rating: r } as Partial<AgentFacts>);
    const sorted = sortFacts([n("a", 2), q("b", 5), n("c", 5), q("d"), n("e"), q("f", 3)], "rating");
    const S = sections(sorted, "queried");
    expect(S.map((x) => `${x.label}:${x.ids.join("")}`)).toEqual(["Not yet queried:cae", "Queried:bfd"]);
    /* the group heading: its mark, its words, its count — one heading, no margin label */
    const h = renderToStaticMarkup(<ContactSheet26 pool={sorted} all={sorted} group="queried" sortKey="rating" reversed={false} onSort={noop} filters={emptyContactFilters()}
      onFilters={noop} onClearAll={noop} search="" onSearch={noop} genreWord={(g) => g} genreHit={() => false} openId={null} onOpen={noop}
      onExport={noop} gapsOf={() => null} onFill={noop} onClearFilters={noop} homeCountry="GB" onAddDetail={noop} />);
    /* RE-POINTED by tidy v2.1: the heading is a pressable band (role="button", aria-expanded, a chevron at its end) */
    expect([...h.matchAll(/data-cl26="group-head" data-k="([^"]+)" role="button" tabindex="0" aria-expanded="true"><span class="cl26-gg" data-cl26="group-mark" data-k="(\w+)"[^>]*>[\s\S]*?<\/span><b>([^<]+)<\/b><small>([^<]+)<\/small>/g)].map((m) => m.slice(1).join("|")))
      .toEqual(["g:nq|nq|Not yet queried|3 agents", "g:q|queried|Queried|3 agents"]);
    expect(h).not.toContain("cl26-mgl");
    /* RE-POINTED by tidy v2.1: no strip above the column headings, for any grouping (Index26 is deleted) */
    expect(h).not.toContain('data-cl26="index"');
    expect((h.match(/data-cl26="group-chev"/g) ?? []).length).toBe(2);
    expect(sheet(sorted)).not.toContain('data-cl26="group-head"');
    expect(read("./ContactSheet26.tsx")).not.toMatch(/Index26|cl26-ix/);
    expect(read("./contactV26.css") + read("./contactPrinciples.css")).not.toContain(".cl26-ix");
  });
  it("tidy v2.1 — folding is view state: per grouping, never saved, every group open while Find has text", () => {
    const src = read("./ContactSheet26.tsx");
    expect(src).toContain("const isFolded = (key: string) => !searching && !!folds[p.group]?.has(key);");
    expect(src).toContain('const searching = p.search.trim() !== "";');
    expect(src).not.toMatch(/localStorage|sessionStorage|writeListView|writeListVisit/);
    expect(src).toMatch(/if \(e\.target === e\.currentTarget && \(e\.key === "Enter" \|\| e\.key === " "\)\) \{ e\.preventDefault\(\); toggleFold\(sec\.key\); \}/);
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toContain(".cl26-card .cl26-gh:hover { background: #e1e7ef; }");
    expect(css).toMatch(/\.cl26-gc \{[^}]*width: 28px; height: 28px; color: #4a5a73; transition: transform \.18s ease-out; \}/);
    expect(css).toContain('.cl26-card .cl26-gh[aria-expanded="false"] .cl26-gc { transform: rotate(-90deg); }');
    expect(css).toContain('.cl26-card .cl26-gh[aria-expanded="false"] { border-bottom-color: transparent; }');
  });
  it("tidy v2.1 — a Location heading draws the flag as an empty flag-icons span (never its class as text); No location a dotted ring", () => {
    const xs = [fx("a", { country: "GB" }), fx("b", { country: "MG" }), fx("c")];
    const h = renderToStaticMarkup(<ContactSheet26 pool={xs} all={xs} group="location" sortKey="surname" reversed={false} onSort={noop} filters={emptyContactFilters()}
      onFilters={noop} onClearAll={noop} search="" onSearch={noop} genreWord={(g) => g} genreHit={() => false} openId={null} onOpen={noop}
      onExport={noop} gapsOf={() => null} onFill={noop} onClearFilters={noop} homeCountry="GB" onAddDetail={noop} />);
    expect(h).toContain('<span class="cl26-gflag fi fi-gb" data-cl26="group-flag"></span>');
    expect(h).not.toMatch(/>[^<]*fi fi-/);
    const heads = [...h.matchAll(/data-cl26="group-head" data-k="([^"]+)"/g)].map((m) => m[1]);
    expect(heads[heads.length - 1]).toBe("g:-");
    expect(h).toMatch(/data-k="g:-"[^>]*><span class="cl26-gg" data-cl26="group-mark" data-k="nloc"[^>]*><svg viewBox="0 0 16 16" width="16" height="16"><circle[^>]*stroke="#8a8076"/);
  });
  it("the search reads Filter by name or agency, and this page hides the \"/\" hint", () => {
    expect(FIND_AGENT).toBe("Filter by name or agency");
    expect(read("./contactListRows.css")).toContain('.cl27 [data-cl26="find"] kbd { display: none; }');
  });
});

describe("Contact list rows v1.2 · Phase 1 — the pin", () => {
  it("the heading row is the pin, inside the frame; the cap is retired; its top is read off the filter panel", () => {
    const src = read("./ContactSheet26.tsx");
    expect(src).toContain('<div className="cl26-th cl26-pin" role="row" data-cl26="heads"');
    expect(src).not.toMatch(/className="cl26-pin clq-cap"|data-clq="cap"/);
    expect(src).toContain('const t = getComputedStyle(rail).top;');
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toContain("position: sticky; top: var(--clr-th-top, 12px);");
    /* RE-POINTED by Contact list tidy v2: the tinted heading (#faf8f4, a 1px #e9e0d4 line, Source Serif 600 13.5px #6b6058
       labels, 12px arrows; tidy v1's navy rule and 16px Special Elite labels retired); still no rim, no frame line */
    expect(css).toContain("--clr-head-bg: #faf8f4; --clr-head-ink: #6b6058; --clr-head-on: #1c130f; --clr-head-edge: #e9e0d4; --clr-head-arrow: #1c130f;");
    expect(css).toContain("min-height: 40px; background: var(--clr-head-bg); border-bottom: 1px solid var(--clr-head-edge);");
    expect(css).toContain("{ font: 600 13.5px/1.2 var(--sp-serif) !important; color: var(--clr-head-ink); }");
    expect(css).toContain(".cl26-card .cl26-th button i { font-size: 12px; }");
    expect(css).toContain('.cl26-card .cl26-th > [data-clr-h="agent"] { padding-left: 58px; }');
    expect(css).toContain('@container clr (width < 900px) { .cl26-card .cl26-th > [data-clr-h="agent"] { padding-left: 50px; } }');
    expect(css).not.toMatch(/1\.5px solid var\(--clr-head-edge\)|min-height: 50px; background: var\(--clr-head-bg\)/);
    expect(css).toContain(".cl27 .cl26-card.cl26-card { padding: 0; border-radius: 16px; }");
    expect(css).toContain(".cl27 .cl26-card .cl26-frame.cl26-frame { border: 0; border-radius: 16px; }");
  });
});

import { GenreLine, FitRater } from "./ContactRowParts";
describe("Contact list rows v1.2 · Phase 2 — the cells", () => {
  /* RE-POINTED by Contact list tidy v1: v1.2's lines of `per` retired; one line, fitted by measuring the cell on the page
     (tests/e2e/contactListTidy.measure.ts proves the fit). Here: the order, every tag in the markup, the ghost "+n" */
  const line = (n: number) => renderToStaticMarkup(
    <GenreLine genres={Array.from({ length: n }, (_, i) => `G${i}`)} hit={(g) => g === "G3"} word={(g) => g} />);
  it("one line, the book's genre first; before measuring every tag drawn; the widest +n is a ghost", () => {
    const h = line(5);
    expect(h.match(/data-clr="gline"/g)).toHaveLength(1);
    expect(h).toMatch(/data-total="5" data-shown="5"/);
    expect(h.indexOf("G3")).toBeLessThan(h.indexOf("G0"));
    expect(h.match(/data-clr="tag"/g)).toHaveLength(5);
    expect(h).not.toContain('data-clr="more"');
    expect(h).toMatch(/data-clr="more-ghost" aria-hidden="true">\+5</);
    const src = read("./ContactRowParts.tsx");
    expect(src).toContain("new ResizeObserver(fit)");
    /* the reading is at the natural width: a lone shrunk tag read as narrow re-admits a second (an oscillation, found live) */
    expect(src).toContain('for (const t of tags) { t.style.display = "inline-block"; t.style.flex = "none"; }');
    expect(src).toContain(`ro.observe(line);
      for (const t of line.querySelectorAll<HTMLElement>('[data-clr="tag"], [data-clr="more-ghost"]')) ro.observe(t);`);
    expect(src).toContain('fonts?.addEventListener?.("loadingdone", fit)');
    expect(src).not.toMatch(/per: 1 \| 2 \| 3/);
  });
  it("no \"!\" on the initials; the disc keeps navy / dotted / stone", () => {
    const src = read("./ContactSheet26.tsx");
    expect(src).not.toContain("cl26-bang");
    expect(read("./contactV26.css")).toMatch(/\.cl26-dsc--none \{ background: #fff; color: #2a3a52; border: 1\.5px dotted #2a3a52; \}/);
  });
  it("the rater: the dash, five radio stars, the page's setter", () => {
    const h = renderToStaticMarkup(<FitRater name="Ann" onRate={noop} />);
    expect(h).toContain('data-clr="unrated"');
    expect(h.match(/data-clr="rate-star"/g)).toHaveLength(5);
    expect(h).toMatch(/role="radiogroup" aria-label="Rate Ann’s fit"/);
    expect(read("../AgentList.tsx")).toContain("onRate={(id, n) => { const ag = agents.find((x) => x.id === id); if (ag) void editKitFor(ag).save({ rating: n }); }}");
  });
});

describe("Contact list rows v1.2 · Phase 3 — the status and its action", () => {
  it("the status cell: the resting stack, then the action in the same place; the end cell: the touch action, then the ›", () => {
    const src = read("./ContactSheet26.tsx");
    expect(src).toMatch(/<span className="clr-rest" data-clr="rest">[\s\S]*?<button type="button" className="clr-act" data-clr="act"/);
    expect(src).toMatch(/<button type="button" className="clr-act clr-act-end" data-clr="act-end"[\s\S]*?<span className="clr-chev" data-clr="chev-mark" aria-hidden="true">›<\/span>/);
    expect(src).not.toMatch(/data-ym=/);
  });
  it("the swap is the mouse's; with no hover the action is at the row's end; reduced motion is opacity only", () => {
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toContain(".cl26-card .cl26-row:hover .cl26-q[data-has] > .clr-rest, .cl26-card .cl26-row:focus-within .cl26-q[data-has] > .clr-rest { opacity: 0; transform: translateY(-4px); }");
    expect(css).toMatch(/@media \(hover: none\) \{[\s\S]*?\.cl26-card \.cl26-chev\[data-has\] > \.clr-act-end \{ display: inline-flex; \}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.cl26-card \.clr-rest, \.cl26-card \.cl26-q > \.clr-act \{ transition: opacity \.2s ease; transform: none !important; \}/);
    expect(css).not.toMatch(/--sp-rust/);
  });
  it("one set of action words: the agent card's are the query card's", () => {
    const v24 = readFileSync(new URL("../../../lib/contactV24.ts", import.meta.url), "utf8");
    /* RE-POINTED (Asked again v1 · Stage B): the words come from the voice (lib/requestVoice sendNextWords), which says
       "Send your partial" / "Send your full" / "Send your revision" — locked there (requestVoiceCensus.test.ts) */
    expect(v24).toContain('"Mark partial sent": sendNextWords(null, "partial"), "Mark full sent": sendNextWords(null, "full"), "Mark revision sent": sendNextWords(null, "rr")');
    const card = readFileSync(new URL("../../../lib/agentCard.ts", import.meta.url), "utf8");
    expect(card).not.toMatch(/"Send the partial"|"Send the full"|"Send a nudge"|"Send the new version"/);
    /* the mounted card's foot button (lib/agentCardV2 acFoot) */
    const v2 = readFileSync(new URL("../../../lib/agentCardV2.ts", import.meta.url), "utf8");
    expect(v2).toContain('label: sendNextWords(openRequestOf({ id: q.id }), full ? "full" : "partial")');
  });
});

describe("Contact list rows v1.2.1 · Phase 1 — nothing scrolls above the pinned headings", () => {
  it("one opaque cap owned by the pin: from the scroller's top to the heading's top, across the card and its rim", () => {
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toContain("top: calc(-1 * var(--clr-th-top, 12px)); height: var(--clr-th-top, 12px);");
    /* RE-POINTED by v1.3 · Phase 1: 28px past the frame each side (the card's side shadow sat in the gutter) */
    expect(css).toMatch(/\.cl26-card \.cl26-th::before \{\s*content: ""; position: absolute; left: -28px; right: -28px;/);
    expect(css).toContain(".cl26-card .cl26-frame.cl26-frame { overflow: visible; }");
    /* the light bar stacks with the page, under the cap */
    expect(css).toContain(".cl27 .qc153-main > .qc154-tbw.qc154-tbw { position: relative; top: auto; z-index: auto; }");
    /* never a second sticky element racing the first. RE-POINTED by Contact list tidy v2 (B3): the group heading is the one
       other, and it does not race — its top IS the pin's top plus the pin's measured height */
    expect((css.match(/position: sticky/g) ?? []).length).toBe(2);
    expect(css).toMatch(/\.cl26-card \.cl26-gh \{[^}]*position: sticky; top: calc\(var\(--clr-th-top, 12px\) \+ var\(--cl26-pin-h, 40px\)\); z-index: 5;/);
  });
});

describe("Contact list rows v1.2.1 · Phase 2 — the row's action gets its own click", () => {
  it("the resting stack never takes the pointer, and the action sits above it", () => {
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toContain(".cl26-card .cl26-row .cl26-q > .clr-rest { pointer-events: none; }");
    expect(css).toContain(".cl26-card .cl26-row .cl26-q > .clr-act { position: relative; z-index: 1; }");
  });
  it("both placements stop the click reaching the row and open the action's journey", () => {
    const src = read("./ContactSheet26.tsx");
    expect(src.match(/onClick=\{\(e\) => \{ e\.stopPropagation\(\); p\.onAct\?\.\(a\.id, act\.mode, x\.q\?\.id \?\? null\); \}\}/g)).toHaveLength(2);
  });
});

describe("Contact list rows v1.2.1 · Phase 4 — v1.2's answers", () => {
  /* RE-POINTED by Contact list rows v1.3 · Phase 2 — the Outside {home} pill is gone (Location replaces it), and with it
     territory's countryShortName */
  it("the Outside pill is gone with its short-name helper", async () => {
    const t = await import("../../../lib/territory");
    expect("countryShortName" in t).toBe(false);
    expect(read("./ContactViews.tsx").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")).not.toMatch(/Outside|abroad/);
  });
  it("one set of action words on the dashboard feed, the to-do, the calendar pill and the history story", () => {
    for (const f of ["dashFeed.ts", "calendarPill.ts", "contactStory255.ts", "timelineCopy.ts", "todoBoard.ts"]) {
      const src = readFileSync(new URL(`../../../lib/${f}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(src, f).not.toMatch(/"Send the (partial|full|revision)"|`Send the full to/);
    }
  });
});

describe("Contact list rows v1.3 · Phase 1 — nothing scrolls above the slim bar", () => {
  it("the slim bar's ground reaches up to the sheet's top edge, across its full width", () => {
    const css = read("./contactListRows.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toMatch(/\.clv-group\.cl27 > \.qc156-slim\[data-shown\]::after \{\s*content: ""; position: absolute; z-index: -1; top: calc\(-1 \* var\(--pin-cover, 12px\)\); height: var\(--pin-cover, 12px\);/);
    /* RE-POINTED by Contact list tidy v2 (B3): the pin and the group heading under it */
    expect((css.match(/position: sticky/g) ?? []).length).toBe(2);
  });
});
