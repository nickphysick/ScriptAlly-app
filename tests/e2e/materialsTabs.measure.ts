/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MTB1 — Materials tabs v1 and Overview v5.1, on the emulator harness.
 *   npm run e2e:emu -- tests/e2e/materialsTabs.measure.ts --project=measure --workers=1
 *
 *   T  at 1288 and 1680 (msv12-ms): four tabs in order, each pill the count the data gives; only the selected type's
 *      cards on the page; each hash opens its tab and no hash opens Query letters; choosing a tab replaces the hash
 *      (history does not grow; Back leaves the page); Left / Right / Home / End move and select; "+ Add material" →
 *      Synopses selects the Synopses tab and opens its journey; the tab bar's left and right edges on the header's,
 *      and the header where Submission packages' is (the margins); no sideways page scroll.
 *   N  at 1100: no sideways page scroll; the bar scrolls within itself if the four do not fit.
 *   W  (v1.1) at 1288, 1440 and 1680: every tab's label one line high, all four tabs on one row, the bar not scrolling
 *      (all four fit); the tab's type 16px, 14px side padding, 8px between icon, label and pill.
 *   L  the Overview's links (seed-ms-1 and the other harness books): each list row for a Materials type, and one
 *      sidebar row of each type found, land on that type's tab.
 *   Z  no manuscript (a fresh account): the Overview at 1288 — "+ Add your manuscript" and the six dimmed rows; a
 *      screenshot to reports/materials-tabs-v1/no-manuscript-1288.png.
 * EVERY CHECK IS SHOWN TO FAIL FIRST: each is a pure function of a reading, also run once on a reading from a page broken
 * on purpose (or against a wrong expectation). A "SHAM" row must read red. Nothing is written but the fresh account,
 * which is deleted in the same run.
 */
