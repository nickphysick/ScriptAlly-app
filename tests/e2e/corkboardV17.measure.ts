/**
 * Corkboard v17 (design-refs/corkboard-v17) — the plain header, the breakdown in its line. Measured on the rendered page
 * with the shell, once each at 1280, 1512 and 1920 wide:
 *
 *   C1 the Corkboard has no navy header panel
 *   C2 against `/todo` at the same window: the title's left and top, size and family; the line's top and size; each
 *      button's height, radius and size; the hairline's top; the first content element's top; the content's left and
 *      right edges — all equal (±1px)
 *   C3 with notes linked to agents: pressing "linked to agents" leaves only those notes and turns its number rust;
 *      pressing it again restores them all
 *   C4 (the emptied account, last: it wipes the harness account in the local emulator) the line reads "Nothing pinned
 *      yet", "Pick a colour to start" and five swatches show, and no "Add a task"
 *   C5 no element directly after a section heading is an italic note
 *   (C6, no CSS rule aimed at the plain header on the Corkboard alone, is a source lock: corkboardV17.test.ts)
 *
 * EMULATOR ONLY: npm run e2e:emu -- tests/e2e/corkboardV17.measure.ts --project=measure --workers=1
 * Readings go to CB17_OUT (default the system temp folder; the repo is public).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

const DIR = process.env.CB17_OUT ?? join(tmpdir(), "corkboard-v17");
const TAG = process.env.CB17_TAG ?? "checks";
mkdirSync(DIR, { recursive: true });
const put = (name: string, v: unknown) => writeFileSync(`${DIR}/${TAG}-${name}.json`, JSON.stringify(v, null, 2));
/* the three widths, and one short window (under 800 tall the header is one row, on both pages) */
const SIZES = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }, { width: 1920, height: 1080 }, { width: 1280, height: 760 }];
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2"; // the harness account (tests/emulator-seed/harness.json)
const H = { Authorization: "Bearer owner" };

const TODO_HD = '[data-tws="page"] > [data-mph="header"]';
const CB_HD = '[data-cb="page"] [data-mph="header"], [data-cb="page"] [data-wsnh-page="corkboard"]';

/** the header's readings, in the window's coordinates */
const readHeader = (page: Page, sel: string) => page.evaluate((sel) => {
  const vis = (e: Element | null): e is HTMLElement => !!e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0;
  const hd = [...document.querySelectorAll<HTMLElement>(sel)].find(vis);
  if (!hd) return null;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const cs = (e: Element) => getComputedStyle(e);
  const h1 = hd.querySelector("h1");
  const line = hd.querySelector<HTMLElement>('[data-mph="line"], .wsnh-for, p');
  const btns = [...hd.querySelectorAll<HTMLButtonElement>("button")].filter(vis).filter((b) => !b.closest('[data-mph="line"]') && !b.closest("[data-cb17=pick]"));
  const hr = hd.getBoundingClientRect();
  /* the first content element: the header's next visible sibling (a live region has no box) */
  let next = hd.nextElementSibling;
  while (next && (!vis(next) || next.getAttribute("role") === "status" || next.getBoundingClientRect().width < 4)) next = next.nextElementSibling;
  const box = next?.getBoundingClientRect();
  /* the first thing painted in it: the Corkboard's sticky tool row pads 12px above its controls (and pulls up 12px),
     so its first control is the content's top; the To-do list's workspace is its own top */
  const first = next?.querySelector<HTMLElement>('[data-cb15="tools"] > *');
  const nr = box && first && vis(first) ? { top: first.getBoundingClientRect().top, left: box.left, right: box.right } : box;
  /* the content's own edges: its first visible child with a box, if the sibling is a wrapper */
  return {
    header: { top: r1(hr.top), bottom: r1(hr.bottom), left: r1(hr.left), right: r1(hr.right), borderBottom: `${cs(hd).borderBottomWidth} ${cs(hd).borderBottomStyle} ${cs(hd).borderBottomColor}`,
      bg: cs(hd).backgroundColor, cls: String(hd.className).slice(0, 80) },
    title: h1 ? { text: h1.textContent, left: r1(h1.getBoundingClientRect().left), top: r1(h1.getBoundingClientRect().top), size: cs(h1).fontSize, family: cs(h1).fontFamily.split(",")[0],
      weight: cs(h1).fontWeight, spacing: cs(h1).letterSpacing, colour: cs(h1).color } : null,
    line: line ? { text: line.textContent?.replace(/\s+/g, " ").trim(), top: r1(line.getBoundingClientRect().top), size: cs(line).fontSize, family: cs(line).fontFamily.split(",")[0], colour: cs(line).color,
      gapFromTitle: h1 ? r1(line.getBoundingClientRect().top - h1.getBoundingClientRect().bottom) : null, oneLine: line.getBoundingClientRect().height < parseFloat(cs(line).lineHeight) * 1.5 } : null,
    buttons: btns.map((b) => ({ label: b.textContent?.trim(), top: r1(b.getBoundingClientRect().top), h: r1(b.getBoundingClientRect().height), radius: cs(b).borderTopLeftRadius,
      size: cs(b).fontSize, family: cs(b).fontFamily.split(",")[0], weight: cs(b).fontWeight, padding: cs(b).paddingLeft, bg: cs(b).backgroundColor, ring: cs(b).boxShadow.slice(0, 40) })),
    content: next && nr ? { cls: String(next.className).slice(0, 60), top: r1(nr.top), left: r1(nr.left), right: r1(nr.right), gap: r1(nr.top - hr.bottom) } : null,
  };
}, sel);

