/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MFX2 — Materials fixes and Manuscript v31 (design-refs/materials-four-tabs-v5), measured on the rendered page on the
 * emulator's harness account at 1100, 1288 and 1680:
 *   npm run e2e:emu -- tests/e2e/materialsFixesV2.measure.ts --project=measure --workers=1
 * Unit halves: src/components/shell (PlainPageHeader), materials/library, materials/overview, manuscripts/v31.
 *
 *   H   the three plain headers (Submission packages, Materials, Manuscript) match each other to the pixel: the title's
 *       top, size and face; the line's top and size; the button's top, height and right inset; the header's bottom
 *   S   Materials: serif shelf headings (Source Serif 4, 600, 24px; a 30px count with a 15px figure); 48px either side
 *       of each hairline between shelves and none above the first; each shelf's grid ends with its ghost card, as tall
 *       as its row; each ghost opens its own journey; a footer at the foot
 *   O   the Overview in four states (no manuscript, a manuscript only, a few things added, up and running): the white
 *       manuscript card under the navy header with the tiles inside it; "–" with "none yet" on an empty tile; no book
 *       title in the navy header; 56px from the card to "How everything comes together" on day one; a footer
 *   M   Manuscript: no navy header on either view; the header button follows the tab; the tab bar by keyboard; the
 *       Versions lock (sa.dev.versionsFree); the jacket band holds cover, title, author and genres only; the drawing
 *       left of the logline; the details panel's top (two columns) or left edge (stacked) on the Logline section's;
 *       the notice bar on the workspace's width; the pinned Versions bar once the header has gone
 *
 * Readings go to reports/materials-fixes-v2/readings.json, screenshots to reports/materials-fixes-v2/shots/. Each lock is
 * a ledger row; a lock that cannot find its subject is red, never skipped. Every write is put back in the same run.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(600_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const DIR = resolve(REPO, "reports/materials-fixes-v2");
mkdirSync(`${DIR}/shots`, { recursive: true });
const WIDTHS = [1100, 1288, 1680];
const HEIGHT = 900;

const out: Record<string, unknown> = {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
const near = (a: number | null | undefined, b: number | null | undefined, tol = 0.5) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= tol;

/* ══ the emulator ══ */
const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string; docs: Record<string, Record<string, unknown>> };
const UID = HARNESS.uid;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("materialsFixesV2.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "mfx2") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "mfx2");
  adm = { db: getFirestore(app), FieldValue };
  return adm;
}
const doc = (p: string) => admin().db.doc(`users/${UID}/${p}`);
const get = async (r: any) => ((await r.get()).data() ?? {}) as Record<string, any>;
const putBack = (v: unknown) => (v === undefined ? admin().FieldValue.delete() : v);

const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
async function auth(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`auth ${path}: ${r.status}`);
  return (await r.json()) as { localId?: string; idToken?: string };
}
/** an account with no manuscript: the harness's own user document (so no onboarding), nothing else */
async function withEmptyAccount<T>(page: Page, run: () => Promise<T>): Promise<T> {
  const PW = randomBytes(18).toString("base64url"), EMAIL = `mfx2-${process.pid}@scriptally.test`;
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
/** "a few things added": a version and a query letter on db60-pre, put back in the same run */
const FEW_MS = "db60-pre", FEW_LETTER = "mfx2-few-ql";
async function withFew<T>(run: () => Promise<T>): Promise<T> {
  const ms0 = await get(doc(`manuscripts/${FEW_MS}`));
  const letter = doc(`versions/${FEW_LETTER}`);
  await doc(`manuscripts/${FEW_MS}`).update({ bookVersions: [{ id: "mfx2-bv1", name: "First draft", createdDate: "2026-11-02", kind: "original", changes: ["The draft I started querying with"] }] });
  await letter.set({ id: FEW_LETTER, manuscriptId: FEW_MS, userId: UID, componentType: "Query Letter", versionName: "Hook-first", fileAttached: false, createdDate: "2026-11-03", status: "Active", contentDraft: "Dear agent," });
  try { return await run(); } finally {
    await doc(`manuscripts/${FEW_MS}`).update({ bookVersions: putBack(ms0.bookVersions) });
    await letter.delete();
  }
}

/* ══ the Manuscript page's book: vv7-ms (five live versions, one archived, four queries with no version: the notice),
   its logline and pitch set with ms29Fixture and put back in afterAll ══ */
const BOOK = "vv7-ms";
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
const fx = (...a: string[]) => execFileSync("node", ["tests/e2e/ms29Fixture.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
const KEYS = ["logline", "elevatorPitch"];
const BOOKFIELDS = {
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea before his sister finds out he took them.",
  elevatorPitch: "It’s a road trip with an urn. Murphy steals his father’s ashes on the morning of the funeral to scatter them where the old man actually wanted, and has one day, one ferry and one very determined sister between him and Holyhead.",
};
let was: Record<string, unknown> = {};
test.beforeAll(() => {
  console.log(emu("seed"));
  was = JSON.parse(fx("--get", BOOK));
  fx("--set", BOOK, JSON.stringify(BOOKFIELDS));
});
test.afterAll(() => {
  fx("--set", BOOK, JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, k in was ? was[k] : "__delete__"]))));
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MFX2] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

