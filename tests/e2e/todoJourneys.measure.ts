/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1 (design-refs/todo-journeys-v1/) — read off the rendered page (emulator harness account).
 *   J1  the list: each present group's band is its pile colour; the figure chip's accessible name carries the whole
 *       wording; a folded group shows no rows; each group draws as many rows as it counts.
 * Further locks are added phase by phase below. Readings and shots into reports/todo-journeys-v1/ (SA_E2E_DIR).
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoJourneys.measure.ts --project=measure --workers=1
 * ⚠️ RUN AT ONE WORKER. Every write is restored in the same run.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
export const SIZES = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }, { width: 1920, height: 1080 }];
const ONLY = process.env.TJ_ONLY ? new Set(process.env.TJ_ONLY.split(",")) : null;
const want = (lock: string) => !ONLY || ONLY.has(lock);

const readings: Record<string, unknown> = {};
const note = (k: string, v: unknown) => { readings[k] = v; };
const seed = (cmd: string, arg: unknown): Record<string, unknown> => {
  const out = execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 });
  return JSON.parse(out.trim().split("\n").pop()!);
};
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const file = `${DIR}/readings.json`;
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {};
  writeFileSync(file, JSON.stringify({ ...prev, ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});

export async function settle(page: Page, ms = 600) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
  await page.mouse.move(2, 2);
}
export async function pin(page: Page) {
  await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0);
    const sc = root?.closest<HTMLElement>(".wpg-scroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  });
  await page.waitForTimeout(400);
}
/** the page with the list open on its first task (the rail's »), settled and pinned */
export async function openList(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.locator(`${PG} [data-twr="unfold"]`).click();
  /* RE-POINTED (To-do journeys v1.2 · Phase 4): below 1459px an open task shows the list as its rail, so the desk is
     waited for, not an open row */
  await expect(page.locator(`${PG} [data-tws="desk-title"]`)).toBeVisible({ timeout: 20_000 });
  await settle(page, 900);
  await pin(page);
}

/* the pile tokens, as rgb (todoStart.css --tsv-*) */
const BAND: Record<string, string> = {
  wait: "rgb(246, 229, 220)", nudge: "rgb(241, 235, 223)", quiet: "rgb(238, 235, 230)", yours: "rgb(255, 255, 255)", house: "rgb(233, 237, 242)",
};

const trays = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  return [...root.querySelectorAll<HTMLElement>('[data-tws="list"] .tjl-tray')].map((t) => {
    const gb = t.querySelector<HTMLElement>(".tws-gb")!;
    const cs = getComputedStyle(gb);
    return {
      id: t.dataset.tjl ?? "", band: t.dataset.band ?? "", shut: t.hasAttribute("data-shut"),
      bg: cs.backgroundColor, radius: getComputedStyle(t).borderTopLeftRadius,
      count: Number(gb.querySelector("em")?.textContent ?? "NaN"),
      rows: t.querySelectorAll("[data-tws-row]").length, more: !!t.querySelector(".tws-more"),
    };
  });
});

