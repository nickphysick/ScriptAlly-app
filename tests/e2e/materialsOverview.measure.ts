/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v1 and v2 — the measurements (ref design-refs/materials-overview-v2.html). At 1512×982 and 1280×800,
 * in all three states (Day one: "DB60 Pre-query", nothing on file; Everyday: "The Smoke Test"; Busy: "The Busy Fixture",
 * seven versions and seven packages, written by `movEmu.mjs busy` and removed in the same run), with every panel played:
 *
 *   MOV-M1 every fan and gathering line ends within 1px of the centre of the box it joins, on its edge (a leg into the
 *          dashed package outline ends on the outline, centred on the box inside it); a line that leaves a panel ends
 *          on the panel's bottom edge, on the trunk;
 *   MOV-M2 the trunk is continuous between every pair of panels: it starts on one panel's bottom edge and ends on the
 *          next one's top edge, on the centre line, under that panel's number (or the sample's ring);
 *   MOV-M3 no text is clipped or overlapping, and nothing runs past the page's right edge;
 *   MOV-M4 every click target is at least 24×24;
 *   MOV-M5 the step navigator covers no content (1280 and wider).
 * Motion (Phase 3):
 *   MOV-RM under reduced motion, without scrolling, nothing in a panel or trunk has opacity 0 or a transform;
 *   MOV-NOIO with no IntersectionObserver, the same — the final state is the markup's own;
 *   MOV-T  (v3.1) with motion on, at 1512 and 1280 in all three states, each panel starts when its top edge is
 *          ≤60px inside the viewport and is final (nothing running, every count on its figure, nothing at 0) within
 *          0.9s of starting; a planted 2s delay is caught.
 * The navigator (Phase 4): MOV-NAV marks the step in view, names it on hover and on focus, scrolls to it on click and
 *   on Enter, and is gone at 1100px.
 *   (v1's "the Sample's line never touches a package box" is gone with that line: v2 has one trunk.)
 *
 * Each claim is proved able to fail in the same run (MOV-SELF).
 *
 * Then the shell (MOV-N): the rail panel's rows, groups and tallies; the tabs; ⌘K finds "Materials overview".
 *
 * v3 (ref design-refs/materials-overview-v3.html) adds, at 1512×982, 1280×800 and 1440×900, in all three states:
 *   MOV-T1 the tile row's top sits the ref's 30px below the header; MOV-T2 tiles in a row share one height;
 *   MOV-T3 no tile text is clipped, wrapped, out of its tile or overlapping (a planted two-digit count everywhere,
 *          the "Comparable titles" inset included, stays clean); MOV-T4 the slim bar's figures are the tiles';
 *   MOV-S1 step 1's drawing, heading and manuscript card share one row, side by side, none overlapping (above 1100px);
 *   MOV-S5 step 5's rows, its drawing and its values: no overlap (M3's blocks), every value fully inside its row;
 *   MOV-FL the three mirrored drawings are mirrored and the other three are not;
 *   MOV-TOP the slim bar is hidden and the navigator at opacity 0 while any of the tile row is in view, both shown
 *          once it has gone, and the navigator then covers no content at any step;
 *   MOV-COUNT each tile's count against its destination's figure (the rail tallies; Synopsis and Also sends against
 *          step 3's boxes — no destination page shows a figure for those two).
 *   Reduced motion: the still check takes in the tiles, and allows the three mirrors' scaleX(-1) and nothing else new.
 *
 * Screenshots: set MOV_SHOTS to a folder.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { openRoute, liftMotionSuppression, ensureSignedIn } from "./measure";

/* 1440 appended (v3), so SIZES[1] stays the 1280 the navigator test reads */
const SIZES = [{ width: 1512, height: 982 }, { width: 1280, height: 800 }, { width: 1440, height: 900 }];
const MIRRORED = ["materials-step-versions", "materials-step-materials", "materials-step-packages"];
const STATES: [string, string][] = [["day-one", "db60-pre"], ["everyday", "seed-ms-1"], ["busy", "busy-ms"]];
const SHOTS = process.env.MOV_SHOTS ?? "";
const emu = (cmd: string): string => execFileSync("node", ["tests/e2e/movEmu.mjs", cmd], { encoding: "utf8", timeout: 120_000 }).trim();

test.describe.configure({ mode: "serial" });
test.beforeAll(() => { console.log("[MOV] fixture:", emu("busy")); });
test.afterAll(() => { console.log("[MOV] restore:", emu("remove")); });

async function openState(page: Page, msId: string, size: { width: number; height: number }, motion = false) {
  await page.emulateMedia({ reducedMotion: motion ? "no-preference" : "reduce" });
  await page.addInitScript((id) => {
    try {
      localStorage.setItem("scriptally_active_manuscript_id", id);
    } catch { /* storage refused */ }
  }, msId);
  await openRoute(page, "/materials", size);
  /* openRoute strips every animation and transition; a motion run takes that sheet back off */
  if (motion) await liftMotionSuppression(page);
  await expect(page.locator('.mov [data-mov="s5"]').first()).toBeVisible({ timeout: 30_000 });
}

/* ── the probe: runs in the page, returns problems (empty = pass) plus its readings ── */
type Reading = { problems: string[]; ends: number; trunks: number; targets: number };
function probe(): Reading {
  const problems: string[] = [];
  const roots = [...document.querySelectorAll<HTMLElement>(".mov")].filter((e) => e.getBoundingClientRect().width > 0);
  if (roots.length !== 1) return { problems: [`visible .mov roots: ${roots.length}`], ends: 0, trunks: 0, targets: 0 };
  const root = roots[0];
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
  const R = (e: Element) => e.getBoundingClientRect();
  const fx = (n: number) => n.toFixed(2);
  const cx = (r: DOMRect) => r.left + r.width / 2;
  const panels = [...root.querySelectorAll<HTMLElement>(".mov-jr:not(.is-sk) > .mov-pn")].filter(vis);

  /* M1 — the lines inside each panel */
  let ends = 0;
  for (const svg of root.querySelectorAll<SVGSVGElement>("svg.mov-xw")) {
    if (!vis(svg)) continue;
    const pn = svg.closest(".mov-pn")!;
    const pr = R(pn);
    const r = R(svg);
    const [, , vw, vh] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
    const d = svg.querySelector("path")!.getAttribute("d")!;
    const segs = [...d.matchAll(/M([\d.]+) ([\d.]+)V([\d.]+)/g)].map((m) => ({ x: +m[1], y0: +m[2], y1: +m[3] }));
    const xg = svg.parentElement!;
    const isFan = xg.classList.contains("mov-xg") && svg === xg.firstElementChild;
    const row = xg.querySelector(":scope > .mov-xrow");
    const boxes = row ? [...row.querySelectorAll(":scope > .mov-xcell > .mov-xc")].filter(vis).map(R) : [];
    const outline = row ? [...row.querySelectorAll(":scope > .mov-brk2")].filter(vis).map(R)[0] : undefined;
    const label = row ? [...row.querySelectorAll(":scope > .mov-brk2-t")].filter(vis).map(R)[0] : undefined;
    for (const sg of segs) {
      const px = r.left + (sg.x / vw) * r.width;
      for (const y of [sg.y0, sg.y1]) {
        if (y !== 0 && y !== vh) continue;
        ends++;
        const py = r.top + (y / vh) * r.height;
        const name = `${svg.dataset.movWire} ${y === vh ? "bottom" : "top"} @${fx(px)}`;
        const off = (dx: number, dy: number, what: string) => { if (Math.abs(dx) > 1 || Math.abs(dy) > 1) problems.push(`M1 ${name} → ${what}: dx ${fx(dx)} dy ${fx(dy)}`); };
        if (isFan && y === 0) { off(px - cx(pr), 0, "the panel's centre line"); continue; }
        if (isFan) {
          const b = boxes.filter((x) => px >= x.left - 2 && px <= x.right + 2).sort((a, c) => a.top - c.top)[0];
          if (!b) { problems.push(`M1 ${name}: meets no box`); continue; }
          off(px - cx(b), (outline ? outline.top : b.top) - py, outline ? "the package outline" : "its box");
          continue;
        }
        if (y === vh) { off(px - cx(pr), pr.bottom - py, "the panel's bottom edge"); continue; }
        /* a top end below the boxes: a gathering leg (its box's bottom), or a line down from what sits above it */
        const above = boxes.filter((x) => px >= x.left - 2 && px <= x.right + 2 && x.bottom <= py + 2).sort((a, c) => c.bottom - a.bottom)[0];
        if (above && !label) { off(px - cx(above), py - above.bottom, "its box"); continue; }
        const prev = label ?? (svg.previousElementSibling ? R(svg.previousElementSibling) : undefined);
        if (!prev) { problems.push(`M1 ${name}: meets nothing`); continue; }
        off(px - cx(prev), py - prev.bottom, label ? "the package label" : "what sits above it");
      }
    }
  }

  /* M2 — the trunk */
  const trunks = [...root.querySelectorAll<HTMLElement>(".mov-jr:not(.is-sk) > .mov-trunk")].filter(vis);
  if (panels.length && trunks.length !== panels.length - 1) problems.push(`M2 ${trunks.length} trunks for ${panels.length} panels`);
  trunks.forEach((t, i) => {
    const tr = R(t), a = panels[i] ? R(panels[i]) : null, b = panels[i + 1] ? R(panels[i + 1]) : null;
    const tag = `M2 trunk ${t.dataset.movTrunk}`;
    if (!a || !b) { problems.push(`${tag}: no panel on one side`); return; }
    if (Math.abs(tr.top - a.bottom) > 1) problems.push(`${tag} starts ${fx(tr.top - a.bottom)}px from the panel above`);
    if (Math.abs(tr.bottom - b.top) > 1) problems.push(`${tag} ends ${fx(b.top - tr.bottom)}px from the panel below`);
    if (Math.abs(cx(tr) - cx(a)) > 1 || Math.abs(cx(tr) - cx(b)) > 1) problems.push(`${tag} is off the centre line by ${fx(cx(tr) - cx(a))}px`);
    const mark = panels[i + 1].querySelector(":scope > .mov-pn-no, :scope > .mov-pn-dot");
    if (!mark || !vis(mark)) problems.push(`${tag}: the panel below has no number or ring`);
    else { const mr = R(mark); if (Math.abs(cx(mr) - cx(tr)) > 1 || !(mr.top < b.top && mr.bottom > b.top)) problems.push(`${tag}: the number is not on the trunk (dx ${fx(cx(mr) - cx(tr))})`); }
    if (getComputedStyle(t).opacity !== "1") problems.push(`${tag} is not fully drawn`);
  });

  /* M3 — nothing clipped, nothing overlapping, nothing past the right edge. Deliberate, and named: the shared header's
     "for" line ellipsis (it must carry the full title in `title`), and the paper cover's four-line clamp (the full
     title sits beside it). */
  const rr = R(root);
  for (const e of root.querySelectorAll<HTMLElement>("*")) {
    if (!vis(e)) continue;
    const cs = getComputedStyle(e);
    const er = R(e);
    if (er.right > rr.right + 1 && !e.closest("svg")) problems.push(`M3 past the right edge: ${e.className || e.tagName} by ${fx(er.right - rr.right)}px`);
    const hides = /hidden|clip/.test(cs.overflowX + cs.overflowY) || cs.textOverflow === "ellipsis";
    if (!hides || e.closest("svg")) continue;
    const overX = e.scrollWidth > e.clientWidth + 1, overY = e.scrollHeight > e.clientHeight + 1;
    if (!overX && !overY) continue;
    if (e.parentElement?.classList.contains("qc1531-for")) {
      if (!e.querySelector('[data-mov="for"][title]')) problems.push("M3 the header's title is ellipsised with no title attribute");
      continue;
    }
    if (e.matches(".mov-tp3 b, .art-box, .art-ph, .art")) continue;
    problems.push(`M3 clipped: ${(e.className || e.tagName).toString().slice(0, 60)} ${e.scrollWidth}×${e.scrollHeight} in ${e.clientWidth}×${e.clientHeight}`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1) problems.push(`M3 the document scrolls sideways (${document.documentElement.scrollWidth} > ${window.innerWidth})`);
  /* overlap: within a panel, no two of its blocks (boxes, the hero, chips, the latest card, the heading, the drawing,
     the outline's label, the number) cross unless one holds the other */
  /* v3: step 5's card is the title block (.mov-q5-m), its rows (.mov-q5-r) and the drawing (.mov-pn-art) */
  const BLOCKS = ".mov-xc, .mov-ms, .mov-cut, .mov-lq, .mov-pn-tx, .mov-pn-art, .mov-brk2-t, .mov-pn-no, .mov-smp-e, .mov-qend-n, .mov-btnc, .mov-cuts > .mov-lnk, .mov-q5-m, .mov-q5-r";
  for (const pn of panels) {
    const bs = [...pn.querySelectorAll(BLOCKS)].filter(vis);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      if (bs[i].contains(bs[j]) || bs[j].contains(bs[i])) continue;
      const a = R(bs[i]), b = R(bs[j]);
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 1 && oy > 1) problems.push(`M3 overlap in ${(pn as HTMLElement).dataset.mov}: ${(bs[i].className as string).toString().split(" ")[0]} × ${(bs[j].className as string).toString().split(" ")[0]} (${fx(ox)}×${fx(oy)})`);
    }
  }

  /* S5 — every step 5 value (and its label) is fully visible: not cut, and inside its row */
  for (const v of root.querySelectorAll<HTMLElement>(".mov-q5-r > i, .mov-q5-r > b, .mov-q5-m .mov-lq-h b, .mov-q5-t")) {
    if (!vis(v)) continue;
    const row = R(v.parentElement!), r = R(v);
    if (v.scrollWidth > v.clientWidth + 1 || v.scrollHeight > v.clientHeight + 1) problems.push(`S5 cut: "${v.textContent}" ${v.scrollWidth}×${v.scrollHeight} in ${v.clientWidth}×${v.clientHeight}`);
    if (r.left < row.left - 1 || r.right > row.right + 1 || r.top < row.top - 1 || r.bottom > row.bottom + 1) problems.push(`S5 outside its row: "${v.textContent}"`);
  }

  /* S1 — step 1 is one row above 1100px: the drawing, the heading, the manuscript card, left to right, sharing a row */
  if (window.innerWidth > 1100) {
    const s1 = panels.find((p) => p.dataset.mov === "s1");
    const parts = s1 ? [".mov-pn-art", ".mov-pn-tx", ".mov-ms"].map((q) => s1.querySelector(`.mov-pn-top ${q}`)).map((e) => (e && vis(e) ? R(e) : null)) : [];
    if (parts.length !== 3 || parts.some((x) => !x)) problems.push("S1 the three parts are not all drawn");
    else {
      const [a, t, m] = parts as DOMRect[];
      if (!(a.right <= t.left + 1 && t.right <= m.left + 1)) problems.push(`S1 not side by side: art ${fx(a.right)} | text ${fx(t.left)}–${fx(t.right)} | card ${fx(m.left)}`);
      const top = Math.max(a.top, t.top, m.top), bottom = Math.min(a.bottom, t.bottom, m.bottom);
      if (bottom - top < 20) problems.push(`S1 not one row: the three share ${fx(bottom - top)}px of height`);
    }
  }

  /* M4 — every click target is at least 24×24 */
  const clickables = [...root.querySelectorAll<HTMLElement>("button, a[href], [role='menuitem']")].filter(vis);
  for (const b of clickables) {
    const r = R(b);
    if (r.width < 24 || r.height < 24) problems.push(`M4 ${b.dataset.mov ?? b.className ?? b.tagName} is ${fx(r.width)}×${fx(r.height)}`);
  }

  /* M5 — the step navigator covers nothing (it is hidden below 1100px) */
  const nav = [...root.querySelectorAll(".mov-jnav")].filter(vis).map(R)[0];
  if (nav && window.innerWidth >= 1280) {
    const content = [...root.querySelectorAll(".mov-pn, .mov-ov, .mov-jr-h, .wsnh")].filter(vis).map(R);
    for (const c of content) {
      const ox = Math.min(c.right, nav.right) - Math.max(c.left, nav.left), oy = Math.min(c.bottom, nav.bottom) - Math.max(c.top, nav.top);
      if (ox > 0 && oy > 0) { problems.push(`M5 the navigator covers content by ${fx(ox)}px`); break; }
    }
  }
  return { problems, ends, trunks: trunks.length, targets: clickables.length };
}

/* ── v3: the tiles ── runs in the page; returns problems plus each tile's count as drawn and the slim bar's figure */
type TileReading = { problems: string[]; tiles: Record<string, number>; bar: Record<string, number>; gap: number; rows: number };
function tilesProbe(): TileReading {
  const problems: string[] = [];
  const root = [...document.querySelectorAll<HTMLElement>(".mov")].find((e) => e.getBoundingClientRect().width > 0);
  const out: TileReading = { problems, tiles: {}, bar: {}, gap: NaN, rows: 0 };
  if (!root) { problems.push("T no visible page"); return out; }
  const R = (e: Element) => e.getBoundingClientRect();
  const fx = (n: number) => n.toFixed(2);
  const ov = root.querySelector<HTMLElement>(".mov-ov:not(.is-sk)");
  const hd = root.querySelector<HTMLElement>(".wsnh-hd");
  if (!ov || !hd) { problems.push(`T missing: ${ov ? "" : "tiles "}${hd ? "" : "header"}`); return out; }
  /* T1 — 30px under the header */
  out.gap = R(ov).top - R(hd).bottom;
  if (Math.abs(out.gap - 30) > 1) problems.push(`T1 the tile row sits ${fx(out.gap)}px below the header, not 30`);
  /* T2 — one height per row */
  const tiles = [...ov.querySelectorAll<HTMLElement>(":scope > .mov-ot")];
  if (tiles.length !== 5) problems.push(`T2 ${tiles.length} tiles, not 5`);
  const rows = new Map<number, DOMRect[]>();
  for (const t of tiles) { const r = R(t); const k = [...rows.keys()].find((y) => Math.abs(y - r.top) < 2) ?? r.top; rows.set(k, [...(rows.get(k) ?? []), r]); }
  out.rows = rows.size;
  for (const [y, rs] of rows) { const hs = rs.map((r) => r.height); if (Math.max(...hs) - Math.min(...hs) > 1) problems.push(`T2 the row at ${fx(y)} has heights ${hs.map(fx).join(", ")}`); }
  /* T3 — every tile text: one line, not cut, inside its own tile (or inset), and no two of a tile's parts overlap */
  const leaves = [...ov.querySelectorAll<HTMLElement>(".mov-ot-i, .mov-ot-c, .mov-ot-zn, .mov-ot-n")];
  for (const e of leaves) {
    const r = R(e), cs = getComputedStyle(e);
    const name = `${e.closest("[data-mov]")?.getAttribute("data-mov")} ${e.className.split(" ")[0]}`;
    if (!e.matches(".mov-ot-i")) {
      if (e.scrollWidth > e.clientWidth + 1) problems.push(`T3 cut: ${name} "${e.textContent}" ${e.scrollWidth} in ${e.clientWidth}`);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      if (r.height > lh * 1.5) problems.push(`T3 wrapped: ${name} "${e.textContent}" ${fx(r.height)}px tall, line ${fx(lh)}`);
    }
    const box = R(e.closest(".mov-ot-in, .mov-ot-main, .mov-ot")!);
    if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) problems.push(`T3 out of its tile: ${name} "${e.textContent}"`);
  }
  const parts = [...leaves, ...ov.querySelectorAll<HTMLElement>(".mov-ot-in")];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    if (parts[i].contains(parts[j]) || parts[j].contains(parts[i])) continue;
    const a = R(parts[i]), b = R(parts[j]);
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 1 && oy > 1) problems.push(`T3 overlap: ${parts[i].closest("[data-mov]")?.getAttribute("data-mov")} ${parts[i].className.split(" ")[0]} × ${parts[j].closest("[data-mov]")?.getAttribute("data-mov")} ${parts[j].className.split(" ")[0]}`);
  }
  /* T4 — the counts as drawn, and the slim bar's figures, which must agree */
  for (const k of ["versions", "letters", "comps", "synopsis", "extras", "packages"]) {
    const t = root.querySelector(`[data-mov="tile-${k}"]`);
    const c = t?.querySelector(".mov-ot-c");
    out.tiles[k] = c ? Number(c.textContent) : t?.querySelector(".mov-ot-zn") ? 0 : NaN;
    out.bar[k] = Number(root.querySelector(`[data-mov="bar-${k}"] b`)?.textContent);
    if (out.tiles[k] !== out.bar[k]) problems.push(`T4 ${k}: the tile says ${out.tiles[k]}, the slim bar ${out.bar[k]}`);
  }
  return out;
}

