/**
 * Tasks overview v1.1 (design-refs/tasks-overview-v1-1) — measured on the rendered page with the shell, at 1288 and 1680:
 *
 *   C1 `/todo/overview`: the navy header holds one image, at the Materials overview header's drawing's left and top
 *      offsets (from the header panel) and rendered size (±2px); no element reads "Morning,", "Afternoon," or "Evening,"
 *   C2 no "Quick fill" in either header; with housekeeping, exactly one on the Overview (the Housekeeping heading) and one
 *      in the open list (the Housekeeping band)
 *   C3 the folded list, all five piles populated: five discs, each label whole on one line, the last "Housekeeping"
 *   C4 no longest-waiting pill's name is shorter than three characters; the timeline's heading is not inside the white card
 *   C5 (the empty account, last: it wipes the harness account in the local emulator) no Quick fill anywhere
 *
 * EMULATOR ONLY: npm run e2e:emu -- tests/e2e/tasksOverview11.measure.ts --project=measure --workers=1
 * Readings go to TOV11_OUT (default the system temp folder; the repo is public).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

const DIR = process.env.TOV11_OUT ?? join(tmpdir(), "tasks-overview-v1-1");
const TAG = process.env.TOV11_TAG ?? "checks";
mkdirSync(DIR, { recursive: true });
const put = (name: string, v: unknown) => writeFileSync(`${DIR}/${TAG}-${name}.json`, JSON.stringify(v, null, 2));
const SIZES = [{ width: 1288, height: 900 }, { width: 1680, height: 1000 }];

/** the header's drawing (an <img>, or the slot's box where a slot has no picture), from the header panel's top-left */
const headerArt = (page: Page, sel: string) => page.evaluate((sel) => {
  const hd = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0);
  if (!hd) return null;
  const p = hd.getBoundingClientRect();
  const imgs = [...hd.querySelectorAll<HTMLImageElement>("img")].filter((i) => i.getBoundingClientRect().width > 0);
  const slot = hd.querySelector<HTMLElement>(".qc1531-art, [class*='-art']");
  const box = (e: Element | null) => { const r = e?.getBoundingClientRect(); return r ? { left: Math.round((r.left - p.left) * 10) / 10, top: Math.round((r.top - p.top) * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 } : null; };
  return { panel: { w: Math.round(p.width), h: Math.round(p.height) }, imgs: imgs.map((i) => ({ src: i.getAttribute("src"), ...box(i)! })),
    slot: slot ? { cls: String(slot.className).slice(0, 60), ...box(slot)!, figure: box(slot.querySelector("figure, .art")), artBox: box(slot.querySelector(".art-box")) } : null };
}, sel);

const quickFills = (page: Page) => page.evaluate(() => {
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const qf = [...document.querySelectorAll<HTMLButtonElement>("button")].filter((b) => vis(b) && /^\s*Quick fill\s*$/.test(b.textContent ?? ""));
  return qf.map((b) => ({ inHeader: !!b.closest('[data-tws="header"], [data-tws56="header"], [data-mph="header"]'),
    where: b.closest("[data-tov-pile]")?.getAttribute("data-tov-pile") ?? b.closest("[data-tws-group]")?.getAttribute("data-tws-group") ?? "elsewhere", disabled: b.disabled }));
});

