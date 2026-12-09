/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68 (8 Dec; design-refs/submission-packages-v68) — THE BRIEF'S FOUR CHECKS, measured on the rendered
 * page at 1288 and 1680, on several packages (seed-ms-1's live list) and on one (its Retired tab).
 *   C1 the hawk: the same distance from the card's top and right edges for every package (one not sent, one with no
 *      letter, a retired one included); the header the same height for all; no button over the hawk.
 *   C2 one h1 "Submission packages" in Special Elite; the line under it on one line; one filled button beside the heading;
 *      "My packages" and "Package performance" compute to the same font.
 *   C3 after scrolling 600px with a long package open: the list and the open package's header in view; the heading and
 *      the tabs not.
 *   C4 nothing overflows sideways; How it works opens and returns focus to its link; the dashed card opens the New
 *      drawer; `?tab=tracking` lands on Package performance.
 * The fixture: firebase-admin on the emulator only (as pk67.measure): an unsent package and one with no letter on
 * seed-ms-1, seed-pkg-3 in use, and — so C3 has a long package to scroll — 14 more queries on seed-pkg-1 (copies of
 * one of its own, ids pk68-q-*); all put back in the same run (asserted). PK68_SHOTS=<dir> keeps screenshots.
 * ⚠️ The hawk's 36px / 22px are the reference's CSS offsets (`.z-split>.z-hh{right:22px;top:-36px}`), so they are
 * measured from the card's inner (padding) edge — 1px inside its border.
 *
 * Run: npm run e2e:emu -- tests/e2e/pk68.measure.ts --project=measure --workers=1
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

const SHOTS = process.env.PK68_SHOTS ?? "";
test.describe.configure({ mode: "default" });
test.setTimeout(300_000);

const WIDTHS = [1288, 1680];
const HEIGHT = 900;
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const MS = "seed-ms-1";

const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string; docs: Record<string, Record<string, unknown>> };
const UID = HARNESS.uid;
const PKG = (id: string) => `users/${UID}/packages/${id}`;
const MS_DOC = `users/${UID}/manuscripts/${MS}`;
const IN_USE = "seed-pkg-3", RETIRED = "seed-pkg-2", LONG = "seed-pkg-1";
const UNSENT_ID = "pk68-unsent", NOLETTER_ID = "pk68-noletter";
const EXTRA_Q = Array.from({ length: 14 }, (_, k) => `pk68-q-${k}`);
const Q_DOC = (id: string) => `users/${UID}/queries/${id}`;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("pk68.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "pk68") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "pk68");
  adm = { db: getFirestore(app), FieldValue };
  return adm;
}
let wasActive: unknown;
test.beforeAll(async () => {
  const { db } = admin();
  wasActive = (await db.doc(MS_DOC).get()).data()?.activePackageId;
  const unsent = { ...(HARNESS.docs[PKG(IN_USE)] as Record<string, unknown>) };
  delete unsent.firstSentAt;
  await db.doc(PKG(UNSENT_ID)).set({ ...unsent, id: UNSENT_ID, packageName: "Spring round", createdDate: "2026-11-02T10:00:00.000Z" });
  await db.doc(PKG(NOLETTER_ID)).set({ ...unsent, id: NOLETTER_ID, packageName: "Letter still to come", queryLetterVersionId: "", createdDate: "2026-11-03T10:00:00.000Z" });
  await db.doc(MS_DOC).update({ activePackageId: IN_USE });
  const [qk, q] = Object.entries(HARNESS.docs).find(([k, v]) => k.startsWith(`users/${UID}/queries/`) && (v as { packageId?: string }).packageId === LONG)!;
  if (!q) throw new Error(`no query on ${LONG} in the harness (${qk})`);
  for (const id of EXTRA_Q) await db.doc(Q_DOC(id)).set({ ...(q as Record<string, unknown>), id });
});
test.afterAll(async () => {
  const { db, FieldValue } = admin();
  await db.doc(PKG(UNSENT_ID)).delete();
  await db.doc(PKG(NOLETTER_ID)).delete();
  await db.doc(MS_DOC).update({ activePackageId: wasActive === undefined ? FieldValue.delete() : wasActive });
  for (const id of EXTRA_Q) await db.doc(Q_DOC(id)).delete();
  const qLeft = (await Promise.all(EXTRA_Q.map((id) => db.doc(Q_DOC(id)).get()))).filter((x) => x.exists).length;
  expect(qLeft, "the 14 added queries deleted").toBe(0);
  const back = (await db.doc(MS_DOC).get()).data()?.activePackageId;
  const left = [(await db.doc(PKG(UNSENT_ID)).get()).exists, (await db.doc(PKG(NOLETTER_ID)).get()).exists];
  console.log("[pk68 fixture put back]", JSON.stringify({ activePackageId: back, was: wasActive, left }));
  expect(back, "activePackageId put back").toEqual(wasActive);
  expect(left, "the two added packages deleted").toEqual([false, false]);
});