/* the drawings: which are mirrored */
function mirrors(): { art: string; t: string }[] {
  const root = [...document.querySelectorAll<HTMLElement>(".mov")].find((e) => e.getBoundingClientRect().width > 0)!;
  return [...root.querySelectorAll<HTMLElement>(".mov-jr [data-art] .art-real")].map((i) => ({ art: i.closest<HTMLElement>("[data-art]")!.dataset.art!, t: getComputedStyle(i).transform }));
}

for (const size of SIZES) {
  for (const [state, msId] of STATES) {
    test(`MOV-TILE ${state} at ${size.width}×${size.height}: the tiles — the gap, one height, nothing cut, the bar agrees; the drawings' mirrors`, async ({ page }) => {
      await openState(page, msId, size);
      const r = await page.evaluate(tilesProbe);
      console.log(`[MOV-TILE] ${state} ${size.width}: gap ${r.gap.toFixed(2)}, ${r.rows} row(s), counts ${JSON.stringify(r.tiles)}`, r.problems.length ? `\n  ${r.problems.join("\n  ")}` : "· clean");
      expect(r.problems).toEqual([]);
      /* a two-digit count in every tile and the inset (a "None yet" made a count) stays clean */
      await page.evaluate(() => {
        for (const z of document.querySelectorAll(".mov .mov-ot-zn")) { z.className = "mov-ot-c"; }
        for (const c of document.querySelectorAll(".mov .mov-ot-c, .mov .mov-sbar b")) c.textContent = "88";
      });
      const p88 = (await page.evaluate(tilesProbe)).problems;
      console.log(`[MOV-TILE] ${state} ${size.width} with 88 everywhere:`, p88.length ? p88.join(" | ") : "clean");
      expect(p88).toEqual([]);
      const m = await page.evaluate(mirrors);
      expect(m.length, "six drawings").toBe(6);
      for (const x of m) expect(x.t, x.art).toBe(MIRRORED.includes(x.art) ? "matrix(-1, 0, 0, 1, 0, 0)" : "none");
      if (SHOTS && size.width !== 1280) {
        await page.reload();
        await expect(page.locator('.mov [data-mov="s5"]').first()).toBeVisible({ timeout: 30_000 });
        await page.screenshot({ path: `${SHOTS}/tiles-${state}-${size.width}.png` });
      }
    });
  }
}