for (const vp of SIZES) {
  test(`overview · ${vp.width}`, async ({ page }) => {
    page.setDefaultTimeout(15_000);
    /* the Materials overview's header first: the placement the Overview's drawing copies */
    await openRoute(page, "/materials", vp);
    await page.locator('[data-wsnh-page="materials"]').first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(1200);
    const mat = await headerArt(page, '[data-wsnh-page="materials"]');
    await page.screenshot({ path: `${DIR}/${TAG}-materials-${vp.width}.png`, clip: { x: 0, y: 0, width: vp.width, height: 420 } });
    await openRoute(page, "/todo/overview", vp);
    await page.locator('[data-tov="page"] [data-tws56="header"]').first().waitFor({ state: "visible", timeout: 30_000 });
    await page.locator('[data-tov="piles"]').first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(1500);
    const ov = await headerArt(page, '[data-tov="page"] [data-tws56="header"]');
    const page1 = await page.evaluate(() => {
      const root = document.querySelector<HTMLElement>('[data-tov="page"]')!;
      const greet = [...root.querySelectorAll<HTMLElement>("*")].filter((e) => e.children.length === 0 && /\b(Morning|Afternoon|Evening),/.test(e.textContent ?? "")).map((e) => e.textContent);
      const mentor = [...root.querySelectorAll<HTMLImageElement>("img")].filter((i) => /mentor/.test(i.src)).length;
      const fu = root.querySelector<HTMLElement>('[data-tov="start"]')?.getBoundingClientRect();
      const grid = root.querySelector<HTMLElement>('[data-tov="piles"]')?.getBoundingClientRect();
      const tl = root.querySelector<HTMLElement>('[data-tov="timeline"]');
      const head = tl?.querySelector<HTMLElement>('[data-tsv="line-head"]');
      const track = tl?.querySelector<HTMLElement>('[data-tsv="track"]');
      const h = head?.getBoundingClientRect(), t = track?.getBoundingClientRect();
      const bgOf = (e: HTMLElement | null | undefined) => { const out: string[] = []; for (let x = e; x && x !== tl?.parentElement; x = x.parentElement) out.push(`${String(x.className).split(" ")[0]}:${getComputedStyle(x).backgroundColor}`); return out; };
      const pills = [...(tl?.querySelectorAll<HTMLElement>("[data-tsv-pill]") ?? [])].map((p) => ({ key: p.getAttribute("data-tsv-pill"), name: p.querySelector("b")?.textContent ?? "", text: p.textContent?.trim() }));
      return { greet, mentor, firstUp: fu ? { w: Math.round(fu.width) } : null, grid: grid ? { w: Math.round(grid.width) } : null,
        head: h && t ? { headBottom: Math.round(h.bottom), cardTop: Math.round(t.top), inside: h.top >= t.top - 1 && h.bottom <= t.bottom + 1, bgs: bgOf(head) } : null, pills };
    });
    const qf = await quickFills(page);
    put(`overview-${vp.width}`, { mat, ov, page1, qf });
    await page.screenshot({ path: `${DIR}/${TAG}-overview-${vp.width}.png`, fullPage: true });
    expect.soft(ov?.imgs.length, "one image in the Overview's header").toBe(1);
    const target = mat?.imgs[0] ?? mat?.slot?.artBox ?? mat?.slot?.figure ?? null;
    expect.soft(target, "the Materials overview header's drawing").not.toBeNull();
    for (const k of ["left", "top", "w", "h"] as const) expect.soft(Math.abs(ov!.imgs[0][k] - target![k]), `drawing ${k}: ${ov!.imgs[0][k]} vs ${target![k]}`).toBeLessThanOrEqual(2);
    expect.soft(page1.greet).toEqual([]);
    expect.soft(page1.mentor).toBe(0);
    expect.soft(qf.filter((q) => q.inHeader)).toEqual([]);
    expect.soft(qf.map((q) => q.where)).toEqual(["house"]);
    for (const p of page1.pills) expect.soft(p.name.length, `pill ${p.key}: "${p.name}"`).toBeGreaterThanOrEqual(3);
    expect.soft(page1.head?.inside).toBe(false);
  });

  test(`list · ${vp.width}`, async ({ page }) => {
    page.setDefaultTimeout(15_000);
    await openRoute(page, "/todo?pile=wait", vp);
    const PG = '[data-tws="page"]:visible:not([data-tov="page"])';
    await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(1200);
    /* the open list (the wide fold only: below the breakpoint the list is a rail while a task is open) */
    const qfOpen = await quickFills(page);
    put(`list-open-${vp.width}`, qfOpen);
    expect.soft(qfOpen.filter((q) => q.inHeader), "no Quick fill in the plain header").toEqual([]);
    if (vp.width >= 1459) {
      expect.soft(qfOpen.map((q) => q.where)).toEqual(["house"]);
      /* pressing it opens the batch and leaves the group as it was */
      const shutBefore = await page.locator(`${PG} [data-tjl="house"]`).getAttribute("data-shut");
      await page.locator(`${PG} [data-tws-group="house"] button`, { hasText: "Quick fill" }).click();
      await page.waitForTimeout(800);
      const after = await page.evaluate(() => ({ desk: document.querySelector('[data-tws="page"]:not([data-tov="page"]) [data-tws="desk-title"]')?.textContent ?? null }));
      const shutAfter = await page.locator(`${PG} [data-tjl="house"]`).getAttribute("data-shut");
      put(`list-qf-${vp.width}`, { shutBefore, shutAfter, ...after });
      expect.soft(shutAfter).toBe(shutBefore);
      await page.locator(`${PG} [data-tws="collapse"]`).click();
      await page.waitForTimeout(900);
    }
    const rail = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
      const tray = root.querySelector<HTMLElement>('[data-tws="tray"]')!;
      const tr = tray.getBoundingClientRect();
      const btns = [...tray.querySelectorAll<HTMLElement>("[data-twr-group], [data-tws55-strip]")];
      return { trayW: Math.round(tr.width), mode: tray.getAttribute("data-twr-mode") ?? (tray.hasAttribute("data-slim") ? "strip" : "?"),
        discs: btns.map((b) => { const w = b.querySelector<HTMLElement>('[data-twr="word"]'); const r = w?.getBoundingClientRect(), br = b.getBoundingClientRect();
          return { id: b.getAttribute("data-twr-group") ?? b.getAttribute("data-tws55-strip"), aria: b.getAttribute("aria-label"), label: w?.textContent ?? null, on: b.hasAttribute("data-on"),
            whole: w ? w.scrollWidth <= w.clientWidth + 1 && r!.left >= tr.left && r!.right <= tr.right && r!.height < 22 : false,
            labelW: r ? Math.round(r.width * 10) / 10 : null, labelH: r ? Math.round(r.height) : null, btn: { l: Math.round(br.left - tr.left), w: Math.round(br.width) } }; }) };
    });
    put(`rail-${vp.width}`, rail);
    await page.screenshot({ path: `${DIR}/${TAG}-rail-${vp.width}.png` });
    expect.soft(rail.discs.map((d) => d.label)).toEqual(["Waiting", "Nudges", "Quiet", "Your tasks", "Housekeeping"]);
    for (const d of rail.discs) expect.soft(d.whole, `${d.label} whole on one line`).toBe(true);
    /* the open task's pile is the marked one: Waiting's first task, or (wide, after Quick fill) Housekeeping's batch */
    expect.soft(rail.discs.filter((d) => d.on).map((d) => d.id)).toEqual([vp.width >= 1459 ? "house" : "wait"]);
  });
}

