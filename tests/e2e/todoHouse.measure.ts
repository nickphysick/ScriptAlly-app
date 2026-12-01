/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do housekeeping v1 — read off the rendered page and the store (emulator harness account). Every lock puts back what it
 * wrote, and proves there is something to read before it asserts anything about it.
 *   H1  the batch pre-fills from each query's own agent's asks (two with different asks, one with none); the asks card, the
 *       headline and the card's paperclip line say the same
 *   H2  the difference line appears, says what differs, and does not block the save; nothing ticked does
 *   H3  Save and next advances in place, with a toast and no success screen; Same as saves the previous combination; Undo;
 *       after the last, the success screen, its words, its Undo
 *   H4  "Why does this matter?" is closed on every load and every query; opens over the column; click, Esc, outside close it
 *   H5  the asks desk: nothing ticked, Save off; "What {first} asks for" fills in live; the save is the agent's `materialsWanted`, in the
 *       agent's encoder, and the next asks task opens; Same as; Undo; after the last one, the success screen
 *   H6  no asks task for an agent whose every query is closed; one open query brings it back
 *   H7  the fit, every state, three sizes
 *   H8  (Where to start v3.1) Save and next never passes through Where to start, with the server slow to answer
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoHouse.measure.ts --project=measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-housekeeping-v1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const ONLY = process.env.TJ_ONLY ? new Set(process.env.TJ_ONLY.split(",")) : null;
const want = (l: string) => !ONLY || ONLY.has(l);
const readings: Record<string, unknown> = {};
const note = (k: string, v: unknown) => { readings[k] = v; };
const run = (file: string, cmd: string, arg: unknown): Record<string, unknown> => JSON.parse(execFileSync("node", [`tests/e2e/${file}`, cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!);
const seed = (cmd: string, arg: unknown) => run(["set", "view", "query"].includes(cmd) ? "seedTd54.mjs" : "seedHouse.mjs", cmd, arg);
const asksBack: Record<string, unknown> = {};
const setAsks = (m: Record<string, string[] | null>) => { const b = seed("set", m); for (const [k, v] of Object.entries(b)) if (!(k in asksBack)) asksBack[k] = v; };
let sitesBack: Record<string, unknown> = {};
let viewBack: unknown, rulesBack: unknown;
test.beforeAll(() => { viewBack = (seed("view", "one") as { before: unknown }).before;
  /* ⚠️ the harness account has the asks task switched off, and only three agents with nothing saved: switched on here, with
     agents of each sort emptied (asks of their own put back after) */
  rulesBack = (seed("rules", []) as { before: unknown }).before;
  const st = Object.entries(seed("closed", null) as Record<string, { open: number; closed: number; asks: boolean }>);
  const pick = (f: (v: { open: number; closed: number }) => boolean, n: number) => st.filter(([, v]) => f(v)).slice(-n).map(([k]) => k);
  const m: Record<string, string[]> = {};
  for (const k of [...pick((v) => v.open > 0, 2), ...pick((v) => v.open === 0 && v.closed === 0, 1), ...pick((v) => v.open === 0 && v.closed > 0, 2)]) m[k] = [];
  setAsks(m); note("seeded", m);
});
test.afterAll(() => {
  if (Object.keys(asksBack).length) seed("set", asksBack);
  seed("view", viewBack ?? null);
  if (Object.keys(sitesBack).length) seed("site", sitesBack);
  seed("rules", rulesBack ?? []);
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
});
const open = async (page: Page, vp: { width: number; height: number }, cap = 3) => {
  await page.addInitScript((c) => { (window as unknown as { __SA_TD54_BATCH?: number }).__SA_TD54_BATCH = c; }, cap);
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
};
const press = (page: Page, sel: string) => page.evaluate((s) => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const el = root.querySelector<HTMLElement>(s); if (!el) return false; el.focus({ preventScroll: true }); el.click(); return true;
}, sel);
/** the list shown, every row of it: Housekeeping starts folded, and shows four */
const list = async (page: Page) => {
  if (await page.locator(`${PG} [data-twr="rail"]`).count()) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(700); }
  if (await page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count() && !(await page.locator(`${PG} [data-tj="list-over"]`).count())) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(500); }
  if (await page.locator(`${PG} .tjl-tray[data-tjl="house"][data-shut]`).count()) { await press(page, '.tjl-tray[data-tjl="house"] .tws-gb'); await page.waitForTimeout(300); }
  if (await page.locator(`${PG} .tjl-tray[data-tjl="house"] .tws-more`).count()) { await press(page, '.tjl-tray[data-tjl="house"] .tws-more'); await page.waitForTimeout(300); }
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws="page"] .tjl-tray[data-tjl="house"] [data-tws-row]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute("data-tws-row")!, kind: e.getAttribute("data-kind")!, title: e.getAttribute("title") ?? "" })));
};
const ASK = /^What materials does .+ ask for\?$/;
const openRow = async (page: Page, key: string) => { await list(page); expect(await press(page, `[data-tws-row="${key}"]`), `the row ${key}`).toBe(true); await page.waitForTimeout(900); };
const openBatch = async (page: Page) => { await openRow(page, "materials-batch"); await expect(page.locator(`${PG} [data-tj-kind="fill"]`)).toBeVisible({ timeout: 10_000 }); await page.waitForTimeout(600); };
const desk = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const t = (s: string) => root.querySelector(s)?.textContent?.replace(/\s+/g, " ").trim() ?? null;
  const b = root.querySelector<HTMLElement>('[data-tws54="step"]');
  return {
    q: b?.getAttribute("data-tws54-cur") ?? null, agent: b?.getAttribute("data-tws54-agent") ?? null, kind: root.querySelector("[data-tj-kind]")?.getAttribute("data-tj-kind") ?? null,
    bar: t('[data-tws="desk-title"]'), now: t('[data-tws54="now"]'), head: t('[data-tj="head"] h2'), sub: t('[data-tj="head"] p'), em: t('[data-tj="head"] h2 em'), asks: t('[data-tjh="asks"]'),
    asked: [...root.querySelectorAll('[data-tjh-ask]')].map((e) => `${e.getAttribute("data-tjh-ask")}:${e.hasAttribute("data-on") ? "on" : "off"}`),
    tiles: [...root.querySelectorAll('[data-tj-tile]')].map((e) => `${e.getAttribute("data-tj-tile")}:${e.hasAttribute("data-on") ? "on" : "off"}${e.querySelector("small") && e.getAttribute("data-tj-tile") === "samp" ? ` ${e.querySelector("small")!.textContent}` : ""}`),
    diff: t('[data-tjh="diff"]'), same: t('[data-tjh="same"]'), clip: t('[data-tjh="clip"]'), clipUnder: (() => { const c = root.querySelector('[data-tjh="clip"]')?.parentElement; return c?.previousElementSibling?.getAttribute("data-status") ?? null; })(),
    left: t('[data-tj="left"]'), save: t('[data-tjh="save"]'), off: (root.querySelector('[data-tjh="save"]') as HTMLButtonElement | null)?.disabled ?? null, skip: t('[data-tws="skip"]'),
    tip: t('[data-tjh="tip"]'), hawk: !!root.querySelector('[data-tws="hawk"]'), success: t('[data-tj="success-line"]'), successSub: t('[data-tj="success-sub"]'), stamp: t('[data-tj="success-stamp"]'), next: t('[data-tj="success-next"]'),
    segs: [...root.querySelectorAll("[data-tws54-seg]")].map((e) => e.getAttribute("data-st") ?? "-").join(""), toast: document.querySelector('[data-tws="toast"]')?.textContent ?? null,
    site: t('[data-tjh="site"]'), href: (root.querySelector('[data-tjh="site-go"]') as HTMLAnchorElement | null)?.href ?? null,
    send: [...root.querySelectorAll("[data-tjh-row]")].map((e) => `${e.getAttribute("data-tjh-row")}:${e.querySelector("b")?.textContent ?? "-"}`), sendHas: root.querySelector('[data-tjh="send-them"]')?.hasAttribute("data-has") ?? null,
    key: root.querySelector('[data-tws-row][aria-current="true"]')?.getAttribute("data-tws-row") ?? null,
  };
});
const stored = async (page: Page, id: string, kind: "query" | "agent", is: (v: unknown) => boolean) => {
  let v: unknown;
  for (let i = 0; i < 12; i++) { v = kind === "query" ? seed("query", [id])[id] : seed("agents", [id])[id]; if (is(v)) break; await page.waitForTimeout(700); }
  return v;
};
/** wait for the desk to be on a query (the save waits for the store's answer, so it is waited for, never timed) */
const onQuery = async (page: Page, q: string, what: string) => { await expect.poll(async () => (await desk(page)).q, { timeout: 15_000, message: what }).toBe(q); await page.waitForTimeout(500); };
/** v3.1: …or on a task, by its row: two agents here are called Imogen, so a title cannot tell their desks apart */
const onRow = async (page: Page, key: string, what: string) => { await expect.poll(async () => (await desk(page)).key, { timeout: 15_000, message: what }).toBe(key); await page.waitForTimeout(500); };
const W = { width: 1512, height: 982 };
/** the batch's first three queries, with asks of their own: two different, one with none */
const THREE = { a: ["Query letter", "Synopsis", "First 10 pages"], b: ["Query letter", "First 3 chapters"] };
const seedThree = async (page: Page): Promise<{ q: string; agent: string }[]> => {
  await openBatch(page);
  const out: { q: string; agent: string }[] = [];
  for (let i = 0; i < 3; i++) { const d = await desk(page); out.push({ q: d.q!, agent: d.agent! }); await press(page, '[data-tws="skip"]'); await page.waitForTimeout(400); }
  expect(new Set(out.map((x) => x.q)).size, "three queries in the batch").toBe(3);
  expect(new Set(out.map((x) => x.agent)).size, "to three agents").toBe(3);
  setAsks({ [out[0].agent]: THREE.a, [out[1].agent]: THREE.b, [out[2].agent]: [] });
  await page.waitForTimeout(1500);
  await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  await openBatch(page);
  expect((await desk(page)).q, "the batch opens on its first query").toBe(out[0].q);
  return out;
};