test("MOV-TILE-SELF each tile claim can fail: the gap, a height, a cut name, a wrap, an overlap, a disagreeing bar, a mirror", async ({ page }) => {
  await openState(page, "seed-ms-1", SIZES[0]);
  expect((await page.evaluate(tilesProbe)).problems, "clean before the breaks").toEqual([]);
  const seen = async (css: string, tag: string, js?: string) => {
    const h = await page.addStyleTag({ content: css });
    if (js) await page.evaluate(js);
    const p = (await page.evaluate(tilesProbe)).problems;
    console.log(`[MOV-TILE-SELF] ${tag}:`, p.slice(0, 2).join(" | "));
    expect(p.some((x) => x.startsWith(tag)), `the break (${tag}) is seen`).toBe(true);
    await h.evaluate((n) => (n as Element).remove());
  };
  /* not a margin: it would collapse into the header's 30px and leave the gap as it was */
  await seen(".mov .mov-ov { position: relative; top: 6px }", "T1");
  await seen('.mov [data-mov="tile-synopsis"] { align-self: start; padding-bottom: 4px }', "T2");
  await seen('.mov [data-mov="tile-versions"] .mov-ot-n { overflow: hidden; max-width: 30px }', "T3 cut");
  /* two words, so it wraps rather than overflowing: each fits 90px, together they do not */
  await seen('.mov [data-mov="tile-letters"] .mov-ot-n { white-space: normal; width: 90px }', "T3 wrapped");
  await seen('.mov [data-mov="tile-comps"] { margin-left: -200px }', "T3 overlap");
  await seen("/* no style: the break is the text */", "T4", 'document.querySelector(\'.mov [data-mov="bar-versions"] b\').textContent = "7"');
  /* re-open, never reload: a reload drops the harness's motion-suppression sheet, and a mirror read mid-transition lies */
  await openState(page, "seed-ms-1", SIZES[0]);
  expect((await page.evaluate(tilesProbe)).problems, "clean after the breaks are lifted").toEqual([]);
  /* a mirror where there should be none, and one taken off — once all six drawings are drawn */
  await expect.poll(async () => (await page.evaluate(mirrors)).length, { timeout: 10_000 }).toBe(6);
  const h = await page.addStyleTag({ content: '.mov [data-art="materials-step-sample"] .art-real { transform: scaleX(-1) } .mov [data-art="materials-step-versions"] .art-real { transform: none !important }' });
  const m = await page.evaluate(mirrors);
  const wrong = m.filter((x) => (MIRRORED.includes(x.art) ? "matrix(-1, 0, 0, 1, 0, 0)" : "none") !== x.t).map((x) => x.art);
  console.log("[MOV-TILE-SELF] mirrors wrong:", wrong.join(", "), "· read", JSON.stringify(m));
  expect(wrong.sort()).toEqual(["materials-step-sample", "materials-step-versions"]);
  await h.evaluate((n) => (n as Element).remove());
});