if (want("J1")) test("J1 · the list: trays in the pile colours, the chip's name, a folded group, the rows per group (1512)", async ({ page }) => {
  const vp = SIZES[1];
  await openList(page, vp);
  /* every group opened, so each draws its rows (Housekeeping starts folded) */
  for (const id of await trays(page).then((l) => l.filter((x) => x.shut).map((x) => x.id))) {
    await page.locator(`${PG} .tjl-tray[data-tjl="${id}"] .tws-gb`).click();
  }
  await settle(page, 300);
  const all = await trays(page);
  note("J1.trays", all);
  expect(all.length, "the list draws at least one tray").toBeGreaterThan(0);
  for (const t of all) {
    expect.soft(t.bg, `${t.id}'s band is its pile colour`).toBe(BAND[t.band]);
    expect.soft(t.radius, `${t.id}'s tray has 14px corners`).toBe("14px");
    /* Housekeeping draws four until "Show more" (unchanged); every other group draws every row it counts */
    expect.soft(t.rows, `${t.id} draws the rows it counts`).toBe(t.more ? 4 : t.count);
  }
  await page.screenshot({ path: `${DIR}/shots/J1-list-${vp.width}.png` });

  /* the chip: a pill whose accessible name is the whole wording; no second line drawn */
  const chips = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    return [...root.querySelectorAll<HTMLElement>('[data-tws-row] [data-tws="figure"]')].filter((c) => c.textContent?.trim()).map((c) => ({
      name: c.getAttribute("aria-label") ?? "", title: c.getAttribute("title") ?? "", text: (c as HTMLElement).innerText.trim(),
      h: Math.round(c.getBoundingClientRect().height), small: !!c.querySelector("small"),
    }));
  });
  note("J1.chips", chips);
  expect(chips.length, "rows with a figure exist").toBeGreaterThan(0);
  for (const c of chips) {
    expect.soft(c.h, `chip "${c.text}" is 26px tall`).toBe(26);
    expect.soft(c.small, `chip "${c.text}" draws no second line`).toBe(false);
    expect.soft(c.name.startsWith(c.text.replace(/\s+/g, " ")), `chip "${c.text}" is named by its whole wording ("${c.name}")`).toBe(true);
    expect.soft(c.title, `chip "${c.text}" has the wording as its title`).toBe(c.name);
  }
  expect.soft(chips.some((c) => c.name.length > c.text.length), "some chip's name says more than it shows (the second line)").toBe(true);

  /* a folded group is its band alone */
  const target = all.find((t) => t.rows > 0)!;
  await page.locator(`${PG} .tjl-tray[data-tjl="${target.id}"] .tws-gb`).click();
  await settle(page, 300);
  const after = (await trays(page)).find((t) => t.id === target.id)!;
  note("J1.folded", after);
  expect.soft(after.shut, "the group folded").toBe(true);
  expect.soft(after.rows, "a folded group shows no rows").toBe(0);
  await page.locator(`${PG} .tjl-tray[data-tjl="${target.id}"] .tws-gb`).click();
});

/* ── J2 · list, desk and card as one flow ─────────────────────────────────────────────────────────────── */
const flowRead = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const r = (el: Element | null) => { const b = el?.getBoundingClientRect(); return b ? { l: Math.round(b.left * 10) / 10, r: Math.round(b.right * 10) / 10, t: Math.round(b.top * 10) / 10, b: Math.round(b.bottom * 10) / 10 } : null; };
  const tray = root.querySelector('[data-tws="tray"]'), open = root.querySelector('[data-tws-row][aria-current="true"]');
  const desk = root.querySelector<HTMLElement>('[data-tws="desk"]'), bar = desk?.querySelector(".tws-wh");
  const wp = desk?.querySelector<HTMLElement>(".tws-wp"), pvz = wp?.querySelector('[data-tws="preview-card"]'), col = desk?.querySelector('[data-tws="qcol"]');
  const ws = root.querySelector('[data-tws="workspace"]');
  const vis = (el: Element | null) => !!el && getComputedStyle(el).display !== "none" && (el as HTMLElement).offsetParent !== null;
  return {
    tray: r(tray), open: r(open), desk: r(desk), wp: r(wp), pvz: r(pvz), ws: r(ws),
    openBefore: open ? getComputedStyle(open, "::after").backgroundColor + " " + getComputedStyle(open, "::after").width : null,
    trayBg: tray ? getComputedStyle(tray).backgroundColor : null,
    colBg: col ? getComputedStyle(col).backgroundColor : null, colShadow: col ? getComputedStyle(col).boxShadow : null,
    wpBg: wp ? getComputedStyle(wp).backgroundImage : null, wpBgColour: wp ? getComputedStyle(wp).backgroundColor : null,
    barShadow: bar ? getComputedStyle(bar).boxShadow : null, thread: desk?.hasAttribute("data-tj-thread") ?? false,
    band: desk?.style.getPropertyValue("--tj-band") ?? "", tint: desk?.style.getPropertyValue("--tj-tint") ?? "",
    marks: [...(wp?.querySelectorAll(".tws-flabel, .tws-wpl, .tws-pvopen") ?? [])].filter(vis).map((e) => e.textContent),
    deskLeftGap: desk && tray ? Math.round((desk.getBoundingClientRect().left - tray.getBoundingClientRect().right) * 10) / 10 : null,
  };
});
/* the drop shadow's reach around the turned card (todoStart.css: 0 14px 18px and 0 2px 3px) */
const SHADOW = { side: 18, top: 4, bottom: 32 };