import { test, expect, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(900_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const DIR = resolve(REPO, "reports/materials-tabs-v1");
mkdirSync(`${DIR}/shots`, { recursive: true });
const MS = "msv12-ms";
const KEYS = ["letters", "comps", "synopses", "supplementary"] as const;
type K = (typeof KEYS)[number];
const NAMES = ["Query letters", "Comparable titles", "Synopses", "Supplementary materials"];
const PAGE = '[data-msh="page"]';

const out: Record<string, unknown> = {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const str = (d: unknown) => (typeof d === "string" ? d : JSON.stringify(d));
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: str(detail) }); };
const sham = (lock: string, wouldPass: unknown, detail: unknown = "") => { rows.push({ lock: `SHAM ${lock} (must read red)`, ok: !wouldPass, detail: str(detail) }); };
test.afterAll(() => {
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MTB1] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

/* ══ the emulator: the counts the data gives, and the fresh account ══ */
const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string; docs: Record<string, Record<string, unknown>> };
const UID = HARNESS.uid;
let adm: { db: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("materialsTabs.measure reads the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "mtb1") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "mtb1");
  adm = { db: getFirestore(app) };
  return adm;
}
/** the old pages' own counts (as materialsShelves.measure reads them): live letters, every comp, live synopses, the extras */
async function wantCounts(ms: string): Promise<Record<K, number>> {
  const m = (await admin().db.doc(`users/${UID}/manuscripts/${ms}`).get()).data() ?? {};
  const vs = (await admin().db.collection(`users/${UID}/versions`).where("manuscriptId", "==", ms).get()).docs.map((d: any) => d.data());
  const live = (t: string) => vs.filter((v: any) => v.componentType === t && (v.status ?? "Active") !== "Retired").length;
  return { letters: live("Query Letter"), comps: (m.comps ?? []).length, synopses: live("Synopsis"), supplementary: (m.extras ?? []).length };
}
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
async function auth(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`auth ${path}: ${r.status}`);
  return (await r.json()) as { localId?: string; idToken?: string };
}
/** an account with no manuscript: the harness's own user document (so no onboarding), nothing else; deleted after */
async function withEmptyAccount<T>(page: Page, run: () => Promise<T>): Promise<T> {
  const PW = randomBytes(18).toString("base64url"), EMAIL = `mtb1-${process.pid}@scriptally.test`;
  const OLD = { email: process.env.SA_E2E_EMAIL, pw: process.env.SA_E2E_PASSWORD };
  const a = await auth("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
  const base = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
  const ref = admin().db.doc(`users/${a.localId}`);
  await ref.set({ ...base, id: a.localId, email: EMAIL, name: "Wren Ashdown" });
  process.env.SA_E2E_EMAIL = EMAIL; process.env.SA_E2E_PASSWORD = PW;
  try { return await run(); } finally {
    await admin().db.recursiveDelete(ref);
    await auth("accounts:delete", { idToken: a.idToken }).catch(() => {});
    if (OLD.email == null) delete process.env.SA_E2E_EMAIL; else process.env.SA_E2E_EMAIL = OLD.email;
    if (OLD.pw == null) delete process.env.SA_E2E_PASSWORD; else process.env.SA_E2E_PASSWORD = OLD.pw;
    await page.context().clearCookies();
    await page.evaluate(() => indexedDB.databases().then((ds) => Promise.all(ds.map((d) => d.name && indexedDB.deleteDatabase(d.name))))).catch(() => {});
    await page.goto("about:blank");
  }
}

async function open(page: Page, route: string, width: number, ms: string | null = MS, height = 1000) {
  await page.addInitScript((m) => {
    try { if (m) localStorage.setItem("scriptally_active_manuscript_id", m as string); sessionStorage.setItem("sa.guide.autoOpened", "1"); } catch { /* */ }
  }, ms ?? "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, route, { width, height });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1500);
}
async function settleTabs(page: Page) {
  await expect(page.locator(`${PAGE}:visible [data-msh="tab"] [data-msh="tab-count"]`)).toHaveCount(4, { timeout: 30_000 });
  await page.waitForTimeout(600);
}

/** everything the T checks read, from the visible Materials page */
const readTabs = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-msh="page"]')].find((e) => e.offsetParent)!;
  const box = (e: Element | null) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width }; };
  const bar = root.querySelector<HTMLElement>('[data-msh="tabs"]')!;
  const tabs = [...bar.querySelectorAll<HTMLElement>('[role="tab"]')].map((t) => ({
    k: t.dataset.k!, name: t.querySelector(".msh-tab-n")?.textContent ?? "", n: t.querySelector('[data-msh="tab-count"]')?.textContent ?? null,
    sel: t.getAttribute("aria-selected"), tabindex: t.getAttribute("tabindex"), icon: !!t.querySelector("svg"),
    rule: getComputedStyle(t).borderBottomWidth + " " + getComputedStyle(t).borderBottomColor, pill: getComputedStyle(t.querySelector("b") ?? t).backgroundColor,
  }));
  const panels = [...root.querySelectorAll<HTMLElement>('[role="tabpanel"]')].map((p) => ({ k: p.dataset.k!, shown: !!p.offsetParent, hidden: p.hidden }));
  const cards = [...root.querySelectorAll<HTMLElement>('[data-msh="card"]')].filter((c) => c.offsetParent).map((c) => c.dataset.k!);
  const ghosts = [...root.querySelectorAll<HTMLElement>('[data-msh="add"]')].filter((c) => c.offsetParent).map((c) => c.dataset.k!);
  let sc: HTMLElement | null = root.parentElement;
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  return {
    hash: location.hash, tabs, panels, cards, ghosts,
    bar: box(bar), header: box(root.querySelector('[data-pph="header"]')),
    barScroll: bar.scrollWidth - bar.clientWidth, barOverflow: getComputedStyle(bar).overflowX,
    hScroll: { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, stage: sc ? sc.scrollWidth - sc.clientWidth : 0, page: root.scrollWidth - root.clientWidth },
    focus: (document.activeElement as HTMLElement | null)?.dataset?.k ?? null,
  };
});
type TR = Awaited<ReturnType<typeof readTabs>>;
const selOf = (r: TR) => r.tabs.filter((t) => t.sel === "true").map((t) => t.k);