/* MOV-TOP: scroll the stage so 1px of the tile row is still in view — the bar hidden, the navigator at 0; 2px further,
   both shown; then each step brought in, the navigator covering nothing. Reduced motion, so the states are immediate. */
async function topState(page: Page, overlap: number) {
  return page.evaluate(async (px) => {
    const root = [...document.querySelectorAll<HTMLElement>(".mov")].find((e) => e.getBoundingClientRect().width > 0)!;
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const ov = root.querySelector<HTMLElement>(".mov-ov")!;
    st.scrollTop += ov.getBoundingClientRect().bottom - st.getBoundingClientRect().top - px;
    await new Promise((r) => setTimeout(r, 450));
    const bar = root.querySelector<HTMLElement>(".mov-sbar")!, nav = root.querySelector<HTMLElement>(".mov-jnav");
    const bcs = getComputedStyle(bar);
    return {
      inView: Math.round(ov.getBoundingClientRect().bottom - st.getBoundingClientRect().top),
      barShown: bcs.visibility !== "hidden" && bcs.opacity !== "0" && bcs.display !== "none" && bar.classList.contains("is-on"),
      barOpacity: bcs.opacity,
      navOpacity: nav ? getComputedStyle(nav).opacity : "absent",
      navEvents: nav ? getComputedStyle(nav).pointerEvents : "absent",
    };
  }, overlap);
}
for (const size of [SIZES[0], SIZES[2], SIZES[1]]) {
  test(`MOV-TOP at ${size.width}: the slim bar and the navigator stay away while the tiles show`, async ({ page }) => {
    await openState(page, "seed-ms-1", size);
    const top = await topState(page, 1e6); // clamps to the top: the whole tile row in view
    expect(top.barShown, "the bar is hidden at the top").toBe(false);
    expect(top.navOpacity, "the navigator is at 0 at the top").toBe("0");
    const still = await topState(page, 1);
    const gone = await topState(page, -1);
    console.log(`[MOV-TOP] ${size.width}: 1px of tiles in view → ${JSON.stringify(still)} · gone → ${JSON.stringify(gone)}`);
    expect(still.barShown, "the bar is hidden while 1px of the tiles shows").toBe(false);
    expect(still.navOpacity, "the navigator is at 0 while 1px of the tiles shows").toBe("0");
    expect(still.navEvents).toBe("none");
    expect(gone.barShown, "the bar shows once the tiles have gone").toBe(true);
    expect(gone.navOpacity, "the navigator shows once the tiles have gone").toBe("1");
    /* shown, the navigator covers nothing at any step */
    for (const id of ["s1", "s2", "ss", "s3", "s4", "s5"]) {
      await page.evaluate((x) => {
        const pn = [...document.querySelectorAll<HTMLElement>(`.mov-jr > .mov-pn[data-mov="${x}"]`)].find((e) => e.getBoundingClientRect().width > 0)!;
        const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
        st.scrollTop += pn.getBoundingClientRect().top - st.getBoundingClientRect().top - 60;
      }, id);
      await page.waitForTimeout(250);
      const p = (await page.evaluate(probe)).problems.filter((x) => x.startsWith("M5"));
      expect(p, `M5 at ${id}`).toEqual([]);
    }
    if (SHOTS && size.width === 1512) {
      await topState(page, -1);
      await page.evaluate(() => { const st = document.querySelector<HTMLElement>("#app-stage-scroll")!; st.scrollTop += 500; });
      await page.waitForTimeout(450);
      await page.screenshot({ path: `${SHOTS}/slimbar-1512.png` });
    }
  });
}
test("MOV-TOP-SELF a bar or navigator shown over the tiles is caught", async ({ page }) => {
  await openState(page, "seed-ms-1", SIZES[0]);
  await page.addStyleTag({ content: ".mov .mov-sbar { opacity: 1 !important; visibility: visible !important } .mov.is-top .mov-jnav { opacity: 1 }" });
  await page.evaluate(() => document.querySelector(".mov .mov-sbar")!.classList.add("is-on"));
  const s = await topState(page, 1);
  console.log("[MOV-TOP-SELF]", JSON.stringify(s));
  expect(s.barShown).toBe(true);
  expect(s.navOpacity).not.toBe("0");
});

/* MOV-COUNT: each tile against its destination's figure — the rail panel's tallies for Versions, Query letters,
   Comparable titles and Packages; Synopsis and Also sends against step 3's boxes (no page shows a figure for them) */
test("MOV-COUNT every tile's count is its destination's figure, in all three states", async ({ page }) => {
  test.setTimeout(120_000);
  for (const [state, msId] of STATES) {
    await openState(page, msId, SIZES[0]);
    const t = (await page.evaluate(tilesProbe)).tiles;
    const box = async (k: string) => { const c = page.locator(`.mov [data-mov="${k}"] .mov-xc-c`).first(); return (await c.count()) ? Number(await c.textContent()) : 0; };
    const row = page.locator('.wsr [data-go="materials"]').first();
    let rail: Record<string, number> | null = null;
    if (await row.count()) {
      await row.hover();
      const menu = page.locator('.rmenu[data-section="materials"]');
      await expect(menu).toBeVisible({ timeout: 5000 });
      rail = await menu.evaluate((m) => Object.fromEntries([...m.children].filter((c) => c.querySelector(".rm-lbl")).map((c) => [c.querySelector(".rm-lbl")!.textContent!.trim(), Number(c.querySelector(".rm-n")?.textContent ?? 0)])));
      await page.mouse.move(900, 600);
    }
    const want: Record<string, number> = rail
      ? { versions: rail["Versions"], letters: rail["Query letters"], comps: rail["Comparable titles"], packages: rail["Submission packages"], synopsis: await box("synopsis"), extras: await box("extras") }
      : { synopsis: await box("synopsis"), extras: await box("extras") };
    console.log(`[MOV-COUNT] ${state}: tiles ${JSON.stringify(t)} · destination ${JSON.stringify(want)}${rail ? "" : " (the rail is pinned: not read)"}`);
    for (const [k, v] of Object.entries(want)) expect(t[k], `${state} ${k}`).toBe(v);
  }
});

for (const size of SIZES) {
  for (const [state, msId] of STATES) {
    test(`MOV-M ${state} at ${size.width}×${size.height}: lines, the trunk, clipping and overlap, targets`, async ({ page }) => {
      await openState(page, msId, size);
      const r = await page.evaluate(probe);
      console.log(`[MOV-M] ${state} ${size.width}: ${r.ends} line ends, ${r.trunks} trunks, ${r.targets} targets`, r.problems.length ? `\n  ${r.problems.join("\n  ")}` : "· clean");
      expect(r.ends, "the probe found the lines").toBeGreaterThan(12);
      expect(r.trunks, "five trunks join six panels").toBe(5);
      expect(r.problems).toEqual([]);
      if (SHOTS) {
        await page.evaluate(() => { for (const s of document.querySelectorAll("*")) if (s.scrollTop) s.scrollTop = 0; });
        await page.locator(".mov").first().screenshot({ path: `${SHOTS}/${state}-${size.width}.png` });
      }
    });
  }
}

