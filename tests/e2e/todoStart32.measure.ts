/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3.2 (Nick's rulings, 2 Dec) — read off the rendered page (emulator harness account). Writes nothing.
 *   X1  below 1459 (1280×800): Where to start is placed as above it (slim bar, header a scroll away, the writer left there);
 *       an open task still folds the header; back from it, placed again
 *   X2  one count: every list chip, desk bar and Where to start figure is the same; the list runs longest-waited first in
 *       each group; the headline's task is the first group's first, and its "Oldest"; Then is the next two
 *   X3  the waiting line: every task past 120 days is past its end, two pills then "and {n} more"; the heading
 *   X4  every computed date on a desk's timeline is a node in its stage colour, centred on the bar; no gap without one
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoStart32.measure.ts --project=measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { KILL_MOTION_ID, openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(420_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-start-v3-2";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const readings: Record<string, unknown> = {};
const seed = (cmd: string, arg: unknown): Record<string, unknown> =>
  JSON.parse(execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!);
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});
const open = async (page: Page, w: number, h: number) => {
  await openRoute(page, "/todo", { width: w, height: h });
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1600); await page.mouse.move(2, 2);
};
const press = (page: Page, sel: string) => page.evaluate((s) => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const el = root.querySelector<HTMLElement>(s); if (!el) return false; el.click(); return true;
}, sel);
const view = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!, s = sc.getBoundingClientRect(), w = root.querySelector("[data-tws='workspace']")!.getBoundingClientRect();
  const head = root.querySelector<HTMLElement>("[data-tws='header'] > header")!, h = head.getBoundingClientRect(), slim = root.querySelector<HTMLElement>(".qc156-slim")!;
  const qf = [...root.querySelectorAll<HTMLElement>("[data-tws='header'] button")].find((b) => /Quick fill/.test(b.textContent ?? ""));
  const q = qf?.getBoundingClientRect();
  return { scroll: Math.round(sc.scrollTop), range: sc.scrollHeight - sc.clientHeight, top: Math.round(w.top - s.top), under: Math.round(s.bottom - w.bottom),
    headSeen: getComputedStyle(head).visibility === "visible" && h.bottom > (slim.hasAttribute("data-shown") ? slim.getBoundingClientRect().bottom : s.top) + 0.5,
    quickFill: !!q && q.height > 0 && q.top >= s.top && q.bottom <= s.bottom && getComputedStyle(qf!).visibility === "visible",
    slim: slim.hasAttribute("data-shown") && getComputedStyle(slim).visibility === "visible", fold: root.hasAttribute("data-tj-fold") };
});
const upTo0 = async (page: Page) => { await page.evaluate(() => { const q = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; q.closest<HTMLElement>(".wpg-scroll")!.scrollTop = 0; }); await page.waitForTimeout(600); };

/* ── X1 ─────────────────────────────────────────────────────────────────────────────────────────── */
for (const [w, h] of [[1280, 800], [1366, 768]] as const) test(`X1 · below 1459, Where to start scrolls as above it, at ${w}×${h}`, async ({ page }) => {
  await open(page, w, h);
  await page.evaluate((id) => { for (const e of [...document.querySelectorAll("style")]) if (e.textContent?.includes(id)) e.remove(); }, KILL_MOTION_ID);
  const a = await view(page); await page.screenshot({ path: `${DIR}/shots/x1-arrival-${w}.png` });
  expect.soft(a.fold, "Where to start: no fold").toBe(false);
  expect.soft(a.headSeen, "the header is out of view").toBe(false);
  expect.soft(a.slim, "the slim bar shows").toBe(true);
  expect.soft([a.top, a.under], "placed as at 1512: 72 from the top, 12 from the bottom").toEqual([72, 12]);
  expect(a.range, "the header is there to scroll to").toBeGreaterThan(100);
  await page.mouse.move(w / 2, h / 2); await page.mouse.wheel(0, -900); await page.waitForTimeout(400); await upTo0(page); await page.waitForTimeout(1500);
  const u = await view(page); await page.screenshot({ path: `${DIR}/shots/x1-up-${w}.png` });
  expect.soft(u.headSeen, "the writer can scroll up to the header").toBe(true);
  expect.soft(u.quickFill, "Quick fill is in view").toBe(true);
  expect.soft(u.scroll, "and is left there").toBe(0);
  /* a task folds; back, placed again */
  await press(page, '[data-twa="start"]'); await page.waitForTimeout(1200);
  const t = await view(page);
  expect.soft(t.fold, "an open task folds the header").toBe(true);
  expect.soft(t.top, "the task's workspace at the top").toBe(12);
  await page.keyboard.press("Escape"); await page.waitForTimeout(1500);
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible();
  const b = await view(page);
  expect.soft(b.fold, "back: no fold").toBe(false);
  expect.soft([b.top, b.under, b.slim], "back: placed as on arrival").toEqual([72, 12, true]);
  readings[`X1.${w}`] = { a, u, t, b };
});

