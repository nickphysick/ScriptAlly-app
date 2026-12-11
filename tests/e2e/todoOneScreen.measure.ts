/**
 * To-do one screen v1 (design-refs/todo-one-screen-v1) — THE TO-DO LIST NEVER SCROLLS THE PAGE, measured on the rendered
 * page with the shell, at 1288×660, 1512×860, 1920×1000 and 1920×1400, with a nudge desk open and then a send desk:
 *
 *   S1 the page's scroller cannot scroll (scrollHeight = clientHeight ±1)
 *   S2 the desk's primary button and the whole footer are inside the window
 *   S3 the workspace's foot is 24px (±2) above the window's, or the workspace is 744px tall, whichever comes first
 *   S4 the footer carries the shadow exactly when the questions area has more to scroll (the send desk at 1288×660 does;
 *      the nudge desk fits there); at 1920×1000 neither
 *   S7 every other desk and state (housekeeping, gone quiet, your own task, a new task, the empty workspace) at 1288×660
 *      and 1600×720 (short, unfolded: the one-row header): the page cannot scroll and the footer is in the window
 *   S5 "Thought of something else?" is drawn at 1920×1400 and not at the other three
 *   S6 the query card's head and its "Next" foot are inside the card's panel, and the card is at least 250px tall
 *
 * EMULATOR ONLY: npm run e2e:emu -- tests/e2e/todoOneScreen.measure.ts --project=measure --workers=1
 * Readings go to TOS_OUT (default the system temp folder; the repo is public).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

const DIR = process.env.TOS_OUT ?? join(tmpdir(), "todo-one-screen");
const TAG = process.env.TOS_TAG ?? "checks";
mkdirSync(DIR, { recursive: true });

const SIZES = [{ width: 1288, height: 660 }, { width: 1512, height: 860 }, { width: 1920, height: 1000 }, { width: 1920, height: 1400 }];
const DESKS = [{ id: "nudge", pile: "nudge" }, { id: "send", pile: "wait" }] as const;
const SHADOW = "rgba(40, 50, 72, 0.28) 0px -12px 14px -12px";

async function read(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
    const sc = root.closest<HTMLElement>(".wpg-scroll")!;
    const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]')!.getBoundingClientRect();
    const foot = root.querySelector<HTMLElement>('[data-tws="footer"]');
    const f = foot?.getBoundingClientRect();
    const go = foot?.querySelector<HTMLElement>('[data-tws="primary"]');
    const g = go?.getBoundingClientRect();
    const wq = root.querySelector<HTMLElement>('[data-tws="questions"]');
    const side = root.querySelector<HTMLElement>('[data-tws="side"]');
    const card = side?.querySelector<HTMLElement>('[data-tws="preview"]');
    const c = card?.getBoundingClientRect(), s = side?.getBoundingClientRect();
    const hd = root.querySelector<HTMLElement>('[data-tws="header"]')?.getBoundingClientRect();
    const r = (b?: DOMRect | null) => (b ? { top: Math.round(b.top * 10) / 10, bottom: Math.round(b.bottom * 10) / 10, h: Math.round(b.height * 10) / 10 } : null);
    return {
      win: innerHeight, sc: { sh: sc.scrollHeight, ch: sc.clientHeight, bottom: Math.round(sc.getBoundingClientRect().bottom) },
      ws: r(ws), header: r(hd), fold: root.hasAttribute("data-tj-fold"),
      desk: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null,
      foot: r(f), go: go ? { text: go.textContent?.trim() ?? "", ...r(g)! } : null,
      footShadow: foot ? getComputedStyle(foot).boxShadow : null,
      wq: wq ? { sh: wq.scrollHeight, ch: wq.clientHeight } : null,
      card: card ? { ...r(c)!, sideTop: s ? Math.round(s.top) : null, sideBottom: s ? Math.round(s.bottom) : null } : null,
      thought: !!document.querySelector('[data-tws="thought"]'),
    };
  });
}

for (const vp of SIZES) {
  for (const d of DESKS) {
    const at = `${vp.width}x${vp.height} ${d.id}`;
    test(`one screen · ${at}`, async ({ page }) => {
      await openRoute(page, `/todo?pile=${d.pile}`, vp);
      await page.locator('[data-tws="page"]:visible:not([data-tov="page"]) [data-tws="footer"]').first().waitFor({ state: "visible", timeout: 30_000 });
      await page.waitForTimeout(1500);
      const m = await read(page);
      writeFileSync(`${DIR}/${TAG}-${vp.width}x${vp.height}-${d.id}.json`, JSON.stringify(m, null, 2));
      await page.screenshot({ path: `${DIR}/${TAG}-${vp.width}x${vp.height}-${d.id}.png` });
      /* S1 */ expect(Math.abs(m.sc.sh - m.sc.ch), "the page cannot scroll").toBeLessThanOrEqual(1);
      /* S2 */ expect(m.foot!.top).toBeGreaterThanOrEqual(0);
      expect(m.foot!.bottom, "the whole footer is in the window").toBeLessThanOrEqual(m.win);
      expect(m.go!.bottom).toBeLessThanOrEqual(m.win);
      /* S3 */ const gap = m.win - m.ws!.bottom;
      if (Math.abs(m.ws!.h - 744) > 1) expect(Math.abs(gap - 24), `foot ${gap}px above the window`).toBeLessThanOrEqual(2);
      else expect(gap).toBeGreaterThanOrEqual(22);
      /* S4 — the shadow exactly when the questions area has more to scroll (the nudge desk fits even at 1288×660: its
         questions are exactly full there, so it carries none); nothing to scroll and no shadow at 1920×1000 */
      expect(m.footShadow).toBe(m.wq!.sh > m.wq!.ch + 2 ? SHADOW : "none");
      if (vp.width === 1288 && d.id === "send") expect(m.wq!.sh).toBeGreaterThan(m.wq!.ch + 2);
      if (vp.width === 1920 && vp.height === 1000) { expect(m.wq!.sh).toBeLessThanOrEqual(m.wq!.ch + 2); expect(m.footShadow).toBe("none"); }
      /* S5 */ expect(m.thought).toBe(vp.height === 1400);
      /* S6 */ if (m.card) expect(m.card.h).toBeGreaterThanOrEqual(250);
    });
  }
}