test("MOV-SELF each claim can fail: a nudged wire, a broken trunk, an overflow, an overlap, a small button", async ({ page }) => {
  await openState(page, "seed-ms-1", SIZES[0]);
  expect((await page.evaluate(probe)).problems, "clean before the breaks").toEqual([]);
  const seen = async (css: string, tag: string) => {
    const h = await page.addStyleTag({ content: css });
    const p = (await page.evaluate(probe)).problems;
    console.log(`[MOV-SELF] ${tag}:`, p.slice(0, 2).join(" | "));
    expect(p.some((x) => x.startsWith(tag)), `the break (${tag}) is seen`).toBe(true);
    await h.evaluate((n) => (n as Element).remove());
  };
  await seen('.mov svg[data-mov-wire="2-fan"] { transform: translateX(3px) }', "M1");
  await seen('.mov [data-mov-trunk="2-s"] { margin-bottom: 6px !important }', "M2");
  await seen('.mov [data-mov="synopsis"] .mov-xc-n { overflow: hidden; white-space: nowrap; max-width: 20px }', "M3 clipped");
  await seen('.mov [data-mov="s3"] .mov-brk2-t { bottom: 120px !important }', "M3 overlap");
  await seen('.mov [data-mov="add"] { display: inline-block; width: 12px !important; height: 12px !important; padding: 0 !important; overflow: hidden }', "M4");
  await seen(".mov .mov-jnav { right: 40px !important }", "M5");
  await seen('.mov .mov-pn.is-one .mov-pn-top { grid-template-columns: 1fr !important }', "S1");
  await seen('.mov .mov-q5-c .mov-pn-art { margin-left: -220px }', "M3 overlap");
  /* the agent's name: Everyday's latest query records no materials, so it has no rows to cut */
  await seen('.mov .mov-q5-m .mov-lq-h b { display: block; overflow: hidden; white-space: nowrap; max-width: 30px }', "S5");
  expect((await page.evaluate(probe)).problems, "clean after the breaks are lifted").toEqual([]);
});

/* ── motion ── the still check: nothing hidden or displaced. The outline's label is centred with a static
   translateX(-50%) — layout, not motion — and is the one transform allowed. */
function still(): string[] {
  const jr = [...document.querySelectorAll<HTMLElement>(".mov-jr")].find((e) => e.getBoundingClientRect().width > 0);
  if (!jr) return ["no journey"];
  const bad: string[] = [];
  const ov = [...document.querySelectorAll<HTMLElement>(".mov-ov")].find((e) => e.getBoundingClientRect().width > 0);
  for (const e of [...jr.querySelectorAll<HTMLElement>(".mov-pn, .mov-pn *, .mov-trunk"), ...(ov ? [ov, ...ov.querySelectorAll<HTMLElement>("*")] : [])]) {
    const r = e.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(e);
    const name = ((e.className as unknown as { baseVal?: string }).baseVal ?? e.className).toString().split(" ")[0] || e.tagName;
    if (cs.opacity === "0") bad.push(`opacity 0: ${name}`);
    /* an animation's fill can hold `transform: none` as the identity matrix — the same place, so not a displacement */
    const moved = (t: string) => t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)";
    /* v3: the three mirrored drawings carry scaleX(-1) and nothing else */
    const mirror = e.matches(".is-fl .art-real") && cs.transform === "matrix(-1, 0, 0, 1, 0, 0)";
    if (moved(cs.transform) && !e.matches(".mov-brk2-t") && !mirror) bad.push(`transform: ${name} ${cs.transform}`);
    if (e.matches(".mov-trunk") && moved(getComputedStyle(e, "::after").transform)) bad.push(`transform: ${name}::after`);
  }
  return bad;
}

test("MOV-RM reduced motion: nothing hidden or moved, without scrolling", async ({ page }) => {
  for (const [state, msId] of STATES) {
    await openState(page, msId, SIZES[0]);
    const bad = await page.evaluate(still);
    console.log(`[MOV-RM] ${state}:`, bad.length ? bad.slice(0, 4).join(" | ") : "clean");
    expect(bad, state).toEqual([]);
    /* the tiles' counts are final at once: no count-up under reduced motion */
    expect((await page.evaluate(tilesProbe)).problems.filter((x) => x.startsWith("T4")), `${state} counts final`).toEqual([]);
  }
  const h = await page.addStyleTag({ content: '.mov [data-mov="s5"] .mov-lq { opacity: 0 }' });
  expect((await page.evaluate(still)).some((x) => x.startsWith("opacity 0")), "a hidden card is seen").toBe(true);
  await h.evaluate((n) => (n as Element).remove());
});