async function open(page: Page, route: string, width: number, opts: { ms?: string; free?: boolean } = {}) {
  await page.addInitScript(([m, f]) => {
    try {
      if (m) localStorage.setItem("scriptally_active_manuscript_id", m);
      sessionStorage.setItem("sa.guide.autoOpened", "1");
      if (f) sessionStorage.setItem("sa.dev.versionsFree", "1"); else sessionStorage.removeItem("sa.dev.versionsFree");
    } catch { /* private */ }
  }, [opts.ms ?? "", opts.free ? "1" : ""] as const);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, route, { width, height: HEIGHT });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}
/** the first visible match's box, against its page scroller at scroll 0 (and in the window) */
const boxOf = (page: Page, sel: string) => page.evaluate((s) => {
  const el = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0);
  if (!el) return null;
  const sc = el.closest<HTMLElement>(".wpg-scroll");
  if (sc) sc.scrollTop = 0;
  const r = el.getBoundingClientRect(), o = sc ? sc.getBoundingClientRect() : { top: 0, left: 0, right: window.innerWidth };
  const q = (n: number) => Math.round(n * 10) / 10;
  return { top: q(r.top - o.top), left: q(r.left - o.left), right: q(r.right - o.left), bottom: q(r.bottom - o.top), width: q(r.width), height: q(r.height), vTop: q(r.top), vBottom: q(r.bottom), vLeft: q(r.left), inR: q((o as DOMRect).right - r.right) };
}, sel);
const font = (page: Page, sel: string) => page.evaluate((s) => {
  const el = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0);
  if (!el) return null;
  const c = getComputedStyle(el);
  return `${c.fontStyle} ${c.fontWeight} ${c.fontSize}/${c.lineHeight} ${c.fontFamily.split(",")[0].replace(/"/g, "")}`;
}, sel);
const shot = async (page: Page, name: string, full = false) => {
  if (full) {
    const h = await page.evaluate(() => { const sc = [...document.querySelectorAll<HTMLElement>(".wpg-scroll")].find((e) => e.getBoundingClientRect().width > 0); return sc ? Math.ceil(sc.scrollHeight + sc.getBoundingClientRect().top + 8) : 0; });
    const w = page.viewportSize()!.width;
    await page.setViewportSize({ width: w, height: Math.min(Math.max(h, HEIGHT), 9000) });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${DIR}/shots/${name}.png` });
    await page.setViewportSize({ width: w, height: HEIGHT });
    await page.waitForTimeout(200);
  } else await page.screenshot({ path: `${DIR}/shots/${name}.png` });
};

/* ══ H — the three plain headers ══ */
type Head = { title: any; line: any; btn: any; hdr: any; tFont: string | null; lFont: string | null; bFont: string | null };
const readHead = async (page: Page, root: string, parts: { title: string; line: string; btn: string; hdr: string }): Promise<Head> => ({
  title: await boxOf(page, `${root} ${parts.title}`), line: await boxOf(page, `${root} ${parts.line}`), btn: await boxOf(page, `${root} ${parts.btn}`), hdr: await boxOf(page, `${root} ${parts.hdr}`),
  tFont: await font(page, `${root} ${parts.title}`), lFont: await font(page, `${root} ${parts.line}`), bFont: await font(page, `${root} ${parts.btn}`),
});
const PKG_HEAD = { title: ".pk68-h1", line: ".pk68-sub", btn: '[data-pk68="new"]', hdr: ".pk68-top" };
const PPH = { title: '[data-pph="title"]', line: '[data-pph="line"]', btn: '[data-pph="button"]', hdr: '[data-pph="header"]' };

for (const w of WIDTHS) {
  test(`H the three plain headers @${w}`, async ({ page }) => {
    const k = `@${w}`;
    await open(page, "/queries/packages", w, { ms: "seed-ms-1" });
    const pk = await readHead(page, ".pk65", PKG_HEAD);
    await shot(page, `header-packages-${w}`);
    await open(page, "/materials/library", w, { ms: "msv12-ms" });
    const mat = await readHead(page, '[data-msh="page"]', PPH);
    await shot(page, `header-materials-${w}`);
    await open(page, "/manuscripts", w, { ms: BOOK });
    const ms = await readHead(page, '[data-ms30="page"]', PPH);
    await shot(page, `header-manuscript-${w}`);
    out[`head${k}`] = { pk, mat, ms };
    for (const [name, h] of [["Materials", mat], ["Manuscript", ms]] as const) {
      check(`H ${name} found ${k}`, !!(h.title && h.line && h.btn && h.hdr), h);
      if (!h.title || !pk.title) continue;
      /* in the window: Materials' root is not a scroller's first child as Packages' is, so scroller frames differ */
      check(`H ${name} title top = Submission packages' ${k}`, near(h.title.vTop, pk.title.vTop), [h.title.vTop, pk.title.vTop]);
      check(`H ${name} title height and face = Submission packages' ${k}`, near(h.title.height, pk.title.height) && h.tFont === pk.tFont, [h.title.height, pk.title.height, h.tFont, pk.tFont]);
      check(`H ${name} line top, height and face ${k}`, near(h.line?.vTop, pk.line?.vTop) && near(h.line?.height, pk.line?.height) && h.lFont === pk.lFont, [h.line?.vTop, pk.line?.vTop, h.lFont, pk.lFont]);
      check(`H ${name} button top, height and face ${k}`, near(h.btn?.vTop, pk.btn?.vTop) && near(h.btn?.height, pk.btn?.height) && h.bFont === pk.bFont, [h.btn?.vTop, pk.btn?.vTop, h.btn?.height, pk.btn?.height, h.bFont, pk.bFont]);
      check(`H ${name} button's right edge on the header's ${k}`, near(h.btn?.right, h.hdr?.right) && near(pk.btn?.right, pk.hdr?.right), [h.btn?.right, h.hdr?.right, pk.btn?.right, pk.hdr?.right]);
      check(`H ${name} header bottom ${k}`, near(h.hdr?.vBottom, pk.hdr?.vBottom), [h.hdr?.vBottom, pk.hdr?.vBottom]);
      /* the line stays on one line where the reference's does (1288 and up) */
      if (w >= 1288) check(`H ${name} line is one line ${k}`, (h.line?.height ?? 99) < 30, h.line?.height);
    }
  });
}