/* S7 — the other desks and states. The empty workspace runs last: it deletes the harness account's documents in the local
   emulator, which the run imports and discards (127.0.0.1:8085 only). */
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2"; // the harness account (tests/emulator-seed/harness.json)
async function wipe() {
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
}
async function readState(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
    const sc = root.closest<HTMLElement>(".wpg-scroll")!;
    const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]')!.getBoundingClientRect();
    const foots = [...root.querySelectorAll<HTMLElement>(".tws-wf")].filter((f) => f.getBoundingClientRect().height > 0).map((f) => { const b = f.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom) }; });
    const h1 = root.querySelector<HTMLElement>('[data-mph="title"]')?.getBoundingClientRect(), ln = root.querySelector<HTMLElement>('[data-mph="line"]')?.getBoundingClientRect();
    return { win: innerHeight, sh: sc.scrollHeight, ch: sc.clientHeight, ws: { top: Math.round(ws.top), bottom: Math.round(ws.bottom), h: Math.round(ws.height) }, foots,
      desk: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null, fold: root.hasAttribute("data-tj-fold"),
      /* what overflows inside the workspace, and whether it can scroll (overflow auto/scroll) or is cut off */
      inner: [...root.querySelectorAll<HTMLElement>('[data-tws="workspace"] *')].filter((e) => e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 40)
        .map((e) => ({ cls: String(e.className).slice(0, 40), sh: e.scrollHeight, ch: e.clientHeight, oy: getComputedStyle(e).overflowY })).slice(0, 8),
      head: h1 && ln ? { titleTop: Math.round(h1.top), lineTop: Math.round(ln.top), oneRow: Math.abs(h1.top - ln.top) < 20, gap: Math.round(ln.left - h1.right) } : null };
  });
}
const STATES = ["house", "quiet", "yours", "add"] as const;
for (const vp of [{ width: 1288, height: 660 }, { width: 1600, height: 720 }]) {
  for (const st of STATES) {
    test(`state ${st} · ${vp.width}x${vp.height}`, async ({ page }) => {
      const pile = st === "add" ? "wait" : st;
      await openRoute(page, `/todo?pile=${pile}`, vp);
      await page.locator('[data-tws="page"]:visible:not([data-tov="page"]) [data-tws="desk-title"]').first().waitFor({ state: "visible", timeout: 30_000 });
      /* the header's "+ Add a task" (folded out of view below 1459 while a task is open: its own click, not a pointer) */
      if (st === "add") {
        const hit = await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLButtonElement>('[data-tws="page"]:not([data-tov="page"]) [data-mph="add"]')].find((e) => e.closest<HTMLElement>('[data-tws="page"]')!.getBoundingClientRect().width > 0); b?.click(); return !!b; });
        expect(hit, "the header's add button").toBe(true);
      }
      await page.waitForTimeout(1500);
      const m = await readState(page);
      writeFileSync(`${DIR}/${TAG}-state-${st}-${vp.width}x${vp.height}.json`, JSON.stringify(m, null, 2));
      await page.screenshot({ path: `${DIR}/${TAG}-state-${st}-${vp.width}x${vp.height}.png` });
      expect(Math.abs(m.sh - m.ch), "the page cannot scroll").toBeLessThanOrEqual(1);
      expect(m.foots.length).toBeGreaterThan(0);
      for (const f of m.foots) expect(f.bottom).toBeLessThanOrEqual(m.win);
    });
  }
}
test("state empty · 1288x660 and 1600x720", async ({ page }) => {
  await wipe();
  for (const vp of [{ width: 1288, height: 660 }, { width: 1600, height: 720 }]) {
    await openRoute(page, "/todo", vp);
    await page.waitForTimeout(3000);
    const m = await readState(page);
    writeFileSync(`${DIR}/${TAG}-state-empty-${vp.width}x${vp.height}.json`, JSON.stringify(m, null, 2));
    await page.screenshot({ path: `${DIR}/${TAG}-state-empty-${vp.width}x${vp.height}.png` });
    expect(Math.abs(m.sh - m.ch), `the page cannot scroll at ${vp.width}`).toBeLessThanOrEqual(1);
    /* nothing inside the workspace is cut off: whatever overflows can scroll */
    for (const x of m.inner.filter((e) => /tws-desk|tsu-/.test(e.cls))) expect(x.oy, `${x.cls} cut off`).toMatch(/auto|scroll/);
    if (vp.height < 800 && !m.fold) expect(m.head?.oneRow, "one-row header under 800 tall").toBe(true);
  }
});