test("MOV-NOIO no IntersectionObserver: the final state, motion preference on", async ({ page }) => {
  await page.addInitScript(() => { delete (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver; });
  await openState(page, "seed-ms-1", SIZES[0], true);
  const bad = await page.evaluate(still);
  console.log("[MOV-NOIO]", bad.length ? bad.slice(0, 4).join(" | ") : "clean");
  expect(bad).toEqual([]);
});

/* v3.1 timing. An init script watches every panel from the first frame: the moment it gets .is-in (its start), how
   far its top edge was inside the viewport then, and the first frame after which nothing in it is running (CSS
   animations and transitions, delays included) and every count reads its figure. Settle = that frame − the start. */
const MOV_TIMING = () => {
  const w = window as unknown as { __movIn: Record<string, { t: number; inset: number; settled: number | null; late?: string }> };
  w.__movIn = {};
  const vb = () => { const sc = document.querySelector("#app-stage-scroll"); return Math.min(innerHeight, sc ? sc.getBoundingClientRect().bottom : innerHeight); };
  new MutationObserver((ms) => {
    for (const m of ms) {
      const e = m.target as HTMLElement;
      if (!e.classList?.contains("mov-pn") || !e.classList.contains("is-in") || !e.dataset.mov || e.dataset.mov in w.__movIn) continue;
      if (e.getBoundingClientRect().width === 0 || !e.closest(".mov-jr.is-anim")) continue;
      w.__movIn[e.dataset.mov] = { t: performance.now(), inset: Math.round(vb() - e.getBoundingClientRect().top), settled: null, late: "" };
    }
  }).observe(document, { attributes: true, attributeFilter: ["class"], subtree: true });
  const tick = () => {
    for (const [id, r] of Object.entries(w.__movIn)) {
      if (r.settled !== null) continue;
      const pn = [...document.querySelectorAll<HTMLElement>(`.mov-jr > .mov-pn[data-mov="${id}"]`)].find((x) => x.getBoundingClientRect().width > 0);
      if (!pn) continue;
      const running = pn.getAnimations({ subtree: true }).some((x) => x.playState === "running");
      const counting = [...pn.querySelectorAll<HTMLElement>("[data-count]")].some((c) => c.textContent !== c.dataset.count);
      if (!running && !counting) r.settled = performance.now();
      /* what is still moving at 0.85s, for the log */
      else if (!r.late && performance.now() - r.t > 850) r.late = [
        ...pn.getAnimations({ subtree: true }).filter((x) => x.playState === "running").map((x) => { const el = (x.effect as KeyframeEffect | null)?.target as HTMLElement | null; return `${el?.className?.toString().split(" ")[0] ?? "?"}:${(x as CSSTransition).transitionProperty ?? (x as CSSAnimation).animationName ?? "?"}`; }),
        ...[...pn.querySelectorAll<HTMLElement>("[data-count]")].filter((c) => c.textContent !== c.dataset.count).map((c) => `count ${c.textContent}/${c.dataset.count}`),
      ].join(",");
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

/* drive each panel in from below: park its top 30px under the viewport, then scroll 6px a frame until it starts */
async function timePanels(page: Page): Promise<{ id: string; ms: number | null; inset: number | null; atLoad: boolean; zero: string[]; late: string }[]> {
  return page.evaluate(async () => {
    const w = window as unknown as { __movIn: Record<string, { t: number; inset: number; settled: number | null; late?: string }> };
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const vb = () => Math.min(innerHeight, st.getBoundingClientRect().bottom);
    const jr = [...document.querySelectorAll<HTMLElement>(".mov-jr")].find((e) => e.getBoundingClientRect().width > 0)!;
    const atLoad = Object.keys(w.__movIn);
    const out: { id: string; ms: number | null; inset: number | null; atLoad: boolean; zero: string[]; late: string }[] = [];
    for (const pn of jr.querySelectorAll<HTMLElement>(":scope > .mov-pn")) {
      const id = pn.dataset.mov ?? "?";
      if (!(id in w.__movIn)) {
        st.scrollTop += pn.getBoundingClientRect().top - (vb() + 30);
        await frame(); await frame();
        for (let i = 0; i < 200 && !(id in w.__movIn); i++) { st.scrollTop += 6; await frame(); }
      }
      const t0 = performance.now();
      while (w.__movIn[id] && w.__movIn[id].settled === null && performance.now() - t0 < 4000) await frame();
      const r = w.__movIn[id];
      const zero = [...pn.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).opacity === "0").map((e) => e.className.toString().split(" ")[0]);
      out.push({ id, ms: r && r.settled !== null ? Math.round(r.settled - r.t) : null, inset: r ? r.inset : null, atLoad: atLoad.includes(id), zero, late: r?.late ?? "" });
    }
    return out;
  });
}

test("MOV-T motion on: each panel starts as its top edge enters and is final within 0.9s; a planted 2s delay is caught", async ({ page }) => {
  test.setTimeout(400_000);
  await page.addInitScript(MOV_TIMING);
  for (const size of [SIZES[0], SIZES[1]]) for (const [state, msId] of STATES) {
    await openState(page, msId, size, true);
    /* openRoute strips motion while the page loads, so the panel in view at load played under it; a reload carries no
       such sheet, and the timing script (an init script) starts again with it */
    await page.reload();
    await expect(page.locator('.mov [data-mov="s5"]').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".mov-jr.is-anim").first()).toBeAttached();
    /* the tiles' count-up lands on the figures */
    const t0 = Date.now();
    await expect.poll(async () => (await page.evaluate(tilesProbe)).problems.filter((x) => x.startsWith("T4")), { timeout: 3000, intervals: [100] }).toEqual([]);
    console.log(`[MOV-T] ${state} ${size.width}: the tiles' counts final in ≤${Date.now() - t0}ms of the page showing`);
    const t = await timePanels(page);
    console.log(`[MOV-T] ${state} ${size.width}:`, t.map((x) => `${x.id} ${x.ms}ms (start ${x.atLoad ? "at load" : `${x.inset}px in`})${x.late ? ` [still moving at .85s: ${x.late}]` : ""}${x.zero.length ? ` (at 0: ${x.zero.join(",")})` : ""}`).join(" · "));
    expect(t).toHaveLength(6);
    for (const x of t) {
      expect(x.ms, `${state} ${size.width} ${x.id} final`).not.toBeNull();
      expect(x.ms!, `${state} ${size.width} ${x.id} settles`).toBeLessThanOrEqual(900);
      if (!x.atLoad) expect(x.inset!, `${state} ${size.width} ${x.id} starts ≤60px in`).toBeLessThanOrEqual(60);
      expect(x.zero, `${state} ${size.width} ${x.id}`).toEqual([]);
    }
    /* played through, the page is exactly its still state: nothing left hidden or displaced */
    expect(await page.evaluate(still), `${state} played through`).toEqual([]);
  }
  /* focus inside a panel that has not played shows it, and every panel above it, at once — numbers included */
  await openState(page, "seed-ms-1", SIZES[0], true);
  /* judge only the panels focus revealed: one already in view at load is mid-stamp, legitimately */
  const before = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".mov-jr.is-anim > .mov-pn.is-in")].filter((p) => p.getBoundingClientRect().width > 0).map((p) => p.dataset.mov));
  await page.locator('.mov [data-mov="s4"] button').first().focus();
  const shown = await page.evaluate((was) => [...document.querySelectorAll<HTMLElement>(".mov-jr.is-anim > .mov-pn")].filter((p) => p.getBoundingClientRect().width > 0).slice(0, 5).filter((p) => !was.includes(p.dataset.mov!)).map((p) => `${p.dataset.mov} ${p.classList.contains("is-in")} ${getComputedStyle(p.querySelector(".mov-pn-no, .mov-pn-dot")!).opacity}`), before);
  expect(shown.length, "focus revealed the panels above s4").toBeGreaterThanOrEqual(3);
  console.log("[MOV-T] focus in s4:", shown.join(" · "));
  for (const x of shown) expect(x, "revealed by focus, number shown").toMatch(/ true 1$/);
  /* with every animation stripped (the harness's own sheet), a played panel is still final — numbers included */
  await openState(page, "seed-ms-1", SIZES[0], true);
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important }" });
  await timePanels(page);
  const stripped = await page.evaluate(still);
  console.log("[MOV-T] motion stripped:", stripped.length ? stripped.slice(0, 4).join(" | ") : "clean");
  expect(stripped).toEqual([]);
  /* the planted break: a 2s delay on every panel's heading */
  await openState(page, "seed-ms-1", SIZES[0], true);
  await page.addStyleTag({ content: ".mov .mov-jr.is-anim > .mov-pn.is-in .mov-pn-h { transition-delay: 2s !important }" });
  const t = await timePanels(page);
  console.log("[MOV-T] planted 2s:", t.map((x) => `${x.id} ${x.ms}`).join(" · "));
  expect(t.filter((x) => !x.atLoad).every((x) => x.ms === null || x.ms > 900), "the planted delay is seen on every panel scrolled in").toBe(true);
});

/* v3.1 Phase 3 (Nick's ruling, 5 Dec) — the tile grid at 900 and 768: Versions and Packages span both columns, so the
   rows are Versions / Query letters / Synopsis + Also sends / Packages. No empty cell, and the tab order (the DOM order
   of the tiles' buttons) is the on-screen order (top, then left). */
function gridProbe() {
  const ov = [...document.querySelectorAll<HTMLElement>(".mov .mov-ov")].find((e) => e.getBoundingClientRect().width > 0)!;
  const cols = getComputedStyle(ov).gridTemplateColumns.split(" ").filter(Boolean).length;
  const tiles = [...ov.children] as HTMLElement[];
  const name = (e: HTMLElement) => (e.dataset.mov ?? "?").replace(/^tile-/, "").replace(/-wrap$/, "");
  const spans = tiles.map((t) => Math.round(t.getBoundingClientRect().width / (ov.getBoundingClientRect().width / cols)));
  const tops = [...new Set(tiles.map((t) => Math.round(t.getBoundingClientRect().top)))].sort((x, y) => x - y);
  const holes = tops.length * cols - spans.reduce((x, y) => x + y, 0);
  const reading = [...tiles].sort((x, y) => Math.round(x.getBoundingClientRect().top) - Math.round(y.getBoundingClientRect().top) || x.getBoundingClientRect().left - y.getBoundingClientRect().left).map(name);
  const tab = [...new Set([...ov.querySelectorAll<HTMLElement>("button")].filter((b) => b.tabIndex >= 0).map((b) => name(b.closest<HTMLElement>(".mov-ov > *")!)))];
  const rowsRead = tops.map((t) => tiles.filter((x) => Math.round(x.getBoundingClientRect().top) === t).sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left).map(name).join(" ")).join(" | ");
  return { cols, rows: tops.length, holes, reading, tab, rowsRead };
}
test("MOV-GRID at 900 and 768: four rows, no empty tile cell, tab order is screen order; a missing span is caught", async ({ page }) => {
  test.setTimeout(240_000);
  const ROWS = "versions | letters | synopsis extras | packages";
  for (const [state, msId] of STATES) for (const w of [900, 768]) {
    await openState(page, msId, { width: w, height: 900 });
    const g = await page.evaluate(gridProbe);
    console.log(`[MOV-GRID] ${state} ${w}: ${g.cols} cols × ${g.rows} rows, ${g.holes} empty, rows ${g.rowsRead}, reading ${g.reading.join(">")}, tab ${g.tab.join(">")}`);
    expect(g.cols, `${state} ${w} columns`).toBe(2);
    expect(g.holes, `${state} ${w} empty cells`).toBe(0);
    expect(g.rowsRead, `${state} ${w} rows`).toBe(ROWS);
    expect(g.tab, `${state} ${w} tab order`).toEqual(g.reading);
  }
  /* the planted break: Packages back to one column leaves a hole */
  await openState(page, "seed-ms-1", { width: 900, height: 900 });
  await page.addStyleTag({ content: '.mov .mov-ov > [data-mov="tile-packages"] { grid-column: auto !important }' });
  const p = await page.evaluate(gridProbe);
  console.log(`[MOV-GRID] planted single-column Packages: ${p.holes} empty`);
  expect(p.holes).toBeGreaterThan(0);
});

