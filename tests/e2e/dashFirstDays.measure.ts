/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FIRST DAYS v1 — the rendered measurement (ref design-refs/dashboard-first-days-v1.html), at 1280×800 and
 * 1512×982, on the emulator accounts tests/e2e/seedFd1.mjs makes (one login per state; the run exports nothing).
 *
 *   M1 no horizontal overflow · M2 the start card's art inside the card, its bottom on the card's floor, never clipped
 *   M3 exactly one filled button in view on the Dashboard before the first query · M4 the copy, verbatim
 *   M5 no "Example" tag before the first query · M6 pointing at a step rings the cards it fills
 *   M7 set-up in With you once querying, and the same rows on the To-do list, in the same order
 *   M8 the Tasks badge never counts set-up · M9 Hide takes set-up off both pages
 *
 * Run: npm run e2e:emu -- tests/e2e/dashFirstDays.measure.ts   (FD1_MUTATE=<lock> applies a lock's named break)
 */
import { test, expect, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

type VP = { width: number; height: number };
const SIZES: VP[] = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }];
const DIR = "reports/dashboard-first-days-v1";
const NAVY = "rgb(42, 58, 82)";

type Row = { lock: string; where: string; ok: boolean; detail: string };
class Ledger {
  rows: Row[] = [];
  constructor(public name: string) {}
  check(lock: string, where: string, ok: boolean, detail: string) { this.rows.push({ lock, where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} · ${r.where} — ${r.detail}`);
    expect(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect(this.rows.filter((r) => !r.ok).map((r) => `${r.lock} · ${r.where} — ${r.detail}`)).toEqual([]);
  }
}

/* one worker: the seed wipes and remakes every account, so a second worker's seed would pull one out from under a test */
test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  /* ⚠️ A TIMEOUT ON THE SEED: an in-test execSync blocks Playwright's own timeout (memory: execsync-seed-hangs-the-slot) */
  console.log(execSync("node tests/e2e/seedFd1.mjs", { encoding: "utf8", timeout: 120_000 }));
});

/** Sign in as one of the seeded accounts; SA_E2E_EMAIL is put back however the test ends. */
async function as<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const was = process.env.SA_E2E_EMAIL;
  process.env.SA_E2E_EMAIL = `fd1-${key}@scriptally.test`;
  try { return await fn(); } finally { if (was === undefined) delete process.env.SA_E2E_EMAIL; else process.env.SA_E2E_EMAIL = was; }
}

async function openDash(page: Page, key: string, vp: VP) {
  await page.addInitScript((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* private mode */ } }, `fd1-ms-${key}`);
  await openRoute(page, "/dashboard", vp);
  await page.locator('.os-root.d58 [data-d58="page"][data-loading="0"]').filter({ visible: true }).first().waitFor({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

const shot = async (page: Page, name: string) => { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); };

/** Readings off the visible Dashboard, all in one evaluate. */
async function dashReadings(page: Page) {
  return page.evaluate((navy) => {
    const root = [...document.querySelectorAll<HTMLElement>(".os-root.d58")].find((r) => r.offsetParent !== null || r.getClientRects().length > 0) ?? null;
    const pageEl = root?.querySelector<HTMLElement>('[data-d58="page"]') ?? null;
    const vw = window.innerWidth, vh = window.innerHeight;
    const inView = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    const filled = root ? [...root.querySelectorAll<HTMLElement>("button, a")].filter((b) => {
      const r = b.getBoundingClientRect();
      return inView(r) && getComputedStyle(b).backgroundColor === navy && getComputedStyle(b).visibility !== "hidden";
    }).map((b) => (b.textContent ?? "").trim()) : [];
    const start = root?.querySelector<HTMLElement>('[data-fd1="start"]') ?? null;
    const frame = start?.querySelector<HTMLElement>(".os-frame") ?? null;
    const art = start?.querySelector<HTMLImageElement>('[data-fd1="art"]') ?? null;
    const fr = frame?.getBoundingClientRect(), ar = art?.getBoundingClientRect();
    return {
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageOverflow: pageEl ? pageEl.scrollWidth - pageEl.clientWidth : -1,
      text: root?.innerText ?? "",
      filled,
      start: !!start,
      art: fr && ar && art ? { loaded: art.complete && art.naturalWidth > 0, w: Math.round(ar.width), left: ar.left - fr.left, right: fr.right - ar.right, top: ar.top - fr.top, floor: fr.bottom - ar.bottom } : null,
      buttons: !!root?.querySelector('[data-d2="buttons"]'),
      examples: root ? [...root.querySelectorAll<HTMLElement>("*")].filter((e) => e.children.length === 0 && /^\s*Example\s*$/.test(e.textContent ?? "") && e.getClientRects().length > 0).length : -1,
    };
  }, NAVY);
}

const PRE_COPY_ALL = [
  "Let's get you set up", "Any order you like. Each one ticks off when it's done.",
  "Nothing for you to do yet.", "Once you're querying, we'll put whatever needs you here: a nudge to send, pages an agent has asked for, a query to close.",
  "No queries out yet.", "When you start sending, this is where we'll keep a tally of every query you have out with agents.",
  "No replies to wait for yet.", "Once you've logged a query, we'll show here when you can expect to hear back from each agent.",
  "Your activity", "You added The Lantern Keepers", "You joined QueryHawk", "Queries, replies, requests and passes will land here, newest first.",
];
const PRE: { key: string; copy: string[] }[] = [
  { key: "day1-ready", copy: ["Welcome, Anna.", "Start here: add an agent to your contact list.", "You said you haven't sent any queries for The Lantern Keepers yet.", "No agents yet.", "We'll keep everyone you add here, along with where you are with each of them.", "You're one of the first writers here, Anna. Thanks for coming early."] },
  { key: "day1-querying", copy: ["Welcome, Anna.", "Start here: import or log your queries.", "You said you've already sent some queries for The Lantern Keepers.", "You're one of the first writers here, Anna. Thanks for coming early."] },
  { key: "day1-writing", copy: ["Welcome, Anna.", "Start here: add three comparable titles.", "You said The Lantern Keepers is still being written.", "You're one of the first writers here, Anna. Thanks for coming early."] },
  { key: "ready-agent", copy: ["Good start, Anna.", "Next: log your first query.", "Achebe is on your contact list."] },
];

for (const p of PRE) {
  test(`pre-query · ${p.key}`, async ({ page }) => {
    test.setTimeout(240_000);
    const L = new Ledger(`pre-${p.key}`);
    await as(p.key, async () => {
      for (const vp of SIZES) {
        const at = `${vp.width}×${vp.height}`;
        await openDash(page, p.key, vp);
        const r = await dashReadings(page);
        L.check("M1", at, r.docOverflow <= 0 && r.pageOverflow <= 0, `doc ${r.docOverflow}, page ${r.pageOverflow}`);
        L.check("pop", at, r.start, "the start card is on the page");
        L.check("M2", at, !!r.art && r.art.loaded && r.art.left >= 0 && r.art.right >= 0 && r.art.top >= 0 && r.art.floor >= 0 && r.art.floor <= 2,
          JSON.stringify(r.art));
        L.check("M3", at, r.filled.length === 1, `filled in view: ${JSON.stringify(r.filled)}`);
        L.check("M5", at, r.examples === 0 && !/\bExample\b/.test(r.text), `example tags ${r.examples}`);
        L.check("hdr", at, !r.buttons, "no header buttons before the first query");
        const flat = r.text.replace(/\s+/g, " ");
        for (const c of [...PRE_COPY_ALL, ...p.copy]) L.check("M4", at, flat.includes(c), c);
        await shot(page, `${p.key}-${vp.width}`);
        /* M6 — point at a step that fills cards: those cards ring */
        const step = page.locator('[data-fd1="step"]:is([data-state="todo"], [data-state="cur"]):not([data-fills=""])').filter({ visible: true }).first();
        if (await step.count()) {
          const fills = (await step.getAttribute("data-fills")) ?? "";
          await step.hover();
          await page.waitForTimeout(350);
          const lit = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".os-root.d58")].map((r) => r.getAttribute("data-fd1-lit")).filter(Boolean).join("|"));
          L.check("M6", at, lit === fills, `lit "${lit}" for fills "${fills}"`);
          await page.mouse.move(2, 2);
        }
      }
    });
    L.done(PRE.length);
  });
}

/* ── Phases 3 and 4: set-up in With you once querying, and the Setting up pile on the To-do list ── */

async function openTodo(page: Page, key: string, vp: VP) {
  await page.addInitScript((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* private mode */ } }, `fd1-ms-${key}`);
  await openRoute(page, "/todo", vp);
  await page.locator('[data-tws="workspace"][data-twl-phase="loaded"]').filter({ visible: true }).first().waitFor({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
}

/** With you's set-up, as drawn on the visible Dashboard */
async function wyReadings(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".os-root.d58")].find((r) => r.getClientRects().length > 0) ?? null;
    const wy = root?.querySelector<HTMLElement>('[data-d2-card="next"]') ?? null;
    const keys = wy ? [...wy.querySelectorAll<HTMLElement>('[data-fd1="su-focus"], [data-fd1="su-row"]')].map((e) => e.dataset.key ?? "") : [];
    const top = wy?.querySelector<HTMLElement>('[data-d2="next-top"]') ?? null;
    return {
      gs: root?.querySelector<HTMLElement>('[data-d2="left"]')?.dataset.gs ?? null,
      keys,
      leadKind: top?.dataset.kind ?? null,
      wait: wy?.querySelector('[data-fd1="su-wait"]')?.textContent ?? null,
      count: wy?.querySelector('[data-fd1="su-count"]')?.textContent ?? null,
      seeAll: Number(wy?.querySelector<HTMLElement>('[data-d2="see-all"]')?.dataset.n ?? -1),
      real: Number(wy?.querySelector<HTMLElement>('[data-d2="next"]')?.dataset.n ?? -1),
      /* set-up words cut short (an ellipsis overflows nothing, so measure the text against its own box) */
      cut: wy ? [...wy.querySelectorAll<HTMLElement>('[data-fd1="su-focus"] .nu-ask, [data-fd1="su-note"], [data-fd1="su-row"] .nu-task, [data-fd1="su-row"] .fd1-su-link')]
        .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => (e.textContent ?? "").slice(0, 40)) : [],
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      text: (root?.innerText ?? "").replace(/\s+/g, " "),
    };
  });
}

/** the To-do list's Setting up pile, desk, header and the sidebar badge */
async function todoReadings(page: Page) {
  return page.evaluate(() => {
    const vis = <T extends Element>(sel: string) => [...document.querySelectorAll<T>(sel)].filter((e) => e.getClientRects().length > 0);
    const pile = vis<HTMLElement>('[data-tsu="pile"]')[0] ?? null;
    const desk = vis<HTMLElement>('[data-tsu="desk"]')[0] ?? null;
    const piles = vis<HTMLElement>('[data-tws="list"] > section');
    const db = desk?.getBoundingClientRect();
    const clipped = desk ? [...desk.querySelectorAll<HTMLElement>("button, h4, p, li")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > db!.right + 1 || r.left < db!.left - 1); }).length : -1;
    const cut = pile ? [...pile.querySelectorAll<HTMLElement>('[data-tsu="row"] .tws-tx b, [data-tsu="chip"]')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => (e.textContent ?? "").slice(0, 40)) : [];
    return {
      cut,
      keys: pile ? [...pile.querySelectorAll<HTMLElement>('[data-tsu="row"]')].map((e) => e.dataset.key ?? "") : [],
      last: piles.length ? piles[piles.length - 1].dataset.tsu === "pile" : false,
      open: pile?.querySelector<HTMLElement>('[data-tsu="row"][aria-current="true"]')?.dataset.key ?? null,
      desk: desk?.dataset.key ?? null,
      deskText: (desk?.innerText ?? "").replace(/\s+/g, " "),
      clipped,
      title: vis<HTMLElement>('[data-tws54="title"]')[0]?.textContent ?? null,
      ring: vis('[data-tws56="ring"]').length > 0,
      tab: vis<HTMLElement>('[data-tws="todo-count"]')[0]?.textContent ?? null,
      badge: vis<HTMLElement>('[data-go="tasks"] [data-shell="count"]')[0]?.textContent ?? null,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

const LIVE: { key: string; wait?: string; real: boolean; steps: boolean }[] = [
  { key: "ready-query", wait: "While you wait to hear back", real: false, steps: true },
  { key: "ready-week", real: false, steps: true },
  { key: "imported", real: true, steps: true },
  { key: "all-done", real: false, steps: false },
];

for (const p of LIVE) {
  test(`querying · ${p.key}`, async ({ page }) => {
    test.setTimeout(300_000);
    const L = new Ledger(`live-${p.key}`);
    await as(p.key, async () => {
      for (const vp of SIZES) {
        const at = `${vp.width}×${vp.height}`;
        await openDash(page, p.key, vp);
        const w = await wyReadings(page);
        L.check("M1", `dash ${at}`, w.docOverflow <= 0, `doc ${w.docOverflow}`);
        L.check("M5", `dash ${at}`, !/\bExample\b/.test(w.text), "no Example");
        await shot(page, `${p.key}-dash-${vp.width}`);
        if (!p.steps) {
          L.check("M7", `dash ${at}`, w.gs === "none" && w.keys.length === 0 && !w.text.includes("of 5 set up"), `gs ${w.gs}, keys ${w.keys}`);
        } else {
          L.check("pop", `dash ${at}`, w.keys.length > 0, `set-up rows ${JSON.stringify(w.keys)}`);
          L.check("M7", `dash ${at}`, w.gs === "with-you" && /^\d of 5 set up$/.test(w.count ?? ""), `gs ${w.gs}, foot "${w.count}"`);
          L.check("M7", `dash ${at}`, p.real ? w.leadKind !== "setup" && w.real > 0 : w.leadKind === "setup",
            `lead ${w.leadKind}, real ${w.real}`);
          if (p.wait) L.check("M4", `dash ${at}`, w.wait === p.wait, `"${w.wait}"`);
          if (!p.real) L.check("M4", `dash ${at}`, ["While you wait to hear back", "Nothing else needs you yet"].includes(w.wait ?? ""), `"${w.wait}"`);
          L.check("M1", `dash ${at}`, w.cut.length === 0, `cut short: ${JSON.stringify(w.cut)}`);
          L.check("M7", `dash ${at}`, w.seeAll === w.real + w.keys.length, `See all ${w.seeAll} = ${w.real} tasks + ${w.keys.length} steps`);
        }
        await openTodo(page, p.key, vp);
        const t = await todoReadings(page);
        L.check("M1", `todo ${at}`, t.docOverflow <= 0, `doc ${t.docOverflow}`);
        await shot(page, `${p.key}-todo-${vp.width}`);
        if (!p.steps) {
          L.check("M7", `todo ${at}`, t.keys.length === 0 && !(t.title ?? "").includes("set up"), `pile ${t.keys}, title "${t.title}"`);
          continue;
        }
        /* the same rows, in the same order, on both pages */
        L.check("M7", `both ${at}`, JSON.stringify(t.keys) === JSON.stringify(w.keys), `dash ${JSON.stringify(w.keys)} · todo ${JSON.stringify(t.keys)}`);
        L.check("M7", `todo ${at}`, t.last, "the Setting up pile is the last pile");
        L.check("M1", `todo ${at}`, t.cut.length === 0, `cut short: ${JSON.stringify(t.cut)}`);
        /* the tab counts tasks and steps; the tasks are the tab less the steps (read off the page, not assumed) */
        const tasks = Number(t.tab) - t.keys.length;
        L.check("M7", `todo ${at}`, tasks > 0 ? t.title === `${Number(t.tab)} ${Number(t.tab) === 1 ? "thing" : "things"} to do` && t.ring
          : /^\d+ things? to set up$/.test(t.title ?? "") && !t.ring, `title "${t.title}", tab ${t.tab}, steps ${t.keys.length}, ring ${t.ring}`);
        if (p.real) L.check("pop", `todo ${at}`, tasks > 0, `real tasks ${tasks}`);
        /* M8: the badge never counts set-up — never more than the tasks, and none at all with no task */
        L.check("M8", `todo ${at}`, Number(t.badge ?? 0) <= Math.max(0, tasks) && (tasks > 0 || t.badge === null), `badge ${t.badge}, tasks ${tasks}, steps ${t.keys.length}`);
        /* nothing needing the writer: the desk is the first step's, never "You're all caught up." */
        if (!p.real) L.check("M7", `todo ${at}`, t.desk === t.keys[0], `desk ${t.desk} with nothing needing you`);
        /* open the first step: its desk, the navy edge on its row, nothing clipped */
        await page.locator('[data-tsu="row"]').filter({ visible: true }).first().click();
        await page.waitForTimeout(400);
        const o = await todoReadings(page);
        L.check("M7", `desk ${at}`, o.desk === t.keys[0] && o.open === t.keys[0], `desk ${o.desk}, open ${o.open}`);
        L.check("M1", `desk ${at}`, o.clipped === 0 && o.docOverflow <= 0, `clipped ${o.clipped}, doc ${o.docOverflow}`);
        L.check("M4", `desk ${at}`, o.deskText.includes("Once that's in:") && /\d of 5 done/.test(o.deskText) && /(\d+ more after this|Last one)/.test(o.deskText), o.deskText.slice(0, 140));
        await shot(page, `${p.key}-desk-${vp.width}`);
      }
    });
    L.done(6);
  });
}

/* pre-query on the To-do list: the pile is the only list, its desk replaces "Nothing to do yet", no need-you, no Where to start */
test("pre-query · the To-do list", async ({ page }) => {
  test.setTimeout(240_000);
  const L = new Ledger("pre-todo");
  for (const key of ["day1-ready", "ready-agent"]) {
    await as(key, async () => {
      for (const vp of SIZES) {
        const at = `${key} ${vp.width}×${vp.height}`;
        await openTodo(page, key, vp);
        const t = await todoReadings(page);
        const body = await page.evaluate(() => document.body.innerText);
        L.check("pop", at, t.keys.length > 0, `pile ${JSON.stringify(t.keys)}`);
        L.check("M7", at, /^\d+ things? to set up$/.test(t.title ?? "") && !t.ring, `title "${t.title}", ring ${t.ring}`);
        L.check("M7", at, t.desk === t.keys[0] && !body.includes("Nothing to do yet") && !body.includes("Where to start"), `desk ${t.desk}`);
        L.check("M8", at, t.badge === null, `badge ${t.badge}`);
        L.check("M1", at, t.docOverflow <= 0 && t.clipped === 0 && t.cut.length === 0, `doc ${t.docOverflow}, clipped ${t.clipped}, cut ${JSON.stringify(t.cut)}`);
        await shot(page, `${key}-todo-${vp.width}`);
      }
    });
  }
  L.done(8);
});

/* M9 — Hide in With you takes set-up off both pages. ⚠️ IT WRITES (gsHidden), so the run puts the account back: the seed
   remakes every account from nothing, and runs again after this test. */
test("Hide takes set-up off both pages", async ({ page }) => {
  test.setTimeout(240_000);
  const L = new Ledger("hide");
  try {
    await as("ready-query", async () => {
      const vp = SIZES[1];
      await openDash(page, "ready-query", vp);
      const before = await wyReadings(page);
      L.check("pop", "before", before.keys.length > 0, `steps ${JSON.stringify(before.keys)}`);
      await page.locator('[data-fd1="su-hide"]').filter({ visible: true }).first().click();
      await page.waitForTimeout(1200);
      const w = await wyReadings(page);
      L.check("M9", "dash", w.gs === "none" && w.keys.length === 0, `gs ${w.gs}, keys ${w.keys}`);
      await openTodo(page, "ready-query", vp);
      const t = await todoReadings(page);
      L.check("M9", "todo", t.keys.length === 0 && t.desk === null && !(t.title ?? "").includes("set up"), `pile ${t.keys}, desk ${t.desk}, title "${t.title}"`);
      await openDash(page, "ready-query", vp);
      const again = await wyReadings(page);
      L.check("M9", "dash after reload", again.gs === "none", `gs ${again.gs}`);
    });
  } finally {
    execSync("node tests/e2e/seedFd1.mjs", { encoding: "utf8", timeout: 120_000 });
  }
  L.done(4);
});