if (want("H1")) test("H1 · pre-filled from each query's own agent's asks", async ({ page }) => {
  await open(page, W);
  await seedThree(page);
  const a = await desk(page); await page.screenshot({ path: `${DIR}/shots/01-batch-first-query.png` });
  await press(page, '[data-tws="skip"]'); await page.waitForTimeout(800);
  const b = await desk(page);
  await press(page, '[data-tws="skip"]'); await page.waitForTimeout(800);
  const c = await desk(page); await page.screenshot({ path: `${DIR}/shots/07-batch-asks-not-saved.png` });
  note("H1", { a, b, c });
  expect.soft(a.tiles).toEqual(["ql:on", "syn:on", "samp:on First 10 pages"]);
  expect.soft(a.asked).toEqual(["ql:on", "syn:on", "samp:on"]);
  expect.soft(a.asks).toMatch(/ asks for ?Not right\? Change it.*first 10 pages.*From their guidelines\.$/);
  expect.soft(a.head).toMatch(/^What materials did you send to \S+\?$/); expect.soft(a.em).toBe("materials");
  expect.soft(a.sub).toMatch(/^Filled in from what \S+ asks for\. Check it against what you actually sent\.$/);
  expect.soft(a.clip).toBe("query letter, synopsis and 10 pages"); expect.soft(a.clipUnder, "under the query's own bubble").toBe("Queried");
  expect.soft(a.now).toMatch(/^Now: .+ · .+ · queried .+1 of 3$/); expect.soft(a.left).toBe("2 more after this"); expect.soft(a.skip).toBe("Skip this one"); expect.soft(a.save).toMatch(/^Save and next/);
  expect.soft(a.hawk, "no bubble").toBe(false); expect.soft(a.diff).toBeNull(); expect.soft(a.same).toBeNull();
  expect.soft(b.tiles).toEqual(["ql:on", "syn:off", "samp:on First 3 chapters"]);
  expect.soft(b.asked).toEqual(["ql:on", "syn:off", "samp:on"]); expect.soft(b.clip).toBe("query letter and 3 chapters");
  expect.soft(c.tiles.filter((t) => t.includes(":on"))).toEqual([]);
  expect.soft(c.asks).toMatch(/’s? asks aren’t saved\. Nothing is filled in, so tick what went\.$/); expect.soft(c.sub).toBe("Tick what you sent.");
  expect.soft(c.clip).toBe("nothing recorded"); expect.soft(c.off, "nothing ticked: Save is off").toBe(true);
});

