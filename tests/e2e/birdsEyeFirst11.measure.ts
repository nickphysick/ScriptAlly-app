/**
 * Queries: Birds-eye first v1.1 — SEEN, NOT ASSUMED. The brief's checks on the rendered desktop Query Centre at 1288 × 900
 * and 1680 × 1000, on the emulator's harness account (fixture B: seed-ms-1, first query months ago, open queries in every
 * What's next top).
 *
 *   2  for Group = What's next, Status and No grouping, each with Sort = Next date and then Agent: the headings, their
 *      counts and the row order under each, read from Birds-eye, equal the List's; a Group chosen in Birds-eye is the
 *      List's choice too. (Written first, and red on the line v1.1 branched from: Birds-eye had no Sort or Group.)
 *
 * Emulator only (the snapshot is imported fresh and exports nothing):
 *   npm run e2e:emu -- tests/e2e/birdsEyeFirst11.measure.ts --project=measure --workers=1
 * The ledger and shots go to BEF11_OUT (default: the OS temp dir — the repo is public).
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { openRoute } from "./measure";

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
const brief = (ss: Sec[]) => ss.map((s) => `${s.lv}:${s.label}(${s.n})[${s.ids.length}]`).join(" ");

test("Queries: Birds-eye first v1.1 — the checks, seen", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  page.setDefaultTimeout(30_000);
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });

  for (const size of SIZES) {
    const sz = String(size.width);
    await openRoute(page, "/queries", size);
    await page.locator(`${PAGE} [data-qcnav='bar']`).filter({ visible: true }).first().waitFor({ timeout: 60_000 });
    await pause(page, 2500);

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
  }

  writeFileSync(`${OUT}/ledger.json`, JSON.stringify(rows, null, 2));
  const bad = rows.filter((r) => !r.ok);
  console.log(`bef11: ${rows.length - bad.length} of ${rows.length} checks pass`);
  expect(bad.map((r) => r.where), "every check passes").toEqual([]);
});