/* ── X2 ─────────────────────────────────────────────────────────────────────────────────────────── */
interface Row { key: string; kind: string; group: string; title: string; label: string }
const counted = (label: string): number | null => (label === "Today" ? 0 : /left$/.test(label) ? null : /^\d+/.test(label) ? Number(/^\d+/.exec(label)![0]) : null);
const listRows = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].filter((e) => e.offsetParent).map((e) => ({
  key: e.getAttribute("data-tws-row")!, kind: e.getAttribute("data-kind")!, group: e.closest("[data-tjl]")?.getAttribute("data-tjl") ?? "", title: e.title,
  label: e.querySelector('[data-tws="figure"]')?.getAttribute("aria-label") ?? "" })));
test("X2 · one count, and the order it gives", async ({ page }) => {
  await open(page, 1920, 1080);
  const start = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const line: Record<string, number> = {};
    for (const e of root.querySelectorAll<HTMLElement>("[data-twa-dot], [data-tsv-pill]")) { const m = /, (\d+) days?$/.exec(e.title); if (m) line[(e.getAttribute("data-twa-dot") ?? e.getAttribute("data-tsv-pill"))!] = Number(m[1]); }
    const then = [...root.querySelectorAll<HTMLElement>("[data-tsv-then]")].map((e) => ({ key: e.getAttribute("data-tsv-then")!, label: e.querySelector('[data-tws="figure"]')?.getAttribute("aria-label") ?? "" }));
    /* RE-POINTED (To-do welcome v1, ruling 5): a cell shows its title only, no "Oldest"; what stays is the door it opens */
    const oldest = [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((e) => ({ g: e.getAttribute("data-twa-pile")!, open: e.getAttribute("data-twa-open")!, text: e.textContent ?? "" }));
    return { first: root.querySelector('[data-twa="start"]')!.getAttribute("data-twa-open")!, line, then, oldest, more: Number(/\d+/.exec(root.querySelector('[data-tsv="more"]')?.textContent ?? "")?.[0] ?? 0) };
  });
  await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(900);
  const rows: Row[] = await listRows(page);
  /* the desk bar's figure, task by task */
  const bar: Record<string, string> = {};
  for (const r of rows) {
    if (r.group === "house") continue;
    await press(page, `[data-tws-row="${r.key}"]`); await page.waitForTimeout(220);
    bar[r.key] = await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; return root.querySelector('[data-tws="desk"] .tws-dchip')?.textContent?.trim() ?? ""; });
  }
  const wrong: string[] = [];
  for (const r of rows) {
    if (r.group === "house") continue;
    if (bar[r.key] !== r.label) wrong.push(`desk bar “${bar[r.key]}” ≠ list “${r.label}” (${r.kind} ${r.title})`);
    const n = counted(r.label);
    if (r.key in start.line && start.line[r.key] !== n) wrong.push(`line ${start.line[r.key]} ≠ list “${r.label}” (${r.kind} ${r.title})`);
  }
  for (const t of start.then) { const r = rows.find((x) => x.key === t.key); if (r && r.label !== t.label) wrong.push(`Then “${t.label}” ≠ list “${r.label}”`); }
  /* no task loses its count or its disc */
  const lost = rows.filter((r) => r.group !== "house" && r.kind !== "own" && counted(r.label) == null).map((r) => `${r.kind} ${r.title}: “${r.label}”`);
  const withCount = rows.filter((r) => r.group !== "house" && counted(r.label) != null).length;
  const onLine = Object.keys(start.line).length + start.more;
  /* the order */
  const groups = [...new Set(rows.map((r) => r.group))];
  const disorder: string[] = [];
  for (const g of groups.filter((x) => x !== "house")) {
    const ns = rows.filter((r) => r.group === g).map((r) => counted(r.label));
    for (let i = 1; i < ns.length; i++) if (ns[i] != null && (ns[i - 1] == null || ns[i]! > ns[i - 1]!)) disorder.push(`${g} #${i}: ${ns[i - 1]} then ${ns[i]}`);
  }
  const firstGroup = groups.find((g) => g !== "house")!, firstRow = rows.find((r) => r.group === firstGroup)!;
  const its = start.oldest.find((o) => o.g === firstGroup);
  const sinceSent = rows.filter((r) => / since you sent it$/.test(r.label)).length;
  readings.X2 = { start, rows, bar, wrong, lost, withCount, onLine, disorder, firstGroup, firstRow: firstRow.key, sinceSent };
  expect(rows.length, "rows read").toBeGreaterThan(30);
  expect(Object.keys(start.line).length, "tasks on the line").toBeGreaterThan(15);
  expect(rows.filter((r) => r.kind === "nudge").length, "nudges").toBeGreaterThan(3);
  expect(sinceSent, "nudges counted since they were sent (or this proves nothing)").toBeGreaterThan(0);
  expect.soft(wrong, "one count: list, desk bar, line, Then").toEqual([]);
  expect.soft(lost, "no task loses its count").toEqual([]);
  expect.soft(onLine, "every task with a count is on the line, or past its end").toBe(withCount);
  expect.soft(disorder, "each group runs longest-waited first").toEqual([]);
  expect.soft(start.first, "the headline's task is the first group's first").toBe(firstRow.key);
  expect.soft(its?.open, "and is what that group's cell opens").toBe(firstRow.key);
  for (const o of start.oldest) expect.soft(o.text, `${o.g}: titles only (To-do welcome v1)`).not.toMatch(/Oldest|None of it is urgent/);
  const order = rows.filter((r) => r.group !== "house").map((r) => r.key);
  expect.soft(start.then.map((t) => t.key), "Then: the next two").toEqual(order.slice(1, 3));
  for (const o of start.oldest.filter((x) => x.g !== "house")) expect.soft(o.open, `${o.g}: its cell opens its first`).toBe(rows.find((r) => r.group === o.g)?.key);
});

