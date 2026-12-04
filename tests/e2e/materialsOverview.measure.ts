/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v1 — the measurements (ref design-refs/materials-overview-v1.html). At 1512×982 and 1280×800, in
 * all three states (Day one: "DB60 Pre-query", nothing on file; Everyday: "The Smoke Test"; Busy: "The Busy Fixture",
 * seven versions and seven packages, written by `movEmu.mjs busy` and removed in the same run):
 *
 *   MOV-M1 every line ends within 1px of its box's centre, on its edge (a leg into the dashed package outline ends on
 *          the outline, centred on the box inside it; the Sample's leg carries on to the Sample's own top edge);
 *   MOV-M2 the Sample's line never touches a package box;
 *   MOV-M3 nothing is clipped, and nothing runs past the page's right edge;
 *   MOV-M4 every click target is at least 24×24.
 *
 * Each claim is proved able to fail in the same run (MOV-SELF): a wire nudged 3px, a package widened across the
 * Sample's line, a box made to overflow, a button shrunk — each is seen.
 *
 * Then the shell (MOV-N): the rail panel's rows, groups and tallies; the tabs; ⌘K finds "Materials overview".
 *
 * Screenshots: set MOV_SHOTS to a folder.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { openRoute } from "./measure";

const SIZES = [{ width: 1512, height: 982 }, { width: 1280, height: 800 }];
const STATES: [string, string][] = [["day-one", "db60-pre"], ["everyday", "seed-ms-1"], ["busy", "busy-ms"]];
const SHOTS = process.env.MOV_SHOTS ?? "";
const emu = (cmd: string): string => execFileSync("node", ["tests/e2e/movEmu.mjs", cmd], { encoding: "utf8", timeout: 120_000 }).trim();

test.describe.configure({ mode: "serial" });
test.beforeAll(() => { console.log("[MOV] fixture:", emu("busy")); });
test.afterAll(() => { console.log("[MOV] restore:", emu("remove")); });

async function openState(page: Page, msId: string, size: { width: number; height: number }) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((id) => {
    try {
      localStorage.setItem("scriptally_active_manuscript_id", id);
      /* the banner is shown (Hide this is per user): measure the page as a first visit sees it */
      for (const k of Object.keys(localStorage)) if (k.startsWith("sa.materialsOverview.whyHidden.")) localStorage.removeItem(k);
    } catch { /* storage refused */ }
  }, msId);
  await openRoute(page, "/materials", size);
  await expect(page.locator('.mov [data-mov="s5"]').first()).toBeVisible({ timeout: 30_000 });
}