const navyPanels = (page: Page) => page.evaluate(() => {
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const pg = [...document.querySelectorAll<HTMLElement>('[data-cb="page"]')].find(vis);
  if (!pg) return -1;
  return [...pg.querySelectorAll<HTMLElement>("[data-wsnh-page], .qc151, .cb2-panel, .wsnh, header, div")].filter(vis).filter((e) => {
    const bg = getComputedStyle(e).backgroundColor; const m = bg.match(/\d+/g)?.map(Number) ?? [];
    return m.length >= 3 && (m[3] === undefined || m[3] > 0) && m[0] < 70 && m[1] < 80 && m[2] > m[0] + 15 && e.getBoundingClientRect().width > 600 && e.getBoundingClientRect().height > 100;
  }).length;
});

/** every section heading on the board, and what comes straight after it */
const headingNotes = (page: Page) => page.evaluate(() => {
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const pg = [...document.querySelectorAll<HTMLElement>('[data-cb="page"]')].find(vis);
  return [...(pg?.querySelectorAll("h2") ?? [])].filter(vis).map((h) => {
    const n = h.nextElementSibling as HTMLElement | null;
    return { h: h.textContent, next: n ? n.tagName : null, nextText: n?.textContent?.slice(0, 50) ?? null, italic: n ? getComputedStyle(n).fontStyle === "italic" : false };
  });
});

async function openTodo(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo", vp);
  await page.locator(TODO_HD).first().waitFor({ state: "attached", timeout: 30_000 });
  await page.locator('[data-tws="workspace"]:not([aria-busy])').first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1200);
  /* below 1459 wide the list opens its first task and folds the header away (todoJourneys.css); lift the fold, with no
     transition, so the header is read where it is drawn with nothing open */
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-tws="page"][data-tj-fold]').forEach((e) => { e.setAttribute("data-tj-still", ""); e.removeAttribute("data-tj-fold"); }));
  await page.waitForTimeout(300);
}
async function openCork(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo/corkboard", vp);
  await page.locator(CB_HD).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.locator('[data-cb="page"]:not([data-loading])').first().waitFor({ state: "attached", timeout: 30_000 });
  await page.waitForTimeout(1500);
}

const CMP: [string, (r: NonNullable<Awaited<ReturnType<typeof readHeader>>>) => number | string | null | undefined][] = [
  ["title left", (r) => r.title?.left], ["title top", (r) => r.title?.top], ["title size", (r) => r.title?.size], ["title family", (r) => r.title?.family],
  ["title weight", (r) => r.title?.weight], ["title spacing", (r) => r.title?.spacing], ["title colour", (r) => r.title?.colour],
  ["line top", (r) => r.line?.top], ["line size", (r) => r.line?.size], ["line family", (r) => r.line?.family], ["line colour", (r) => r.line?.colour],
  ["button h", (r) => r.buttons.at(-1)?.h], ["button radius", (r) => r.buttons.at(-1)?.radius], ["button size", (r) => r.buttons.at(-1)?.size],
  ["button family", (r) => r.buttons.at(-1)?.family], ["button padding", (r) => r.buttons.at(-1)?.padding], ["button top", (r) => r.buttons.at(-1)?.top],
  ["hairline", (r) => r.header.borderBottom.split(" ").slice(0, 2).join(" ")], ["header bottom", (r) => r.header.bottom],
  ["content top", (r) => r.content?.top], ["content left", (r) => r.content?.left], ["content right", (r) => r.content?.right],
];
const same = (a: unknown, b: unknown) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) <= 1 : a === b);

for (const vp of SIZES) {
  test(`consistency · ${vp.width}×${vp.height}`, async ({ page }) => {
    page.setDefaultTimeout(15_000);
    await openTodo(page, vp);
    const todo = await readHeader(page, TODO_HD);
    await page.screenshot({ path: `${DIR}/${TAG}-todo-${vp.width}x${vp.height}.png`, clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 420) } });
    await openCork(page, vp);
    const cork = await readHeader(page, CB_HD);
    const navy = await navyPanels(page);
    const notes = await headingNotes(page);
    await page.screenshot({ path: `${DIR}/${TAG}-cork-${vp.width}x${vp.height}.png`, clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 420) } });
    await page.screenshot({ path: `${DIR}/${TAG}-cork-full-${vp.width}x${vp.height}.png` });
    const table = todo && cork ? CMP.map(([k, f]) => ({ k, todo: f(todo), cork: f(cork), ok: same(f(todo), f(cork)) })) : [];
    put(`consistency-${vp.width}x${vp.height}`, { todo, cork, navy, notes, table });
    expect.soft(navy, "C1 no navy panel").toBe(0);
    for (const row of table) expect.soft(row.ok, `C2 ${row.k}: todo ${row.todo} vs corkboard ${row.cork}`).toBe(true);
    expect.soft(notes.filter((n) => n.italic || n.next === "P"), "C5 no italic note after a heading").toEqual([]);
  });
}

