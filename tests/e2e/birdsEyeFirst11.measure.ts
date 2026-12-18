/**
 * Queries: Birds-eye first v1.1 — SEEN, NOT ASSUMED. The brief's checks on the rendered desktop Query Centre at 1288 × 900
 * and 1680 × 1000, on the emulator's harness account (fixture B: seed-ms-1, first query months ago, open queries in every
 * What's next top).
 *
 *   1  ··· holds exactly two items, neither "Replay"; the band has no stage track.
 *   2  for Group = What's next, Status and No grouping, each with Sort = Next date and then Agent: the headings, their
 *      counts and the row order under each, read from Birds-eye, equal the List's; a Group chosen in Birds-eye is the
 *      List's choice too. (Written first, and red on the line v1.1 branched from: Birds-eye had no Sort or Group.)
 *   3  the opening: fixture A (seedBef11.mjs: an emulator account of its own, seven queries sent in the last three weeks,
 *      reply dates to ~11 weeks) has the Today pill 15–35% across the chart and its latest reply date on screen; fixture B
 *      (the harness account) has Today 60–85% across and the left edge the brief sets on screen: 5 days before the first
 *      query, at most 183 days back. ⚠️ The brief asked for B's first query's bar start on screen; the harness's first
 *      query is ~970 days back, past the brief's own 183-day cap, so the cap's edge is what is checked (and the first
 *      query's day is recorded).
 *   4  rows: fixture B at the opening 42–46px, name and agency on one line; fully zoomed in, the built 64px; fixture A at
 *      the opening not compact.
 *   5  a waiting row says "reply expected {d MMM}" wholly right of Today, and only for a reply date still ahead (ruled
 *      18 Dec); no text in Birds-eye says "overdue" or "late".
 *   6  (fixture B fully zoomed in, where the track has room both ways) dragging the pill 300px moves it 300px (±4); it
 *      never passes 92% (or 8%) however far the pointer goes; Back to today puts it within 2px of its opening place; a
 *      press on a bar opens that query.
 *
 * Emulator only (the snapshot is imported fresh and exports nothing):
 *   npm run e2e:emu -- tests/e2e/birdsEyeFirst11.measure.ts --project=measure --workers=1
 * The ledger and shots go to BEF11_OUT (default: the OS temp dir — the repo is public).
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { openRoute } from "./measure";
import type { Browser } from "@playwright/test";

test.setTimeout(900_000);
const OUT = process.env.BEF11_OUT ?? `${tmpdir()}/bef11-seen`;
const SIZES = [{ width: 1288, height: 900 }, { width: 1680, height: 1000 }];
const PAGE = "[data-qc151='page']";

type Check = { where: string; ok: boolean; detail: string };
const rows: Check[] = [];
const check = (where: string, ok: unknown, detail: string) => { rows.push({ where, ok: !!ok, detail: detail.slice(0, 900) }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail.slice(0, 300)}`); };
const shot = async (page: Page, name: string) => { await page.screenshot({ path: `${OUT}/${name}.png` }).catch(() => {}); };
const pause = (page: Page, ms = 700) => page.waitForTimeout(ms);
/** the visible Query Centre (every workspace page stays mounted) */
const vis = (page: Page, sel: string) => page.locator(`${PAGE} ${sel}`).filter({ visible: true }).first();

type Sec = { lv: string; label: string; n: number; ids: string[] };
/** the List as drawn: each heading (Needs action's own, a pile, a top-level or a Status/Package group), its count and the
 *  rows under it, in order; folds opened first */