if (want("J2")) for (const vp of SIZES) test(`J2 · list, desk and card as one flow at ${vp.width}`, async ({ page }) => {
  await openList(page, vp);
  const f = await flowRead(page);
  note(`J2.${vp.width}`, f);
  await page.screenshot({ path: `${DIR}/shots/J2-flow-${vp.width}.png` });
  /* RE-POINTED (v1.2 · Phase 4): below 1459px an open task shows the rail, so there is no open row to join the desk;
     the rail and the desk's other parts are checked there */
  if (vp.width < 1459) {
    expect.soft(await page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count(), "below the breakpoint: the rail").toBe(1);
    expect.soft(f.colBg, "the questions column is white").toBe("rgb(255, 255, 255)");
    expect.soft(f.marks, "the preview card is unmarked").toEqual([]);
    return;
  }
  expect(f.open && f.tray && f.desk, "an open row, the tray and the desk").toBeTruthy();
  expect.soft(Math.abs(f.open!.r - f.tray!.r), "the open row runs to the list's right edge").toBeLessThanOrEqual(1);
  expect.soft(f.deskLeftGap!, "the desk starts where the list ends").toBeLessThanOrEqual(1);
  expect.soft(f.openBefore, "a 4px navy edge on the open row's left").toBe("rgb(42, 58, 82) 4px");
  expect.soft(f.trayBg, "the list on the darker paper").toBe("rgb(244, 240, 232)");
  expect.soft(f.colBg, "the questions column is white").toBe("rgb(255, 255, 255)");
  expect.soft(f.colShadow ?? "", "its shadow falls onto the card column").toMatch(/14px 0px 26px -16px/);
  expect.soft(f.marks, "the preview card is unmarked").toEqual([]);
  if (f.thread) {
    expect.soft(f.barShadow ?? "", "a 4px stage line under the navy bar").toContain("0px -4px 0px 0px inset");
    /* RE-POINTED (Where to start v3 · Phase 3): plain paper, no gradient */
    expect.soft(f.wpBg ?? "", "plain paper behind the card").not.toMatch(/gradient/);
  }
  /* no edge of the turned card's shadow is cut: the column and the workspace both hold it */
  if (f.pvz && f.wp && f.ws) {
    const reach = { l: f.pvz.l - SHADOW.side, r: f.pvz.r + SHADOW.side, t: f.pvz.t - SHADOW.top, b: f.pvz.b + SHADOW.bottom };
    note(`J2.${vp.width}.reach`, reach);
    expect.soft(reach.l, "shadow clear on the left").toBeGreaterThanOrEqual(f.wp.l - 0.5);
    expect.soft(reach.r, "shadow clear on the right").toBeLessThanOrEqual(Math.min(f.wp.r, f.ws.r) + 0.5);
    expect.soft(reach.t, "shadow clear at the top").toBeGreaterThanOrEqual(f.wp.t - 0.5);
    expect.soft(reach.b, "shadow clear at the bottom").toBeLessThanOrEqual(Math.min(f.wp.b, f.ws.b) + 0.5);
  }
});

/* ── J3 · the shared parts, on the nudge desk ─────────────────────────────────────────────────────────── */
const deskRead = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const desk = root.querySelector<HTMLElement>('[data-tws="desk"]')!;
  const em = desk.querySelector(".twn2-ctx h2 em, .tjd-ctx h2 em");
  const foot = desk.querySelector('[data-tws="footer"]');
  const sb = foot?.querySelector<HTMLElement>(".tws-sb");
  const prim = foot?.querySelector<HTMLButtonElement>('[data-tws="primary"]');
  const tl = desk.querySelector('[data-tj="timeline"]');
  return {
    head: desk.querySelector(".twn2-ctx h2, .tjd-ctx h2")?.textContent ?? "",
    em: em ? { text: em.textContent, font: getComputedStyle(em).fontFamily, colour: getComputedStyle(em).color } : null,
    band: tl ? getComputedStyle(tl.querySelector(".twn-band")!).backgroundColor : null,
    glyphs: [...(tl?.querySelectorAll(".tjt-g") ?? [])].map((g) => ({ pt: g.getAttribute("data-tj-pt"), dot: !!g.querySelector("[data-status], svg, span"), h: Math.round(g.getBoundingClientRect().height), later: g.hasAttribute("data-later"), op: getComputedStyle(g).opacity })),
    rings: tl?.querySelectorAll(".twn-p").length ?? 0,
    dots: !!tl?.querySelector('.tjt-now'),
    sb: sb ? { shadow: getComputedStyle(sb).boxShadow, colour: getComputedStyle(sb).color, bg: getComputedStyle(sb).backgroundColor } : null,
    left: foot?.querySelector('[data-tj="left"]')?.textContent ?? null,
    primary: prim ? { text: prim.textContent?.trim(), disabled: prim.disabled } : null,
    filled: [...desk.querySelectorAll<HTMLElement>("button")].filter((b) => { const cs = getComputedStyle(b); return b.offsetParent && cs.backgroundColor === "rgb(42, 58, 82)" && !b.closest('[data-tj="days"], [data-tj-pick], .tjs-rows, .twn2-chs'); }).map((b) => b.textContent?.trim()),
  };
});
async function openKind(page: Page, kind: string): Promise<boolean> {
  /* RE-POINTED (v1.2 · Phase 4): where the list is the rail, its rows are reached through the list opened over the desk */
  if (await page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count() && !(await page.locator(`${PG} [data-tj="list-over"]`).count())) {
    await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(400);
  }
  const row = page.locator(`${PG} [data-tws-row][data-kind="${kind}"]`).first();
  if (!(await row.count())) { if (await page.locator(`${PG} [data-tj="list-over"]`).count()) await page.keyboard.press("Escape"); return false; }
  await row.click();
  await settle(page, 700);
  return true;
}

