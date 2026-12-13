/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials journey v1.1 (12 Dec) — "How everything comes together" on the Materials overview, measured. Restored from
 * materialsOverview.measure.ts (Materials overview v1–v4; deleted with Overview v5.1, 59a59be82) with everything that read
 * the retired tiles and cards left out (MOV-TILE, MOV-TILE-SELF, MOV-GRID, MOV-COUNT, the tiles' count-up), and the
 * report-only parts too (MOV-FRAMES, MOV-PERF) and the shell check (MOV-N), which are not the journey's.
 *   npm run e2e:emu -- tests/e2e/materialsJourney.measure.ts --project=measure --workers=1
 *
 * Where the journey shows today: by itself on day one (a book with no query logged), beneath the list; and behind the
 * navy header's "How everything comes together" once a book is up and running. The states are two day-one books
 * (db60-pre, cv25-ms-empty) and the How view of two running ones (seed-ms-1, and busy-ms, which `movEmu.mjs busy` writes
 * and `remove` takes away in the same run).
 *
 *   MOV-M    every fan and gathering line ends within 1px of the centre of the box it joins; the trunk is continuous
 *            between panels, on the centre line, under each number; nothing in the journey clipped, overlapping or past
 *            the right edge; every click target at least 24×24; the navigator covers nothing; step 1 on one row; step
 *            5's values inside their rows. (Clipping and targets now read the journey only: the list above is not it.)
 *   MOV-SELF each of those claims, broken on purpose, is seen.
 *   MOV-RM / MOV-NOIO  reduced motion, and no IntersectionObserver: nothing hidden or moved; a hidden card is seen.
 *   MOV-T    motion on: each panel starts as its top edge enters (≤60px in) and is final within 0.9s; focus reveals the
 *            panels above it; stripped motion is still final; a planted 2s delay is caught.
 *   MOV-HOLD the loading skeleton: queries, packages and versions held past the 6s net show the skeleton, never Day
 *            one (on seed-ms-1: the danger is a writer with queries being shown Day one; a day-one book IS Day one); a
 *            planted Day-one word is seen.
 *   MOV-FILTER no drawing has a filter; a planted one is seen.
 *   MOV-NAV  the step navigator: out of the way while the list is in view, then marks, names, scrolls each step's
 *            circle into view on click and Enter, gone at 1100; a jump that lands low and a name that never shows are
 *            each seen.
 * The page is never changed to make a check pass: a red here is reported.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { openRoute, liftMotionSuppression, ensureSignedIn } from "./measure";

const SIZES = [{ width: 1512, height: 982 }, { width: 1280, height: 800 }, { width: 1440, height: 900 }];
const DAY_ONE = "db60-pre";
const SHOTS = process.env.MOV_SHOTS ?? "";
const STATES: [string, string][] = [["day-one", DAY_ONE], ["day-one-ms", "cv25-ms-empty"], ["how", "seed-ms-1"], ["how-busy", "busy-ms"]];
const emu = (cmd: string): string => execFileSync("node", ["tests/e2e/movEmu.mjs", cmd], { encoding: "utf8", timeout: 120_000 }).trim();

test.describe.configure({ mode: "default" });
test.beforeAll(() => { console.log("[MOV] fixture:", emu("busy")); });
test.afterAll(() => { console.log("[MOV] restore:", emu("remove")); });

/** a day-one book shows the journey under the list; a running one opens it from the navy header's "How" button */
async function openState(page: Page, msId: string, size: { width: number; height: number }, motion = false) {
  await page.emulateMedia({ reducedMotion: motion ? "no-preference" : "reduce" });
  await page.addInitScript((id) => {
    try { localStorage.setItem("scriptally_active_manuscript_id", id); sessionStorage.setItem("sa.guide.autoOpened", "1"); } catch { /* storage refused */ }
  }, msId);
  await openRoute(page, "/materials", size);
  if (motion) await liftMotionSuppression(page);
  const root = page.locator('.mov[data-mov="page"]:visible').first();
  const t0 = Date.now();
  await expect(root).toHaveAttribute("data-mov-state", /day-one|running/, { timeout: 120_000 });
  console.log(`[MOV] ${msId} ${size.width}: ${await root.getAttribute("data-mov-state")}, settled in ${Date.now() - t0}ms`);
  if ((await root.getAttribute("data-mov-state")) === "running") { await root.locator('[data-mov="how"]').click(); await page.mouse.move(2, 2); }
  await expect(page.locator('.mov [data-mov="s5"]:visible').first()).toBeVisible({ timeout: 30_000 });
}
/** scroll the stage until the day-one list ("Everything on file") has gone by, so the navigator comes in */
async function pastTheList(page: Page) {
  await page.evaluate(() => {
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const list = [...document.querySelectorAll<HTMLElement>('.mov [data-mov="list"]')].find((e) => e.getBoundingClientRect().width > 0);
    if (list) st.scrollTop += list.getBoundingClientRect().bottom - st.getBoundingClientRect().top + 8;
  });
  await page.waitForTimeout(700);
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
  /* v4: steps 1, 2, the sample and 3 sit inside the outline (.mov-pw); document order is step order */
  const panels = [...root.querySelectorAll<HTMLElement>(".mov-jr:not(.is-sk) > .mov-pn, .mov-jr:not(.is-sk) > .mov-pw > .mov-pn")].filter(vis);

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
    /* v4: the package bracket is gone (the outline round steps 1–3 replaced it) */
    const outline: DOMRect | undefined = undefined;
    const label: DOMRect | undefined = undefined;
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
  /* v4: steps 4 and 5 are joined by the merge (two into one), not a trunk: four trunks for six panels */
  const trunks = [...root.querySelectorAll<HTMLElement>(".mov-jr:not(.is-sk) > .mov-trunk, .mov-jr:not(.is-sk) > .mov-pw > .mov-trunk")].filter(vis);
  if (panels.length && trunks.length !== panels.length - 2) problems.push(`M2 ${trunks.length} trunks for ${panels.length} panels`);
  trunks.forEach((t, i) => {
    /* the trunk out of the outline starts at the outline's foot (its label sits inside it) */
    const prevEl = t.previousElementSibling;
    const tr = R(t), a = prevEl?.classList.contains("mov-pw") ? R(prevEl) : panels[i] ? R(panels[i]) : null, b = panels[i + 1] ? R(panels[i + 1]) : null;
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
  /* journey v1.1: the journey, its header and its navigator only — the list above it (Overview v5) is not the journey's */
  const SCOPE = [...root.querySelectorAll<HTMLElement>(".mov-jr, .mov-jr-h, .mov-jnav, .wsnh")].filter(vis);
  for (const e of SCOPE.flatMap((s) => [s, ...s.querySelectorAll<HTMLElement>("*")])) {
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
  const BLOCKS = ".mov-xc, .mov-ms, .mov-cut, .mov-lq, .mov-pn-tx, .mov-pn-art, .mov-pn-tags, .mov-pn-no, .mov-smp-e, .mov-qend-n, .mov-btnc, .mov-cuts > .mov-lnk, .mov-q5-m, .mov-q5-r";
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
  const clickables = SCOPE.flatMap((s) => [...s.querySelectorAll<HTMLElement>("button, a[href], [role='menuitem']")]).filter(vis);
  for (const b of clickables) {
    const r = R(b);
    if (r.width < 24 || r.height < 24) problems.push(`M4 ${b.dataset.mov ?? b.className ?? b.tagName} is ${fx(r.width)}×${fx(r.height)}`);
  }

  /* M5 — the step navigator covers nothing (it is hidden below 1100px) */
  const nav = [...root.querySelectorAll(".mov-jnav")].filter(vis).map(R)[0];
  if (nav && window.innerWidth >= 1280) {
    const content = [...root.querySelectorAll(".mov-pn, .omn, .mov-jr-h, .wsnh")].filter(vis).map(R);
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
      expect.soft(r.ends, "the probe found the lines").toBeGreaterThan(12);
      expect.soft(r.trunks, "four trunks and the merge join six panels").toBe(4);
      expect.soft(r.problems).toEqual([]);
      if (SHOTS) {
        await page.evaluate(() => { for (const s of document.querySelectorAll("*")) if (s.scrollTop) s.scrollTop = 0; });
        await page.locator(".mov").first().screenshot({ path: `${SHOTS}/${state}-${size.width}.png` });
      }
    });
  }
}

test("MOV-SELF each claim can fail: a nudged wire, a broken trunk, an overflow, an overlap, a small button", async ({ page }) => {
  await openState(page, DAY_ONE, SIZES[0]);
  await pastTheList(page);
  expect.soft((await page.evaluate(probe)).problems, "clean before the breaks").toEqual([]);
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
  await seen('.mov [data-mov="s3"] .mov-pn-art { margin-left: -260px }', "M3 overlap");
  await seen('.mov .mov-jr .mov-pn button:first-of-type { display: inline-block; width: 12px !important; height: 12px !important; min-width: 0 !important; min-height: 0 !important; padding: 0 !important; overflow: hidden }', "M4");
  /* Overview v5's margins leave more room beside the panels than v3's did, so the navigator is moved well in */
  await seen(".mov .mov-jnav { right: 45% !important }", "M5");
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
  for (const e of jr.querySelectorAll<HTMLElement>(".mov-pn, .mov-pn *, .mov-trunk")) {
    const r = e.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(e);
    const name = ((e.className as unknown as { baseVal?: string }).baseVal ?? e.className).toString().split(" ")[0] || e.tagName;
    if (cs.opacity === "0") bad.push(`opacity 0: ${name}`);
    /* an animation's fill can hold `transform: none` as the identity matrix — the same place, so not a displacement */
    const moved = (t: string) => t !== "none" && t !== "matrix(1, 0, 0, 1, 0, 0)";
    /* v3: the three mirrored drawings carry scaleX(-1) and nothing else */
    const mirror = e.matches(".is-fl .art-real") && cs.transform === "matrix(-1, 0, 0, 1, 0, 0)";
    if (moved(cs.transform) && !mirror) bad.push(`transform: ${name} ${cs.transform}`);
    if (e.matches(".mov-trunk") && moved(getComputedStyle(e, "::after").transform)) bad.push(`transform: ${name}::after`);
  }
  return bad;
}

test("MOV-RM reduced motion: nothing hidden or moved, without scrolling", async ({ page }) => {
  for (const [state, msId] of STATES) {
    await openState(page, msId, SIZES[0]);
    const bad = await page.evaluate(still);
    console.log(`[MOV-RM] ${state}:`, bad.length ? bad.slice(0, 4).join(" | ") : "clean");
    expect.soft(bad, state).toEqual([]);
  }
  const h = await page.addStyleTag({ content: '.mov [data-mov="s5"] .mov-lq { opacity: 0 }' });
  expect((await page.evaluate(still)).some((x) => x.startsWith("opacity 0")), "a hidden card is seen").toBe(true);
  await h.evaluate((n) => (n as Element).remove());
});

test("MOV-NOIO no IntersectionObserver: the final state, motion preference on", async ({ page }) => {
  await page.addInitScript(() => { delete (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver; });
  await openState(page, DAY_ONE, SIZES[0], true);
  const bad = await page.evaluate(still);
  console.log("[MOV-NOIO]", bad.length ? bad.slice(0, 4).join(" | ") : "clean");
  expect.soft(bad).toEqual([]);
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
      const pn = [...document.querySelectorAll<HTMLElement>(`.mov-jr .mov-pn[data-mov="${id}"]`)].find((x) => x.getBoundingClientRect().width > 0);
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
    for (const pn of jr.querySelectorAll<HTMLElement>(":scope > .mov-pn, :scope > .mov-pw > .mov-pn")) {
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
    /* v4: a reload drops the How view; an up-and-running page goes back into it */
    const how = page.locator('.mov[data-mov="page"][data-mov-state="running"]:visible [data-mov="how"]');
    await expect(page.locator('.mov[data-mov="page"]:visible').first()).toHaveAttribute("data-mov-state", /day-one|running/, { timeout: 30_000 });
    if (await how.count()) { await how.first().click(); await page.mouse.move(2, 2); } /* off the page: a box left under the cursor lifts on hover */
    await expect(page.locator('.mov [data-mov="s5"]').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".mov-jr.is-anim").first()).toBeAttached();
    const t = await timePanels(page);
    console.log(`[MOV-T] ${state} ${size.width}:`, t.map((x) => `${x.id} ${x.ms}ms (start ${x.atLoad ? "at load" : `${x.inset}px in`})${x.late ? ` [still moving at .85s: ${x.late}]` : ""}${x.zero.length ? ` (at 0: ${x.zero.join(",")})` : ""}`).join(" · "));
    expect.soft(t).toHaveLength(6);
    for (const x of t) {
      expect.soft(x.ms, `${state} ${size.width} ${x.id} final`).not.toBeNull();
      expect.soft(x.ms!, `${state} ${size.width} ${x.id} settles`).toBeLessThanOrEqual(900);
      if (!x.atLoad) expect.soft(x.inset!, `${state} ${size.width} ${x.id} starts ≤60px in`).toBeLessThanOrEqual(60);
      expect.soft(x.zero, `${state} ${size.width} ${x.id}`).toEqual([]);
    }
    /* played through, the page is exactly its still state: nothing left hidden or displaced */
    expect.soft(await page.evaluate(still), `${state} played through`).toEqual([]);
  }
  /* focus inside a panel that has not played shows it, and every panel above it, at once — numbers included */
  await openState(page, DAY_ONE, SIZES[0], true);
  /* judge only the panels focus revealed: one already in view at load is mid-stamp, legitimately */
  const before = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".mov-jr.is-anim > .mov-pn.is-in, .mov-jr.is-anim > .mov-pw > .mov-pn.is-in")].filter((p) => p.getBoundingClientRect().width > 0).map((p) => p.dataset.mov));
  await page.locator('.mov [data-mov="s4"] button').first().focus();
  const shown = await page.evaluate((was) => [...document.querySelectorAll<HTMLElement>(".mov-jr.is-anim > .mov-pn, .mov-jr.is-anim > .mov-pw > .mov-pn")].filter((p) => p.getBoundingClientRect().width > 0).slice(0, 5).filter((p) => !was.includes(p.dataset.mov!)).map((p) => `${p.dataset.mov} ${p.classList.contains("is-in")} ${getComputedStyle(p.querySelector(".mov-pn-no, .mov-pn-dot")!).opacity}`), before);
  expect.soft(shown.length, "focus revealed the panels above s4").toBeGreaterThanOrEqual(3);
  console.log("[MOV-T] focus in s4:", shown.join(" · "));
  for (const x of shown) expect.soft(x, "revealed by focus, number shown").toMatch(/ true 1$/);
  /* with every animation stripped (the harness's own sheet), a played panel is still final — numbers included */
  await openState(page, DAY_ONE, SIZES[0], true);
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important }" });
  await timePanels(page);
  const stripped = await page.evaluate(still);
  console.log("[MOV-T] motion stripped:", stripped.length ? stripped.slice(0, 4).join(" | ") : "clean");
  expect.soft(stripped).toEqual([]);
  /* the planted break: a 2s delay on every panel's heading */
  await openState(page, DAY_ONE, SIZES[0], true);
  await page.addStyleTag({ content: ".mov .mov-jr.is-anim .mov-pn.is-in .mov-pn-h { transition-delay: 2s !important }" });
  const t = await timePanels(page);
  console.log("[MOV-T] planted 2s:", t.map((x) => `${x.id} ${x.ms}`).join(" · "));
  expect.soft(t.filter((x) => !x.atLoad).every((x) => x.ms === null || x.ms > 900), "the planted delay is seen on every panel scrolled in").toBe(true);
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
  for (const x of samples) expect.soft(x.bad, `at ${x.at}ms (${x.state})`).toEqual([]);
  /* the break: a Day-one word in the page is seen by the same reading */
  const planted = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>("[data-mov=page]")].find((e) => e.getBoundingClientRect().width > 0)!;
    const p = document.createElement("p"); p.textContent = "No queries yet"; root.append(p);
    const seen = ["Example", "No queries yet", "None yet", "What a query remembers"].filter((x) => root.innerText.includes(x));
    p.remove();
    return seen;
  });
  console.log("[MOV-HOLD] planted Day-one words seen:", planted.join(", "));
  expect(planted.length, "a planted Day-one word is seen").toBeGreaterThan(0);
});