/* ── X3 ─────────────────────────────────────────────────────────────────────────────────────────── */
test("X3 · the waiting line past 120 days, at 1280 and 1920", async ({ page }) => {
  const lines: Record<number, unknown> = {};
  let over = 0;
  for (const [w, h] of [[1280, 800], [1920, 1080]] as const) {
    await open(page, w, h);
    const l = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
      const track = root.querySelector<HTMLElement>('[data-tsv="track"]')?.getBoundingClientRect();
      const pills = [...root.querySelectorAll<HTMLElement>("[data-tsv-pill]")].map((e) => { const r = e.getBoundingClientRect(); return { title: e.title, in: !!track && r.top >= track.top - 0.5 && r.bottom <= track.bottom + 0.5 && r.right <= track.right + 0.5 }; });
      const dots = [...root.querySelectorAll<HTMLElement>("[data-twa-dot]")].map((e) => Number(/, (\d+) days?$/.exec(e.title)?.[1]));
      return { head: root.querySelector('[data-tsv="line-head"]')?.textContent, pills, more: root.querySelector('[data-tsv="more"]')?.textContent ?? null, dots };
    });
    await page.screenshot({ path: `${DIR}/shots/x3-line-${w}.png` });
    lines[w] = l;
    if (w === 1920) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(900); over = (await listRows(page)).filter((r) => r.group !== "house" && (counted(r.label) ?? 0) > 120).length; }
    expect.soft(l.head, `${w}`).toBe("Here’s when each item landed on your list");
    expect.soft(l.dots.filter((d) => d > 120), `${w}: none past 120 on the line`).toEqual([]);
    expect.soft(l.pills.every((p) => p.in), `${w}: the pills sit inside the line's card`).toBe(true);
  }
  readings.X3 = { lines, over };
  expect(over, "tasks past 120 days (or this proves nothing)").toBeGreaterThan(2);
  for (const w of [1280, 1920]) {
    const l = lines[w] as { pills: unknown[]; more: string | null };
    expect.soft(l.pills.length, `${w}: two pills`).toBe(2);
    expect.soft(l.more, `${w}: then the rest`).toBe(`and ${over - 2} more`);
  }
});

