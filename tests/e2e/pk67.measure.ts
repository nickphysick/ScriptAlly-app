/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v67 — a plain title row with the hawk, Live / Retired as tabs, and Package performance as a table
 * (design-refs/submission-packages-v67). Measured on the emulator's built bundle.
 *
 *   npm run e2e:emu -- tests/e2e/pk67.measure.ts --project=measure --workers=1
 *
 * Fixture: the committed harness snapshot, plus three states it does not have, written with firebase-admin to the
 * EMULATOR only (rules do not apply) before the first test and put back after the last, in the same run:
 *   seed-ms-1      four packages, every one sent, one retired (seed-pkg-2), none in use (its activePackageId names no
 *                  package). This run adds `pk67-unsent` (a letter and a version, never sent) and `pk67-noletter` (no
 *                  letter), and points activePackageId at seed-pkg-3 (in use) — "several".
 *                  "One package" is seed-ms-1's Retired tab: one tile, one open package (no manuscript has exactly one).
 *   msv12-ms       three live packages and none retired: the Retired tab must be absent
 *   cv25-ms-empty  day one
 *
 *   T1  no ExplainerCard and no hidden h1; exactly one h1, "Your packages", computed Special Elite
 *   T2  the hawk: flipped, its whole box visible (no ancestor clips it), 16px or more below the top of the sheet, its feet
 *       about level with the row's bottom, the title about 24px to its right, overlapping neither the title nor the buttons
 *   T3  exactly one filled button in the row; How it works has no background or border; neither overlaps the title; the
 *       two sit together, beside the title or wrapped beneath it as a pair (also at 900, where they wrap)
 *   T4  a tablist on a 1px line the width of the content; Retired absent with none retired; selecting it shows v65's
 *       retired list; arrow keys move; the chips' counts match the lists
 *   T5  the workspace's top 28px below the tab line; Package performance 64px below the workspace
 *   T6  after scrolling, the list has not moved; neither the title row nor the open package's header is stuck
 *   T7  six columns in order; one row per package including retired; bar fills are STAGE_COLOURS' and sum to Sent; "{asked}
 *       of {sent}" equals the open package's figure; the in-use and unsent rows read as the brief says
 *   T8  each of the three headings re-orders by v63's rule; sent above unsent; aria-sort follows
 *   T9  a live name opens its package above; a retired name is not a control; ?tab=tracking lands on the section
 *   T10 How it works from the link, back by button, Escape and browser Back: scroll and open package kept, focus on the link
 *   T11 nothing overflows sideways (sheet, window, the table inside its card) in any state at any of the four widths
 *
 * PK67_SHOTS=<dir> keeps screenshots. PK67_BREAK=all (or a comma list of BREAKS keys) plants each break in its own test;
 * every planted test must go red.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";
import { STAGE_COLOURS } from "../../src/lib/stageColours";

const SHOTS = process.env.PK67_SHOTS ?? "";
const BREAK = process.env.PK67_BREAK ?? "";
/* independent tests: one red does not hide the rest. A red restarts the worker, which runs afterAll (put back) and then
   beforeAll (write again) — both idempotent; the last afterAll is the one that leaves the account as it was. */
test.describe.configure({ mode: "default" });
test.setTimeout(300_000);

const WIDTHS = [1280, 1400, 1512, 1680];
const HEIGHT = 900;
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const NO_RETIRED = "msv12-ms";
const EMPTY = "cv25-ms-empty";

const BREAKS: Record<string, string> = {
  t1face: ".pk65 .pk67-ph .pk67-h1 { font-family: Georgia, serif !important; }",
  t2flip: ".pk65 .pk67-hk { transform: none !important; }",
  t2clip: ".pk65 .pk67-ph { overflow: hidden !important; }",
  t2top: ".pk65 .pk67-ph { margin-top: 20px !important; }",
  t3fill: ".pk65 .pk67-how { background: #fff !important; box-shadow: inset 0 0 0 1.5px #2a3a52 !important; }",
  t3overlap: ".pk65 .pk67-pa { position: absolute !important; left: 100px; top: 0; }",
  t4line: ".pk65 .pk67-pt { border-bottom-width: 3px !important; }",
  t5gap: ".pk65 .pk67-pt + .pk65-dk { margin-top: 8px !important; }",
  t6stick: ".pk65 .pk67-ph { position: sticky !important; top: 0; z-index: 9; background: #fff; }",
  t7fill: ".pk65 .pk67-bar .pk65-sg { --sg-bg: #cccccc !important; }",
  t8order: ".pk65 .pk67-pft tbody { display: flex !important; flex-direction: column-reverse !important; }",
  t9land: ".pk65 [data-pk67='perf'] { scroll-margin-top: 400px !important; margin-bottom: 1400px !important; }",
  t10back: ".pk65 [data-pk65='back'] { display: none !important; }",
  t11side: ".pk65 .pk67-pft { min-width: 3000px !important; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");
const variants = (...k: string[]): string[][] => { const on = keys.filter((x) => k.includes(x)); return on.length ? on.map((x) => [x]) : [[]]; };
const tag = (v: string[]) => (v.length ? ` [break: ${v.join(",")}]` : "");