if (want("H2")) test("H2 · the difference line, which never blocks; the sample editor; something else", async ({ page }) => {
  await open(page, W);
  const three = await seedThree(page);
  await press(page, '[data-tj-tile="syn"] .tjm-t'); await page.waitForTimeout(300);
  const a = await desk(page);
  expect.soft(a.diff).toMatch(/^Different from what \S+ asks for: no synopsis\. That’s fine if it’s what went\.$/);
  expect.soft(a.off, "it does not block the save").toBe(false); expect.soft(a.clip).toBe("query letter and 10 pages");
  await page.screenshot({ path: `${DIR}/shots/02-batch-differs-from-asks.png` });
  await press(page, '[data-tj-tile="syn"] .tjm-t');
  expect.soft(await page.locator(`${PG} [data-tj="sample-picker"]`).count(), "the editor is folded").toBe(0);
  await press(page, '[data-tj="sample-change"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: `${DIR}/shots/03-batch-sample-opened.png` });
  expect(await page.locator(`${PG} [data-tj="sample-picker"]`).count(), "Change opens it").toBe(1);
  const chip = await page.evaluate(() => { const c = [...document.querySelectorAll<HTMLElement>(".qad-chip.on")].find((e) => e.offsetParent)!, s = getComputedStyle(c); return [s.color, s.backgroundColor]; });
  expect.soft(chip[1], `the chosen amount can be read (${chip.join(" on ")})`).not.toBe("rgba(0, 0, 0, 0)");
  await page.locator(`${PG} [data-tj="sample-picker"]`).getByText("Chapters", { exact: true }).click(); await page.waitForTimeout(300);
  const b = await desk(page);
  expect.soft(b.diff).toMatch(/first (\d+ chapters|chapter), not first 10 pages/);
  await press(page, '[data-tj="else-add"]'); await page.waitForTimeout(200);
  const field = page.locator(`${PG} [data-tj="else"] input`);
  await field.fill("x".repeat(60)); expect.soft((await field.inputValue()).length, "40 characters").toBe(40);
  await field.fill("Author bio"); await page.waitForTimeout(300);
  const c = await desk(page); note("H2", { a, b, c });
  expect.soft(c.clip).toMatch(/and Author bio$/); expect.soft(c.diff).toContain("author bio, which they don’t ask for");
  /* and it saves what is ticked */
  await press(page, '[data-tjh="save"]');
  const v = await stored(page, three[0].q, "query", (x) => JSON.stringify(x ?? null).includes("Author bio"));
  note("H2.saved", v);
  expect.soft(JSON.stringify(v)).toContain('"Other"');
  await page.locator('[data-tws="undo"]').click();
  expect.soft(JSON.stringify(await stored(page, three[0].q, "query", (x) => !JSON.stringify(x ?? null).includes("Author bio"))), "Undo").not.toContain("Author bio");
});

if (want("H3")) test("H3 · save advances in place; Same as; Undo; the success screen after the last", async ({ page }) => {
  await open(page, W);
  const three = await seedThree(page);
  const before = seed("query", three.map((x) => x.q)); note("H3.before", before);
  const key = (await desk(page)).key;
  await press(page, '[data-tjh="save"]'); await onQuery(page, three[1].q, "the next query, in place");
  const b = await desk(page);
  expect.soft(b.success, "no success screen").toBeNull(); expect.soft(b.toast).toMatch(/^Saved for \S+\.Undo$/);
  expect.soft(b.segs).toBe("donecur-"); expect.soft(b.now).toMatch(/2 of 3$/); expect.soft(b.left).toBe("1 more after this"); expect.soft(b.key, "the same row").toBe(key);
  expect.soft(b.same).toMatch(/^Same as \S+’s?Query letter, synopsis, 10 pages\. Saves and moves on\.$/);
  await page.screenshot({ path: `${DIR}/shots/05-batch-second-same-as.png` });
  /* Undo: back on the first, and the store as it was */
  await page.locator('[data-tws="undo"]').click(); await onQuery(page, three[0].q, "Undo goes back to it");
  expect.soft(await stored(page, three[0].q, "query", (x) => JSON.stringify(x) === JSON.stringify(before[three[0].q])), "Undo puts it back").toEqual(before[three[0].q]);
  await press(page, '[data-tjh="save"]'); await onQuery(page, three[1].q, "saved again");
  const first = await stored(page, three[0].q, "query", (x) => Array.isArray(x) && x.length > 0);
  expect(await press(page, '[data-tjh="same-go"]'), "Same as").toBe(true); await onQuery(page, three[2].q, "Same as moves on");
  const c = await desk(page);
  expect.soft(await stored(page, three[1].q, "query", (x) => JSON.stringify(x) === JSON.stringify(first)), "Same as saved the previous combination, not its own asks").toEqual(first);
  expect.soft(c.left).toBe("The last one"); expect.soft(c.skip, "nothing to skip to").toBeNull();
  await press(page, '[data-tj-tile="ql"] .tjm-t'); await page.waitForTimeout(200);
  await press(page, '[data-tjh="save"]'); await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.mouse.move(900, 500); await page.mouse.move(905, 500); await page.waitForTimeout(700);
  const d = await desk(page); await page.screenshot({ path: `${DIR}/shots/06-batch-done-success.png` });
  note("H3", { b, c, d });
  expect.soft(d.stamp).toMatch(/^Done/); expect.soft(d.success).toBe("All 3 queries now say what you sent."); expect.soft(d.successSub).toBe("One fewer thing under Housekeeping."); expect.soft(d.next).toMatch(/^(Next: |Where to start)/); expect.soft(d.now).toBe("All 3 filled in"); expect.soft(d.toast, "the last query's toast (and its Undo) is gone").toBeNull();
  const box = await page.evaluate(() => { const R = (s: string) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.offsetParent)!.getBoundingClientRect(); return [e.left, e.top, e.right, e.bottom].map(Math.round).join(); }; return [R('[data-tj="success"]'), R('[data-tws="desk"] .tws-wbody')]; });
  expect.soft(box[0], "over the desk and the card").toBe(box[1]);
  await page.locator(`${PG} [data-tj="success-undo"]`).click(); await onQuery(page, three[2].q, "its Undo goes back to the last");
  const e = await desk(page); expect.soft(e.success).toBeNull();
  expect.soft(await stored(page, three[2].q, "query", (x) => JSON.stringify(x) === JSON.stringify(before[three[2].q]))).toEqual(before[three[2].q]);
  /* put the other two back */
  seed("setq", Object.fromEntries(three.slice(0, 2).map((x) => [x.q, before[x.q]])));
});