/* ── the checks, pure ── */
const ok = {
  order: (r: TR) => JSON.stringify(r.tabs.map((t) => t.k)) === JSON.stringify(KEYS) && JSON.stringify(r.tabs.map((t) => t.name)) === JSON.stringify(NAMES) && r.tabs.every((t) => t.icon),
  counts: (r: TR, want: Record<K, number>) => r.tabs.every((t) => t.n === String(want[t.k as K])),
  only: (r: TR, k: K) => JSON.stringify(selOf(r)) === JSON.stringify([k]) && r.panels.filter((p) => p.shown).map((p) => p.k).join() === k
    && r.panels.filter((p) => p.k !== k).every((p) => p.hidden) && r.cards.every((c) => c === k) && JSON.stringify(r.ghosts) === JSON.stringify([k]),
  look: (r: TR) => r.tabs.every((t) => (t.sel === "true") === /^3px rgb\(42, 58, 82\)$/.test(t.rule) && (t.sel === "true") === (t.pill === "rgb(42, 58, 82)")),
  edges: (r: TR) => !!r.bar && !!r.header && Math.abs(r.bar.l - r.header.l) <= 0.5 && Math.abs(r.bar.r - r.header.r) <= 0.5,
  noSideways: (r: TR) => r.hScroll.doc <= 0 && r.hScroll.stage <= 0 && r.hScroll.page <= 0,
};
async function style(page: Page, css: string) { await page.evaluate((c) => { const s = document.createElement("style"); s.dataset.mtb1 = "sham"; s.textContent = c; document.head.append(s); }, css); await page.waitForTimeout(150); }
async function unstyle(page: Page) { await page.evaluate(() => document.querySelectorAll('style[data-mtb1="sham"]').forEach((s) => s.remove())); await page.waitForTimeout(150); }
const tabLoc = (page: Page, k: string) => page.locator(`${PAGE}:visible [data-msh="tab"][data-k="${k}"]`).first();