/* ── the fixture: firebase-admin on the emulator (rules do not apply), written once and put back once ── */
const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string; docs: Record<string, Record<string, unknown>> };
const UID = HARNESS.uid;
const PKG = (id: string) => `users/${UID}/packages/${id}`;
const MS_DOC = `users/${UID}/manuscripts/${EVERYDAY}`;
const IN_USE = "seed-pkg-3";
const UNSENT_ID = "pk67-unsent", NOLETTER_ID = "pk67-noletter";
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("pk67.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "pk67") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "pk67");
  adm = { db: getFirestore(app), FieldValue };
  return adm;
}
let wasActive: unknown;
test.beforeAll(async () => {
  const { db } = admin();
  wasActive = (await db.doc(MS_DOC).get()).data()?.activePackageId;
  const base = HARNESS.docs[PKG(IN_USE)];
  const unsent = { ...(base as Record<string, unknown>) };
  delete unsent.firstSentAt;
  await db.doc(PKG(UNSENT_ID)).set({ ...unsent, id: UNSENT_ID, packageName: "Spring round", createdDate: "2026-11-02T10:00:00.000Z" });
  await db.doc(PKG(NOLETTER_ID)).set({ ...unsent, id: NOLETTER_ID, packageName: "Letter still to come", queryLetterVersionId: "", createdDate: "2026-11-03T10:00:00.000Z" });
  await db.doc(MS_DOC).update({ activePackageId: IN_USE });
});
test.afterAll(async () => {
  const { db, FieldValue } = admin();
  await db.doc(PKG(UNSENT_ID)).delete();
  await db.doc(PKG(NOLETTER_ID)).delete();
  await db.doc(MS_DOC).update({ activePackageId: wasActive === undefined ? FieldValue.delete() : wasActive });
  const back = (await db.doc(MS_DOC).get()).data()?.activePackageId;
  const left = [(await db.doc(PKG(UNSENT_ID)).get()).exists, (await db.doc(PKG(NOLETTER_ID)).get()).exists];
  console.log("[pk67 fixture put back]", JSON.stringify({ activePackageId: back, was: wasActive, left }));
  /* ⚠️ a run that cannot put the fixture back fails loudly */
  expect(back, "activePackageId put back").toEqual(wasActive);
  expect(left, "the two added packages deleted").toEqual([false, false]);
});