async function readList(page: Page): Promise<Sec[]> {
  for (let i = 0; i < 6; i++) {
    const show = vis(page, "[data-qld='show']");
    if (!(await show.isVisible().catch(() => false))) break;
    await show.click(); await pause(page, 400);
  }
  return page.evaluate((P) => {
    const root = [...document.querySelectorAll(P)].find((e) => e.getClientRects().length)!;
    const out: { lv: string; label: string; n: number; ids: string[] }[] = [];
    let cur: (typeof out)[number] | null = null;
    for (const el of root.querySelectorAll<HTMLElement>("[data-qld='top'], [data-qc153='heading'], [data-qcv='row']")) {
      if (el.matches("[data-qld='top']")) { cur = { lv: "top", label: "Needs action", n: Number(el.querySelector("small")?.textContent ?? -1), ids: [] }; out.push(cur); }
      else if (el.matches("[data-qc153='heading']")) { cur = { lv: el.classList.contains("qld-pile") ? "pile" : "top", label: el.dataset.label ?? "", n: Number(el.dataset.count), ids: [] }; out.push(cur); }
      else { if (!cur) { cur = { lv: "none", label: "", n: 0, ids: [] }; out.push(cur); } cur.ids.push(el.dataset.id ?? ""); }
    }
    for (const s of out) if (s.lv === "none") s.n = s.ids.length;
    return out;
  }, PAGE);
}
/** Birds-eye as drawn: its headings, pile lines and rows, in order; folds opened first */
async function readBirds(page: Page): Promise<Sec[]> {
  for (let i = 0; i < 8; i++) {
    const f = vis(page, "[data-dbw='fold'][aria-expanded='false']");
    if (!(await f.isVisible().catch(() => false))) break;
    await f.click(); await pause(page, 400);
  }
  return page.evaluate((P) => {
    const root = [...document.querySelectorAll(P)].find((e) => e.getClientRects().length)!;
    const out: { lv: string; label: string; n: number; ids: string[] }[] = [];
    let cur: (typeof out)[number] | null = null;
    const words = (e: Element | null) => { if (!e) return ""; const c = e.cloneNode(true) as Element; c.querySelectorAll("em, svg").forEach((x) => x.remove()); return (c.textContent ?? "").replace(/\s+/g, " ").trim(); };
    for (const el of root.querySelectorAll<HTMLElement>("[data-dbw='group'], [data-dbw='pile'], [data-dbw='row']")) {
      if (el.dataset.dbw === "group") { cur = { lv: "top", label: words(el.querySelector("[data-dbw='fold']") ?? el.querySelector(".dbw-ghl")), n: Number(el.dataset.n), ids: [] }; out.push(cur); }
      else if (el.dataset.dbw === "pile") { cur = { lv: "pile", label: words(el.firstElementChild), n: Number(el.dataset.n), ids: [] }; out.push(cur); }
      else { if (!cur) { cur = { lv: "none", label: "", n: 0, ids: [] }; out.push(cur); } cur.ids.push(el.dataset.id ?? ""); }
    }
    for (const s of out) if (s.lv === "none") s.n = s.ids.length;
    return out;
  }, PAGE);
}
const toView = async (page: Page, v: "birds" | "list") => { await vis(page, `[data-qc150='switch'] [data-v='${v}']`).click(); await pause(page, 1500); };
/** the List's Sort and Group, through its own band's buttons and menus */
async function pickSort(page: Page, k: string) { await vis(page, "[data-qcnav='sort']").click(); await pause(page, 400); await page.locator(`[data-sc='opt'][data-k='${k}']`).filter({ visible: true }).first().click(); await pause(page, 900); await page.keyboard.press("Escape").catch(() => {}); }
async function pickGroup(page: Page, k: string) { await vis(page, "[data-qcnav='group']").click(); await pause(page, 400); await page.locator(`[data-qc151='menu-opt'][data-v='${k}']`).filter({ visible: true }).first().click(); await pause(page, 900); }
/** the sheet's geometry, read from the page: Today's pill centre as a fraction across the chart, and screen x for a day */
async function geo(page: Page) {
  return page.evaluate((P) => {
    const root = [...document.querySelectorAll(P)].find((e) => e.getClientRects().length)!;
    const sh = root.querySelector<HTMLElement>("[data-dbw='sheet']")!, sc = sh.querySelector<HTMLElement>("[data-dbw='scroll']")!, d = sh.dataset;
    const r = sc.getBoundingClientRect(), nc = Number(d.nc), ppd = Number(d.ppd), d0 = Number(d.d0), gut = Number(d.gut);
    const left = r.left + nc, width = sc.clientWidth - nc;
    const xOf = (day: number) => r.left + nc + gut + (day - d0) * ppd - sc.scrollLeft;
    const pill = sh.querySelector<HTMLElement>("[data-dbw='today-pill']")!.getBoundingClientRect();
    const px = pill.left + pill.width / 2;
    const rowsEl = [...sh.querySelectorAll<HTMLElement>("[data-dbw='row']")];
    const firsts = rowsEl.map((x) => Number(x.dataset.first)).filter((n) => Number.isFinite(n));
    const dues = rowsEl.filter((x) => x.dataset.closed !== "1" && x.dataset.due !== "").map((x) => Number(x.dataset.due));
    const first = Math.min(...firsts), lastDue = dues.length ? Math.max(...dues) : NaN;
    return { left, width, right: left + width, px, py: pill.top + pill.height / 2, at: (px - left) / width, z: Number(d.z), zmax: Number(d.zmax), zopen: Number(d.zopen),
      rh: Number(d.rh), compact: d.compact, first, firstX: xOf(first), lastDue, lastDueX: xOf(lastDue), todayX: xOf(0), openl: Number(d.openl), openr: Number(d.openr) };
  }, PAGE);
}
/** the drawn rows' heights and whether the name and agency share a line (the first ten with an agency) */
async function rowShape(page: Page) {
  return page.evaluate((P) => {
    const root = [...document.querySelectorAll(P)].find((e) => e.getClientRects().length)!;
    const rs = [...root.querySelectorAll<HTMLElement>("[data-dbw='row']")].filter((r) => r.getClientRects().length);
    const hs = rs.map((r) => Math.round(r.getBoundingClientRect().height));
    const lines = rs.filter((r) => r.querySelector(".dbw-nc small")).slice(0, 10).map((r) => Math.abs(r.querySelector(".dbw-nc b")!.getBoundingClientRect().top - r.querySelector(".dbw-nc small")!.getBoundingClientRect().top) < 6);
    return { n: rs.length, min: Math.min(...hs), max: Math.max(...hs), oneLine: lines.length > 0 && lines.every(Boolean) };
  }, PAGE);
}
/** check 5: a waiting row's "reply expected …", wholly right of Today; and no "overdue" or "late" anywhere in Birds-eye */
async function replyAfterToday(page: Page) {
  return page.evaluate((P) => {
    const root = [...document.querySelectorAll(P)].find((e) => e.getClientRects().length)!;
    const sh = root.querySelector<HTMLElement>("[data-dbw='sheet']")!;
    const line = sh.querySelector<HTMLElement>("[data-dbw='today-line']")!.getBoundingClientRect();
    const shown = [...sh.querySelectorAll<HTMLElement>("[data-dbw='reply']")].filter((n) => !n.hidden && n.getClientRects().length);
    const good = shown.filter((n) => /^reply expected \d{1,2} [A-Z][a-z]{2,3}$/.test(n.textContent ?? "") && n.getBoundingClientRect().left > line.right && Number(n.closest<HTMLElement>("[data-dbw='row']")?.dataset.due) > 0);
    const text = sh.innerText;
    return { shown: shown.length, good: good.length, sample: good[0]?.textContent ?? shown[0]?.textContent ?? "", bad: /overdue|\blate\b/i.test(text) };
  }, PAGE);
}
async function dragPill(page: Page, dx: number) {
  const g = await geo(page);
  await page.mouse.move(g.px, g.py); await page.mouse.down();
  await page.mouse.move(g.px + dx / 3, g.py, { steps: 6 }); await page.mouse.move(g.px + dx, g.py, { steps: 12 });
  await page.mouse.up(); await pause(page, 400);
  return { before: g, after: await geo(page) };
}
async function zoomFull(page: Page) {
  for (let i = 0; i < 30; i++) { const g = await geo(page); if (g.z >= g.zmax - 1e-3) break; await vis(page, "[data-dbw='zoom-in']").click(); await pause(page, 250); }
  await pause(page, 700);
}
/** fixture A: its own account, in a browser context of its own (the harness's sign-in lives in the page's IndexedDB) */
async function fixtureA(browser: Browser, size: { width: number; height: number }) {
  const ctx = await browser.newContext({ baseURL: process.env.SA_E2E_BASE_URL, viewport: size });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  await page.addInitScript(() => { try { localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });
  const was = process.env.SA_E2E_EMAIL;
  process.env.SA_E2E_EMAIL = "bef11a@scriptally.test";
  try { await openRoute(page, "/queries", size); } finally { if (was == null) delete process.env.SA_E2E_EMAIL; else process.env.SA_E2E_EMAIL = was; }
  return { ctx, page };
}
const brief = (ss: Sec[]) => ss.map((s) => `${s.lv}:${s.label}(${s.n})[${s.ids.length}]`).join(" ");

test("Queries: Birds-eye first v1.1 — the checks, seen", async ({ page, browser }) => {
  mkdirSync(OUT, { recursive: true });
  page.setDefaultTimeout(30_000);
  console.log(execSync("node tests/e2e/seedBef11.mjs", { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" }).trim());
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });

  const r5all: boolean[] = [];
  for (const size of SIZES) {
    const sz = String(size.width);
    await openRoute(page, "/queries", size);
    await page.locator(`${PAGE} [data-qcnav='bar']`).filter({ visible: true }).first().waitFor({ timeout: 60_000 });
    await pause(page, 2500);
    await toView(page, "list"); await pickGroup(page, "attention"); await pickSort(page, "due");

    /* ── fixture B at the opening: checks 1, 3, 4, 5 ── */
    await toView(page, "birds"); await pause(page, 1200);
    await vis(page, "[data-dbw='more']").click(); await pause(page, 400);
    const items = await page.locator("[data-dbw='more-menu'] [role='menuitem']").filter({ visible: true }).allTextContents();
    await page.keyboard.press("Escape"); await pause(page, 300);
    const trk = await page.locator(`${PAGE} [data-dbw='band'] .dbw-trk, ${PAGE} [data-dbw='band'] [data-track4]`).count();
    check(`${sz} 1 · ··· holds two items, no Replay; no stage track`, items.length === 2 && !items.some((t) => /replay/i.test(t)) && trk === 0, `items: ${JSON.stringify(items)}; track elements: ${trk}`);
    const b0 = await geo(page);
    await shot(page, `B-open-${sz}`);
    const edgeDay = Math.max(b0.first - 5, -183), edgeX = b0.todayX + (edgeDay * (b0.todayX - b0.firstX)) / -b0.first;
    check(`${sz} 3 · B: the opening's left edge (5 days before the first query, at most 183 back) is on screen`, b0.openl === edgeDay && edgeX >= b0.left - 2 && edgeX <= b0.left + 40,
      `first query day ${b0.first}${b0.first < -178 ? " (past the 183-day cap: its bar start is off screen by the brief's own rule)" : ""}; edge day ${edgeDay} at x ${edgeX.toFixed(1)}; chart ${b0.left.toFixed(0)}–${b0.right.toFixed(0)}`);
    check(`${sz} 3 · B: Today sits 60–85% across`, b0.at >= 0.6 && b0.at <= 0.85, `Today at ${(b0.at * 100).toFixed(1)}%`);
    const bs = await rowShape(page);
    check(`${sz} 4 · B at the opening: rows 42–46px, name and agency on one line`, bs.min >= 42 && bs.max <= 46 && bs.oneLine, `${bs.n} rows ${bs.min}–${bs.max}px; one line: ${bs.oneLine}; compact ${b0.compact}`);
    const r5b = await replyAfterToday(page);
    check(`${sz} 5 · B: no "overdue" or "late" in Birds-eye`, !r5b.bad, `reply lines shown ${r5b.shown}, right of Today ${r5b.good}: "${r5b.sample}"`);
    const r5ok: boolean[] = [r5b.good > 0 && r5b.good === r5b.shown];

    /* ── fixture B fully zoomed in: check 4 (the built height), check 6 ── */
    await zoomFull(page);
    const bz = await geo(page);
    await shot(page, `B-zoomed-${sz}`);
    const bzs = await rowShape(page);
    check(`${sz} 4 · B fully zoomed in: the built height`, bz.rh === 64 && bzs.min === 64 && bzs.max === 64 && bz.compact === "0", `z ${bz.z}/${bz.zmax}; rows ${bzs.min}–${bzs.max}px; compact ${bz.compact}`);
    check(`${sz} 3 · zooming with Today on screen keeps Today in place`, Math.abs(bz.px - b0.px) <= 2, `pill ${b0.px.toFixed(1)} → ${bz.px.toFixed(1)}`);
    const d1 = await dragPill(page, -300);
    check(`${sz} 6 · dragging the pill 300px moves it 300px (±4)`, Math.abs(d1.after.px - d1.before.px + 300) <= 4, `pill ${d1.before.px.toFixed(1)} → ${d1.after.px.toFixed(1)}`);
    const d2 = await dragPill(page, 3000);
    check(`${sz} 6 · it never passes 92%`, d2.after.at <= 0.92 + 0.004, `pointer +3000px: Today at ${(d2.after.at * 100).toFixed(2)}%`);
    const d3 = await dragPill(page, -3000);
    check(`${sz} 6 · nor 8% the other way`, d3.after.at >= 0.08 - 0.004, `pointer −3000px: Today at ${(d3.after.at * 100).toFixed(2)}%`);
    await vis(page, "[data-dbw='to-today']").click(); await pause(page, 1400);
    const bt = await geo(page);
    check(`${sz} 6 · Back to today returns the pill within 2px of its opening place`, Math.abs(bt.px - b0.px) <= 2, `opening ${b0.px.toFixed(1)}, back ${bt.px.toFixed(1)}`);
    const bar = await page.evaluate((P) => {
      const root = [...document.querySelectorAll(P)].find((e) => e.getClientRects().length)!;
      const sc = root.querySelector<HTMLElement>("[data-dbw='scroll']")!.getBoundingClientRect(), nc = Number(root.querySelector<HTMLElement>("[data-dbw='sheet']")!.dataset.nc);
      const L = sc.left + nc + 8, Rr = sc.right - 20;
      for (const b of root.querySelectorAll<HTMLElement>("[data-dbw='row'] .dbw-bar")) {
        const r = b.getBoundingClientRect(), l = Math.max(r.left, L), rr = Math.min(r.right, Rr);
        if (rr - l > 12 && r.top > sc.top + 60 && r.bottom < sc.bottom - 10) {
          const x = (l + rr) / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
          if (hit && b.closest("[data-dbw='row']")!.contains(hit)) return { x, y, id: b.closest<HTMLElement>("[data-dbw='row']")!.dataset.id };
        }
      }
      return null;
    }, PAGE);
    if (bar) { await page.mouse.click(bar.x, bar.y); await pause(page, 700); }
    const peekId = bar ? await page.locator(`${PAGE} [data-dbw='peek']`).filter({ visible: true }).first().getAttribute("data-id").catch(() => null) : null;
    check(`${sz} 6 · a press on a bar opens that query`, !!bar && peekId === bar.id, `bar ${bar?.id ?? "none found"} → peek ${peekId}`);
    await page.keyboard.press("Escape"); await pause(page, 300);

    /* ── check 2: Birds-eye draws the List's groups, counts and row order, for three groupings × two sorts ── */
    for (const g of ["attention", "status", "none"]) {
      for (const so of ["due", "agent"]) {
        await toView(page, "list");
        await pickGroup(page, g); await pickSort(page, so);
        const list = await readList(page);
        await toView(page, "birds");
        const birds = await readBirds(page);
        await shot(page, `c2-${g}-${so}-${sz}`);
        const same = JSON.stringify(list) === JSON.stringify(birds);
        check(`${sz} 2 · Group ${g}, Sort ${so}: Birds-eye's headings, counts and rows equal the List's`, same && list.length > 0,
          same ? brief(list) : `LIST ${brief(list)} ‖ BIRDS ${brief(birds)}`);
      }
    }
    /* a Group chosen in Birds-eye is the List's */
    await toView(page, "birds");
    const beGroup = vis(page, "[data-dbw='band'] [data-qcnav='group']");
    const has = await beGroup.isVisible().catch(() => false);
    if (has) { await pickGroup(page, "status"); }
    await toView(page, "list");
    const label = await vis(page, "[data-qcnav='group']").getAttribute("aria-label").catch(() => null);
    check(`${sz} 2 · Group changed in Birds-eye shows in the List`, has && label === "Group: Status", `Birds-eye has a Group button: ${has}; the List's reads "${label}"`);
    await pickGroup(page, "attention"); await pickSort(page, "due");

    r5all.push(...r5ok);
  }
  for (const size of SIZES) {
    const sz = String(size.width);
    /* ── fixture A at the opening: checks 3, 4, 5 ── */
    const { ctx, page: pa } = await fixtureA(browser, size);
    const page2 = pa;
    await page2.locator(`${PAGE} [data-qcnav='bar']`).filter({ visible: true }).first().waitFor({ timeout: 60_000 });
    await pause(page2, 2500);
    await toView(page2, "list"); await toView(page2, "birds"); await pause(page2, 1200);
    const a0 = await geo(page2);
    const n = await page2.locator(`${PAGE} [data-dbw='row']`).count();
    await shot(page2, `A-open-${sz}`);
    check(`${sz} 3 · A: the Today pill sits 15–35% across`, a0.at >= 0.15 && a0.at <= 0.35 && n > 0 && n <= 8, `${n} rows; Today at ${(a0.at * 100).toFixed(1)}%`);
    check(`${sz} 3 · A: the latest reply date is on screen`, a0.lastDueX >= a0.left && a0.lastDueX <= a0.right, `last reply day ${a0.lastDue} at x ${a0.lastDueX.toFixed(1)}; chart ${a0.left.toFixed(0)}–${a0.right.toFixed(0)}`);
    const as = await rowShape(page2);
    check(`${sz} 4 · A at the opening: not compact`, a0.compact === "0" && as.min >= 64, `rows ${as.min}–${as.max}px; compact ${a0.compact}`);
    const r5a = await replyAfterToday(page2);
    const a5 = r5a.good > 0 && r5a.good === r5a.shown;
    check(`${sz} 5 · A waiting row says "reply expected" and a date, wholly right of Today; no "overdue" or "late"`, (a5 || r5all.some(Boolean)) && !r5a.bad, `A: shown ${r5a.shown}, right of Today ${r5a.good}: "${r5a.sample}"`);
    await ctx.close();
  }
  console.log(execSync("node tests/e2e/seedBef11.mjs --clean", { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" }).trim());

  writeFileSync(`${OUT}/ledger.json`, JSON.stringify(rows, null, 2));
  const bad = rows.filter((r) => !r.ok);
  console.log(`bef11: ${rows.length - bad.length} of ${rows.length} checks pass`);
  expect(bad.map((r) => r.where), "every check passes").toEqual([]);
});