if (want("J3")) test("J3 · the shared parts on the nudge desk: the emphasis word, the glyphs, Today's dots, the quiet footer (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  expect(await openKind(page, "nudge"), "the harness has a nudge").toBe(true);
  const a = await deskRead(page);
  note("J3.before", a);
  await page.screenshot({ path: `${DIR}/shots/J3-nudge-open.png` });
  expect.soft(a.em?.font ?? "", "the emphasis word is in the typewriter face").toMatch(/Special Elite|Courier/i);
  expect.soft(a.em?.colour, "…in the app's rust (--sp-rust)").toBe("rgb(122, 63, 49)");
  expect.soft(a.glyphs.length, "events are glyphs").toBeGreaterThan(0);
  for (const g of a.glyphs) expect.soft(g.h, `${g.pt} is 26px`).toBe(26);
  expect.soft(a.dots, "Today is the typing dots before an answer").toBe(true);
  expect.soft(a.sb?.shadow, "Snooze is plain text: no outline").toBe("none");
  expect.soft(a.left, "steps to go beside the disabled button").toBe("Two steps to go");
  expect.soft(a.primary?.disabled).toBe(true);
  expect.soft(a.filled, "the filled button is the only filled button").toEqual([a.primary?.text]);
  /* answer both: the dots give way to the nudge's glyph, the next reminder at 55% */
  await page.locator(`${PG} [data-twn="sent"]`).click();
  await page.locator(`${PG} [data-twn-when="today"]`).click();
  await settle(page, 1200);
  const b = await deskRead(page);
  note("J3.after", b);
  await page.screenshot({ path: `${DIR}/shots/J3-nudge-ready.png` });
  expect.soft(b.dots, "the dots are gone").toBe(false);
  expect.soft(b.glyphs.some((g) => g.pt === "nudge"), "You nudged is a glyph").toBe(true);
  expect.soft(b.glyphs.find((g) => g.pt === "next")?.op, "the next reminder at 55%").toBe("0.55");
  expect.soft(b.left, "nothing left to do").toBeNull();
  expect.soft(b.primary?.disabled).toBe(false);
});

/* ── J4 · sending a partial, a full or a revision (writes, then Undo restores) ───────────────────────────── */
/* RE-POINTED (To-do journeys v1.1 · Phase 3): the corner card is retired; the desks end with the success screen, read
   here as { title: its stamp, line: its typewriter line, sub: its serif line, next } */
const cornerRead = (page: Page) => page.evaluate(() => {
  const c = document.querySelector('[data-tj="success"]');
  return c ? { title: c.querySelector('[data-tj="success-stamp"]')?.firstChild?.textContent ?? "", line: c.querySelector('[data-tj="success-line"]')?.textContent ?? "",
    sub: c.querySelector('[data-tj="success-sub"]')?.textContent ?? "", next: c.querySelector('[data-tj="success-next"]')?.textContent ?? "" } : null;
});
const toastText = (page: Page) => page.evaluate(() => document.querySelector('[data-tws="toast"]')?.textContent ?? null);