test("filter · linked to agents · 1512", async ({ page }) => {
  page.setDefaultTimeout(15_000);
  /* two of the seeded notes about an agent (the run's writes are discarded with the emulator) */
  for (const [id, agent] of [["cbseed-n1", "seed-agent-3"], ["cbseed-n2", "seed-agent-5"]] as const) {
    await fetch(`${EMU}/users/${UID}/tasks/${id}?updateMask.fieldPaths=agentId`, { method: "PATCH", headers: { ...H, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: { agentId: { stringValue: agent } } }) });
  }
  const vp = { width: 1512, height: 982 };
  await openCork(page, vp);
  const notes = () => page.locator('[data-cb="page"] .cb15-note:not([data-cb15-example])').count();
  const all = await notes();
  const fig = page.locator('[data-cb="page"] [data-fig="linked"]').first();
  const label = (await fig.textContent())?.replace(/\s+/g, " ").trim();
  await fig.click();
  await page.waitForTimeout(600);
  const only = await notes();
  const on = await fig.evaluate((b) => ({ pressed: b.getAttribute("aria-pressed"), n: getComputedStyle(b.querySelector("b")!).color,
    words: getComputedStyle(b.querySelector("span")!).textDecorationLine }));
  await page.screenshot({ path: `${DIR}/${TAG}-filtered-1512.png`, clip: { x: 0, y: 0, width: vp.width, height: 520 } });
  await fig.click();
  await page.waitForTimeout(600);
  const back = await notes();
  const off = await fig.evaluate((b) => getComputedStyle(b.querySelector("b")!).color);
  put("filter", { label, all, only, on, back, off });
  expect.soft(only).toBe(2);
  expect.soft(on.n).toBe("rgb(162, 69, 42)");
  expect.soft(on.words).toBe("underline");
  expect.soft(back).toBe(all);
});

test("day one · emptied account · 1512", async ({ page }) => {
  page.setDefaultTimeout(15_000);
  const ids = await (await fetch(`${EMU}/users/${UID}:listCollectionIds`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: "{}" })).json() as { collectionIds?: string[] };
  for (const c of ids.collectionIds ?? []) {
    if (c === "manuscripts") continue;
    for (let i = 0; i < 50; i++) {
      const j = await (await fetch(`${EMU}/users/${UID}/${c}?pageSize=300`, { headers: H })).json() as { documents?: { name: string }[] };
      if (!j.documents?.length) break;
      for (const d of j.documents) await fetch(`http://127.0.0.1:8085/v1/${d.name}`, { method: "DELETE", headers: H });
    }
  }
  for (const vp of [{ width: 1512, height: 982 }, { width: 1100, height: 800 }]) {
    await openCork(page, vp);
    const r = await page.evaluate(() => {
      const vis = (e: Element) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const pg = [...document.querySelectorAll<HTMLElement>('[data-cb="page"]')].find(vis)!;
      const hd = pg.querySelector<HTMLElement>('[data-mph="header"]');
      const pick = pg.querySelector<HTMLElement>("[data-cb17=pick]");
      const sw = [...(pick?.querySelectorAll("[data-paper]") ?? [])].filter(vis).map((s) => { const b = s.getBoundingClientRect(); return { w: Math.round(b.width), left: Math.round(b.left) }; });
      const line = hd?.querySelector('[data-mph="line"]');
      return { line: line?.textContent?.trim() ?? null, pick: pick?.querySelector("[data-cb17=pick-words]")?.textContent ?? null,
        pickSize: pick ? getComputedStyle(pick.querySelector("[data-cb17=pick-words]")!).fontSize : null, swatches: sw,
        pickBelowLine: pick && line ? pick.getBoundingClientRect().top > line.getBoundingClientRect().bottom - 1 : null,
        addTask: [...pg.querySelectorAll("button")].filter(vis).some((b) => /Add a task/.test(b.textContent ?? "")),
        buttons: [...(hd?.querySelectorAll(".mph-a button") ?? [])].filter(vis).map((b) => b.textContent?.trim()) };
    });
    await page.screenshot({ path: `${DIR}/${TAG}-dayone-${vp.width}.png`, clip: { x: 0, y: 0, width: vp.width, height: 420 } });
    put(`dayone-${vp.width}`, r);
    expect.soft(r.line).toBe("Nothing pinned yet");
    expect.soft(r.pick).toBe("Pick a colour to start");
    expect.soft(r.swatches.length).toBe(5);
    expect.soft(r.addTask).toBe(false);
    if (vp.width < 1180) expect.soft(r.pickBelowLine, "the swatches on their own row below 1180").toBe(true);
  }
});