test("T · the tabs at 1288 and 1680", async ({ page }) => {
  const want = await wantCounts(MS);
  out.want = want;
  for (const w of [1288, 1680]) {
    const k = `@${w}`;
    /* no hash: Query letters */
    await open(page, "/materials/library", w);
    await settleTabs(page);
    let r = await readTabs(page);
    out[`nohash ${k}`] = r;
    check(`T four tabs in order, each with its icon ${k}`, ok.order(r), r.tabs.map((t) => [t.k, t.name, t.icon]));
    check(`T each pill is the count the data gives ${k}`, ok.counts(r, want), [r.tabs.map((t) => [t.k, t.n]), want]);
    check(`T no hash opens Query letters, and only its cards are on the page ${k}`, ok.only(r, "letters"), [selOf(r), r.panels, r.cards, r.ghosts]);
    check(`T the selected tab: a 3px navy rule and a navy pill; the others neither ${k}`, ok.look(r), r.tabs.map((t) => [t.k, t.sel, t.rule, t.pill]));
    check(`T the tab bar's left and right edges on the header's ${k}`, ok.edges(r), [r.bar, r.header]);
    check(`T no sideways page scroll ${k}`, ok.noSideways(r), r.hScroll);
    await page.screenshot({ path: `${DIR}/shots/letters-${w}.png` });
    /* the margins: the header where Submission packages' is at this width */
    const pk = await (async () => { await open(page, "/queries/packages", w); return page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>(".pk68-top, [data-pph='header']")].find((x) => x.offsetParent); const b = e?.getBoundingClientRect(); return b ? { l: b.left, r: b.right } : null; }); })();
    check(`T the Materials header's edges where Submission packages' are (margins unchanged) ${k}`, !!pk && !!r.header && Math.abs(pk.l - r.header.l) <= 0.5 && Math.abs(pk.r - r.header.r) <= 0.5, [pk, r.header]);

    /* each hash opens its tab */
    for (const s of KEYS) {
      await open(page, `/materials/library#${s}`, w);
      await settleTabs(page);
      r = await readTabs(page);
      out[`#${s} ${k}`] = { sel: selOf(r), cards: r.cards, ghosts: r.ghosts, hash: r.hash };
      check(`T #${s} opens its tab, only its cards on the page ${k}`, ok.only(r, s), [selOf(r), r.cards, r.ghosts]);
      await page.screenshot({ path: `${DIR}/shots/${s}-${w}.png` });
      if (w === 1288 && s === "comps") {
        sham("only the selected type (read as if #synopses)", ok.only(r, "synopses"), selOf(r));
        sham("pill counts (one more comp expected)", ok.counts(r, { ...want, comps: want.comps + 1 }), "");
        await style(page, `${PAGE} .msh-tabs { margin-left: 3px !important; }`);
        sham("tab bar edges (bar moved 3px)", ok.edges(await readTabs(page)));
        await unstyle(page);
        await style(page, `${PAGE} .msh-what { min-width: 3000px; }`);
        sham("no sideways scroll (a 3000px line)", ok.noSideways(await readTabs(page)));
        await unstyle(page);
        await page.evaluate(() => { const b = [...document.querySelectorAll('[data-msh="tabs"]')].find((e) => (e as HTMLElement).offsetParent); const t = b?.querySelector('[data-k="synopses"]'); if (t) b!.prepend(t); });
        sham("tab order (Synopses moved first)", ok.order(await readTabs(page)));
        await style(page, `${PAGE} .msh-tabs [role="tab"][aria-selected="true"] { border-bottom-color: transparent !important; }`);
        sham("selected look (rule taken off)", ok.look(await readTabs(page)));
        await unstyle(page);
      }
    }

    /* choosing a tab replaces the hash; history does not grow; Back leaves the page. Arrive by an in-app link. */
    await open(page, "/materials", w);
    await page.locator('.mov:visible [data-mov="row"][data-k="letters"]').first().click();
    await page.waitForURL(/\/materials\/library/);
    await settleTabs(page);
    const h0 = await page.evaluate(() => history.length);
    const hashes: string[] = [];
    for (const s of ["comps", "supplementary", "synopses"] as const) { await tabLoc(page, s).click(); await page.waitForTimeout(250); hashes.push(new URL(page.url()).hash); }
    r = await readTabs(page);
    const h1 = await page.evaluate(() => history.length);
    check(`T choosing a tab sets the hash and shows only that type ${k}`, JSON.stringify(hashes) === JSON.stringify(["#comps", "#supplementary", "#synopses"]) && ok.only(r, "synopses"), [hashes, selOf(r)]);
    check(`T choosing a tab adds nothing to history ${k}`, h1 === h0, [h0, h1]);
    if (w === 1288) sham("history (expecting it to grow by three)", h1 === h0 + 3, [h0, h1]);
    /* the keyboard */
    await tabLoc(page, "synopses").focus();
    const keys: [string, string][] = [];
    for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"]) {
      await page.keyboard.press(key);
      await page.waitForTimeout(200);
      const kr = await readTabs(page);
      keys.push([key, `${selOf(kr)[0]}/${kr.focus}`]);
    }
    const wantKeys = [["ArrowRight", "supplementary/supplementary"], ["ArrowRight", "letters/letters"], ["ArrowLeft", "supplementary/supplementary"], ["Home", "letters/letters"], ["End", "supplementary/supplementary"]];
    check(`T Left / Right (wrapping), Home / End move the focus and select ${k}`, JSON.stringify(keys) === JSON.stringify(wantKeys), keys);
    await page.goBack();
    await page.waitForTimeout(1200);
    const back = new URL(page.url());
    check(`T Back leaves the page (to the Overview) ${k}`, back.pathname === "/materials" && !back.hash, back.pathname + back.hash);

    /* "+ Add material" → Synopses: the Synopses tab, and its journey open */
    await open(page, "/materials/library#letters", w);
    await settleTabs(page);
    await page.locator(`${PAGE}:visible [data-msh="add-material"]`).first().click();
    await page.locator(`${PAGE}:visible [data-msh="add-item"][data-k="synopses"]`).first().click();
    await page.waitForTimeout(1200);
    r = await readTabs(page);
    const drawer = await page.locator('[data-syn1="drawer"]').locator("visible=true").count();
    check(`T + Add material → Synopses: its tab selected and New synopsis open ${k}`, JSON.stringify(selOf(r)) === '["synopses"]' && r.hash === "#synopses" && drawer > 0, [selOf(r), r.hash, drawer]);
    await page.keyboard.press("Escape");
  }
});