async function open(page: Page, route: string, size: { width: number; height: number }) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, route, size);
  await expect(page.locator(`${ROOT} [data-pk65="workspace"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(`${ROOT} [data-pk62="open"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}
const vis = (page: Page, sel: string) => page.locator(`${ROOT} ${sel}`).locator("visible=true").first();
const SCROLLER = `(() => { let p = [...document.querySelectorAll("${ROOT}")].find((x) => x.getClientRects().length)?.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement; return p; })()`;
const scrollTo = (page: Page, y: number) => page.evaluate(`(${SCROLLER}).scrollTop = ${y}`);

/** the hawk against the card, the header's height, any header button over the hawk */
const hawk = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const card = el.querySelector<HTMLElement>('[data-pk68="card"]')!, img = card.querySelector<HTMLElement>(':scope > [data-pk68="hawk"]');
  const head = el.querySelector<HTMLElement>('[data-pk62="open"] [data-pk68="head"]')!;
  /* the card's padding box: the reference's offsets are CSS `top` / `right` on an absolutely placed child */
  const b = card.getBoundingClientRect(), c = { top: b.top + card.clientTop, right: b.left + card.clientLeft + card.clientWidth };
  const r1 = (n: number) => Math.round(n * 10) / 10;
  if (!img || !img.getClientRects().length) return { shown: false } as const;
  const i = img.getBoundingClientRect(), h = head.getBoundingClientRect();
  const over = [...head.querySelectorAll<HTMLElement>("button")].filter((b) => {
    const r = b.getBoundingClientRect();
    return !(r.right <= i.left + 0.5 || r.left >= i.right - 0.5 || r.bottom <= i.top + 0.5 || r.top >= i.bottom - 0.5);
  }).map((b) => b.textContent);
  return {
    shown: true, id: el.querySelector<HTMLElement>('[data-pk62="open"]')!.dataset.pk62Id, top: r1(i.top - c.top), right: r1(c.right - i.right), h: r1(i.height),
    feetOnHead: r1(i.bottom - h.bottom), headH: r1(h.height), transform: getComputedStyle(img).transform, alt: img.getAttribute("alt"), over,
    buttons: [...head.querySelectorAll<HTMLElement>("button")].map((b) => b.textContent),
  };
}, ROOT);