/* ── the page ── */
async function open(page: Page, route: string, ms: string, size: { width: number; height: number }, css = "") {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  if (css) await page.addInitScript((c) => {
    const add = () => { const s = document.createElement("style"); s.textContent = c as string; document.head.appendChild(s); };
    if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
  }, css);
  await openRoute(page, route, size);
  await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(`${ROOT} [data-pk65="landing"], ${ROOT} [data-pk65="workspace"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}
const vis = (page: Page, sel: string) => page.locator(`${ROOT} ${sel}`).locator("visible=true").first();
const retiredTab = async (page: Page) => { await vis(page, '[data-pk67="tab"][data-k="ret"]').click(); await page.waitForTimeout(500); };
/** the page's scroller: the nearest ancestor of the page root that scrolls — its box is the sheet */
const SCROLLER = `(() => { let p = [...document.querySelectorAll("${ROOT}")].find((x) => x.getClientRects().length)?.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement; return p; })()`;
const scrollTo = (page: Page, y: number) => page.evaluate(`(${SCROLLER}).scrollTop = ${y}`);
const scrollTop = (page: Page) => page.evaluate(`(${SCROLLER}).scrollTop`) as Promise<number>;
/** a box relative to the sheet (the scroller's box) */
const box = (page: Page, sel: string) => page.evaluate(([s, sc]) => {
  const el = [...document.querySelectorAll<HTMLElement>(`${"[data-pk62='page']"} ${s}`)].find((x) => x.getClientRects().length);
  if (!el) return null;
  const p = ((0, eval)(sc as string) as HTMLElement).getBoundingClientRect(), r = el.getBoundingClientRect();
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return { t: r1(r.top - p.top), b: r1(r.bottom - p.top), l: r1(r.left - p.left), r: r1(r.right - p.left), w: r1(r.width), h: r1(r.height) };
}, [sel, SCROLLER]);
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

const STATES: { k: string; ms: string; then?: (p: Page) => Promise<void> }[] = [
  { k: "several", ms: EVERYDAY },
  { k: "one (Retired tab)", ms: EVERYDAY, then: retiredTab },
];

/* ══ T1 T2 T3 — the title row ══ */
const titleRow = (page: Page) => page.evaluate(([root, sc]) => {
  const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
  const sheet = ((0, eval)(sc as string) as HTMLElement).getBoundingClientRect();
  const R = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
  const hit = (a: ReturnType<typeof R>, z: ReturnType<typeof R>) => !(a.r <= z.l + 0.5 || a.l >= z.r - 0.5 || a.b <= z.t + 0.5 || a.t >= z.b - 0.5);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const h1s = [...el.querySelectorAll<HTMLElement>("h1")].filter((x) => x.getClientRects().length);
  const row = el.querySelector<HTMLElement>('[data-pk67="title-row"]')!;
  const img = row.querySelector<HTMLElement>('[data-pk67="hawk"]')!, h1 = row.querySelector<HTMLElement>("h1")!;
  const how = row.querySelector<HTMLElement>('[data-pk65="how"]')!, nw = row.querySelector<HTMLElement>('[data-pk65="new"]')!;
  const i = R(img), t = R(h1), a = R(how), n = R(nw), rw = R(row);
  /* the title's own text box (an h1 is a block; its glyphs are what the hawk must not touch) */
  const rg = document.createRange(); rg.selectNodeContents(h1); const tt = rg.getBoundingClientRect();
  const text = { l: tt.left, r: tt.right, t: tt.top, b: tt.bottom, w: tt.width, h: tt.height };
  const clippedBy: string[] = [];
  for (let p = img.parentElement; p; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.overflowX === "visible" && cs.overflowY === "visible" && cs.clipPath === "none") continue;
    const z = R(p);
    if (i.l < z.l - 0.5 || i.r > z.r + 0.5 || i.t < z.t - 0.5 || i.b > z.b + 0.5) clippedBy.push(p.tagName.toLowerCase() + "." + [...p.classList].join("."));
  }
  const filled = [...row.querySelectorAll<HTMLElement>("button")].filter((b) => { const bg = getComputedStyle(b).backgroundColor; return bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent"; }).length;
  const hs = getComputedStyle(how);
  return {
    h1s: h1s.length, h1Text: h1s[0]?.textContent ?? null, h1Face: h1s[0] ? getComputedStyle(h1s[0]).fontFamily : null, h1Size: h1s[0] ? parseFloat(getComputedStyle(h1s[0]).fontSize) : null,
    hiddenH1: el.querySelectorAll('h1.pk65-sr, [data-pk65="h1"]').length, card: el.querySelectorAll('[data-mex="card"], .mex').length,
    transform: getComputedStyle(img).transform, alt: img.getAttribute("alt"), hawkH: r1(i.h), fromSheet: r1(i.t - sheet.top),
    feet: r1(i.b - rw.b), titleGap: r1(text.l - i.r), clippedBy,
    hitTitle: hit(i, text), hitHow: hit(i, a), hitNew: hit(i, n), howOverTitle: hit(a, text), newOverTitle: hit(n, text),
    filled, howBg: hs.backgroundColor, howBorder: hs.borderTopWidth, howShadow: hs.boxShadow, howColour: hs.color, howWeight: hs.fontWeight, howSize: parseFloat(hs.fontSize),
    newH: r1(n.h), pair: Math.abs((a.t + a.h / 2) - (n.t + n.h / 2)) <= 3 && n.l >= a.r, pairGap: r1(n.l - a.r),
    beside: a.l >= text.r && Math.abs((a.t + a.h / 2) - (t.t + t.h / 2)) <= 12, beneath: a.t >= t.b - 0.5,
    rowSticky: getComputedStyle(row).position,
  };
}, [ROOT, SCROLLER]);
for (const width of [...WIDTHS, 900]) for (const st of STATES) for (const v of variants("t1face", "t2flip", "t2clip", "t2top", "t3fill", "t3overlap")) {
  if (width === 900 && st.k !== "several") continue;
  test(`T1 T2 T3 the title row at ${width}, ${st.k}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, st.ms, { width, height: HEIGHT }, broken(...v));
    if (st.then) await st.then(page);
    await scrollTo(page, 0); await page.waitForTimeout(150);
    const r = await titleRow(page);
    console.log(`[T1-3 ${width} ${st.k}${tag(v)}]`, JSON.stringify(r));
    await shot(page, `t123-${width}-${st.k.replace(/\W+/g, "-")}`);
    /* T1 */
    expect(r.card, "no ExplainerCard").toBe(0);
    expect(r.hiddenH1, "no hidden h1").toBe(0);
    expect(r.h1s, "exactly one h1").toBe(1);
    expect(r.h1Text).toBe("Your packages");
    expect(r.h1Face, "Special Elite").toMatch(/^"?Special Elite/);
    expect(r.h1Size).toBe(30);
    /* T2 */
    expect(r.transform, "flipped").toBe("matrix(-1, 0, 0, 1, 0, 0)");
    expect(r.alt, "decorative").toBe("");
    expect(Math.abs(r.hawkH - 104), "104px tall").toBeLessThanOrEqual(0.5);
    expect(r.clippedBy, "clipped by nothing").toEqual([]);
    expect(r.fromSheet, "16px or more below the top of the sheet").toBeGreaterThanOrEqual(16);
    expect(Math.abs(r.feet), "feet about level with the row's bottom").toBeLessThanOrEqual(4);
    expect(Math.abs(r.titleGap - 24), "the title about 24px to its right").toBeLessThanOrEqual(3);
    expect([r.hitTitle, r.hitHow, r.hitNew], "the hawk over the title or a button").toEqual([false, false, false]);
    /* T3 */
    expect(r.filled, "one filled button").toBe(1);
    expect(r.howBg, "How it works: no fill").toBe("rgba(0, 0, 0, 0)");
    expect(r.howBorder, "How it works: no border").toBe("0px");
    expect(r.howShadow, "How it works: no ring").toBe("none");
    expect([r.howColour, r.howWeight, r.howSize]).toEqual(["rgb(42, 58, 82)", "600", 15]);
    expect(r.newH, "+ New package 40px").toBe(40);
    expect([r.howOverTitle, r.newOverTitle], "a control over the title").toEqual([false, false]);
    expect(r.pair, "How it works and + New package side by side, 18px apart").toBe(true);
    expect(Math.abs(r.pairGap - 18)).toBeLessThanOrEqual(0.5);
    expect(r.beside || r.beneath, "beside the title or wrapped beneath it").toBe(true);
    if (width === 900) console.log(`[T3 900] the pair ${r.beneath ? "wrapped beneath the title" : "sat beside the title"}`);
  });
}