for (const kind of ["send", "rr"]) if (want("J4")) test(`J4 · the send desk (${kind}): tick what went, when, the reply time, Log it; the corner card; Undo (1512)`, async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, kind))) { note(`J4.${kind}`, "no such task on the harness"); test.skip(true, `no ${kind} task on the harness`); return; }
  const P = `${PG} [data-tj-kind="send"]`;
  await expect(page.locator(P)).toBeVisible();
  const a = await deskRead(page);
  note(`J4.${kind}.open`, a);
  await page.screenshot({ path: `${DIR}/shots/J4-${kind}-open.png` });
  expect.soft(a.head, "the headline names the thing").toMatch(/is waiting for your (partial|full|revision)\./);
  expect.soft(a.left).toBe("Three steps to go");
  const ticked = await page.locator(`${P} [data-tj-tile] [role="checkbox"][aria-checked="true"]`).count();
  expect.soft(ticked, "tiles ticked from what was asked").toBeGreaterThan(0);
  /* something else: a free line of 40 at most, its counter, a suggestion */
  await page.locator(`${P} [data-tj="else-add"]`).click();
  const input = page.locator(`${P} [data-tj="else"] input`);
  expect.soft(await input.getAttribute("maxlength"), "40 characters at most").toBe("40");
  await input.fill("x".repeat(45));
  expect.soft(await input.inputValue(), "the line holds 40").toHaveLength(40);
  expect.soft(await page.locator(`${P} [data-tj="else-count"]`).textContent()).toBe("40/40");
  await page.screenshot({ path: `${DIR}/shots/J4-${kind}-something-else.png` });
  await page.locator(`${P} [data-tj-sug="Author bio"]`).click();
  expect.soft(await page.locator(`${P} [data-tj-tile="else"]`).textContent()).toContain("Author bio");
  /* step 1 confirmed; step 2 Today; step 3 That's right */
  await page.locator(`${P} [data-tj="sent"]`).click();
  expect.soft((await deskRead(page)).left).toBe("Two steps to go");
  await page.locator(`${P} [data-tj-when="today"]`).click();
  await settle(page, 300);
  await page.screenshot({ path: `${DIR}/shots/J4-${kind}-step-three.png` });
  const mid = await deskRead(page);
  expect.soft(mid.glyphs.some((g) => g.pt === "sent"), "You sent it is placed on the line").toBe(true);
  expect.soft(mid.dots, "Today's dots give way").toBe(false);
  await page.locator(`${P} [data-tj="reply-ok"]`).click();
  await settle(page, 1200);
  const ready = await deskRead(page);
  note(`J4.${kind}.ready`, ready);
  /* nothing runs past the steps card, so focusing a button never scrolls the questions column sideways */
  const side = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const q = root.querySelector<HTMLElement>('[data-tws="questions"]')!;
    const card = root.querySelector('[data-tj="steps"]')!.getBoundingClientRect();
    const over = [...root.querySelectorAll<HTMLElement>('[data-tj="steps"] *')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect().right - card.right);
    return { scrollLeft: q.scrollLeft, over: Math.round(Math.max(0, ...over) * 10) / 10 };
  });
  note(`J4.${kind}.side`, side);
  expect.soft(side.scrollLeft, "the questions column is not scrolled sideways").toBe(0);
  expect.soft(side.over, "nothing runs past the steps card").toBeLessThanOrEqual(0.5);
  await page.screenshot({ path: `${DIR}/shots/J4-${kind}-ready.png` });
  expect.soft(ready.primary).toEqual({ text: "Log it", disabled: false });
  expect.soft(ready.left).toBeNull();
  /* Log it: the journey's own save, then the corner card (or the app's own error, the answers kept) */
  const key = await page.locator(`${PG} [data-tws-row][aria-current="true"]`).getAttribute("data-tws-row");
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await page.waitForTimeout(2500);
  const c = await cornerRead(page), toast = await toastText(page);
  note(`J4.${kind}.logged`, { corner: c, toast });
  await page.screenshot({ path: `${DIR}/shots/J4-${kind}-logged.png` });
  if (!c) {
    /* the rules' size limit (or any refusal): the app's error, every answer still on the desk */
    expect.soft(toast ?? "", "the app's existing error").toContain("Couldn’t save that");
    expect.soft(await page.locator(`${P} [data-tj="sent"][aria-pressed="true"]`).count(), "the answers stay").toBe(1);
    return;
  }
  expect.soft(c.title).toBe("Sent");
  expect.soft(c.line).toMatch(/^Your (partial|full|revision) is with .+\.$/);
  expect.soft(c.sub).toMatch(/reply is expected by \d+ \w{3}\.|There’s no reply date yet\./);
  await page.locator('[data-tj="success-undo"]').click();
  await page.waitForTimeout(2500);
  expect.soft(await page.locator(`${PG} [data-tws-row="${key}"]`).count(), "Undo: the task is back on the list").toBe(1);
  expect.soft(await page.locator(`${PG} [data-tj-kind="send"]`).count(), "…and open on the desk").toBe(1);
});