/* ══ C1 — the hawk, the header ══ */
for (const width of WIDTHS) {
  test(`C1 the hawk and the header at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    const got: Record<string, Awaited<ReturnType<typeof hawk>>> = {};
    const ids = await page.evaluate((root) => [...[...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!
      .querySelectorAll<HTMLElement>('[data-pk68="card"] [data-pk62-row]')].map((b) => b.dataset.pk62Row!), ROOT);
    for (const id of ids) {
      await scrollTo(page, 0);
      await vis(page, `[data-pk62-row="${id}"]`).click();
      await page.waitForTimeout(400);
      await scrollTo(page, 0); await page.waitForTimeout(150);
      got[id] = await hawk(page);
    }
    await vis(page, '[data-pk67="tab"][data-k="ret"]').click();
    await page.waitForTimeout(500); await scrollTo(page, 0); await page.waitForTimeout(150);
    got[`${RETIRED} (retired)`] = await hawk(page);
    await shot(page, `c1-${width}-retired`);
    console.log(`[C1 ${width}]`, JSON.stringify(got));
    expect(ids, "the fixture's packages are listed").toEqual(expect.arrayContaining([UNSENT_ID, NOLETTER_ID, LONG, IN_USE]));
    for (const [k, r] of Object.entries(got)) {
      expect(r.shown, `${k}: the hawk shows`).toBe(true);
      if (!r.shown) continue;
      expect([r.top, r.right, r.h, r.feetOnHead], `${k}: 36px above the card's inner edge, 22px in, 132px, feet on the header's edge`).toEqual([-36, 22, 132, 0]);
      expect(r.headH, `${k}: the header is 96px`).toBe(96);
      expect(r.transform, `${k}: not flipped`).toBe("none");
      expect(r.alt, `${k}: decorative`).toBe("");
      expect(r.over, `${k}: no button over the hawk`).toEqual([]);
    }
  });
}

/* ══ C2 — the heading ══ */
for (const width of WIDTHS) {
  test(`C2 the heading at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    await shot(page, `c2-${width}`);
    const r = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const h1s = [...el.querySelectorAll<HTMLElement>("h1")].filter((x) => x.getClientRects().length);
      const sub = el.querySelector<HTMLElement>('[data-pk68="sub"]')!, top = el.querySelector<HTMLElement>('[data-pk68="top"]')!;
      const rg = document.createRange(); rg.selectNodeContents(sub);
      const lines = new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size;
      const filled = [...top.querySelectorAll<HTMLElement>("button")].filter((b) => { const bg = getComputedStyle(b).backgroundColor; return bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent"; });
      const f = (s: string) => { const e = el.querySelector<HTMLElement>(s)!, cs = getComputedStyle(e); return [cs.fontFamily, cs.fontSize, cs.fontWeight, cs.lineHeight].join(" | "); };
      const nw = el.querySelector<HTMLElement>('[data-pk68="new"]')!.getBoundingClientRect(), h1 = h1s[0].getBoundingClientRect(), sb = sub.getBoundingClientRect();
      return {
        h1s: h1s.length, text: h1s[0].textContent, face: getComputedStyle(h1s[0]).fontFamily, size: getComputedStyle(h1s[0]).fontSize,
        subLines: lines, subGap: Math.round((sb.top - h1.bottom) * 10) / 10, filled: filled.map((b) => b.textContent), newH: nw.height,
        centred: Math.round(((nw.top + nw.bottom) / 2 - (h1.top + sb.bottom) / 2) * 10) / 10,
        mine: f('[data-pk68="mine"]'), perf: f('[data-pk67="perf"] h2'),
        /* "My packages" 34px under the line; the tablist 4px under "My packages" (the brief's B) */
        mineGap: Math.round((el.querySelector<HTMLElement>('[data-pk68="mine"]')!.getBoundingClientRect().top - sb.bottom) * 10) / 10,
        tabsGap: Math.round((el.querySelector<HTMLElement>('[data-pk68="tabs-row"]')!.getBoundingClientRect().top - el.querySelector<HTMLElement>('[data-pk68="mine"]')!.getBoundingClientRect().bottom) * 10) / 10,
        /* every rule that sets the heading's margin, in sheet order — so a stray reset names itself */
        mineRules: (() => {
          const h = el.querySelector<HTMLElement>('[data-pk68="mine"]')!, out: string[] = [];
          const walk = (rules: CSSRuleList) => { for (const r of [...rules]) {
            if (r instanceof CSSStyleRule) { try { if (h.matches(r.selectorText) && /margin/.test(r.style.cssText)) out.push(`${r.selectorText} { ${r.style.cssText.match(/margin[^;]*;/g)?.join(" ")} }`); } catch { /* */ } }
            else if ("cssRules" in r) walk((r as CSSGroupingRule).cssRules);
          } };
          for (const sh of [...document.styleSheets]) { try { walk(sh.cssRules); } catch { /* */ } }
          return out;
        })(),
      };
    }, ROOT);
    console.log(`[C2 ${width}]`, JSON.stringify(r));
    expect([r.h1s, r.text], "one h1, Submission packages").toEqual([1, "Submission packages"]);
    expect(r.face, "Special Elite").toMatch(/^"?Special Elite/);
    expect(r.size).toBe("30px");
    expect(r.subLines, "the line under it is one line").toBe(1);
    expect(r.filled, "one filled button beside the heading").toEqual(["+ New package"]);
    expect(r.newH).toBe(38);
    expect(Math.abs(r.centred), "centred against the heading and the line as one block").toBeLessThanOrEqual(1);
    expect(r.mine, "My packages and Package performance compute to the same font").toBe(r.perf);
    expect(Math.abs(r.mineGap - 34), `My packages 34px under the line (${r.mineGap}; ${r.mineRules.join(" | ")})`).toBeLessThanOrEqual(1);
    expect(Math.abs(r.tabsGap - 4), `the tabs 4px under My packages (${r.tabsGap})`).toBeLessThanOrEqual(1);
  });
}