/* ══ T4 — the tabs ══ */
const tabs = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const list = el.querySelector<HTMLElement>('[role="tablist"]')!;
  const ts = [...list.querySelectorAll<HTMLElement>('[role="tab"]')];
  const desk = el.querySelector<HTMLElement>('[data-pk62="desk"]')!.getBoundingClientRect();
  const row = el.querySelector<HTMLElement>('[data-pk67="title-row"]')!.getBoundingClientRect();
  const lr = list.getBoundingClientRect();
  const sel = ts.find((t) => t.getAttribute("aria-selected") === "true")!;
  const ul = getComputedStyle(sel, "::after");
  return {
    tablists: el.querySelectorAll('[role="tablist"]').length, label: list.getAttribute("aria-label"),
    tabs: ts.map((t) => ({ k: t.dataset.k, text: t.firstChild?.textContent, n: Number(t.querySelector("span")!.textContent), sel: t.getAttribute("aria-selected"), tabindex: t.tabIndex, chipBg: getComputedStyle(t.querySelector("span")!).backgroundColor, colour: getComputedStyle(t).color })),
    line: getComputedStyle(list).borderBottomWidth + " " + getComputedStyle(list).borderBottomStyle + " " + getComputedStyle(list).borderBottomColor,
    lineW: Math.round(lr.width * 10) / 10, deskW: Math.round(desk.width * 10) / 10, rowW: Math.round(row.width * 10) / 10, lineL: Math.round((lr.left - desk.left) * 10) / 10,
    ulH: parseFloat(ul.height), ulBg: ul.backgroundColor, ulOnLine: Math.abs(sel.getBoundingClientRect().bottom + 1 - lr.bottom) <= 0.5,
    view: el.querySelector('[data-pk62="list"]')?.getAttribute("data-pk64-view"),
    tiles: el.querySelectorAll('[data-pk62="list"] [data-pk63="tile"]').length,
    panel: el.querySelector('[role="tabpanel"]')?.getAttribute("aria-labelledby"),
    focus: (document.activeElement as HTMLElement | null)?.dataset?.k ?? null,
  };
}, ROOT);
for (const v of variants("t4line")) {
  test(`T4 Live / Retired: a tablist on the line, Retired only with one retired, arrows, counts${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, NO_RETIRED, { width: 1512, height: HEIGHT }, broken(...v));
    const none = await tabs(page);
    console.log(`[T4 none retired${tag(v)}]`, JSON.stringify(none));
    expect(none.tabs.map((t) => t.k), "no Retired tab with none retired").toEqual(["live"]);
    expect(none.tabs[0].n, "Live counts the live tiles").toBe(none.tiles);

    await open(page, ROUTE, EVERYDAY, { width: 1512, height: HEIGHT }, broken(...v));
    const live = await tabs(page);
    console.log(`[T4 live${tag(v)}]`, JSON.stringify(live));
    expect(live.tablists, "one tablist on the page").toBe(1);
    expect(live.label).toBe("Which packages");
    expect(live.tabs.map((t) => [t.k, t.text, t.sel, t.tabindex])).toEqual([["live", "Live", "true", 0], ["ret", "Retired", "false", -1]]);
    expect(live.line, "a 1px hairline").toBe("1px solid rgb(227, 220, 208)");
    expect(Math.abs(live.lineW - live.deskW), "the line the width of the content").toBeLessThanOrEqual(0.5);
    expect(Math.abs(live.lineW - live.rowW)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(live.lineL)).toBeLessThanOrEqual(0.5);
    expect([live.ulH, live.ulBg, live.ulOnLine], "a 2.5px navy underline on the line").toEqual([2.5, "rgb(42, 58, 82)", true]);
    expect(live.tabs[0].chipBg, "the selected chip navy").toBe("rgb(42, 58, 82)");
    expect(live.tabs[1].chipBg, "the other chip sand").toBe("rgb(236, 230, 219)");
    expect(live.tabs[0].colour, "the selected tab ink").not.toBe(live.tabs[1].colour);
    expect(live.view).toBe("live");
    expect(live.tabs[0].n, "Live's count").toBe(live.tiles);
    expect(live.panel).toBe("pk67-tab-live");
    const retiredCount = live.tabs[1].n;

    /* arrow keys: Right selects Retired and moves focus; the list is v65's retired list */
    await vis(page, '[data-pk67="tab"][data-k="live"]').focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(500);
    const ret = await tabs(page);
    console.log(`[T4 retired${tag(v)}]`, JSON.stringify(ret));
    expect(ret.tabs.map((t) => t.sel)).toEqual(["false", "true"]);
    expect(ret.focus, "focus moved to Retired").toBe("ret");
    expect(ret.view, "v65's retired list").toBe("ret");
    expect(ret.tiles, "Retired's count").toBe(retiredCount);
    expect(ret.panel).toBe("pk67-tab-ret");
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(400);
    const back = await tabs(page);
    expect([back.view, back.focus]).toEqual(["live", "live"]);
    await shot(page, "t4");
  });
}

/* ══ T5 — 28px and 64px ══ */
for (const width of WIDTHS) for (const st of STATES) for (const v of variants("t5gap")) {
  test(`T5 the gaps at ${width}, ${st.k}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, st.ms, { width, height: HEIGHT }, broken(...v));
    if (st.then) await st.then(page);
    await scrollTo(page, 0); await page.waitForTimeout(150);
    const line = (await box(page, '[data-pk67="tabs"]'))!, desk = (await box(page, '[data-pk62="desk"]'))!, perf = (await box(page, '[data-pk67="perf"]'))!;
    const h2 = (await box(page, '[data-pk67="perf"] h2'))!;
    const r = { underLine: Math.round((desk.t - line.b) * 10) / 10, beforePerf: Math.round((perf.t - desk.b) * 10) / 10, headingAtTop: Math.round((h2.t - perf.t) * 10) / 10 };
    console.log(`[T5 ${width} ${st.k}${tag(v)}]`, JSON.stringify(r));
    expect(Math.abs(r.underLine - 28), "the workspace 28px below the line").toBeLessThanOrEqual(0.5);
    expect(Math.abs(r.beforePerf - 64), "Package performance 64px below the workspace").toBeLessThanOrEqual(0.5);
    expect(Math.abs(r.headingAtTop), "the heading opens the section").toBeLessThanOrEqual(0.5);
  });
}