/* ══ S — the Materials page ══ */
const SHELVES = ["letters", "comps", "synopses", "supplementary"] as const;
const GHOST = { letters: "New letter", comps: "Add a comparable title", synopses: "New synopsis", supplementary: "Add supplementary material" };
for (const w of WIDTHS) {
  test(`S the Materials page @${w}`, async ({ page }) => {
    const k = `@${w}`;
    await open(page, "/materials/library", w, { ms: "msv12-ms" });
    const r = await page.evaluate((keys) => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-msh="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const shelves = [...root.querySelectorAll<HTMLElement>(".msh-shelf")].filter((e) => e.getBoundingClientRect().width > 0);
      const f = (e: Element | null) => { if (!e) return null; const c = getComputedStyle(e); return `${c.fontWeight} ${c.fontSize} ${c.fontFamily.split(",")[0].replace(/"/g, "")}`; };
      return {
        n: shelves.length,
        shelves: shelves.map((s, i) => {
          const h = s.querySelector<HTMLElement>("h2"), cnt = s.querySelector<HTMLElement>(".msh-count, [data-msh='count']");
          const sr = s.getBoundingClientRect(), cs = getComputedStyle(s);
          const grid = s.querySelector<HTMLElement>('[data-msh="grid"]');
          const kids = grid ? [...grid.children].filter((c) => (c as HTMLElement).getBoundingClientRect().width > 0) as HTMLElement[] : [];
          const last = kids[kids.length - 1];
          const lr = last?.getBoundingClientRect();
          const rowMates = lr ? kids.filter((c) => Math.abs(c.getBoundingClientRect().top - lr.top) < 2 && c !== last) : [];
          const prev = shelves[i - 1];
          return {
            id: s.id, heading: f(h), count: cnt ? { w: cnt.getBoundingClientRect().width, h: cnt.getBoundingClientRect().height, f: f(cnt) } : null,
            headAdd: s.querySelectorAll('header [data-msh="add"], .msh-shelf-h [data-msh="add"]').length,
            padTop: parseFloat(cs.paddingTop), padBottom: parseFloat(cs.paddingBottom), border: cs.borderTopWidth + " " + cs.borderTopStyle,
            gapAbove: prev ? Math.round(h!.getBoundingClientRect().top - sr.top - parseFloat(cs.borderTopWidth)) : null,
            spaceBelowPrev: prev ? Math.round(sr.top - (() => { const pg = prev.querySelector<HTMLElement>('[data-msh="grid"]') ?? prev; return pg.getBoundingClientRect().bottom; })()) : null,
            lastIsGhost: last?.getAttribute("data-msh") === "add", ghostKey: last?.getAttribute("data-k"), ghostText: last?.innerText.replace(/\s+/g, " ").trim(),
            ghostH: lr ? Math.round(lr.height) : null, rowH: rowMates.map((c) => Math.round(c.getBoundingClientRect().height)),
            /* the width as authored: Chrome draws a 1.5px border at 1px on a 1x screen, so the computed width reads 1px */
        ghostBorder: last ? getComputedStyle(last).borderTopStyle + " " + (() => {
          for (const sh of [...document.styleSheets]) { let rs: CSSRuleList; try { rs = sh.cssRules; } catch { continue; }
            for (const r of [...rs]) if (r instanceof CSSStyleRule && /\.msh-ghost$/.test(r.selectorText.trim()) && r.style.borderTopWidth) return r.style.borderTopWidth; }
          return "unauthored"; })() + " " + getComputedStyle(last).borderTopColor + " r" + getComputedStyle(last).borderTopLeftRadius : null,
            ghostCircle: last?.querySelector<HTMLElement>(".msh-ghost-c")?.getBoundingClientRect().width ?? null,
          };
        }),
        footer: !!root.querySelector('[data-probe="app-footer"]') && root.querySelector<HTMLElement>('[data-probe="app-footer"]')!.getBoundingClientRect().height > 0,
        footerLast: root.lastElementChild?.getAttribute("data-probe") === "app-footer",
        keys,
      };
    }, [...SHELVES]);
    out[`shelves${k}`] = r;
    check(`S four shelves ${k}`, r.n === 4, r.n);
    r.shelves.forEach((s, i) => {
      check(`S ${s.id} heading Source Serif 4 600 24px ${k}`, s.heading === "600 24px Source Serif 4", s.heading);
      check(`S ${s.id} count 30px with a 15px serif figure ${k}`, !!s.count && near(s.count.w, 30) && near(s.count.h, 30) && /15px Source Serif 4$/.test(s.count.f ?? ""), s.count);
      check(`S ${s.id} no add button in the heading ${k}`, s.headAdd === 0, s.headAdd);
      if (i === 0) check(`S ${s.id} nothing above the first shelf ${k}`, s.padTop === 0 && /^0px/.test(s.border), [s.padTop, s.border]);
      else {
        check(`S ${s.id} 48px under the hairline ${k}`, s.padTop === 48 && /^1px solid/.test(s.border) && s.gapAbove === 48, [s.padTop, s.border, s.gapAbove]);
        check(`S ${s.id} 48px above the hairline ${k}`, s.spaceBelowPrev === 48, s.spaceBelowPrev);
      }
      check(`S ${s.id} ends with its ghost card ${k}`, s.lastIsGhost && s.ghostKey === SHELVES[i] && s.ghostText === GHOST[SHELVES[i]], [s.ghostKey, s.ghostText]);
      check(`S ${s.id} ghost is its row's height ${k}`, s.rowH.length === 0 ? (s.ghostH ?? 0) >= 96 : s.rowH.every((h) => near(h, s.ghostH, 1)), [s.ghostH, s.rowH]);
      check(`S ${s.id} ghost: 1.5px dashed #c9bdac, radius 14, 40px circle ${k}`, s.ghostBorder === "dashed 1.5px rgb(201, 189, 172) r14px" && near(s.ghostCircle, 40), [s.ghostBorder, s.ghostCircle]);
    });
    check(`S the footer at the foot ${k}`, r.footer && r.footerLast, [r.footer, r.footerLast]);
    await shot(page, `materials-${w}`, true);

    if (w === 1288) {
      /* hover and focus on a ghost: navy border and circle; a visible focus ring */
      const g = page.locator('[data-msh="page"]:visible [data-msh="add"][data-k="letters"]').first();
      await g.hover();
      await page.waitForTimeout(250);
      const hov = await g.evaluate((e) => ({ b: getComputedStyle(e).borderTopColor, c: getComputedStyle(e.querySelector(".msh-ghost-c")!).backgroundColor + "|" + getComputedStyle(e.querySelector(".msh-ghost-c")!).borderTopColor + "|" + getComputedStyle(e.querySelector(".msh-ghost-c")!).color }));
      check("S ghost hover: navy border and circle", hov.b === "rgb(42, 58, 82)" && hov.c.includes("rgb(42, 58, 82)"), hov);
      await page.mouse.move(0, 0);
      await g.focus();
      await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
      const ring = await g.evaluate((e) => { const c = getComputedStyle(e); return { o: `${c.outlineStyle} ${c.outlineWidth}`, s: c.boxShadow, focus: e.matches(":focus-visible") }; });
      check("S ghost focus: a visible ring", ring.focus && (ring.o !== "none 0px" || ring.s !== "none"), ring);
      await shot(page, "materials-ghost-focus-1288");
      /* each ghost opens its own journey: the dialog that opens names the right thing */
      const want: Record<string, RegExp> = { letters: /letter/i, comps: /comp|title/i, synopses: /synopsis/i, supplementary: /supplementary|sup-drawer/i };
      for (const s of SHELVES) {
        await page.goto("about:blank");
        await open(page, "/materials/library", 1288, { ms: "msv12-ms" });
        const before = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((e) => (e as HTMLElement).getBoundingClientRect().width > 0).length);
        await page.locator(`[data-msh="page"]:visible [data-msh="add"][data-k="${s}"]`).first().click();
        await page.waitForTimeout(1200);
        const d = await page.evaluate(() => {
          const ds = [...document.querySelectorAll<HTMLElement>('[role="dialog"], [data-ql-journey], [data-msh="sup-drawer"]')].filter((e) => e.getBoundingClientRect().width > 0);
          const el = ds[ds.length - 1];
          if (!el) return null;
          const lab = el.getAttribute("aria-labelledby");
          const t = (lab && document.getElementById(lab)?.innerText) || el.getAttribute("aria-label") || el.querySelector("h1,h2,h3")?.textContent || "";
          return { n: ds.length, title: t.replace(/\s+/g, " ").trim().slice(0, 120), probe: [...el.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `${a.name}=${a.value}`).join(" ") };
        });
        out[`journey-${s}`] = { before, d };
        check(`S the ${s} ghost opens its journey`, !!d && d.n > before && want[s].test(`${d.title} ${d.probe}`), { before, d });
        await shot(page, `materials-journey-${s}-1288`);
      }
    }
  });
}

