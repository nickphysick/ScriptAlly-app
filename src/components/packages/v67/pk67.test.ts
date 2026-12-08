/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v67 (8 Dec; design-refs/submission-packages-v67) — THE SOURCE LOCKS for A (the title row), B (the
 * tabs), C (only the list sticks) and D (Package performance). As pk65.test: every check runs on the real files (green),
 * then on a planted break made in memory from the same text, which it must fail (red), in the same run. The rendered page
 * is measured in tests/e2e/pk67.measure.ts (T1–T11).
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { LEADER_PILL, NEEDS_LETTER_OUT, PERF_COLUMNS, PERF_DEFAULT_SORT, PERF_HEADING, TAB_LABEL, TABS_LABEL, barShare, perfContents, tabKey, tabsShown } from "../../../lib/packagesV67";

const SRC = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(SRC, p), "utf8");
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
/** one CSS rule's body, by its exact selector */
const rule = (css: string, sel: string): string => {
  const at = css.indexOf(`${sel} {`);
  expect(at, `no rule ${sel}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

const FILES = {
  page: "components/SubmissionPackages.tsx",
  head: "components/packages/v67/Pk67Head.tsx",
  perf: "components/packages/v67/Pk67Perf.tsx",
  css: "components/packages/v67/pk67.css",
  css65: "components/packages/v65/pk65.css",
} as const;
type Key = keyof typeof FILES;
interface Lock { name: string; file: Key; check: (s: string) => void; plant: (s: string) => string }

/** every selector in a sheet whose rule sets the typewriter face */
const typeSelectors = (css: string) => [...noComments(css).matchAll(/([^{}]+)\{[^}]*var\(--sp-type\)[^}]*\}/g)].map((m) => m[1].trim());

const LOCKS: Lock[] = [
  /* ── A · the title row ── */
  {
    name: "A: no ExplainerCard, no hidden h1, no card words, no Your-packages links on the page; Pk67Head in their place",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      for (const gone of ["ExplainerCard", "pk65-exh", "pk65-sr", "PAGE_H1", "CARD_HEADING", "pk65-yp", "liveLink", "retiredLink", "HAWK_STANDING"]) expect(c, gone).not.toContain(gone);
      expect(c).toContain("<Pk67Head view={view} live={live.length} retired={retired.length} onView={onView} onHow={openHow} onNew={() => setDrawer({ m: \"new\" })} />");
    },
    plant: (s) => s.replace("<Pk67Head ", '<h1 className="pk65-sr" data-pk65="h1">Submission packages</h1>\n            <Pk67Head '),
  },
  {
    name: "A: the row — the hawk (HAWK_STANDING_FULL, alt=\"\"), the h1 YOURS_HEADING, then How it works, then + New package",
    file: "head",
    check: (s) => {
      const c = noComments(s);
      const row = c.slice(c.indexOf('<header className="pk67-ph"'), c.indexOf("</header>"));
      const order = ['<img className="pk67-hk" src={HAWK_STANDING_FULL} alt=""', '<h1 className="pk67-h1" data-pk67="h1">{YOURS_HEADING}</h1>',
        'className="pk67-how" data-pk65="how" onClick={onHow}>{HELP}{HOW_BUTTON}', 'className="pk65-mb is-p" data-pk65="new" data-mph="new" onClick={onNew}>{NEW_BUTTON}'];
      const at = order.map((t) => row.indexOf(t));
      expect(at.every((n) => n >= 0), order.filter((_, k) => at[k] < 0).join(" | ")).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      /* exactly one filled button */
      expect(row.match(/is-p/g) ?? []).toHaveLength(1);
      expect(row).not.toContain("is-o");
    },
    plant: (s) => s.replace('className="pk67-how" data-pk65="how"', 'className="pk65-mb is-o" data-pk65="how"'),
  },
  {
    name: "A: the hawk is flipped in CSS, 104px, feet 2px below the row, 4px left; the title from 100px; the row 66px down",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      const hk = rule(c, ".pk65 .pk67-hk");
      for (const d of ["position: absolute", "left: -4px", "bottom: -2px", "height: 104px", "width: auto", "transform: scaleX(-1)", "pointer-events: none"]) expect(hk, d).toContain(d);
      expect(hk).not.toMatch(/filter|drop-shadow/);
      const row = rule(c, ".pk65 .pk67-ph");
      for (const d of ["position: relative", "flex-wrap: wrap", "margin: 66px 0 0", "padding: 0 0 14px 100px"]) expect(row, d).toContain(d);
      expect(c).not.toMatch(/\.pk67-ph[^{]*\{[^}]*overflow: (hidden|clip)/);
    },
    plant: (s) => s.replace("transform: scaleX(-1); pointer-events: none;", "pointer-events: none;"),
  },
  {
    name: "A: the h1 is Special Elite 30px; How it works is navy 600 15px with no border or fill; the controls wrap as one",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk67-ph .pk67-h1")).toContain("font: 400 30px/1.15 var(--sp-type) !important");
      const how = rule(c, ".pk65 .pk67-how");
      for (const d of ["border: 0", "background: none", "font: 600 15px/1 var(--sp-serif)", "color: var(--sp-anthracite)"]) expect(how, d).toContain(d);
      expect(how).not.toMatch(/box-shadow|border: [1-9]/);
      const pa = rule(c, ".pk65 .pk67-pa");
      for (const d of ["flex: none", "display: flex", "gap: 18px"]) expect(pa, d).toContain(d);
    },
    plant: (s) => s.replace("display: inline-flex; align-items: center; gap: 7px; padding: 6px 2px; border: 0; background: none;", "display: inline-flex; align-items: center; gap: 7px; padding: 6px 2px; border: 0; background: #fff; box-shadow: inset 0 0 0 1.5px var(--sp-anthracite);"),
  },
  {
    name: "A/E: the typewriter face — in pk67.css only on the title h1; pk65.css still only the landing page's h1 and h2",
    file: "css",
    check: (s) => {
      expect(typeSelectors(s)).toEqual([".pk65 .pk67-ph .pk67-h1"]);
      expect(typeSelectors(read(FILES.css65))).toEqual([".pk65 .pk65-lp h1", ".pk65 .pk65-lp h2"]);
    },
    plant: (s) => s.replace("font: 600 15px/1 var(--sp-serif); color: #6b6058;", "font: 400 15px/1 var(--sp-type); color: #6b6058;"),
  },
  /* ── B · the tabs ── */
  {
    name: "B: a real tablist — role=tab, aria-selected, aria-controls, roving tabindex, arrow keys; the desk is the tabpanel",
    file: "head",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('role="tablist" aria-label={TABS_LABEL} data-pk67="tabs" onKeyDown={onKey}');
      expect(c).toContain('role="tab" aria-selected={view === v} aria-controls={PANEL_ID} tabIndex={view === v ? 0 : -1}');
      expect(c).toContain("const tabs = tabsShown(retired);");
      expect(c).toContain("const to = tabKey(tabs, view, e.key);");
      expect(c).toContain("{TAB_LABEL[v]}<span data-pk67=\"tab-count\">{count[v]}</span>");
      const page = noComments(read(FILES.page));
      expect(page).toContain('<div className="pk65-dk" data-pk62="desk" id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(view)}>');
      /* v65's return to Live when the last retired package goes, kept */
      expect(page).toContain('useEffect(() => { if (view === "ret" && !retired.length) setView("live"); }, [view, retired.length]);');
    },
    plant: (s) => s.replace("tabIndex={view === v ? 0 : -1}", "tabIndex={0}"),
  },
  {
    name: "B: a 1px #e3dcd0 hairline; the selected tab ink with a 2.5px navy underline on it and a navy chip; the other muted, sand chip",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk67-pt")).toContain("border-bottom: 1px solid #e3dcd0");
      expect(rule(c, '.pk65 .pk67-pt [role="tab"]')).toContain("color: #6b6058");
      expect(rule(c, '.pk65 .pk67-pt [role="tab"] > span')).toContain("background: #ece6db");
      expect(rule(c, '.pk65 .pk67-pt [role="tab"][aria-selected="true"]')).toContain("color: var(--sp-ink)");
      const u = rule(c, '.pk65 .pk67-pt [role="tab"][aria-selected="true"]::after');
      for (const d of ["bottom: -1px", "height: 2.5px", "background: var(--sp-anthracite)"]) expect(u, d).toContain(d);
      expect(rule(c, '.pk65 .pk67-pt [role="tab"][aria-selected="true"] > span')).toContain("background: var(--sp-anthracite)");
      /* R2: the workspace 28px below the hairline */
      expect(rule(c, ".pk65 .pk67-pt + .pk65-dk")).toContain("margin-top: 28px");
    },
    plant: (s) => s.replace("bottom: -1px; height: 2.5px;", "bottom: -1px; height: 1px;"),
  },
  /* ── C · only the list sticks ── */
  {
    name: "C: nothing in pk67.css sticks; pk65.css's only sticky rules are still the list and How it works's back button",
    file: "css",
    check: (s) => {
      expect(noComments(s)).not.toMatch(/position:\s*(sticky|fixed)/);
      const c65 = noComments(read(FILES.css65));
      const sticky = [...c65.matchAll(/([^{}]+)\{[^}]*position: sticky/g)].map((m) => m[1].trim().split("\n").pop()!.trim());
      expect(sticky).toEqual([".pk65 .pk65-lp-back", ".pk65 .pk65-tray"]);
    },
    plant: (s) => s.replace(".pk65 .pk67-ph {\n  position: relative;", ".pk65 .pk67-ph {\n  position: sticky; top: 0;"),
  },
  /* ── D · Package performance ── */
  {
    name: "D: the page draws Pk67Perf with every live and every retired package (R1); no chart",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("const perfPkgs = useMemo(() => [...live, ...retired], [live, retired]);");
      expect(c).toContain("<Pk67Perf d={d} model={model} pkgs={perfPkgs} openId={current?.id ?? null} onOpen={(p) => { open(p); toDesk(p.id); }} />");
      expect(c).not.toMatch(/Pk63Chart|chartPkgs/);
      /* ?tab=tracking scrolls to the section (data-pk62="table"), once every collection is in */
      expect(c).toContain('const perf = part("table");');
      expect(c).toContain("if (!perf || !collectionsReady) return;");
    },
    plant: (s) => s.replace("[...live, ...retired], [live, retired]", "[...live, ...retired.filter((p) => d.info(p).counts.sent > 0)], [live, retired, d]"),
  },
  {
    name: "D: v63's order and sorts — Sent / Replied / Asked for more are buttons with aria-sort, one direction; no Sort by",
    file: "perf",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("const [sort, setSort] = useState<ChartSort>(PERF_DEFAULT_SORT);");
      expect(c).toContain("const order = chartOrder(rows, sort, (r) => r.f);");
      expect(c).toContain('aria-sort={on ? "descending" : "none"}');
      expect(c).toContain('<button type="button" aria-pressed={on} data-pk67="sort" data-k={c.sort} onClick={() => setSort(c.sort!)}>{c.label}{I6.down}</button>');
      expect(c).not.toMatch(/Sort by|ascending|CHART_SORTS/);
      expect(c).toContain('data-pk62="table"');
      expect(c).toContain("<p data-pk67=\"perf-line\">{chartBandLine(sentAll, askedAll)}</p>");
    },
    plant: (s) => s.replace("const order = chartOrder(rows, sort, (r) => r.f);", "const order = rows;"),
  },
  {
    name: "D: a live name is a button that opens the package; a retired name is plain text with the Retired pill",
    file: "perf",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('? <b data-pk67="name">{p.packageName}</b>');
      expect(c).toContain(': <button type="button" data-pk67="name" onClick={() => onOpen(p)}>{p.packageName}</button>}');
      expect(c).toContain('{i.retired ? <span className="pk67-rtd" data-pk67="retired">Retired</span> : null}');
      expect(c).toContain("{i.inUse ? <UsePill /> : null}");
      expect(c).toContain('p.id === openId ? " is-on" : ""');
    },
    plant: (s) => s.replace('? <b data-pk67="name">{p.packageName}</b>', '? <button type="button" data-pk67="name" onClick={() => onOpen(p)}>{p.packageName}</button>'),
  },
  {
    name: "D: the row's figures — Sent, Replied, \"{asked} of {sent}\" (asked bold); the bar from STAGE_COLOURS; the verdict and the leader",
    file: "perf",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('<td className="num" data-pk67="asked"><b>{f.asked}</b> of {f.sent}</td>');
      expect(c).toContain("const st = STAGE_COLOURS[GROUP_STAGE[g]];");
      expect(c).toContain('"--sg-bg": st.band, "--sg-edge": st.edge, "--sg-ink": STAGE_INK');
      expect(c).toContain('style={{ "--share": barShare(f.sent, max) } as React.CSSProperties}');
      expect(c).toContain("{i.verdict ? <span data-pk67=\"verdict\">{i.verdict.heading}</span> : null}");
      expect(c).toContain('{lead === p.id ? <span className="pk63-vd" data-pk67="leader">{I6.check}{LEADER_PILL}</span> : null}');
      expect(c).not.toMatch(/%`|"%"|\* 100/);
    },
    plant: (s) => s.replace("const st = STAGE_COLOURS[GROUP_STAGE[g]];", 'const st = { band: "#ccc", edge: "#bbb" };'),
  },
  {
    name: "D: an unsent row — Sent 0, dashes, and across the last two columns Not sent yet or the letter it needs",
    file: "perf",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('<td className="num" data-pk67="sent">0</td>');
      expect(c.match(/<td className="num" data-pk67="(replied|asked)">–<\/td>/g) ?? []).toHaveLength(2);
      expect(c).toContain('<td colSpan={2} className="pk67-pf-no" data-pk67="unsent">{p.queryLetterVersionId ? NOT_SENT : NEEDS_LETTER_OUT}</td>');
    },
    plant: (s) => s.replace("<td colSpan={2} className=", "<td className="),
  },
  {
    name: "D: 64px below the workspace; heading 24px Source Serif 4; a white card, hairline, 14px corners; sand header 13.5px 600; bar 22px, never under 28px",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk67-pf")).toContain("margin-top: 64px");
      expect(rule(c, ".pk65 .pk67-pf-h h2")).toContain("font: 600 24px/1.2 var(--sp-serif) !important");
      const card = rule(c, ".pk65 .pk67-pf-c");
      for (const d of ["border-radius: 14px", "background: #fff", "box-shadow: 0 0 0 1px rgba(28, 19, 15, .08)"]) expect(card, d).toContain(d);
      expect(rule(c, ".pk65 .pk67-pft thead th")).toContain("background: #f1ebe0; font: 600 13.5px/1.2 var(--sp-serif)");
      expect(rule(c, ".pk65 .pk67-pft .num")).toContain("text-align: right; font-variant-numeric: tabular-nums");
      expect(rule(c, ".pk65 .pk67-bar")).toContain("height: 22px; width: max(28px, calc(var(--share, 1) * 100%))");
      expect(rule(c, ".pk65 .pk67-pf-p .ql6-li")).toContain("width: 36px; height: 36px");
      expect(rule(c, ".pk65 .pk67-pf-n > button, .pk65 .pk67-pf-n > b")).toContain("font: 600 15.5px/1.3 var(--sp-serif)");
      expect(rule(c, ".pk65 .pk67-pf-n em")).toContain("13.5px");
    },
    plant: (s) => s.replace("width: max(28px, calc(var(--share, 1) * 100%))", "width: calc(var(--share, 1) * 100%)"),
  },
  {
    name: "none of the brief's banned styles in pk67.css: no uppercase labels, no hatching, no italic notes",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(c).not.toMatch(/text-transform:\s*uppercase/);
      expect(c).not.toMatch(/repeating-linear-gradient/);
      expect(c).not.toMatch(/font-style:\s*italic/);
    },
    plant: (s) => s + "\n.pk65 .pk67-x { text-transform: uppercase; }\n",
  },
];