/* ── J5 · answering an offer ─────────────────────────────────────────────────────────────────────────── */
if (want("J5")) test("J5 · the offer desk: the answer, when, the others; yes is full screen; Esc goes back; Undo (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, "offer"))) { note("J5", "no offer on the harness"); test.skip(true, "no offer on the harness"); return; }
  const P = `${PG} [data-tj-kind="offer"]`;
  await expect(page.locator(P)).toBeVisible();
  note("J5.open", await deskRead(page));
  await page.screenshot({ path: `${DIR}/shots/J5-offer-open.png` });
  await page.locator(`${P} [data-tj="answer"] [data-tj-pick="yes"]`).click();
  await page.locator(`${P} [data-tj-when="today"]`).click();
  if (await page.locator(`${P} [data-tj="others"]`).count()) {
    await page.screenshot({ path: `${DIR}/shots/J5-offer-others.png` });
    await page.locator(`${P} [data-tj="others"] [data-tj-pick="no"]`).click();
  }
  await settle(page, 1000);
  const r = await deskRead(page);
  note("J5.ready", r);
  await page.screenshot({ path: `${DIR}/shots/J5-offer-ready.png` });
  expect.soft(r.primary).toEqual({ text: "Log your answer", disabled: false });
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await page.waitForTimeout(2500);
  const full = await page.evaluate(() => {
    const f = document.querySelector('[data-tj="signed"]');
    if (!f) return null;
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="root"]')].find((e) => e.getBoundingClientRect().height > 0)!.getBoundingClientRect();
    const r = f.getBoundingClientRect(), go = f.querySelector('[data-tj="signed-back"]')!, h = f.querySelector("h2")!;
    return { text: (f as HTMLElement).innerText, focus: document.activeElement?.getAttribute("data-tj") ?? null,
      covers: Math.abs(r.top - root.top) < 1 && Math.abs(r.left - root.left) < 1 && Math.abs(r.right - root.right) < 1 && Math.abs(r.bottom - window.innerHeight) < 1,
      goColour: getComputedStyle(go).color, goBg: getComputedStyle(go).backgroundColor, hFont: getComputedStyle(h).fontFamily, hSize: getComputedStyle(h).fontSize };
  });
  note("J5.signed", { full, toast: await toastText(page) });
  await page.screenshot({ path: `${DIR}/shots/J5-offer-yes-full-screen.png` });
  if (!full) { expect.soft(await toastText(page) ?? "").toContain("Couldn’t save that"); return; }
  expect.soft(full.text).toContain("You’re signing with");
  expect.soft(full.covers, "it covers the page below the top bar").toBe(true);
  expect.soft([full.goColour, full.goBg], "Back to my list: navy on white").toEqual(["rgb(42, 58, 82)", "rgb(255, 255, 255)"]);
  expect.soft(full.hFont, "the line in the typewriter face").toMatch(/Special Elite|Courier/i);
  expect.soft(full.focus, "focus on Back to my list").toBe("signed-back");
  await page.keyboard.press("Tab");
  expect.soft(await page.evaluate(() => document.activeElement?.getAttribute("data-tj")), "focus stays inside").toBe("signed-undo");
  await page.keyboard.press("Tab");
  expect.soft(await page.evaluate(() => document.activeElement?.getAttribute("data-tj"))).toBe("signed-back");
  await page.locator('[data-tj="signed-undo"]').click();
  await page.waitForTimeout(2500);
  expect.soft(await page.locator('[data-tj="signed"]').count(), "Undo closes it").toBe(0);
  expect.soft(await page.locator(P).count(), "the offer is back on the desk").toBe(1);
});