/* ══ O — the Overview in four states ══ */
type OState = "no-ms" | "ms-only" | "few" | "running";
const OMS: Record<Exclude<OState, "no-ms">, string> = { "ms-only": "db60-pre", few: "db60-pre", running: "msv12-ms" };
const readOverview = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('.mov[data-mov="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
  /* the navy box: the tallest element of the header's own classes (the `.wsnh` wrapper itself draws no box) */
  const navy = [...root.querySelectorAll<HTMLElement>('[class*="wsnh"]')].filter((e) => !e.closest('[data-mov="ms-card"]')).sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0] ?? null;
  const card = root.querySelector<HTMLElement>('[data-mov="ms-card"]');
  const tiles = root.querySelector<HTMLElement>('[data-mov="tiles"]');
  const how = root.querySelector<HTMLElement>(".mov-jr-h");
  const nb = navy?.getBoundingClientRect(), cb = card?.getBoundingClientRect();
  const zeros = [...root.querySelectorAll<HTMLElement>(".mov-ot-c")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({
    tile: e.closest("[data-mov^='tile-']")?.getAttribute("data-mov"), text: e.textContent?.trim(), label: e.getAttribute("aria-label"), colour: getComputedStyle(e).color,
  }));
  const top = root.querySelector<HTMLElement>(".mov-msc-top, [data-mov='ms-top']");
  return {
    state: root.getAttribute("data-mov-state"),
    navyText: navy?.innerText.replace(/\s+/g, " ").trim() ?? null,
    cardBelowNavy: nb && cb ? Math.round(cb.top - nb.bottom) : null,
    cardBg: card ? getComputedStyle(card).backgroundColor : null,
    has: card?.getAttribute("data-has"),
    title: card?.querySelector('[data-mov="ms-title"]')?.textContent?.trim() ?? null,
    by: card?.querySelector('[data-mov="ms-by"]')?.textContent?.trim() ?? null,
    facts: card?.querySelector('[data-mov="ms-facts"]')?.textContent ?? null,
    cover: card?.querySelector('[data-mov="ms-cover"]')?.className ?? null,
    openMs: card?.querySelector<HTMLElement>("a[href*='manuscripts'], [data-mov='open-ms']")?.innerText.trim() ?? null,
    addMs: card?.innerText.includes("Add your manuscript") ?? false,
    tilesInCard: !!card && !!tiles && card.contains(tiles),
    tilesBelowTop: top && tiles ? tiles.getBoundingClientRect().top >= top.getBoundingClientRect().bottom - 1 : null,
    toHow: cb && how ? Math.round(how.getBoundingClientRect().top - cb.bottom) : null,
    zeros,
    footer: !!root.querySelector('[data-probe="app-footer"]') && root.querySelector<HTMLElement>('[data-probe="app-footer"]')!.getBoundingClientRect().height > 0,
  };
});
async function overview(page: Page, s: OState, w: number, msTitle: string | null) {
  const k = `${s} @${w}`;
  await open(page, "/materials", w, s === "no-ms" ? {} : { ms: OMS[s] });
  await expect(page.locator('.mov[data-mov="page"]:visible').first()).toHaveAttribute("data-mov-state", /day-one|running/, { timeout: 30_000 });
  if (s === "few") await expect(page.locator('.mov[data-mov="page"]:visible [data-mov="tile-versions"] .mov-ot-c').first()).toHaveText("1", { timeout: 30_000 });
  await page.waitForTimeout(1500);
  const r = await readOverview(page);
  out[`overview-${k}`] = r;
  check(`O the card directly under the navy header ${k}`, r.cardBelowNavy !== null && r.cardBelowNavy >= 0 && r.cardBelowNavy <= 40 && r.cardBg === "rgb(255, 255, 255)", [r.cardBelowNavy, r.cardBg]);
  check(`O the tiles inside the card, under its top row ${k}`, r.tilesInCard && r.tilesBelowTop !== false, [r.tilesInCard, r.tilesBelowTop]);
  check(`O the footer ${k}`, r.footer, r.footer);
  if (s === "no-ms") {
    check(`O no manuscript: the empty card ${k}`, r.has === "0" && r.title === "No manuscript yet" && r.by === "Add the book you’re querying and everything else here will belong to it." && /is-e/.test(r.cover ?? "") && r.addMs, r);
    check(`O no manuscript: the navy line ${k}`, (r.navyText ?? "").includes("Everything you send to agents will live here"), r.navyText);
  } else {
    check(`O the card's top row: cover, title, by, facts, Open manuscript ${k}`, r.has === "1" && r.title === msTitle && /^by /.test(r.by ?? "") && !!r.facts && r.openMs === "Open manuscript", r);
    check(`O no book title in the navy header ${k}`, !!msTitle && !(r.navyText ?? "").includes(msTitle) && /Everything you send to agents(?! will)/.test(r.navyText ?? ""), r.navyText);
  }
  if (r.state === "day-one") check(`O 56px from the card to How everything comes together ${k}`, r.toHow === 56, r.toHow);
  const empties = r.zeros.filter((z) => z.label === "none yet");
  const zeroText = r.zeros.filter((z) => z.text === "0");
  if (s !== "no-ms") {
    check(`O empty tiles show – with none yet in #9a8f85, never 0 ${k}`, zeroText.length === 0 && empties.every((z) => z.text === "–" && z.colour === "rgb(154, 143, 133)"), r.zeros);
    if (s === "ms-only") check(`O ms-only: the empty tiles and the comps inset carry the dash ${k}`, empties.length >= 3 && empties.some((z) => z.tile === "tile-comps"), empties);
  }
  await shot(page, `overview-${s}-${w}`, true);
}
const MS_TITLES = new Map<string, string>();
test.beforeAll(async () => {
  for (const id of new Set(Object.values(OMS))) MS_TITLES.set(id, (await get(doc(`manuscripts/${id}`))).title);
});
for (const w of WIDTHS) {
  test(`O the Overview in four states @${w}`, async ({ page, browser }) => {
    await overview(page, "ms-only", w, MS_TITLES.get(OMS["ms-only"])!);
    await withFew(() => overview(page, "few", w, MS_TITLES.get(OMS.few)!));
    await overview(page, "running", w, MS_TITLES.get(OMS.running)!);
    /* the How view: "How it all fits together", still no book title */
    await page.locator('.mov[data-mov="page"]:visible [data-mov="how"]').first().click();
    await expect(page.locator('.mov[data-mov="page"]:visible').first()).toHaveAttribute("data-mov-how", "1");
    const how = (await readOverview(page)).navyText ?? "";
    check(`O the How view's navy line, no book title @${w}`, /How it all fits together/.test(how) && !how.includes(MS_TITLES.get(OMS.running)!), how);
    /* no manuscript: a second account, in a context of its own (this one is signed in as the harness) */
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    const p2 = await ctx.newPage();
    p2.setDefaultTimeout(20_000);
    try { await withEmptyAccount(p2, () => overview(p2, "no-ms", w, null)); } finally { await ctx.close(); }
  });
}