/* v3.1 Phase 4 — data held in loading. Every Firestore listen carrying queries, packages or versions is held 14s from a
   cold start (a fresh context: no cache), so db's 6s safety net fires with those arrays still empty. Sampled every
   400ms for 11s from the shell's arrival: the page is the skeleton or its real state, never Day one's words or a 0. */
test("MOV-HOLD queries, packages and versions held past the 6s net: the skeleton, never Day one", async ({ page }) => {
  test.setTimeout(120_000);
  const HOLD = /queries|packages|versions/;
  let held = 0;
  await page.route(/(127\.0\.0\.1|localhost):8085/, async (r) => {
    const body = decodeURIComponent(r.request().postData() || "");
    if (HOLD.test(body)) { held++; await new Promise((x) => setTimeout(x, 14_000)); }
    await r.continue().catch(() => {});
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(SIZES[0]);
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); } catch { /* refused */ } }, "seed-ms-1");
  await page.goto("/materials");
  await ensureSignedIn(page);
  await page.goto("/materials");
  await page.locator("#ws-sidebar").first().waitFor({ timeout: 60_000 });
  const t0 = Date.now();
  const samples: { at: number; state: string; bad: string[] }[] = [];
  while (Date.now() - t0 < 11_000) {
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>("[data-mov=page]")].find((e) => e.getBoundingClientRect().width > 0);
      if (!root) return { state: "none", bad: [] as string[] };
      const t = root.innerText;
      const bad = ["Example", "No queries yet", "None yet", "What a query remembers"].filter((x) => t.includes(x));
      if ([...root.querySelectorAll<HTMLElement>("[data-count]")].some((c) => c.textContent === "0")) bad.push("a 0 count");
      if (root.dataset.movState === "day-one") bad.push("day-one state");
      return { state: root.dataset.movState ?? "?", bad };
    });
    samples.push({ at: Date.now() - t0, ...r });
    await page.waitForTimeout(400);
  }
  const runs = samples.reduce<string[]>((acc, x) => { const k = `${x.state}${x.bad.length ? ` [${x.bad.join(",")}]` : ""}`; if (!acc.length || !acc[acc.length - 1].endsWith(`) ${k}`)) acc.push(`(${x.at}ms) ${k}`); return acc; }, []);
  console.log(`[MOV-HOLD] ${held} listen request(s) held 14s; from the shell:`, runs.join(" → "));
  expect(held, "the hold caught the listens").toBeGreaterThan(0);
  expect(samples.filter((x) => x.at >= 7000 && x.state === "loading").length, "still loading after the 6s net, data held").toBeGreaterThan(0);
  for (const x of samples) expect(x.bad, `at ${x.at}ms (${x.state})`).toEqual([]);
});

/* v3.1: the drawings carry no filter (the drop shadow was the costliest thing to paint), with motion on and off */
test("MOV-FILTER no drawing has a filter", async ({ page }) => {
  for (const motion of [false, true]) {
    await openState(page, "seed-ms-1", SIZES[0], motion);
    const f = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".mov .mov-pn-art, .mov .mov-pn-art *")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => getComputedStyle(e).filter).filter((x) => x && x !== "none"));
    console.log(`[MOV-FILTER] motion ${motion ? "on" : "off"}:`, f.length ? f.join(" | ") : "no filter on any drawing");
    expect(f).toEqual([]);
  }
});

test("MOV-NAV the navigator: marks, names, scrolls each step's circle clear of the bar; gone at 1100px", async ({ page }) => {
  await openState(page, "seed-ms-1", SIZES[1]);
  const nav = page.locator(".mov-jnav").first();
  /* v3: at the top, with the tiles in view, the navigator is out of the way — no opacity, no clicks; scroll past them */
  expect(await nav.evaluate((e) => [getComputedStyle(e).opacity, getComputedStyle(e).pointerEvents].join(" "))).toBe("0 none");
  await page.evaluate(() => {
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const ov = [...document.querySelectorAll<HTMLElement>(".mov .mov-ov")].find((e) => e.getBoundingClientRect().width > 0)!;
    st.scrollTop += ov.getBoundingClientRect().bottom - st.getBoundingClientRect().top + 20;
  });
  await expect.poll(() => nav.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  await expect(nav).toBeVisible();
  expect(await nav.locator("button").evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.to))).toEqual(["s1", "s2", "ss", "s3", "s4", "s5"]);
  /* v3.1: after a jump the step's whole number circle is in view and clear of the slim bar — the circle's top sits the
     bar's top gap + height + the gap again (74px) below the stage top, unless the page cannot scroll that far */
  const circle = (id: string) => page.evaluate((x) => {
    const vis = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0);
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const n = vis(`.mov-jr > .mov-pn[data-mov="${x}"] .mov-pn-no, .mov-jr > .mov-pn[data-mov="${x}"] .mov-pn-dot`)!.getBoundingClientRect();
    const bar = vis(".mov .mov-sbar.is-on")?.getBoundingClientRect();
    const sTop = st.getBoundingClientRect().top, sBot = Math.min(innerHeight, st.getBoundingClientRect().bottom);
    const atEnd = st.scrollTop + st.clientHeight >= st.scrollHeight - 1;
    return { top: Math.round(n.top - sTop), bottom: Math.round(n.bottom - sTop), stageH: Math.round(sBot - sTop), barBottom: bar ? Math.round(bar.bottom - sTop) : null, atEnd };
  }, id);
  const settled = async () => { let last = -1; for (let i = 0; i < 40; i++) { const t = await page.evaluate(() => document.querySelector<HTMLElement>("#app-stage-scroll")!.scrollTop); if (t === last) return; last = t; await page.waitForTimeout(80); } };
  const jumpCheck = async (id: string, tag: string) => {
    await settled();
    const c = await circle(id);
    console.log(`[MOV-NAV] ${tag} → ${id}: circle ${c.top}–${c.bottom}px below the stage top, bar ${c.barBottom === null ? "hidden" : `ends ${c.barBottom}px`}${c.atEnd ? " (page at its end)" : ""}`);
    expect(c.top, `${tag} ${id}: circle top in view`).toBeGreaterThanOrEqual(0);
    expect(c.bottom, `${tag} ${id}: circle bottom in view`).toBeLessThanOrEqual(c.stageH);
    if (c.barBottom !== null) expect(c.top, `${tag} ${id}: circle clear of the bar`).toBeGreaterThanOrEqual(c.barBottom);
    if (!c.atEnd) expect(c.top, `${tag} ${id}: circle lands 74px down`).toBe(74);
    return c;
  };
  const on = () => nav.locator("button.on").getAttribute("data-to");
  /* click each step, at 1512 and then 1280 */
  for (const sz of [SIZES[0], SIZES[1]]) {
    await page.setViewportSize(sz);
    for (const id of ["s1", "s2", "ss", "s3", "s4", "s5"]) { await nav.locator(`[data-to="${id}"]`).click(); await jumpCheck(id, `click ${sz.width}`); }
  }
  await page.setViewportSize(SIZES[1]);
  await nav.locator('[data-to="s4"]').click();
  await settled();
  await expect.poll(on).toBe("s4");
  expect(await nav.locator('[data-to="s4"]').getAttribute("aria-current")).toBe("step");
  /* hover names it */
  await nav.locator('[data-to="ss"]').hover();
  await expect.poll(() => nav.locator('[data-to="ss"] span').evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  await expect(nav.locator('[data-to="ss"] span')).toHaveText("The sample");
  await page.mouse.move(400, 400);
  /* keyboard: focus names it, Enter goes there */
  await nav.locator('[data-to="s2"]').focus();
  await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
  await expect.poll(() => nav.locator('[data-to="s2"] span').evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  await page.keyboard.press("Enter");
  await jumpCheck("s2", "Enter 1280");
  await expect.poll(on).toBe("s2");
  /* gone at 1100 */
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(nav).toBeHidden();
  console.log("[MOV-NAV] marks, names; click and Enter land each circle clear of the bar at 1512 and 1280; hidden at 1100");
});

/* frame sequences for the report (only with MOV_SHOTS): one panel (Its versions) and the query panel, each scrolled in
   from just below the fold, shot against the page's own clock since the panel's is-in */