describe("Submission packages v67 — the words", () => {
  it("the tabs: Live always, Retired only with one retired; arrows wrap, Home and End jump", () => {
    expect([TABS_LABEL, TAB_LABEL.live, TAB_LABEL.ret]).toEqual(["Which packages", "Live", "Retired"]);
    expect(tabsShown(0)).toEqual(["live"]);
    expect(tabsShown(2)).toEqual(["live", "ret"]);
    const t = tabsShown(1);
    expect([tabKey(t, "live", "ArrowRight"), tabKey(t, "ret", "ArrowRight"), tabKey(t, "live", "ArrowLeft"), tabKey(t, "ret", "Home"), tabKey(t, "live", "End"), tabKey(t, "live", "Enter")])
      .toEqual(["ret", "live", "ret", "live", "ret", null]);
    expect(tabKey(tabsShown(0), "live", "ArrowRight")).toBe("live");
  });
});

describe("Submission packages v67 — Package performance's words", () => {
  it("the heading, the six columns in order, the three sorts by position, the default", () => {
    expect(PERF_HEADING).toBe("Package performance");
    expect(PERF_COLUMNS.map((c) => c.label)).toEqual(["Package", "Sent", "Replied", "Asked for more", "What came back", "So far"]);
    expect(PERF_COLUMNS.map((c) => c.sort)).toEqual([null, "sent", "replied", "best", null, null]);
    expect(PERF_DEFAULT_SORT).toBe("sent");
  });
  it("the line under a name; the unsent lines; the pill; the bar's share", () => {
    expect(perfContents("Hook-first", "Draft 3")).toBe("Hook-first · Draft 3");
    expect(perfContents(null, "Draft 3")).toBe("No letter yet · Draft 3");
    expect(perfContents("Hook-first", null)).toBe("Hook-first");
    expect(NEEDS_LETTER_OUT).toBe("Needs a query letter before it can go out");
    expect(LEADER_PILL).toBe("Most asked for more");
    expect([barShare(3, 6), barShare(6, 6), barShare(0, 6), barShare(0, 0)]).toEqual([0.5, 1, 0, 0]);
  });
});