/* ══ T6 — only the list sticks ══ */
for (const v of variants("t6stick")) {
  test(`T6 the list stays; the title row and the open package's header scroll away${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: 700 }, broken(...v));
    await scrollTo(page, 0); await page.waitForTimeout(150);
    const at = async () => ({ list: (await box(page, '[data-pk62="list"]'))!.t, row: (await box(page, '[data-pk67="title-row"]'))!.t,
      tabs: (await box(page, '[data-pk67="tabs"]'))!.t, head: (await box(page, ".pk65-dh"))!.t, y: await scrollTop(page) });
    const a0 = await at();
    /* the list sticks at 16px only while its workspace is in view: scroll within that room */
    /* its sticky box is the list's parent (the column), bottom of its content box */
    const list = (await box(page, '[data-pk62="list"]'))!;
    const colEnd = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(`${root} [data-pk62="list"]`)].find((x) => x.getClientRects().length)!;
      const p = el.parentElement!, cs = getComputedStyle(p);
      return p.getBoundingClientRect().bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth);
    }, ROOT);
    const from = list.t - 16 + 20, room = colEnd - (list.b - list.t) - 16 - from - 20;
    expect(room, "the workspace is taller than its list (room to stick)").toBeGreaterThan(110);
    await scrollTo(page, from); await page.waitForTimeout(250);
    const a1 = await at();
    /* 120px: inside the range the list was seen to hold (stuck from 174px to about 361px at 1512×700, run 3) */
    await scrollTo(page, from + 120); await page.waitForTimeout(250);
    const a2 = await at();
    console.log(`[T6${tag(v)}]`, JSON.stringify({ a0, a1, a2, room }));
    expect(a2.y - a1.y, "the page scrolled").toBeGreaterThan(100);
    expect(Math.abs(a2.list - a1.list), "the list has not moved").toBeLessThanOrEqual(0.5);
    for (const k of ["row", "tabs", "head"] as const) expect(Math.abs((a1[k] - a2[k]) - (a2.y - a1.y)), `${k} scrolls with the page`).toBeLessThanOrEqual(0.5);
    await shot(page, "t6");
  });
}

/* ══ T7 T8 — the table ══ */
const table = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const t = el.querySelector<HTMLElement>('[data-pk67="perf-table"]')!;
  const head = [...t.querySelectorAll<HTMLElement>("thead th")].map((h) => ({ text: h.textContent!.trim(), sort: h.getAttribute("aria-sort"), k: h.dataset.k ?? null }));
  const rows = [...t.querySelectorAll<HTMLElement>("tbody tr")].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((r) => {
    const name = r.querySelector<HTMLElement>('[data-pk67="name"]')!;
    const bar = r.querySelector<HTMLElement>('[data-pk67="bar"]');
    return {
      id: r.dataset.id!, sent: Number(r.dataset.sent), replied: Number(r.dataset.replied), asked: Number(r.dataset.asked), retired: r.dataset.retired === "true",
      cells: [...r.children].map((c) => (c as HTMLElement).innerText.replace(/\s+/g, " ").trim()),
      nameTag: name.tagName.toLowerCase(), nameFocusable: name.tabIndex >= 0, inUse: !!r.querySelector(".ql6-use"), disc: r.querySelector(".ql6-li")?.classList.contains("on") ?? false,
      pill: r.querySelector('[data-pk67="retired"]')?.textContent ?? null, on: r.classList.contains("is-on"), bg: getComputedStyle(r).backgroundColor,
      segs: [...r.querySelectorAll<HTMLElement>('[data-pk67="seg"]')].map((s) => ({ g: s.dataset.g!, n: Number(s.dataset.n), bg: getComputedStyle(s).backgroundColor })),
      barW: bar ? bar.getBoundingClientRect().width : null, barH: bar ? bar.getBoundingClientRect().height : null, cellW: bar ? ((c) => { const cs = getComputedStyle(c); return c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); })(bar.parentElement!) : null,
      unsent: r.querySelector('[data-pk67="unsent"]')?.textContent ?? null, span: r.querySelector('[data-pk67="unsent"]')?.getAttribute("colspan") ?? null,
      leader: !!r.querySelector('[data-pk67="leader"]'), verdict: r.querySelector('[data-pk67="verdict"]')?.textContent ?? null,
      asked4: r.querySelector('[data-pk67="asked"]')?.textContent ?? null, askedBold: r.querySelector('[data-pk67="asked"] b')?.textContent ?? null,
    };
  });
  const tabN = [...el.querySelectorAll<HTMLElement>('[data-pk67="tab-count"]')].reduce((s, x) => s + Number(x.textContent), 0);
  return { head, rows, tabN, sort: el.querySelector('[data-pk67="perf"]')!.getAttribute("data-sort"), line: el.querySelector('[data-pk67="perf-line"]')!.textContent };
}, ROOT);
const GROUP_BAND: Record<string, string> = { full: STAGE_COLOURS.full.band, partial: STAGE_COLOURS.partial.band, waiting: STAGE_COLOURS.queried.band, closed: STAGE_COLOURS.closed.band };
for (const width of [1512, 1280]) for (const v of variants("t7fill")) {
  test(`T7 the table at ${width}: columns, one row a package, fills, figures${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width, height: HEIGHT }, broken(...v));
    const t = await table(page);
    console.log(`[T7 ${width}${tag(v)}]`, JSON.stringify({ head: t.head, line: t.line, tabN: t.tabN, rows: t.rows.map((r) => ({ ...r, segs: r.segs.map((s) => `${s.g}:${s.n}:${s.bg}`).join(" ") })) }));
    await vis(page, '[data-pk67="perf"]').scrollIntoViewIfNeeded();
    await shot(page, `t7-${width}`);
    expect(t.head.map((h) => h.text)).toEqual(["Package", "Sent", "Replied", "Asked for more", "What came back", "So far"]);
    expect(t.rows.length, "one row per package, retired included").toBe(t.tabN);
    expect(t.rows.filter((r) => r.retired).length, "the retired one is in the table").toBeGreaterThan(0);
    /* each branch entered */
    const unsent = t.rows.find((r) => r.id === "pk67-unsent")!, noletter = t.rows.find((r) => r.id === "pk67-noletter")!, inUse = t.rows.find((r) => r.id === IN_USE)!;
    expect([!!unsent, !!noletter, !!inUse], "the seeded states are on the page").toEqual([true, true, true]);
    for (const r of t.rows.filter((x) => x.sent > 0)) {
      expect(r.segs.reduce((s, x) => s + x.n, 0), `${r.id}: the bar sums to Sent`).toBe(r.sent);
      for (const s of r.segs) expect(s.bg, `${r.id} ${s.g}`).toBe(rgb(GROUP_BAND[s.g]));
      expect(r.cells[1], `${r.id} Sent`).toBe(String(r.sent));
      expect(r.cells[2], `${r.id} Replied`).toBe(String(r.replied));
      expect(r.asked4, `${r.id} asked of sent`).toBe(`${r.asked} of ${r.sent}`);
      expect(r.askedBold).toBe(String(r.asked));
      expect(r.barH).toBe(22);
      expect(r.barW!, `${r.id} bar never under 28px`).toBeGreaterThanOrEqual(27.5);
    }
    const maxSent = Math.max(...t.rows.map((r) => r.sent));
    const longest = t.rows.find((r) => r.sent === maxSent)!;
    expect(Math.abs(longest.barW! - longest.cellW!), "the most sent fills its cell").toBeLessThanOrEqual(1);
    for (const r of [unsent, noletter]) {
      expect(r.cells.slice(1, 4), `${r.id}: 0 and dashes`).toEqual(["0", "–", "–"]);
      expect(r.span).toBe("2");
      expect(r.segs.length).toBe(0);
    }
    expect(unsent.unsent).toBe("Not sent yet");
    expect(noletter.unsent).toBe("Needs a query letter before it can go out");
    expect(noletter.cells[0], "no letter").toContain("No letter yet");
    expect([inUse.inUse, inUse.disc], "the package in use: its pill and a navy disc").toEqual([true, true]);
    expect(t.rows.filter((r) => r.inUse).length).toBe(1);
    for (const r of t.rows.filter((x) => x.retired)) expect(r.pill).toBe("Retired");
    expect(t.rows.filter((r) => r.leader).length).toBeLessThanOrEqual(1);
    /* "{asked} of {sent}" is the open package's own figure, for every live package that went out */
    for (const r of t.rows.filter((x) => !x.retired && x.sent > 0)) {
      await page.locator(`${ROOT} [data-pk67="row"][data-id="${r.id}"] [data-pk67="name"]`).locator("visible=true").first().click();
      await page.waitForTimeout(600);
      const stmt = await vis(page, '[data-pk62="open"] [data-pk63="stmt"]').innerText();
      expect(stmt.replace(/\s+/g, " ").trim(), `${r.id}: the open package's figure`).toBe(r.asked4);
      const on = await page.locator(`${ROOT} [data-pk67="row"].is-on`).locator("visible=true").first().getAttribute("data-id");
      expect(on, "the open package's row is tinted").toBe(r.id);
    }
  });
}
for (const v of variants("t8order")) {
  test(`T8 the three headings re-order by v63's rule; sent above unsent; aria-sort follows${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: HEIGHT }, broken(...v));
    const orders: Record<string, string[]> = {};
    const t0 = await table(page);
    expect(t0.sort, "Sent is the default").toBe("sent");
    for (const k of ["replied", "best", "sent"] as const) {
      await vis(page, `[data-pk67="sort"][data-k="${k}"]`).click();
      await page.waitForTimeout(300);
      const t = await table(page);
      orders[k] = t.rows.map((r) => r.id);
      expect(t.head.filter((h) => h.k).map((h) => [h.k, h.sort]), `aria-sort follows ${k}`).toEqual(
        (["sent", "replied", "best"] as const).map((x) => [x, x === k ? "descending" : "none"]));
      const fig = (r: (typeof t.rows)[number]) => (k === "sent" ? r.sent : k === "replied" ? r.replied : r.asked / r.sent);
      const sent = t.rows.filter((r) => r.sent > 0), unsent = t.rows.filter((r) => r.sent === 0);
      expect(t.rows.slice(0, sent.length).every((r) => r.sent > 0), `${k}: sent above unsent`).toBe(true);
      expect(unsent.length, "the fixture has unsent rows").toBeGreaterThan(0);
      for (let i = 1; i < sent.length; i++) {
        const a = sent[i - 1], b = sent[i];
        const ok = fig(a) > fig(b) || (fig(a) === fig(b) && a.sent >= b.sent);
        expect(ok, `${k}: ${a.id} (${fig(a)}, sent ${a.sent}) before ${b.id} (${fig(b)}, sent ${b.sent})`).toBe(true);
      }
    }
    console.log(`[T8${tag(v)}]`, JSON.stringify({ orders, distinct: new Set(Object.values(orders).map((o) => o.join())).size }));
  });
}

/* ══ T9 — names, and ?tab=tracking ══ */
for (const v of variants("t9land")) {
  test(`T9 a live name opens its package; a retired name is plain; ?tab=tracking lands on the section${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: HEIGHT }, broken(...v));
    const t = await table(page);
    for (const r of t.rows) {
      if (r.retired) expect([r.nameTag, r.nameFocusable], `${r.id}: a retired name is not a control`).toEqual(["b", false]);
      else expect(r.nameTag, `${r.id}: a live name is a button`).toBe("button");
    }
    const target = t.rows.find((r) => !r.retired && !r.on)!;
    const name = page.locator(`${ROOT} [data-pk67="row"][data-id="${target.id}"] [data-pk67="name"]`).locator("visible=true").first();
    await name.scrollIntoViewIfNeeded();
    await name.click();
    await page.waitForTimeout(800);
    const open1 = await vis(page, '[data-pk62="open"]').getAttribute("data-pk62-id");
    const desk = (await box(page, '[data-pk62="desk"]'))!;
    console.log(`[T9 open${tag(v)}]`, JSON.stringify({ target: target.id, open1, deskTop: desk.t }));
    expect(open1).toBe(target.id);
    expect(Math.abs(desk.t), "scrolled up to the workspace").toBeLessThan(160);

    await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, EVERYDAY);
    await openRoute(page, `${ROUTE}?tab=tracking`, { width: 1512, height: HEIGHT });
    if (v.length) await page.addStyleTag({ content: broken(...v) });
    await expect(vis(page, '[data-pk67="perf"]')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    const perf = (await box(page, '[data-pk67="perf"]'))!;
    const end = await page.evaluate((sc) => { const p = (0, eval)(sc as string) as HTMLElement; return p.scrollHeight - p.clientHeight - p.scrollTop; }, SCROLLER);
    console.log(`[T9 tracking${tag(v)}]`, JSON.stringify({ perf, end }));
    /* lands at the section's top, or as far as the page goes when the section ends the page (whole of it in view) */
    if (end > 1) expect(Math.abs(perf.t), "?tab=tracking lands on Package performance").toBeLessThan(40);
    else expect([perf.t > -1, perf.b <= HEIGHT + 1], "at the page end, the whole section in view").toEqual([true, true]);
    expect(perf.t, "the section is not left below the fold").toBeLessThan(HEIGHT / 2);
  });
}