/* v3.1: the drawings carry no filter (the drop shadow was the costliest thing to paint), with motion on and off */
test("MOV-FILTER no drawing has a filter", async ({ page }) => {
  for (const motion of [false, true]) {
    await openState(page, DAY_ONE, SIZES[0], motion);
    const f = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".mov .mov-pn-art, .mov .mov-pn-art *")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => getComputedStyle(e).filter).filter((x) => x && x !== "none"));
    console.log(`[MOV-FILTER] motion ${motion ? "on" : "off"}:`, f.length ? f.join(" | ") : "no filter on any drawing");
    expect.soft(f).toEqual([]);
  }
  /* the break: a filter on a drawing is seen */
  await page.addStyleTag({ content: ".mov .mov-pn-art { filter: drop-shadow(0 2px 4px #000) }" });
  const g = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".mov .mov-pn-art, .mov .mov-pn-art *")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => getComputedStyle(e).filter).filter((x) => x && x !== "none"));
  expect(g.length, "a planted filter is seen").toBeGreaterThan(0);
});

test("MOV-NAV the navigator: marks, names, scrolls each step's circle clear of the bar; gone at 1100px", async ({ page }) => {
  await openState(page, DAY_ONE, SIZES[1]);
  const nav = page.locator(".mov-jnav").first();
  /* Overview v5: on day one the list sits above the journey, and the navigator stays out of the way while it is in view
     (the page's `is-top`); it comes in once the list has gone by */
  await page.waitForTimeout(600);
  const atTop = await nav.evaluate((e) => getComputedStyle(e).opacity);
  console.log(`[MOV-NAV] with the list in view: opacity ${atTop}`);
  expect.soft(atTop, "the navigator stays out of the way while the list is in view").toBe("0");
  await pastTheList(page);
  await expect.poll(() => nav.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  await expect(nav).toBeVisible();
  expect(await nav.locator("button").evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset.to))).toEqual(["s1", "s2", "ss", "s3", "s4", "s5"]);
  /* v3.1: after a jump the step's whole number circle is in view and clear of the slim bar — the circle's top sits the
     bar's top gap + height + the gap again (74px) below the stage top, unless the page cannot scroll that far */
  const circle = (id: string) => page.evaluate((x) => {
    const vis = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0);
    const st = document.querySelector<HTMLElement>("#app-stage-scroll")!;
    const n = vis(`.mov-jr .mov-pn[data-mov="${x}"] .mov-pn-no, .mov-jr .mov-pn[data-mov="${x}"] .mov-pn-dot`)!.getBoundingClientRect();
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
    expect.soft(c.top, `${tag} ${id}: circle top in view`).toBeGreaterThanOrEqual(0);
    expect.soft(c.bottom, `${tag} ${id}: circle bottom in view`).toBeLessThanOrEqual(c.stageH);
    if (c.barBottom !== null) expect.soft(c.top, `${tag} ${id}: circle clear of the bar`).toBeGreaterThanOrEqual(c.barBottom);
    /* v4: no slim bar, so a jump lands the step STEP_GAP (12px) under the stage top; the circle sits on the panel's top edge */
    if (!c.atEnd) { expect.soft(c.top, `${tag} ${id}: circle lands near the top`).toBeGreaterThanOrEqual(0); expect.soft(c.top, `${tag} ${id}: circle lands near the top`).toBeLessThanOrEqual(40); }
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
  expect.soft(await nav.locator('[data-to="s4"]').getAttribute("aria-current")).toBe("step");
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
  /* the breaks: a jump that lands too low, and a name that never shows, are each seen */
  await page.setViewportSize(SIZES[1]);
  /* the jump is a scrollBy aimed at the circle's laid-out place (offsetTop), so a scroll margin would not move it:
     the break shifts the drawn circle 200px down instead, and the jump then leaves it low */
  await page.addStyleTag({ content: ".mov .mov-jr .mov-pn-no, .mov .mov-jr .mov-pn-dot { translate: 0 200px !important }" });
  await nav.locator('[data-to="s3"]').click();
  await settled();
  const low = await circle("s3");
  console.log(`[MOV-NAV] planted 200px shift: circle ${low.top}px below the stage top${low.atEnd ? " (page at its end)" : ""}`);
  expect(low.atEnd || low.top > 40, "a jump that lands too low is seen").toBe(true);
  await page.addStyleTag({ content: ".mov .mov-jnav button span { opacity: 0 !important }" });
  await nav.locator('[data-to="ss"]').hover();
  await page.waitForTimeout(400);
  expect(await nav.locator('[data-to="ss"] span').evaluate((e) => getComputedStyle(e).opacity), "a name that never shows is seen").not.toBe("1");
});