/* ══ C3 — what stays put ══ */
for (const width of WIDTHS) {
  test(`C3 after 600px of scroll at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    await vis(page, `[data-pk62-row="${LONG}"]`).click();
    await page.waitForTimeout(500);
    await scrollTo(page, 0); await page.waitForTimeout(150);
    await scrollTo(page, 600); await page.waitForTimeout(300);
    await shot(page, `c3-${width}`);
    const r = await page.evaluate(([root, sc]) => {
      const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
      const port = ((0, eval)(sc as string) as HTMLElement), p = port.getBoundingClientRect();
      const at = (s: string) => { const r = el.querySelector<HTMLElement>(s)!.getBoundingClientRect(); return { t: Math.round(r.top - p.top), b: Math.round(r.bottom - p.top) }; };
      return { y: port.scrollTop, list: at('[data-pk62="list"]'), head: at('[data-pk62="open"] [data-pk68="head"]'), top: at('[data-pk68="top"]'), tabs: at('[data-pk68="tabs-row"]'),
        hawk: at('[data-pk68="hawk"]'), portH: Math.round(p.height) };
    }, [ROOT, SCROLLER]);
    console.log(`[C3 ${width}]`, JSON.stringify(r));
    expect(r.y, "scrolled 600px").toBe(600);
    expect(r.head.t, "the open package's header is at the top").toBe(0);
    expect(r.list.t >= 0 && r.list.t < r.portH, "the list is in view").toBe(true);
    expect(r.top.b, "the heading has scrolled away").toBeLessThanOrEqual(0);
    expect(r.tabs.b, "the tabs have scrolled away").toBeLessThanOrEqual(0);
  });
}

/* ══ C4 — sideways, How it works, the dashed card, ?tab=tracking ══ */
for (const width of WIDTHS) {
  test(`C4 overflow, How it works, the dashed card, tracking at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    const side = () => page.evaluate((sc) => { const p = (0, eval)(sc as string) as HTMLElement; return [p.scrollWidth - p.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth]; }, SCROLLER);
    const live = await side();
    await vis(page, '[data-pk67="tab"][data-k="ret"]').click(); await page.waitForTimeout(400);
    const ret = await side();
    await vis(page, '[data-pk67="tab"][data-k="live"]').click(); await page.waitForTimeout(400);
    /* How it works, there and back by its own Back button */
    await vis(page, '[data-pk68="how"]').click();
    await expect(vis(page, '[data-pk65="landing"]')).toBeVisible();
    const how = await side();
    await vis(page, '[data-pk65="back"]').click();
    await page.waitForTimeout(600);
    const focus = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.pk68 ?? null);
    /* the dashed card opens the New drawer */
    await vis(page, '[data-pk68="list-new"]').click();
    await page.waitForTimeout(500);
    const drawer = await page.locator('[role="dialog"]').locator("visible=true").first().textContent().catch(() => null);
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    /* ?tab=tracking */
    await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
    await openRoute(page, `${ROUTE}?tab=tracking`, { width, height: HEIGHT });
    await expect(vis(page, '[data-pk67="perf"]')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    const tr = await page.evaluate(([root, sc]) => {
      const port = (0, eval)(sc as string) as HTMLElement, p = port.getBoundingClientRect();
      const e = [...document.querySelectorAll<HTMLElement>(`${root} [data-pk67="perf"]`)].find((x) => x.getClientRects().length)!.getBoundingClientRect();
      return { top: Math.round(e.top - p.top), bottom: Math.round(e.bottom - p.top), end: port.scrollHeight - port.clientHeight - port.scrollTop, portH: port.clientHeight, y: port.scrollTop };
    }, [ROOT, SCROLLER]);
    console.log(`[C4 ${width}]`, JSON.stringify({ live, ret, how, focus, drawer: drawer?.slice(0, 60), tracking: tr }));
    for (const [k, v] of Object.entries({ live, ret, how })) expect(v, `${k}: nothing sideways (sheet, window)`).toEqual([0, 0]);
    expect(focus, "focus is back on How it works").toBe("how");
    expect(drawer ?? "", "the dashed card opens New package").toContain("New package");
    expect(tr.y, "?tab=tracking scrolled").toBeGreaterThan(0);
    if (tr.end > 1) expect(Math.abs(tr.top), "?tab=tracking lands on Package performance").toBeLessThan(40);
    else expect([tr.top > -1, tr.bottom <= tr.portH + 1], "at the page end, the whole section in view").toEqual([true, true]);
  });
}