/* ══ T10 — How it works there and back ══ */
const howState = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const a = document.activeElement as HTMLElement | null;
  return {
    landing: !!el.querySelector('[data-pk65="landing"]'), workspace: !!el.querySelector('[data-pk65="workspace"]:not([hidden])'),
    titleRow: [...el.querySelectorAll('[data-pk67="title-row"]')].some((x) => x.getClientRects().length > 0),
    open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null, search: location.hash.split("?")[1] ?? location.search,
    focus: a?.getAttribute("data-pk65") ?? null, focusClass: a?.className ?? null, h1s: [...el.querySelectorAll("h1")].filter((x) => x.getClientRects().length).length,
  };
}, ROOT);
for (const how of ["back button", "Escape", "browser Back"] as const) for (const v of variants("t10back")) {
  test(`T10 How it works from the link, back by the ${how}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: HEIGHT }, broken(...v));
    await vis(page, '[data-pk62-row="seed-pkg-1"]').click();
    await scrollTo(page, 40); await page.waitForTimeout(200);
    const y0 = await scrollTop(page);
    await vis(page, '[data-pk65="how"]').click();
    await page.waitForTimeout(600);
    const there = await howState(page);
    if (how === "back button") await vis(page, '[data-pk65="back"]').click({ timeout: 5_000 });
    else if (how === "Escape") await page.keyboard.press("Escape");
    else await page.goBack();
    await page.waitForTimeout(700);
    const back = { ...(await howState(page)), y: await scrollTop(page) };
    console.log(`[T10 ${how}${tag(v)}]`, JSON.stringify({ y0, there, back }));
    expect(there.landing && !there.workspace && !there.titleRow, "the landing page in place of the workspace and its title row").toBe(true);
    expect(there.h1s, "one h1 there too (the landing page's)").toBe(1);
    expect(back.workspace && back.titleRow).toBe(true);
    expect(Math.abs(back.y - y0), "scroll restored").toBeLessThanOrEqual(2);
    expect(back.open, "the open package kept").toBe("seed-pkg-1");
    expect([back.focus, back.focusClass], "focus on the How it works link").toEqual(["how", "pk67-how"]);
  });
}

/* ══ T11 — nothing sideways ══ */
/* a bar's hover tips are absolutely placed and invisible until hovered, yet they count toward a cell's scrollWidth:
   hide them while measuring so the probe reads the text, not the tips */
const sideways = (page: Page) => page.evaluate(([root, sc]) => {
  const hide = document.createElement("style");
  hide.textContent = ".pk67-bar .pk65-sg::after { display: none !important; }";
  document.head.appendChild(hide);
  const port = (0, eval)(sc as string) as HTMLElement;
  const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
  const card = el.querySelector<HTMLElement>('[data-pk67="perf-card"]');
  const clipped = card ? [...card.querySelectorAll<HTMLElement>("th, td, [data-pk67='name'], em")].filter((c) => c.getClientRects().length && c.scrollWidth > c.clientWidth + 1).map((c) => (c.dataset.pk67 ?? c.tagName) + ":" + c.textContent!.slice(0, 20)) : [];
  const r = { port: port.scrollWidth - port.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    table: card ? card.querySelector("table")!.scrollWidth - card.clientWidth : 0, clipped };
  hide.remove();
  return r;
}, [ROOT, SCROLLER]);
for (const width of WIDTHS) for (const v of variants("t11side")) {
  test(`T11 nothing overflows sideways at ${width}${tag(v)}`, async ({ page }) => {
    const got: Record<string, Awaited<ReturnType<typeof sideways>>> = {};
    for (const s of [...STATES, { k: "how it works", ms: EVERYDAY, route: `${ROUTE}?how=1` }, { k: "day one", ms: EMPTY }] as { k: string; ms: string; route?: string; then?: (p: Page) => Promise<void> }[]) {
      await open(page, s.route ?? ROUTE, s.ms, { width, height: HEIGHT }, broken(...v));
      if (s.then) await s.then(page);
      got[s.k] = await sideways(page);
    }
    console.log(`[T11 ${width}${tag(v)}]`, JSON.stringify(got));
    for (const [k, r] of Object.entries(got)) {
      expect(r.port, `${k}: the sheet`).toBeLessThanOrEqual(0);
      expect(r.doc, `${k}: the window`).toBeLessThanOrEqual(0);
      expect(r.table, `${k}: the table inside its card`).toBeLessThanOrEqual(0);
      expect(r.clipped, `${k}: a cell's text cut off`).toEqual([]);
    }
  });
}
