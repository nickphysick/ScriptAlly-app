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
 *   MOV-T  with motion on, each panel is final (played, no animation running, nothing at opacity 0) within 3s of
 *          being scrolled into view; a planted 3.5s delay is caught.
 * The navigator (Phase 4): MOV-NAV marks the step in view, names it on hover and on focus, scrolls to it on click and
 *   on Enter, and is gone at 1100px.
 *   (v1's "the Sample's line never touches a package box" is gone with that line: v2 has one trunk.)
 *
 * Each claim is proved able to fail in the same run (MOV-SELF).
 *
 * Then the shell (MOV-N): the rail panel's rows, groups and tallies; the tabs; ⌘K finds "Materials overview".
 *
 * Screenshots: set MOV_SHOTS to a folder.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { openRoute, liftMotionSuppression } from "./measure";

const SIZES = [{ width: 1512, height: 982 }, { width: 1280, height: 800 }];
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
      /* the banner is shown (Hide this is per user): measure the page as a first visit sees it */
      for (const k of Object.keys(localStorage)) if (k.startsWith("sa.materialsOverview.whyHidden.")) localStorage.removeItem(k);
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
  const BLOCKS = ".mov-xc, .mov-ms, .mov-cut, .mov-lq, .mov-pn-tx, .mov-pn-art, .mov-brk2-t, .mov-pn-no, .mov-smp-e, .mov-qend-n, .mov-btnc, .mov-cuts > .mov-lnk";
  for (const pn of panels) {
    const bs = [...pn.querySelectorAll(BLOCKS)].filter(vis);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      if (bs[i].contains(bs[j]) || bs[j].contains(bs[i])) continue;
      const a = R(bs[i]), b = R(bs[j]);
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 1 && oy > 1) problems.push(`M3 overlap in ${(pn as HTMLElement).dataset.mov}: ${(bs[i].className as string).toString().split(" ")[0]} × ${(bs[j].className as string).toString().split(" ")[0]} (${fx(ox)}×${fx(oy)})`);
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
    const content = [...root.querySelectorAll(".mov-pn, .mov-why, .mov-jr-h, .wsnh")].filter(vis).map(R);
    for (const c of content) {
      const ox = Math.min(c.right, nav.right) - Math.max(c.left, nav.left), oy = Math.min(c.bottom, nav.bottom) - Math.max(c.top, nav.top);
      if (ox > 0 && oy > 0) { problems.push(`M5 the navigator covers content by ${fx(ox)}px`); break; }
    }
  }
  return { problems, ends, trunks: trunks.length, targets: clickables.length };
}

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
  await seen('.mov [data-mov="hide"] { display: inline-block; width: 12px !important; height: 12px !important; padding: 0 !important; overflow: hidden }', "M4");
  await seen(".mov .mov-jnav { right: 40px !important }", "M5");
  expect((await page.evaluate(probe)).problems, "clean after the breaks are lifted").toEqual([]);
});

/* ── motion ── the still check: nothing hidden or displaced. The outline's label is centred with a static
   translateX(-50%) — layout, not motion — and is the one transform allowed. */