/* ── J6 · close or keep waiting ─────────────────────────────────────────────────────────────────────── */
if (want("J6")) test("J6 · the close desk: one decision, three choices; Close it and Give it longer show on the line; Give it longer's corner card; Undo (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, "quiet"))) { note("J6", "no gone-quiet task on the harness"); test.skip(true, "no gone-quiet task"); return; }
  const P = `${PG} [data-tj-kind="close"]`;
  await expect(page.locator(P)).toBeVisible();
  const a = await deskRead(page);
  note("J6.open", a);
  await page.screenshot({ path: `${DIR}/shots/J6-close-open.png` });
  /* RE-POINTED (To-do nudge or close v1 · Phase 2): the headline follows the policy as saved */
  expect.soft(a.head).toMatch(/^(No reply from \S+, and no reply means no|\S+’s reply is overdue|No reply from \S+ yet)\.$/);
  expect.soft(await page.locator(`${P} [data-tj="what"] [data-tj-pick]`).count(), "three choices").toBe(3);
  expect.soft(await page.locator(`${P} .twn2-num`).count(), "no step numbers").toBe(0);
  expect.soft(a.left).toBe("One step to go");
  await page.locator(`${P} [data-tj-pick="close"]`).click();
  await settle(page, 900);
  const c = await deskRead(page);
  note("J6.close", c);
  await page.screenshot({ path: `${DIR}/shots/J6-close-ready.png` });
  expect.soft(c.glyphs.some((g) => g.pt === "closed"), "Closed · Today on the line").toBe(true);
  expect.soft(c.primary).toEqual({ text: "Close the query", disabled: false });
  await page.locator(`${P} [data-tj-pick="replied"]`).click();
  await settle(page, 300);
  expect.soft((await deskRead(page)).primary?.text ?? "").toContain("Record the reply");
  await page.screenshot({ path: `${DIR}/shots/J6-close-replied.png` });
  await page.locator(`${P} [data-tj-pick="wait"]`).click();
  await settle(page, 300);
  await page.screenshot({ path: `${DIR}/shots/J6-close-longer.png` });
  await page.locator(`${P} [data-tj="longer-ok"]`).click();
  await settle(page, 1200);
  const l = await deskRead(page);
  note("J6.longer", l);
  await page.screenshot({ path: `${DIR}/shots/J6-close-longer-ready.png` });
  /* RE-POINTED (v1.1 · Phase 4): "Back on your list" is a plain ring (nothing is added to the query) */
  expect.soft(l.rings, "Back on your list is a ring").toBeGreaterThanOrEqual(1);
  expect.soft(l.primary).toEqual({ text: "Set the reminder", disabled: false });
  /* Give it longer: the flow's own hold (a snooze), then the corner card; Undo restores it */
  const key = await page.locator(`${PG} [data-tws-row][aria-current="true"]`).getAttribute("data-tws-row");
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await page.waitForTimeout(2500);
  const cc = await cornerRead(page);
  note("J6.corner", { corner: cc, toast: await toastText(page) });
  await page.screenshot({ path: `${DIR}/shots/J6-close-corner.png` });
  expect.soft(cc?.title).toBe("Set");
  expect.soft(cc?.line ?? "").toMatch(/^You’re giving .+ longer\.$/);
  expect.soft(cc?.sub ?? "").toMatch(/^This comes back to your list on \d+ \w{3}\.$/);
  if (cc) {
    await page.locator('[data-tj="success-undo"]').click();
    await page.waitForTimeout(2500);
    expect.soft(await page.locator(`${PG} [data-tws-row="${key}"]`).count(), "Undo: the task is back").toBe(1);
  }
});