if (want("H4")) test("H4 · Why does this matter? is closed every time", async ({ page }) => {
  for (let i = 0; i < 2; i++) {
    await open(page, W); await openBatch(page);
    expect.soft((await desk(page)).tip, `load ${i + 1}: closed`).toBeNull();
    expect(await page.locator(`${PG} [data-tjh="why-go"]`).count(), "the link is there").toBe(1);
    const before = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws="questions"]')].find((e) => e.offsetParent)!.scrollHeight);
    await page.locator(`${PG} [data-tjh="why-go"]`).click(); await page.waitForTimeout(400);
    const t = await page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>('[data-tjh="tip"]')].find((x) => x.offsetParent)!, r = e.getBoundingClientRect(), b = e.parentElement!.querySelector("button")!.getBoundingClientRect(), q = e.closest<HTMLElement>(".tws-wq")!, c = q.getBoundingClientRect(), f = q.parentElement!.querySelector(".tws-wf")!.getBoundingClientRect();
      return { text: e.textContent, right: Math.round(r.right - b.right), gap: Math.round(b.top - r.bottom), inside: r.top >= c.top && r.left >= c.left, sh: q.scrollHeight, linkRight: Math.round(c.right - b.right), foot: Math.round(f.top - b.bottom) }; });
    note(`H4.${i}`, t);
    expect.soft(t.text).toBe("Why this mattersIt’s how QueryHawk can tell you which letter, synopsis and sample are getting requests. A query with nothing recorded is left out of those figures.It isn’t urgent. Do a few now and the rest another day.");
    expect.soft(t.right, "anchored to the link").toBe(0); expect.soft(t.gap).toBe(10); expect.soft(t.inside).toBe(true); expect.soft(t.sh, "it pushes nothing").toBe(before);
    expect.soft(t.linkRight, "right-aligned").toBe(30); expect.soft(t.foot, "just above the footer").toBeLessThanOrEqual(24);
    if (i === 0) await page.screenshot({ path: `${DIR}/shots/04-batch-tip-open.png` });
    if (i === 0) { await page.locator(`${PG} [data-tjh="why-go"]`).click(); expect.soft((await desk(page)).tip, "again closes it").toBeNull(); await page.locator(`${PG} [data-tjh="why-go"]`).click(); }
    if (i === 0) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); const d = await desk(page); expect.soft(d.tip, "Esc closes it").toBeNull(); expect.soft(d.kind, "and only it").toBe("fill"); await page.locator(`${PG} [data-tjh="why-go"]`).click(); expect((await desk(page)).tip).toBeTruthy(); }
    await page.locator(`${PG} [data-tj="head"] h2`).click(); await page.waitForTimeout(200); expect.soft((await desk(page)).tip, "a click outside closes it").toBeNull();
    /* open, then the next query: closed */
    await page.locator(`${PG} [data-tjh="why-go"]`).click(); await page.evaluate(() => { [...document.querySelectorAll<HTMLElement>('[data-tws="skip"]')].find((e) => e.offsetParent)!.click(); }); await page.waitForTimeout(500);
    expect.soft((await desk(page)).tip, "the next query: closed").toBeNull();
  }
});