function still(): string[] {
  const jr = [...document.querySelectorAll<HTMLElement>(".mov-jr")].find((e) => e.getBoundingClientRect().width > 0);
  if (!jr) return ["no journey"];
  const bad: string[] = [];
  for (const e of jr.querySelectorAll<HTMLElement>(".mov-pn, .mov-pn *, .mov-trunk")) {
    const r = e.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(e);
    const name = ((e.className as unknown as { baseVal?: string }).baseVal ?? e.className).toString().split(" ")[0] || e.tagName;
    if (cs.opacity === "0") bad.push(`opacity 0: ${name}`);
    /* an animation's fill can hold `transform: none` as the identity matrix — the same place, so not a displacement */
    const moved = (t: string) => t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)";
    if (moved(cs.transform) && !e.matches(".mov-brk2-t")) bad.push(`transform: ${name} ${cs.transform}`);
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

/* scroll each panel in (centred, instantly) and time it until it has played, nothing is running and nothing is at 0 */
async function timePanels(page: Page): Promise<{ id: string; ms: number | null; zero: string[] }[]> {
  return page.evaluate(async () => {
    const jr = [...document.querySelectorAll<HTMLElement>(".mov-jr")].find((e) => e.getBoundingClientRect().width > 0)!;
    const out: { id: string; ms: number | null; zero: string[] }[] = [];
    for (const pn of jr.querySelectorAll<HTMLElement>(":scope > .mov-pn")) {
      pn.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
      const t0 = performance.now(); let ms: number | null = null;
      while (performance.now() - t0 < 4500) {
        await new Promise((r) => setTimeout(r, 50));
        if (pn.classList.contains("is-in") && !pn.getAnimations({ subtree: true }).some((a) => a.playState === "running")) { ms = Math.round(performance.now() - t0); break; }
      }
      const zero = [...pn.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).opacity === "0").map((e) => e.className.toString().split(" ")[0]);
      out.push({ id: pn.dataset.mov ?? "?", ms, zero });
    }
    return out;
  });
}

test("MOV-T motion on: each panel is final within 3s of arriving; a 3.5s delay is caught", async ({ page }) => {
  test.setTimeout(180_000);
  for (const [state, msId] of STATES) {
    await openState(page, msId, SIZES[0], true);
    await expect(page.locator(".mov-jr.is-anim").first()).toBeAttached();
    const t = await timePanels(page);
    console.log(`[MOV-T] ${state}:`, t.map((x) => `${x.id} ${x.ms}ms${x.zero.length ? ` (at 0: ${x.zero.join(",")})` : ""}`).join(" · "));
    for (const x of t) { expect(x.ms, `${state} ${x.id} final`).not.toBeNull(); expect(x.ms!, `${state} ${x.id}`).toBeLessThanOrEqual(3000); expect(x.zero, `${state} ${x.id}`).toEqual([]); }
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
  /* the planted break */
  await openState(page, "seed-ms-1", SIZES[0], true);
  await page.addStyleTag({ content: ".mov .mov-jr.is-anim > .mov-pn.is-in .mov-pn-h { transition-delay: 3.5s !important }" });
  const t = await timePanels(page);
  console.log("[MOV-T] planted 3.5s:", t.map((x) => `${x.id} ${x.ms}`).join(" · "));
  expect(t.some((x) => x.ms === null || x.ms > 3000), "the planted delay is seen").toBe(true);
});

test("MOV-NAV the navigator: marks, names, scrolls; gone at 1100px", async ({ page }) => {
  await openState(page, "seed-ms-1", SIZES[1]);
  const nav = page.locator(".mov-jnav").first();
  await expect(nav).toBeVisible();
  expect(await nav.locator("button").evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.to))).toEqual(["s1", "s2", "ss", "s3", "s4", "s5"]);
  const landed = (id: string) => page.evaluate((x) => {
    const pn = [...document.querySelectorAll<HTMLElement>(`.mov-jr > .mov-pn[data-mov="${x}"]`)].find((e) => e.getBoundingClientRect().width > 0)!;
    return Math.round(pn.getBoundingClientRect().top - document.querySelector("#app-stage-scroll")!.getBoundingClientRect().top);
  }, id);
  const on = () => nav.locator("button.on").getAttribute("data-to");
  /* click */
  await nav.locator('[data-to="s4"]').click();
  await page.waitForTimeout(400);
  expect(await landed("s4"), "s4 lands 60px below the stage top").toBe(60);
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
  await page.waitForTimeout(400);
  expect(await landed("s2")).toBe(60);
  await expect.poll(on).toBe("s2");
  /* gone at 1100 */
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(nav).toBeHidden();
  console.log("[MOV-NAV] marks, names, click and Enter land at 60px; hidden at 1100");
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