/* ── X4 ─────────────────────────────────────────────────────────────────────────────────────────── */
const readTimeline = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const line = root.querySelector<HTMLElement>('[data-tws="desk"] [data-twn="line"]');
  if (!line) return null;
  const L = line.getBoundingClientRect(), cy = L.top + L.height / 2;
  const segs = [...line.querySelectorAll<HTMLElement>("[data-tj-seg]")].map((e) => { const r = e.getBoundingClientRect(); return [r.left - L.left, r.right - L.left] as [number, number]; }).filter(([a, b]) => b - a > 0.5).sort((a, b) => a[0] - b[0]);
  const pts = [...line.querySelectorAll<HTMLElement>("[data-tj-pt]")].map((e) => { const r = e.getBoundingClientRect(); return { key: e.getAttribute("data-tj-pt")!, x: r.left + r.width / 2 - L.left, w: r.width }; });
  const nodes = [...line.querySelectorAll<HTMLElement>(".twn-p")].map((e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    const cols = [...cs.boxShadow.matchAll(/rgba?\([^)]*\)/g)].map((m) => m[0]).filter((c) => !/^rgba?\(255, 255, 255/.test(c) && !/, 0\)$/.test(c));
    return { key: e.getAttribute("data-tj-pt")!, stage: e.getAttribute("data-tj-node"), ring: cols[0] ?? null, w: Math.round(r.width), dy: Math.round((r.top + r.height / 2 - cy) * 10) / 10, label: root.querySelector(`[data-twn-lab="${e.getAttribute("data-tj-pt")}"]`)?.textContent ?? "" };
  });
  /* the bar's parts: every stretch it does not cover, between its first and last point, holds a point */
  const gaps: [number, number][] = [];
  const end = Math.max(...pts.map((p) => p.x), ...segs.map((s) => s[1]));
  let at = Math.min(...pts.map((p) => p.x), ...(segs.length ? [segs[0][0]] : []));
  for (const [a, b] of segs) { if (a - at > 3) gaps.push([at, a]); at = Math.max(at, b); }
  if (end - at > 3) gaps.push([at, end]);
  const empty = gaps.filter(([a, b]) => !pts.some((p) => p.x >= a - 2 && p.x <= b + 2)).map(([a, b]) => `${Math.round(a)}–${Math.round(b)}`);
  return { nodes, empty, n: pts.length };
});
test("X4 · every computed date on a desk's timeline is a node", async ({ page }) => {
  await open(page, 1512, 982);
  await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(900);
  const rows = await listRows(page);
  const out: Record<string, unknown>[] = [];
  const visit = async (r: Row, steps: string[]) => {
    await press(page, `[data-tws-row="${r.key}"]`); await page.waitForTimeout(700);
    for (const s of steps) { await press(page, s); await page.waitForTimeout(500); }
    await page.waitForTimeout(900);
    const t = await readTimeline(page);
    if (t) out.push({ kind: r.kind, title: r.title, steps, ...t });
  };
  const pick = (kind: string, n: number, f: (r: Row) => boolean = () => true) => rows.filter((r) => r.kind === kind && f(r)).slice(0, n);
  for (const r of pick("send", 2)) { await visit(r, []); await visit(r, ['[data-tj="sent"]', '[data-tj-when="today"]', '[data-tj="reply-ok"]']); }
  for (const r of pick("nudge", 3, (x) => /past expected$/.test(x.label))) await visit(r, []);
  for (const r of pick("nudge", 1, (x) => /since you sent it$/.test(x.label))) await visit(r, []);
  for (const r of pick("quiet", 2)) { await visit(r, []); await visit(r, ['[data-tj="what"] [data-tj-pick="wait"]', '[data-tj="longer-ok"]']); }
  for (const r of pick("offer", 2)) await visit(r, []);
  await page.screenshot({ path: `${DIR}/shots/x4-last-desk.png` });
  const nodes = out.flatMap((t) => (t.nodes as { key: string; ring: string | null; dy: number; w: number; label: string }[]).map((n) => ({ ...n, kind: t.kind, title: t.title })));
  const kinds = [...new Set(nodes.map((n) => n.kind))];
  readings.X4 = { out, kinds };
  expect(out.length, "desks read").toBeGreaterThan(8);
  /* an offer's only computed date is "Answer by", drawn only where a deadline is stored: neither harness offer has one */
  expect.soft(kinds.sort(), "a node on every desk kind that has a computed date").toEqual(["nudge", "quiet", "send"]);
  expect(nodes.length, "nodes read").toBeGreaterThan(6);
  expect.soft(nodes.filter((n) => !n.ring).map((n) => `${n.kind} ${n.title}: ${n.label}`), "every node draws its ring").toEqual([]);
  expect.soft(nodes.filter((n) => Math.abs(n.dy) > 1).map((n) => `${n.kind} ${n.title}: ${n.label} ${n.dy}`), "centred on the bar").toEqual([]);
  expect.soft(nodes.filter((n) => n.w < 10 || n.w > 16).map((n) => `${n.kind}: ${n.w}px`), "small").toEqual([]);
  expect.soft(out.filter((t) => (t.empty as string[]).length).map((t) => `${t.kind} ${t.title}: ${(t.empty as string[]).join(", ")}`), "no gap in a bar without a node").toEqual([]);
});