/* ══ M — the Manuscript page ══ */
const PAGE = '[data-ms30="page"]';
for (const w of WIDTHS) {
  test(`M the Manuscript page @${w}`, async ({ page }) => {
    const k = `@${w}`;
    await open(page, "/manuscripts", w, { ms: BOOK });
    const v = page.locator(`${PAGE}:visible`).first();
    await expect(v).toHaveAttribute("data-view", "book");
    check(`M no navy header on The book ${k}`, await v.locator('.wsnh, [data-ms30="header"], [data-wsnh-page]').count() === 0, "");
    check(`M header line ${k}`, /^.+, by .+$/.test((await v.locator('[data-pph="line"]').innerText()).trim()), await v.locator('[data-pph="line"]').innerText());
    check(`M Edit details on The book ${k}`, (await v.locator('[data-pph="button"]').innerText()).trim() === "Edit details", await v.locator('[data-pph="button"]').innerText());

    /* the jacket band: cover, title, author, genres; nothing else */
    const jb = await page.evaluate(() => {
      const j = [...document.querySelectorAll<HTMLElement>('[data-ms31="jacket"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const c = j.querySelector<HTMLElement>('[data-ms31="cover"]')!.getBoundingClientRect();
      const kids = [...j.querySelectorAll<HTMLElement>("[data-ms31]")].map((e) => e.getAttribute("data-ms31"));
      const cs = getComputedStyle(j);
      const t = j.querySelector<HTMLElement>('[data-ms31="jacket-title"]')!, m = j.querySelector<HTMLElement>(".ms31-jb-m")!.getBoundingClientRect();
      return { kids: [...new Set(kids)], text: j.innerText.replace(/\s+/g, " ").trim(), bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, pad: cs.padding,
        cover: { w: Math.round(c.width), h: Math.round(c.height) }, beside: m.left > c.right && m.top < c.bottom, tFont: `${getComputedStyle(t).fontSize} ${getComputedStyle(t).fontFamily.split(",")[0]}` };
    });
    out[`jacket${k}`] = jb;
    check(`M the band holds only cover, title, author and genres ${k}`, jb.kids.every((x) => ["cover", "jacket-title", "jacket-by", "genres", "genre-main", "genre-also"].includes(x!)) && !/\d{2},\d{3}|words|Adult|Young adult|Series|Standalone|since|quer/i.test(jb.text), jb);
    check(`M the band: sand, radius 20, 24/32, a 120px 2:3 cover beside the text, title 44px typewriter ${k}`, jb.bg === "rgb(239, 230, 216)" && jb.radius === "20px" && jb.pad === "24px 32px" && jb.cover.w === 120 && jb.cover.h === 180 && jb.beside && /^44px "?Special Elite/.test(jb.tFont), jb);

    /* the drawing left of the logline */
    const art = await boxOf(page, `${PAGE} [data-ms31="logline-art"]`), lt = await boxOf(page, `${PAGE} [data-ms31="logline-text"]`);
    check(`M the drawing sits left of the logline, 150px ${k}`, !!art && !!lt && art.right <= lt.left && near(art.width, 150) && art.top < lt.bottom && art.bottom > lt.top, { art, lt });
    /* the details panel lines up with the Logline section: its top in two columns, its left edge stacked */
    const lg = await boxOf(page, `${PAGE} [data-ms31="logline"]`), det = await boxOf(page, `${PAGE} [data-ms31="details"]`), pitch = await boxOf(page, `${PAGE} [data-ms31="pitch"]`);
    out[`cols${k}`] = { lg, det, pitch };
    if (w <= 1100) check(`M stacked: details under the pitch, its left edge on the logline's, full width ${k}`, !!det && !!pitch && !!lg && det.top >= pitch.bottom && near(det.left, lg.left) && near(det.right, lg.right), { lg, det, pitch });
    else check(`M two columns: the details panel's top on the Logline section's ${k}`, !!det && !!lg && near(det.top, lg.top) && det.left > lg.right, { lg, det });
    const rowsText = await v.locator('[data-ms31="row"] dt').allInnerTexts();
    check(`M Book details rows ${k}`, JSON.stringify(rowsText) === JSON.stringify(["Where it stands", "Genre", "Age category", "Word count", "Series", "Queries sent"]), rowsText);
    /* the sheets loaded (msv30.css lost its only import once, in this very build, and every source gate stayed green):
       Copy is a 36px button with a 14px icon on one line, the strip's icon is 20px, Edit is a navy serif link */
    const sty = await page.evaluate(() => {
      const pg = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const cp = pg.querySelector<HTMLElement>('[data-ms31="logline"] .ms30-cpy'), ic = cp?.querySelector("svg")?.getBoundingClientRect();
      const syn = pg.querySelector<HTMLElement>(".ms30-synr svg")?.getBoundingClientRect();
      const ed = pg.querySelector<HTMLElement>('[data-ms31="logline"] .ms30-lnk');
      return { copyH: cp ? Math.round(cp.getBoundingClientRect().height) : null, copyIcon: ic ? Math.round(ic.width) : null, synIcon: syn ? Math.round(syn.width) : null,
        edit: ed ? `${getComputedStyle(ed).color} ${getComputedStyle(ed).textDecorationLine}` : null };
    });
    out[`styles${k}`] = sty;
    check(`M The book's controls are styled (Copy 36px, its icon 14, the strip's icon 20, Edit underlined navy) ${k}`,
      sty.copyH === 36 && sty.copyIcon === 14 && sty.synIcon === 20 && sty.edit === "rgb(42, 58, 82) underline", sty);
    await shot(page, `manuscript-book-${w}`, true);

    /* the tab bar by keyboard: ArrowRight to Versions, the header button follows */
    await v.locator('[data-ms31="tab"][aria-selected="true"]').focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(`${PAGE}:visible`).first()).toHaveAttribute("data-view", "versions", { timeout: 30_000 });
    const afterRight = await page.evaluate(() => ({ focus: document.activeElement?.textContent?.trim(), sel: document.activeElement?.getAttribute("aria-selected"), url: location.href }));
    check(`M ArrowRight moves to Versions, focused and selected ${k}`, /^Versions/.test(afterRight.focus ?? "") && afterRight.sel === "true" && /manuscripts\/versions/.test(afterRight.url), afterRight);
    const vv = page.locator(`${PAGE}:visible`).first();
    check(`M + New version on Versions ${k}`, (await vv.locator('[data-pph="button"]').innerText()).trim() === "+ New version", await vv.locator('[data-pph="button"]').innerText());
    check(`M no navy header on Versions, no heading row ${k}`, await vv.locator('.wsnh, [data-wsnh-page], [data-vv14="head"]').count() === 0, "");
    const tabsUnder = await boxOf(page, `${PAGE} [data-ms31="tabs"], ${PAGE} [role="tablist"]`), hdr = await boxOf(page, `${PAGE} [data-pph="header"]`);
    check(`M the tab bar spans the header's width ${k}`, !!tabsUnder && !!hdr && near(tabsUnder.left, hdr.left) && near(tabsUnder.right, hdr.right), { tabsUnder, hdr });
    await page.locator(`${PAGE}:visible [data-vv11="workspace"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(600);
    const nq = await boxOf(page, `${PAGE} [data-vv8="notice"]`), ws = await boxOf(page, `${PAGE} [data-vv14="card-ws"]`), tr = await boxOf(page, `${PAGE} [data-vv14="tabs-row"]`);
    check(`M the Live / Archived row, the notice bar on the workspace's width ${k}`, !!tr && !!nq && !!ws && near(nq.left, ws.left, 1) && near(nq.right, ws.right, 1) && nq.bottom <= ws.top, { tr, nq, ws });
    await shot(page, `manuscript-versions-${w}`, true);
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator(`${PAGE}:visible`).first()).toHaveAttribute("data-view", "book", { timeout: 30_000 });
    check(`M ArrowLeft back to The book, Edit details again ${k}`, (await page.locator(`${PAGE}:visible [data-pph="button"]`).first().innerText()).trim() === "Edit details", "");
    await page.keyboard.press("End");
    await expect(page.locator(`${PAGE}:visible`).first()).toHaveAttribute("data-view", "versions", { timeout: 30_000 });
    await page.keyboard.press("Home");
    await expect(page.locator(`${PAGE}:visible`).first()).toHaveAttribute("data-view", "book", { timeout: 30_000 });
    check(`M Home and End ${k}`, true, "");

    /* "+ New version" opens the New version journey */
    if (w === 1288) {
      await page.locator(`${PAGE}:visible [data-ms31="tab"]`).nth(1).click();
      await expect(page.locator(`${PAGE}:visible`).first()).toHaveAttribute("data-view", "versions", { timeout: 30_000 });
      await page.locator(`${PAGE}:visible [data-pph="button"]`).first().click();
      await page.waitForTimeout(1200);
      const nv = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => (e.getAttribute("aria-label") ?? (e.getAttribute("aria-labelledby") && document.getElementById(e.getAttribute("aria-labelledby")!)?.innerText) ?? "").trim()));
      check("M + New version opens New version", nv.some((t) => /new version/i.test(t)), nv);
      await shot(page, "manuscript-new-version-1288");
      await page.keyboard.press("Escape");
      /* Edit details opens the details drawer, and Escape closes it */
      await page.locator(`${PAGE}:visible [data-ms31="tab"]`).first().click();
      await expect(page.locator(`${PAGE}:visible`).first()).toHaveAttribute("data-view", "book", { timeout: 30_000 });
      await page.locator(`${PAGE}:visible [data-pph="button"]`).first().click();
      const opened = await page.locator('[data-hdr="ms-edit"].is-in').first().waitFor({ state: "visible", timeout: 10_000 }).then(() => true, () => false);
      check("M Edit details opens the details drawer", opened, opened);
      await shot(page, "manuscript-edit-details-1288");
      await page.keyboard.press("Escape");
      check("M Escape closes it", await expect(page.locator('[data-hdr="ms-edit"].is-in')).toHaveCount(0, { timeout: 10_000 }).then(() => true, () => false), "");
    }
  });
}