/* ── the probe: runs in the page, returns problems (empty = pass) plus its readings ── */
type Reading = { problems: string[]; ends: number; pass: number; targets: number };
function probe(): Reading {
  const problems: string[] = [];
  const roots = [...document.querySelectorAll<HTMLElement>(".mov")].filter((e) => e.getBoundingClientRect().width > 0);
  if (roots.length !== 1) return { problems: [`visible .mov roots: ${roots.length}`], ends: 0, pass: 0, targets: 0 };
  const root = roots[0];
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const R = (e: Element) => e.getBoundingClientRect();
  const fx = (n: number) => n.toFixed(2);

  /* M1 — the line ends */
  type T = { kind: string; r: DOMRect; box?: DOMRect };
  const brk = [...root.querySelectorAll(".mov-brk")].filter(vis).map(R)[0];
  const smpCell = [...root.querySelectorAll(".mov-t3 > .mov-cell")].find((c) => c.querySelector(":scope > .is-smp") && vis(c));
  const targets: T[] = [
    ...[...root.querySelectorAll<HTMLElement>(".mov-nd")].filter(vis).map((e) => ({ kind: e.dataset.mov || "box", r: R(e) })),
    ...[...root.querySelectorAll(".mov-st > i")].filter(vis).map((e) => ({ kind: "step-circle", r: R(e) })),
    ...[...root.querySelectorAll(".mov-st")].filter(vis).map((e) => ({ kind: "step-block", r: R(e) })),
    ...[...root.querySelectorAll(".mov-pass")].filter(vis).map((e) => ({ kind: "pass", r: R(e) })),
    ...[...root.querySelectorAll(".mov-brk-t")].filter(vis).map((e) => ({ kind: "package-label", r: R(e) })),
  ];
  /* the Sample's bridge (its cell's ::before) is part of the Sample's line: read it from the browser */
  let bridge: DOMRect | null = null;
  if (smpCell) {
    const b = getComputedStyle(smpCell, "::before");
    const h = parseFloat(b.height) || 0;
    const c = R(smpCell);
    if (b.content !== "none" && h > 0) bridge = new DOMRect(c.left + c.width / 2 - 1, c.top + parseFloat(b.top), 2, h);
    const box = R(smpCell.querySelector(".is-smp")!);
    if (!bridge) problems.push("M1 the Sample's bridge is missing");
    else {
      if (Math.abs(bridge.bottom - box.top) > 1) problems.push(`M1 sample bridge ends ${fx(box.top - bridge.bottom)}px from the Sample's top`);
      if (Math.abs(bridge.left + 1 - (box.left + box.width / 2)) > 1) problems.push(`M1 sample bridge is ${fx(bridge.left + 1 - (box.left + box.width / 2))}px off the Sample's centre`);
      targets.push({ kind: "sample-bridge", r: bridge, box });
    }
  }
  let ends = 0;
  for (const svg of root.querySelectorAll<SVGSVGElement>("svg.mov-wire")) {
    if (!vis(svg)) continue;
    const r = R(svg);
    const [, , vw, vh] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
    const d = svg.querySelector("path")!.getAttribute("d")!;
    const segs = [...d.matchAll(/M([\d.]+) ([\d.]+)V([\d.]+)/g)].map((m) => ({ x: +m[1], y0: +m[2], y1: +m[3] }));
    for (const s of segs) {
      const px = r.left + (s.x / vw) * r.width;
      for (const y of [s.y0, s.y1]) {
        if (y !== 0 && y !== vh) continue;
        ends++;
        const py = r.top + (y / vh) * r.height;
        const down = y === vh;
        const name = `${svg.dataset.movWire} ${down ? "bottom" : "top"} @${fx(px)}`;
        /* the target: the nearest beyond this end that spans the leg's x */
        const c = targets.filter((t) => px >= t.r.left - 2 && px <= t.r.right + 2 && (down ? t.r.top >= py - 2 : t.r.bottom <= py + 2) && (down || t.kind !== "step-circle"));
        c.sort((a, b) => (down ? a.r.top - b.r.top : b.r.bottom - a.r.bottom));
        let t = c[0];
        if (!t) { problems.push(`M1 ${name}: meets nothing`); continue; }
        /* a leg into the dashed outline ends on the outline, centred on the box inside it */
        let edge = down ? t.r.top : t.r.bottom;
        if (down && brk && px > brk.left && px < brk.right && brk.top < t.r.top && brk.top >= py - 2) edge = brk.top;
        const cx = (t.box ?? t.r).left + (t.box ?? t.r).width / 2;
        const dx = px - cx, dy = down ? edge - py : py - edge;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) problems.push(`M1 ${name} → ${t.kind}: dx ${fx(dx)} dy ${fx(dy)}`);
      }
    }
  }

  /* M2 — the Sample's line (the bridge, the run below its box, the pass through step 4, its leg into step 5) touches no
     package box */
  const pkgs = [...root.querySelectorAll('[data-mov="s4"] .mov-nd')].filter(vis).map(R);
  const runs: DOMRect[] = [];
  if (bridge) runs.push(bridge);
  const t3 = [...root.querySelectorAll(".mov-t3")].find(vis);
  if (t3) {
    const a = getComputedStyle(t3, "::after");
    if (a.content !== "none" && a.display !== "none") {
      const tr = R(t3), h = parseFloat(a.height);
      runs.push(new DOMRect(tr.left + tr.width * 0.875 - 1, tr.bottom - h, 2, h));
    }
  }
  for (const p of root.querySelectorAll(".mov-pass")) if (vis(p)) { const pr = R(p); runs.push(new DOMRect(pr.left + pr.width / 2 - 1, pr.top, 2, pr.height)); }
  const w5 = [...root.querySelectorAll<SVGSVGElement>('svg[data-mov-wire="5-in"]')].find(vis);
  if (w5) {
    const r = R(w5);
    const [, , vw, vh] = w5.getAttribute("viewBox")!.split(/\s+/).map(Number);
    const d = w5.querySelector("path")!.getAttribute("d")!;
    const sx = 21;
    const leg = [...d.matchAll(/M([\d.]+) ([\d.]+)V([\d.]+)/g)].find((m) => +m[1] === sx);
    if (leg) runs.push(new DOMRect(r.left + (sx / vw) * r.width - 1, r.top + (+leg[2] / vh) * r.height, 2, ((+leg[3] - +leg[2]) / vh) * r.height));
    const bar = d.match(/M([\d.]+) ([\d.]+)H([\d.]+)/);
    if (bar) { const x0 = r.left + (+bar[1] / vw) * r.width, x1 = r.left + (+bar[3] / vw) * r.width, y = r.top + (+bar[2] / vh) * r.height; runs.push(new DOMRect(x0, y - 1, x1 - x0, 2)); }
  }
  if (pkgs.length && !runs.length) problems.push("M2 the Sample's line was not found");
  for (const run of runs) for (const p of pkgs) {
    const gapX = Math.max(p.left - run.right, run.left - p.right), gapY = Math.max(p.top - run.bottom, run.top - p.bottom);
    if (gapX < 1 && gapY < 1) problems.push(`M2 the Sample's line (${fx(run.left)},${fx(run.top)} ${fx(run.width)}×${fx(run.height)}) touches a package box (${fx(p.left)}–${fx(p.right)})`);
  }

  /* M3 — nothing clipped; nothing past the right edge. Deliberate, and named: the shared header's "for" line ellipsis
     (it must carry the full title in `title`), and the paper cover's four-line clamp (the full title sits beside it). */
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
    if (e.matches(".mov-tp b")) continue;
    problems.push(`M3 clipped: ${(e.className || e.tagName).toString().slice(0, 60)} ${e.scrollWidth}×${e.scrollHeight} in ${e.clientWidth}×${e.clientHeight}`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1) problems.push(`M3 the document scrolls sideways (${document.documentElement.scrollWidth} > ${window.innerWidth})`);

  /* M4 — every click target is at least 24×24 */
  const clickables = [...root.querySelectorAll<HTMLElement>("button, a[href], [role='menuitem']")].filter(vis);
  for (const b of clickables) {
    const r = R(b);
    if (r.width < 24 || r.height < 24) problems.push(`M4 ${b.dataset.mov ?? b.className ?? b.tagName} is ${fx(r.width)}×${fx(r.height)}`);
  }
  return { problems, ends, pass: runs.length, targets: clickables.length };
}