test("N · at 1100", async ({ page }) => {
  await open(page, "/materials/library", 1100);
  await settleTabs(page);
  const r = await readTabs(page);
  out["1100"] = { bar: r.bar, barScroll: r.barScroll, barOverflow: r.barOverflow, hScroll: r.hScroll };
  await page.screenshot({ path: `${DIR}/shots/letters-1100.png` });
  check("N no sideways page scroll @1100", ok.noSideways(r), r.hScroll);
  check("N the bar scrolls sideways within itself (overflow-x auto), on the header's edges @1100", r.barOverflow === "auto" && ok.edges(r), [r.barOverflow, r.barScroll, r.bar, r.header]);
  /* and when the four cannot fit, only the bar scrolls: make the tabs too wide to fit */
  /* each tab 400 wide and unable to shrink (padding is no good here: the page's older resets hold a button's padding) */
  await style(page, `${PAGE} .msh-tabs [role="tab"] { min-width: 400px !important; flex-shrink: 0 !important; }`);
  const t = await readTabs(page);
  check("N four tabs too wide: the bar scrolls, the page does not @1100", t.barScroll > 0 && ok.noSideways(t), [t.barScroll, t.hScroll]);
  await unstyle(page);
});

test("L · the Overview's rows land on the right tab", async ({ page }) => {
  const ROW: Record<string, K> = { letters: "letters", comps: "comps", synopsis: "synopses", extras: "supplementary" };
  const landed = async () => { await page.waitForURL(/\/materials\/library/, { timeout: 15_000 }).catch(() => {}); await page.waitForTimeout(1500); const r = await readTabs(page).catch(() => null); return r ? { hash: r.hash, sel: selOf(r) } : { hash: new URL(page.url()).hash, sel: [] as string[] }; };
  for (const w of [1288, 1680]) {
    for (const [row, k] of Object.entries(ROW)) {
      await open(page, "/materials", w, "seed-ms-1");
      await page.locator(`.mov:visible [data-mov="list"] [data-mov="row"][data-k="${row}"]`).first().click();
      const l = await landed();
      check(`L list row ${row} → the ${k} tab @${w}`, l.hash === `#${k}` && JSON.stringify(l.sel) === JSON.stringify([k]), l);
      if (w === 1288 && row === "letters") sham("list row landing (expecting the comps tab)", l.hash === "#comps" && JSON.stringify(l.sel) === '["comps"]', l);
    }
  }
  /* one sidebar row of each Materials type found on the harness's books, in either ranking */
  const KIND: Record<string, K> = { letter: "letters", comp: "comps", synopsis: "synopses", supplementary: "supplementary" };
  const found: Record<string, { ms: string; by: string }> = {};
  for (const ms of ["seed-ms-1", "msv12-ms", "cv25-ms", "thin-ms"]) {
    for (const by of ["sent", "rate"]) {
      await open(page, "/materials", 1288, ms);
      if (by === "rate") { await page.locator('.mov:visible [data-mov="rank-by"][data-by="rate"]').first().click(); await page.waitForTimeout(300); }
      const kinds = await page.locator('.mov:visible [data-mov="rank-row"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.kind!));
      for (const kind of kinds) if (KIND[kind] && !found[kind]) found[kind] = { ms, by };
    }
  }
  out.sidebarFound = found;
  for (const [kind, at] of Object.entries(found)) {
    await open(page, "/materials", 1288, at.ms);
    if (at.by === "rate") { await page.locator('.mov:visible [data-mov="rank-by"][data-by="rate"]').first().click(); await page.waitForTimeout(300); }
    await page.locator(`.mov:visible [data-mov="rank-row"][data-kind="${kind}"]`).first().click();
    const l = await landed();
    check(`L sidebar row (${kind}, ${at.ms}, ${at.by}) → the ${KIND[kind]} tab`, l.hash === `#${KIND[kind]}` && JSON.stringify(l.sel) === JSON.stringify([KIND[kind]]), l);
  }
  check("L sidebar: types the harness never ranks (reported, not failed)", true, Object.keys(KIND).filter((k) => !found[k]));
});

test("Z · no manuscript: the Overview at 1288", async ({ page }) => {
  await withEmptyAccount(page, async () => {
    await open(page, "/materials", 1288, null);
    await page.locator('.mov:visible [data-mov="list"]').first().waitFor({ state: "visible", timeout: 60_000 });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>(".mov")].find((e) => e.offsetParent)!;
      return [...root.querySelectorAll<HTMLElement>('[data-mov="list"] [data-mov="row"]')].map((x) => ({
        k: x.dataset.k, dim: x.classList.contains("dim"), disabled: (x as HTMLButtonElement).disabled, line: x.querySelector('[data-mov="row-line"]')?.textContent ?? "",
      }));
    });
    out.noManuscript = r;
    const b = await page.locator('.mov:visible [data-mov="v5"]').first().boundingBox();
    await page.screenshot({ path: `${DIR}/no-manuscript-1288.png`, clip: b ? { x: Math.max(0, b.x - 24), y: Math.max(0, b.y - 200), width: b.width + 48, height: Math.min(b.height + 240, 1000) } : undefined });
    const ms = r.find((x) => x.k === "manuscript");
    const six = r.filter((x) => x.k !== "manuscript");
    const zOk = (rr: typeof r) => { const m = rr.find((x) => x.k === "manuscript"); const o = rr.filter((x) => x.k !== "manuscript"); return !!m && !m.dim && m.line === "+ Add your manuscript" && o.length === 6 && o.every((x) => x.dim && x.disabled && x.line === "Once your manuscript is in"); };
    check("Z Manuscript reads + Add your manuscript; the other six dimmed with Once your manuscript is in", zOk(r), r);
    sham("no manuscript (a row's line changed)", zOk(r.map((x, i) => (i === 3 ? { ...x, line: "None in use" } : x))));
    void ms; void six;
  });
});