/* ── J7 · your own task ─────────────────────────────────────────────────────────────────────────────── */
if (want("J7")) test("J7 · your own task: one column, the slip at an angle that straightens; Mark as done stamps it, the corner card, Undo (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, "own"))) { note("J7", "no own task on the harness"); test.skip(true, "no own task"); return; }
  const read = () => page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const slip = root.querySelector<HTMLElement>('[data-tj="slip"]');
    const desk = root.querySelector('[data-tws="desk"]');
    return {
      side: !!desk?.querySelector(".tws-wp"), slip: !!slip, transform: slip ? getComputedStyle(slip).transform : null, w: slip ? Math.round(slip.getBoundingClientRect().width) : null,
      meta: root.querySelector('[data-tj="slip-meta"]')?.textContent ?? null, note: !!root.querySelector('[data-tj="slip"] textarea[aria-label="Note"]'),
      date: root.querySelector('[data-tj="slip-date"]')?.textContent ?? null, stamp: !!root.querySelector('[data-tj="slip-stamp"]'),
      strike: (() => { const t = root.querySelector('[data-tj="slip"] .tws-ott'); return t ? getComputedStyle(t).textDecorationLine : null; })(),
    };
  });
  const a = await read();
  note("J7.open", { ...a, desk: await deskRead(page) });
  await page.screenshot({ path: `${DIR}/shots/J7-own-open.png` });
  expect.soft(a.side, "no card column").toBe(false);
  expect.soft(a.transform ?? "", "the slip sits at an angle").not.toBe("none");
  expect.soft(a.meta ?? "").toMatch(/^Added .+ · \d+ days? on your list · /);
  expect.soft(a.note, "the note, editable in place").toBe(true);
  expect.soft(a.date ?? "").toMatch(/^(Add a date|Change the date)$/);
  await page.locator(`${PG} [data-tj="slip"]`).hover();
  await page.waitForTimeout(600);
  expect.soft((await read()).transform, "straight on hover").toBe("none");
  const key = await page.locator(`${PG} [data-tws-row][aria-current="true"]`).getAttribute("data-tws-row");
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await page.waitForTimeout(1500);
  const b = await read();
  const cc = await cornerRead(page);
  note("J7.done", { ...b, corner: cc });
  await page.screenshot({ path: `${DIR}/shots/J7-own-done.png` });
  /* RE-POINTED (v1.1): the Done stamp is the success screen's, no longer on the slip as well */
  expect.soft(b.stamp, "no stamp on the slip").toBe(false);
  expect.soft(b.strike, "the words strike through").toBe("line-through");
  expect.soft(cc?.title).toBe("Done");
  expect.soft(cc?.line).toBe("Ticked off.");
  expect.soft(cc?.sub ?? "").toMatch(/^(None|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|\d+) of your own tasks left\.$/);
  if (cc) {
    await page.locator('[data-tj="success-undo"]').click();
    await page.waitForTimeout(2500);
    expect.soft(await page.locator(`${PG} [data-tws-row="${key}"]`).count(), "Undo: the task is back").toBe(1);
  }
});

/* ── J9 · the fit: every desk at the three sizes; the page never scrolls; the send desk's step three first ─── */
const fitRead = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const sc = root.closest<HTMLElement>(".wpg-scroll");
  const desk = root.querySelector('[data-tws="desk"]');
  const q = desk?.querySelector<HTMLElement>('[data-tws="questions"]'), foot = desk?.querySelector('[data-tws="footer"]'), wp = desk?.querySelector<HTMLElement>(".tws-wp");
  return {
    pageScrolls: sc ? sc.scrollHeight - sc.clientHeight > 1 && sc.scrollTop < sc.scrollHeight - sc.clientHeight - 1 : null,
    qOver: q ? q.scrollHeight - q.clientHeight : null, wpW: wp ? Math.round(wp.getBoundingClientRect().width) : null,
    footBottom: foot ? Math.round(foot.getBoundingClientRect().bottom) : null, vh: window.innerHeight,
    deskBottom: desk ? Math.round(desk.getBoundingClientRect().bottom) : null,
  };
});
if (want("J9")) for (const vp of SIZES) test(`J9 · the fit at ${vp.width}×${vp.height}: every desk, the send desk with step three open first`, async ({ page }) => {
  await openList(page, vp);
  const out: Record<string, unknown> = {};
  for (const kind of ["send", "rr", "offer", "nudge", "quiet", "own"]) {
    if (!(await openKind(page, kind))) { out[kind] = "none on the harness"; continue; }
    await pin(page);
    if (kind === "send" || kind === "rr") {
      /* the tallest: step three open */
      await page.locator(`${PG} [data-tj="sent"]`).click();
      await page.locator(`${PG} [data-tj-when="today"]`).click();
      await settle(page, 500);
    }
    const f = await fitRead(page);
    out[kind] = f;
    await page.screenshot({ path: `${DIR}/shots/J9-${kind}-${vp.width}.png` });
    expect.soft(f.footBottom!, `${kind}: the footer is on screen`).toBeLessThanOrEqual(vp.height);
    if (vp.width < 1400 && f.wpW != null) expect.soft(f.wpW, `${kind}: the card column no narrower than 380px`).toBeGreaterThanOrEqual(380);
  }
  note(`J9.${vp.width}`, out);
});