if (want("H5")) test("H5 · what materials does an agent ask for", async ({ page }) => {
  await open(page, W);
  const all = (await list(page)).filter((r) => ASK.test(r.title));
  note("H5.count", all.length);
  expect(all.length, "asks tasks in the list").toBeGreaterThanOrEqual(3);
  const id = (k: string) => k.split("|").pop()!;
  /* one agent with a site saved, one without */
  const sites = seed("site", { [id(all[0].key)]: "www.example.com", [id(all[1].key)]: "" }); sitesBack = sites;
  await page.waitForTimeout(1200);
  await openRow(page, all[0].key);
  const a = await desk(page); await page.screenshot({ path: `${DIR}/shots/08-agent-asks-first.png` });
  expect.soft(a.bar).toBe(all[0].title); expect.soft(a.head).toBe(all[0].title); expect.soft(a.em).toBe("materials"); expect.soft(a.sub).toMatch(/^Check .+’s? guidelines, then tick what they ask for\.$/);
  expect.soft(a.tiles).toEqual(["ql:off", "syn:off", "samp:off First 3 chapters"]); expect.soft(a.off).toBe(true); expect.soft(a.hawk).toBe(false);
  expect.soft(a.send).toEqual(["ql:-", "syn:-", "samp:-", "also:-"]); expect.soft(a.sendHas).toBe(false); expect.soft(a.same).toBeNull(); expect.soft(a.tip).toBeNull();
  expect.soft(a.site).toMatch(/^Not sure\? .+ lists it on their site\.Open their site ↗$/); expect.soft(a.href).toMatch(/^https?:\/\/www\.example\.com\/?$/);
  await press(page, '[data-tj-tile="ql"] .tjm-t'); await press(page, '[data-tj-tile="samp"] .tjm-t'); await page.waitForTimeout(300);
  await press(page, '[data-tj="else-add"]'); await page.locator(`${PG} [data-tj="else"] input`).fill("A pitch"); await page.waitForTimeout(400);
  const past = await page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>(".tjm-else")].find((x) => x.offsetParent)!, r = e.getBoundingClientRect(); return Math.round(Math.max(...[...e.children].map((c) => c.getBoundingClientRect().right)) - r.right); });
  expect.soft(past, "the free line stays inside its box").toBeLessThanOrEqual(0);
  const b = await desk(page); await page.screenshot({ path: `${DIR}/shots/09-agent-asks-ticked.png` });
  expect.soft(b.send).toEqual(["ql:Yes", "syn:-", "samp:First 3 chapters", "also:A pitch"]); expect.soft(b.sendHas, "the box takes the navy edge").toBe(true); expect.soft(b.off).toBe(false);
  await press(page, '[data-tjh="save"]');
  const v = await stored(page, id(all[0].key), "agent", (x) => Array.isArray(x) && x.length > 0);
  expect.soft(v, "the agent's own field, in the agent's encoder").toEqual(["Query letter", "First 3 chapters", "A pitch"]);
  await onRow(page, all[1].key, "the next asks task");
  const c = await desk(page); await page.screenshot({ path: `${DIR}/shots/10-agent-asks-next-same-as.png` });
  expect.soft(c.bar, "the next asks task").toBe(all[1].title); expect.soft(c.kind).toBe("asks"); expect.soft(c.success).toBeNull(); expect.soft(c.tiles.filter((t) => t.includes(":on"))).toEqual([]);
  expect.soft(c.site, "no site saved: no line").toBeNull();
  expect.soft(c.toast).toMatch(/^Saved on \S+ card\.Undo$/); expect.soft(c.same).toMatch(/^Same as \S+?Query letter, 3 chapters, A pitch\. Saves and moves on\.$/);
  expect(await press(page, '[data-tjh="same-go"]')).toBe(true);
  expect.soft(await stored(page, id(all[1].key), "agent", (x) => Array.isArray(x) && x.length > 0), "Same as saves it").toEqual(v);
  await onRow(page, all[2].key, "and moves on");
  await page.locator('[data-tws="undo"]').click(); await onRow(page, all[1].key, "Undo goes back to it");
  expect.soft(await stored(page, id(all[1].key), "agent", (x) => !Array.isArray(x) || !x.length) ?? [], "Undo").toEqual([]);
  expect.soft((await desk(page)).bar, "back on it").toBe(all[1].title);
  /* the last one in the list: the success screen */
  const last = all[all.length - 1];
  await openRow(page, last.key);
  await press(page, '[data-tj-tile="syn"] .tjm-t'); await page.waitForTimeout(200); await press(page, '[data-tjh="save"]');
  await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.mouse.move(900, 500); await page.mouse.move(905, 500); await page.waitForTimeout(700);
  const e = await desk(page); await page.screenshot({ path: `${DIR}/shots/11-agent-asks-done-success.png` });
  note("H5", { a, b, c, e });
  expect.soft(e.stamp).toMatch(/^Saved/); expect.soft(e.success).toMatch(/^(Those (two|three) agents now say|That agent now says) what materials they ask for\.$/); expect.soft(e.successSub).toBe("Each is on the agent’s card under “What they ask for”.");
  await page.locator(`${PG} [data-tj="success-undo"]`).click(); await page.waitForTimeout(900);
  expect.soft(await stored(page, id(last.key), "agent", (x) => !Array.isArray(x) || !x.length) ?? [], "its Undo").toEqual([]);
  setAsks({ [id(all[0].key)]: [] });
});