describe("Submission packages v67 — the source locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(read(FILES[l.file])));
});

describe("Submission packages v67 — every lock fails on its planted break (red)", () => {
  for (const l of LOCKS) {
    it(`red: ${l.name}`, () => {
      const real = read(FILES[l.file]);
      const broken = l.plant(real);
      expect(broken, "the planted break changed nothing — the lock's anchor has moved").not.toBe(real);
      expect(() => l.check(broken)).toThrow();
    });
  }
  it(`all ${LOCKS.length} planted breaks are caught`, () => {
    const caught = LOCKS.filter((l) => { try { l.check(l.plant(read(FILES[l.file]))); return false; } catch { return true; } });
    expect(caught.length).toBe(LOCKS.length);
  });
});

describe("Submission packages v67 — what it replaced is deleted", () => {
  it("the header card's rules and the Your-packages links' rules are gone from pk65.css", () => {
    const c = noComments(read(FILES.css65));
    for (const gone of ["pk65-exh", "pk66ws", "pk65-yp", "pk65-mb.is-o"]) expect(c, gone).not.toContain(gone);
    expect(existsSync(resolve(SRC, FILES.head))).toBe(true);
  });
  it("the chart's rules are gone from pk63.css and pk65.css; plotHeight and the chart-only words are gone", () => {
    const c63 = noComments(read("components/packages/v63/pk63.css"));
    const c65 = noComments(read(FILES.css65));
    for (const gone of ["pk63-sbs", "pk63-vch", "pk63-vc", "pk63-chh", "pk63-cres", "pk63-vax", "pk63-sg"]) {
      expect(c63, gone).not.toContain(gone);
      expect(c65, gone).not.toContain(gone);
    }
    expect(read("lib/packagesV65.ts")).not.toMatch(/plotHeight|COL_MIN|COL_MAX/);
    expect(read("lib/packagesV63.ts")).not.toMatch(/CHART_HEADING|CHART_SORTS|axisStep|chartContents|ifAskedLine/);
  });
});