test("M the Versions lock (sa.dev.versionsFree) @1288", async ({ page }) => {
  await open(page, "/manuscripts", 1288, { ms: BOOK, free: true });
  const tabs = page.locator(`${PAGE}:visible [data-ms31="tab"]`);
  const pro = await tabs.nth(1).locator('[data-ms31="pro"]').count(), bookPro = await tabs.nth(0).locator('[data-ms31="pro"]').count();
  check("M PRO on the Versions tab only", pro === 1 && bookPro === 0, { pro, bookPro });
  await shot(page, "manuscript-free-book-1288");
  await tabs.nth(1).click();
  await page.locator(`${PAGE}:visible[data-view="versions"]`).waitFor({ timeout: 30_000 });
  const lock = page.locator(`${PAGE}:visible [data-vv2="lock"]`);
  const shown = await lock.first().waitFor({ state: "visible", timeout: 15_000 }).then(() => true, () => false);
  const inert = await page.locator(`${PAGE}:visible [data-vv2="under"]`).first().getAttribute("inert").catch(() => null);
  const btn = page.locator(`${PAGE}:visible [data-pph="button"]`).first();
  const disabled = await btn.isDisabled();
  out.free = { shown, inert, disabled };
  check("M the Versions view is the lock card, its workspace inert", shown && inert !== null, out.free);
  check("M + New version is disabled while locked", disabled, disabled);
  await shot(page, "manuscript-free-versions-1288");
});