for (const size of SIZES) {
  for (const [state, msId] of STATES) {
    test(`MOV-M ${state} at ${size.width}×${size.height}: lines, the Sample's line, clipping, targets`, async ({ page }) => {
      await openState(page, msId, size);
      const r = await page.evaluate(probe);
      console.log(`[MOV-M] ${state} ${size.width}: ${r.ends} line ends, ${r.pass} Sample runs, ${r.targets} targets`, r.problems.length ? `\n  ${r.problems.join("\n  ")}` : "· clean");
      expect(r.ends, "the probe found the lines").toBeGreaterThan(20);
      expect(r.problems).toEqual([]);
      if (SHOTS) {
        await page.evaluate(() => { for (const s of document.querySelectorAll("*")) if (s.scrollTop) s.scrollTop = 0; });
        await page.locator(".mov").first().screenshot({ path: `${SHOTS}/${state}-${size.width}.png` });
      }
    });
  }
}

test("MOV-SELF each claim can fail: a nudged wire, a package across the Sample's line, an overflow, a small button", async ({ page }) => {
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
  await seen('.mov [data-mov="s4"] .mov-pk3 { width: 140% }', "M2");
  await seen('.mov [data-mov="synopsis"] .mov-nd-n { overflow: hidden; white-space: nowrap; max-width: 20px }', "M3");
  await seen('.mov [data-mov="hide"] { display: inline-block; width: 12px !important; height: 12px !important; padding: 0 !important; overflow: hidden }', "M4");
  expect((await page.evaluate(probe)).problems, "clean after the breaks are lifted").toEqual([]);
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
    const boxN = await page.locator('.mov [data-mov="letters-card"] .mov-cnt').first().textContent();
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