if (want("H6")) test("H6 · no asks task for an agent whose every query is closed", async ({ page }) => {
  await open(page, W);
  const rows = (await list(page)).filter((r) => ASK.test(r.title)).map((r) => r.key.split("|").pop()!);
  const st = seed("closed", null) as Record<string, { open: number; closed: number; asks: boolean; muted: boolean }>;
  const moot = Object.entries(st).filter(([, v]) => !v.asks && v.closed > 0 && v.open === 0).map(([k]) => k), live = Object.entries(st).filter(([, v]) => !v.asks && (v.open > 0 || v.closed === 0)).map(([k]) => k);
  note("H6", { rows: rows.length, moot: moot.length, live: live.length, removed: moot });
  expect(moot.length, "an all-closed agent with no asks saved").toBeGreaterThan(0); expect(rows.filter((k) => live.includes(k)).length, "asks tasks that stay").toBeGreaterThan(0);
  expect.soft(rows.filter((k) => moot.includes(k)), "none for an all-closed agent").toEqual([]);
  /* one of them gets an open query: the task is back, unmarked */
  const back = seed("reopen", moot[0]) as { q: string; was: string };
  try { await expect.poll(async () => (await list(page)).some((r) => r.key.endsWith(`|${moot[0]}`)), { timeout: 15_000, message: "an open query brings it back" }).toBe(true); }
  finally { seed("status", { [back.q]: back.was }); }
});