for (const w of [1288, 1680]) {
  test(`M the pinned Versions bar once the header has gone @${w}`, async ({ page }) => {
    await open(page, "/manuscripts/versions", w, { ms: BOOK });
    await page.locator(`${PAGE}:visible [data-vv11="workspace"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    const at = (y: number) => page.evaluate(async (v) => {
      const pg = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const head = pg.querySelector<HTMLElement>('[data-ms31="header"]')!;
      const sc = head.closest<HTMLElement>(".wpg-scroll")!;
      sc.scrollTop = v; sc.dispatchEvent(new Event("scroll"));
      await new Promise((r) => setTimeout(r, 700));
      const slim = pg.querySelector<HTMLElement>('[data-vv15="slim"]');
      const inner = slim?.querySelector<HTMLElement>(":scope > div")?.getBoundingClientRect();
      const s = sc.getBoundingClientRect(), h = head.getBoundingClientRect();
      return { y: sc.scrollTop, on: slim?.getAttribute("data-on") ?? "missing", barTop: inner ? Math.round(inner.top - s.top) : null, headBottom: Math.round(h.bottom - s.top) };
    }, y);
    const a0 = await at(0);
    const past = await at(400);
    await shot(page, `manuscript-versions-pinned-${w}`);
    const back = await at(0);
    out[`slim@${w}`] = { a0, past, back };
    check(`M pinned bar hidden at the top @${w}`, a0.on === "false", a0);
    check(`M pinned bar shown at the scroller's top once the header has gone @${w}`, past.on === "true" && near(past.barTop, 0, 1) && past.headBottom <= 60, past);
    check(`M pinned bar hidden again @${w}`, back.on === "false", back);
  });
}

test("ledger", () => {
  check("ledger: every lock read", rows.length >= 150, rows.length);
  expect(rows.filter((r) => !r.ok).map((r) => `${r.lock} — ${r.detail}`)).toEqual([]);
});