test("MOV-FRAMES the motion, frame by frame (report only)", async ({ page }) => {
  test.skip(!SHOTS, "MOV_SHOTS not set");
  test.setTimeout(120_000);
  for (const id of ["s2", "s5"]) {
    await openState(page, "seed-ms-1", SIZES[0], true);
    const sel = `.mov-jr.is-anim > .mov-pn[data-mov="${id}"]`;
    await page.evaluate((x) => {
      const pn = [...document.querySelectorAll<HTMLElement>(x)].find((e) => e.getBoundingClientRect().width > 0)!;
      const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
      st.scrollTop += pn.getBoundingClientRect().top - innerHeight - 40;
    }, sel);
    await page.waitForTimeout(300);
    await page.evaluate((x) => {
      const pn = [...document.querySelectorAll<HTMLElement>(x)].find((e) => e.getBoundingClientRect().width > 0)!;
      (window as unknown as { __tin: number }).__tin = 0;
      new MutationObserver(() => { const w = window as unknown as { __tin: number }; if (!w.__tin && pn.classList.contains("is-in")) w.__tin = performance.now(); }).observe(pn, { attributes: true });
      pn.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    }, sel);
    const want = [0, 300, 600, 900, 1300, 1800, 2600];
    const t0 = Date.now();
    while (want.length && Date.now() - t0 < 4000) {
      const ms = await page.evaluate(() => { const w = window as unknown as { __tin: number }; return w.__tin ? Math.round(performance.now() - w.__tin) : -1; });
      if (ms < want[0]) { await page.waitForTimeout(20); continue; }
      const box = (await page.locator(sel).first().boundingBox())!;
      await page.screenshot({ path: `${SHOTS}/frames/${id}-${String(ms).padStart(4, "0")}.png`, clip: { x: box.x, y: Math.max(0, box.y - 40), width: box.width, height: Math.min(box.height + 40, SIZES[0].height - Math.max(0, box.y - 40)) }, animations: "allow" });
      while (want.length && want[0] <= ms) want.shift();
    }
  }
});

/* v3.1 · MOV-PERF (a report, not a gate): frame times at 4× CPU throttling, during one panel's assembly (step 4, brought
   in from just below the fold) and during a steady scroll from top to bottom. Frame times are the gaps between
   successive requestAnimationFrame callbacks in the page — each callback is one frame the browser produced. Also lists
   anything on the visible page that forces repaints while it moves: a filter, a backdrop filter, will-change. */
test("MOV-PERF frame times at 4x CPU throttling, and the repaint inventory (report only)", async ({ page }) => {
  test.setTimeout(240_000);
  await openState(page, "seed-ms-1", SIZES[0], true);
  await expect(page.locator(".mov-jr.is-anim").first()).toBeAttached();
  const inv = await page.evaluate(() => {
    const out: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>("body *")) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight * 8) continue;
      const cs = getComputedStyle(e);
      const bf = (cs as unknown as Record<string, string>).backdropFilter || (cs as unknown as Record<string, string>).webkitBackdropFilter || "none";
      const name = `${e.tagName.toLowerCase()}.${(e.className as unknown as string).toString().split(" ").slice(0, 2).join(".")}`;
      if (cs.filter !== "none") out.push(`filter ${cs.filter} on ${name}`);
      if (bf !== "none") out.push(`backdrop-filter ${bf} on ${name}`);
      if (cs.willChange !== "auto") out.push(`will-change ${cs.willChange} on ${name}`);
    }
    return out;
  });
  console.log(`[MOV-PERF] repaint inventory (${inv.length}):`, inv.length ? `\n  ${inv.join("\n  ")}` : "nothing");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const frames = (label: string, d: number[]) => {
    const over = d.filter((x) => x > 32).length;
    const sorted = [...d].sort((a, b) => a - b);
    console.log(`[MOV-PERF] ${label}: ${d.length} frames, ${over} over 32ms (${d.length ? ((100 * over) / d.length).toFixed(1) : "0"}%), median ${sorted[Math.floor(sorted.length / 2)]?.toFixed(1)}ms, worst ${sorted[sorted.length - 1]?.toFixed(1)}ms`);
  };
  /* one panel's assembly: park step 4 40px below the fold, then bring it in and record 1.6s */
  const one = await page.evaluate(async () => {
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const pn = [...document.querySelectorAll<HTMLElement>('.mov-jr > .mov-pn[data-mov="s4"]')].find((e) => e.getBoundingClientRect().width > 0)!;
    st.scrollTop += pn.getBoundingClientRect().top - innerHeight - 40 - (pn.getBoundingClientRect().height - pn.offsetHeight);
    await new Promise((r) => setTimeout(r, 400));
    const d: number[] = [];
    let last = 0;
    const end = performance.now() + 1600;
    st.scrollTop += 400;
    await new Promise<void>((done) => { const f = (t: number) => { if (last) d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    return d;
  });
  frames("one panel's assembly (step 4, 1.6s)", one);
  /* a steady scroll from the top to the bottom, 14px a frame, everything assembling on the way */
  await openState(page, "seed-ms-1", SIZES[0], true);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const all = await page.evaluate(async () => {
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    st.scrollTop = 0;
    await new Promise((r) => setTimeout(r, 400));
    const d: number[] = [];
    let last = 0;
    await new Promise<void>((done) => {
      const f = (t: number) => {
        if (last) d.push(t - last);
        last = t;
        const before = st.scrollTop;
        st.scrollTop += 14;
        if (st.scrollTop === before) done(); else requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    return d;
  });
  frames("steady scroll, top to bottom (14px a frame)", all);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
});

test("MOV-N the shell: the rail panel, the tabs, ⌘K", async ({ page }) => {
  await openState(page, "seed-ms-1", SIZES[0]);
  /* the tabs: the section's six pages in nav order, Overview current */
  const tabs = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-shell="tabs"] [data-tab]')]
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((e) => [e.dataset.tab, e.getAttribute("aria-current") === "page"]));
  console.log("[MOV-N] tabs", JSON.stringify(tabs));
  expect(tabs.map((t) => t[0])).toEqual(["m-overview", "m-ms", "m-ver", "m-letters", "m-comps", "q-pkg"]);
  expect(tabs.filter((t) => t[1]).map((t) => t[0])).toEqual(["m-overview"]);
  await expect(page.locator('[data-shell="tabs"] .ws-ftn')).toHaveText("Overview");

  /* the rail panel: Overview, then "Your book", then "What you send"; tallies are plain figures */
  const row = page.locator('.wsr [data-go="materials"]').first();
  if (await row.count()) {
    await row.hover();
    const menu = page.locator('.rmenu[data-section="materials"]');
    await expect(menu).toBeVisible({ timeout: 5000 });
    const read = await menu.evaluate((m) => [...m.children].map((c) => c.classList.contains("rm-g")
      ? `# ${c.textContent!.trim()}`
      : `${c.querySelector(".rm-lbl")?.textContent?.trim()}${c.querySelector(".rm-n") ? ` ${c.querySelector(".rm-n")!.textContent}` : ""}`));
    console.log("[MOV-N] rail panel", JSON.stringify(read));
    expect(read.map((x) => x.replace(/ \d+$/, ""))).toEqual(["Overview", "# Your book", "Manuscripts", "Versions", "# What you send", "Query letters", "Comparable titles", "Submission packages"]);
    expect(read.filter((x) => / \d+$/.test(x))).toHaveLength(5);
    /* the letters tally is the letters box's own count */
    const boxN = await page.locator('.mov [data-mov="letters-card"] .mov-xc-c').first().textContent();
    expect(read.find((x) => x.startsWith("Query letters"))).toBe(`Query letters ${boxN?.trim()}`);
    expect(await menu.locator(".rm-ct").count(), "no attention badge in the panel").toBe(0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/rail-panel-1512.png` });
    await page.mouse.move(900, 600);
  } else console.log("[MOV-N] rail panel: the sidebar is pinned in this profile — not read");

  /* ⌘K finds "Materials overview" */
  await page.keyboard.press(process.platform === "darwin" ? "Meta+k" : "Control+k");
  const input = page.locator('.sp-pal [role="combobox"]');
  await expect(input).toBeVisible();
  await input.fill("materials overview");
  await page.waitForTimeout(400);
  const first = await page.locator('.sp-pal [role="option"]').first().textContent();
  console.log("[MOV-N] ⌘K first:", first);
  expect(first).toContain("Materials overview");
});