/* ── H8 (Where to start v3.1) ── the write takes the task off the list at once; the server's answer comes later. Held back
   here by 1.5s, so the time between is there to be read: the desk is never Where to start, and lands on the next, or on the
   success screen after the last */
if (want("H8")) test("H8 · Save and next never passes through Where to start", async ({ page }) => {
  await open(page, W);
  const all = (await list(page)).filter((r) => ASK.test(r.title));
  expect(all.length, "asks tasks in the list").toBeGreaterThanOrEqual(3);
  const ids = all.map((r) => r.key.split("|").pop()!);
  const watch = async (act: () => Promise<unknown>, until: () => Promise<boolean>) => {
    await page.evaluate(() => {
      const w = window as unknown as { __h8: { n: number; start: number; on: boolean } }; w.__h8 = { n: 0, start: 0, on: true };
      const f = () => { if (!w.__h8.on) return; w.__h8.n++; if ([...document.querySelectorAll<HTMLElement>('[data-tws="desk"][data-tsv-open="0"]')].some((e) => e.offsetParent)) w.__h8.start++; requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    await act();
    await expect.poll(until, { timeout: 25_000 }).toBe(true);
    /* past the server's late answer, and still there */
    await page.waitForTimeout(3500); expect(await until(), "and it stays").toBe(true);
    return page.evaluate(() => { const w = (window as unknown as { __h8: { n: number; start: number; on: boolean } }).__h8; w.on = false; return { frames: w.n, start: w.start }; });
  };
  await page.route(/google\.firestore\.v1\.Firestore\/(Write|Commit)|:commit/, async (r) => { await new Promise((d) => setTimeout(d, 1500)); await r.continue().catch(() => {}); });
  const out: unknown[] = [];
  try {
    await openRow(page, all[0].key);
    for (let i = 0; i < 2; i++) {
      await press(page, '[data-tj-tile="ql"] .tjm-t'); await page.waitForTimeout(200);
      const w = await watch(() => press(page, '[data-tjh="save"]'), async () => (await desk(page)).key === all[i + 1].key);
      out.push({ i, ...w }); expect(w.frames, "frames while it saved").toBeGreaterThan(60); expect.soft(w.start, `save ${i + 1}: frames of Where to start`).toBe(0);
      await page.waitForTimeout(600);
    }
    const last = all[all.length - 1];
    await openRow(page, last.key); await press(page, '[data-tj-tile="syn"] .tjm-t'); await page.waitForTimeout(200);
    const w = await watch(() => press(page, '[data-tjh="save"]'), async () => (await desk(page)).success !== null);
    out.push({ last: true, ...w }); expect(w.frames).toBeGreaterThan(60); expect.soft(w.start, "the last: the success screen, with no Where to start before it").toBe(0);
  } finally { note("H8", out); await page.unrouteAll({ behavior: "ignoreErrors" }); setAsks({ [ids[0]]: [], [ids[1]]: [], [ids[ids.length - 1]]: [] }); }
});

/* ── H7 · the fit ── */
if (want("H7")) for (const [w, h] of [[1280, 800], [1512, 982], [1920, 1080]] as const) test(`H7 · the fit at ${w}`, async ({ page }) => {
  await open(page, { width: w, height: h });
  const out: Record<string, unknown>[] = [];
  const take = async (id: string, gate: boolean) => {
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
      const q = root.querySelector<HTMLElement>('[data-tws="questions"]')!, s = q.querySelector<HTMLElement>('.twn2-stp[data-st="on"]'), f = root.querySelector('[data-tws="footer"]')!.getBoundingClientRect(), c = q.getBoundingClientRect(), y = root.querySelector('[data-tjh="why"]')!.getBoundingClientRect();
      const b = s!.getBoundingClientRect();
      return { over: q.scrollHeight - q.clientHeight, room: Math.round(f.top - (y.bottom + q.scrollTop)), free: Math.round(y.top - root.querySelector('.twn2-steps')!.getBoundingClientRect().bottom), above: Math.round(b.top - c.top), below: Math.round(c.top + q.clientHeight - b.bottom), scroll: Math.round(q.scrollTop), footIn: f.bottom <= innerHeight + 0.5, side: Math.round(Math.max(0, ...[...root.querySelectorAll('[data-tws="footer"] > *')].map((e) => e.getBoundingClientRect().right - f.right))) };
    });
    out.push({ id, ...r });
    await page.screenshot({ path: `${DIR}/shots/fit-${w}-${id}.png` });
    if (gate && w >= 1459) expect.soft(r.over, `${id} at ${w}: no scroll`).toBeLessThanOrEqual(0);
    if (gate) { expect.soft(r.above, `${id} at ${w}: the step's top in view`).toBeGreaterThanOrEqual(-1); expect.soft(r.below, `${id} at ${w}: the step's bottom in view`).toBeGreaterThanOrEqual(-1); }
    expect.soft(r.side, `${id} at ${w}: nothing past the footer's edge`).toBe(0);
  };
  const three = await seedThree(page);
  await take("batch-1-prefilled", true);
  await press(page, '[data-tj-tile="syn"] .tjm-t'); await take("batch-2-differs", true); await press(page, '[data-tj-tile="syn"] .tjm-t');
  await press(page, '[data-tj="sample-change"]'); await take("batch-3-sample-open", false); await press(page, '[data-tj="sample-change"]');
  await press(page, '[data-tjh="save"]'); await page.waitForTimeout(600); await take("batch-5-same-as", true);
  await press(page, '[data-tws="skip"]'); await take("batch-7-no-asks", true);
  await page.locator('[data-tws="undo"]').click().catch(() => {}); await page.waitForTimeout(800);
  seed("setq", { [three[0].q]: null });
  const all = (await list(page)).filter((r) => ASK.test(r.title)); expect(all.length).toBeGreaterThan(1);
  await openRow(page, all[0].key); await take("asks-8-open", true);
  await press(page, '[data-tj-tile="ql"] .tjm-t'); await press(page, '[data-tj-tile="samp"] .tjm-t'); await take("asks-9-ticked", true);
  await press(page, '[data-tjh="save"]'); await page.waitForTimeout(900); await take("asks-10-same-as", true);
  await page.locator('[data-tws="undo"]').click().catch(() => {}); await page.waitForTimeout(900);
  setAsks({ [all[0].key.split("|").pop()!]: [] });
  expect(out.length).toBe(8);
  note(`H7.${w}`, out);
});