test("W · v1.1: one line, one row at 1288, 1440 and 1680", async ({ page }) => {
  const readW = () => page.evaluate(() => {
    const bar = [...document.querySelectorAll<HTMLElement>('[data-msh="tabs"]')].find((e) => e.offsetParent)!;
    const tabs = [...bar.querySelectorAll<HTMLElement>('[role="tab"]')].map((t) => {
      const lab = t.querySelector<HTMLElement>(".msh-tab-n")!, cs = getComputedStyle(t), ls = getComputedStyle(lab);
      const lh = parseFloat(ls.lineHeight) || parseFloat(ls.fontSize);
      const b = t.getBoundingClientRect();
      return { k: t.dataset.k, top: Math.round(b.top * 10) / 10, w: Math.round(b.width * 10) / 10, labelH: lab.getBoundingClientRect().height, lines: Math.round(lab.getBoundingClientRect().height / lh),
        font: ls.fontSize, pad: `${cs.paddingLeft} ${cs.paddingRight}`, gap: cs.columnGap };
    });
    const stage = document.querySelector<HTMLElement>("#app-stage-scroll")!.getBoundingClientRect();
    const sheet = bar.closest<HTMLElement>('[data-msh="page"]')!.parentElement!.getBoundingClientRect();
    const br = bar.getBoundingClientRect();
    /* the bar inside the stage and inside the page's own box (an overflow the sheet clips reads 0 on every scroll width) */
    const inside = br.right <= Math.min(stage.right, sheet.right) + 0.5 && br.left >= Math.max(stage.left, sheet.left) - 0.5;
    return { tabs, inside, barRight: br.right, stageRight: stage.right, sheetRight: sheet.right, barW: bar.clientWidth, barScroll: bar.scrollWidth - bar.clientWidth, used: Math.round(tabs.reduce((n, t) => n + t.w, 0) + 6 * (tabs.length - 1)) };
  });
  const oneLine = (r: Awaited<ReturnType<typeof readW>>) => r.tabs.every((t) => t.lines === 1);
  const oneRow = (r: Awaited<ReturnType<typeof readW>>) => r.inside && r.tabs.length === 4 && r.tabs.every((t) => Math.abs(t.top - r.tabs[0].top) <= 0.5) && r.barScroll <= 0;
  const sizes = (r: Awaited<ReturnType<typeof readW>>) => r.tabs.every((t) => t.font === "16px" && t.pad === "14px 14px" && t.gap === "8px");
  for (const w of [1288, 1440, 1680]) {
    await open(page, "/materials/library", w);
    await settleTabs(page);
    const r = await readW();
    out[`W @${w}`] = r;
    check(`W every tab one line high @${w}`, oneLine(r), r.tabs.map((t) => [t.k, t.labelH, t.lines]));
    check(`W all four on one row, the bar not scrolling @${w}`, oneRow(r), [r.tabs.map((t) => t.top), r.barW, r.used, r.barScroll]);
    check(`W 16px labels, 14px side padding, 8px gaps @${w}`, sizes(r), r.tabs.map((t) => [t.font, t.pad, t.gap]));
    await page.screenshot({ path: `${DIR}/shots/v11-tabs-${w}.png`, clip: { x: 0, y: 0, width: w, height: 420 } });
    if (w === 1288) {
      /* the breaks: a label made to wrap, and four tabs too wide to fit (they may not shrink now) */
      await style(page, `${PAGE} .msh-tabs .msh-tab-n { white-space: normal !important; display: inline-block; width: 60px; }`);
      sham("one line (a label made to wrap)", oneLine(await readW()));
      await unstyle(page);
      await style(page, `${PAGE} .msh-tabs [role="tab"] { min-width: 260px !important; }`);
      sham("one row, no scroll (four 260px tabs)", oneRow(await readW()));
      await unstyle(page);
      await style(page, `${PAGE} .msh-tabs [role="tab"] { font-size: 17px !important; }`);
      sham("the sizes (17px type)", sizes(await readW()));
      await unstyle(page);
    }
  }
  /* below where they fit: the bar scrolls, the page does not (1100, and 900 if 1100 still fits) */
  for (const w of [1100, 900]) {
    await open(page, "/materials/library", w);
    await settleTabs(page);
    const r = await readW(), t = await readTabs(page);
    out[`W @${w}`] = { ...r, hScroll: t.hScroll };
    check(`W @${w}: labels still one line; ${r.barScroll > 0 ? "the bar scrolls within itself" : "the four still fit"}, inside the stage; the page does not scroll`, r.inside && oneLine(r) && ok.noSideways(t) && (r.barScroll > 0 || oneRow(r)), [r.barW, r.used, r.barScroll, r.barRight, r.stageRight, r.sheetRight, t.hScroll]);
  }
});