/* C5 — the empty account last: it deletes the harness account's documents in the local emulator, which the run imports
   and discards (127.0.0.1:8085 only) */
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2"; // the harness account (tests/emulator-seed/harness.json)
test("no housekeeping · 1680", async ({ page }) => {
  page.setDefaultTimeout(15_000);
  const H = { Authorization: "Bearer owner" };
  const ids = await (await fetch(`${EMU}/users/${UID}:listCollectionIds`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: "{}" })).json() as { collectionIds?: string[] };
  for (const c of ids.collectionIds ?? []) {
    if (c === "manuscripts") continue;
    for (let i = 0; i < 50; i++) {
      const j = await (await fetch(`${EMU}/users/${UID}/${c}?pageSize=300`, { headers: H })).json() as { documents?: { name: string }[] };
      if (!j.documents?.length) break;
      for (const d of j.documents) await fetch(`http://127.0.0.1:8085/v1/${d.name}`, { method: "DELETE", headers: H });
    }
  }
  const vp = { width: 1680, height: 1000 };
  await openRoute(page, "/todo/overview", vp);
  await page.waitForTimeout(3000);
  const a = await quickFills(page);
  await openRoute(page, "/todo", vp);
  await page.waitForTimeout(3000);
  const b = await quickFills(page);
  put("none", { overview: a, list: b });
  expect.soft([...a, ...b]).toEqual([]);
});
