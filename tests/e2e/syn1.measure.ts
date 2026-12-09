/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 (9 Dec) — the page, measured on the emulator's built bundle at 1288 and 1512:
 *   T1  the Synopses tab shows (all seven Materials tabs by name, none folded away), opens the page, and no tab overlaps
 *       the search field or Quick actions
 *   T2  one h1 "Synopses" in Special Elite 30px; the subheading on one line; "My synopses" and "Synopsis performance"
 *       compute to the same font as the Packages page's headings
 *   T3  the hawk and header measure the same for every synopsis: sent, written, no text, retired
 *   T4  "+ New synopsis" opens the slide-in from the heading, the slim bar and the dashed card (focus in the name,
 *       back to the opener); saving shows the new synopsis open
 *   T5  a sent synopsis offers only "Make a copy to change it" and its Edit changes only the name; an unsent one edits
 *   T6  "Open" on a package row lands on that package; the package's Synopsis row lands back here
 *   T7  only the list sticks; the slim bar appears after the heading scrolls away; nothing overflows sideways
 * The fixture: firebase-admin on the emulator only — four synopses "syn1 …" and one query (ids `syn1-…`) on seed-ms-1,
 * and whatever T4 saves ("syn1 New …"); all deleted in the same run (asserted).
 * SYN1_BREAK=all (or a comma list) plants one break per test, made in the page after load; each must fail.
 *
 * Run: npm run e2e:emu -- tests/e2e/syn1.measure.ts --project=measure --workers=1
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

const BREAK = process.env.SYN1_BREAK ?? "";
test.describe.configure({ mode: "default" });
test.setTimeout(300_000);

const WIDTHS = [1288, 1512];
const HEIGHT = 900;
const ROUTE = "/materials/synopses";
const ROOT = "[data-syn1='page']";
const MS = "seed-ms-1";
const SEED_SYN = "seed-mat-syn", SEED_PKG = "seed-pkg-1";
const DR = '[data-syn1="drawer"]';

const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string };
const UID = HARNESS.uid;
let adm: { db: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("syn1.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "syn1") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "syn1");
  adm = { db: getFirestore(app) };
  return adm;
}
type Doc = { id: string } & Record<string, unknown>;
const col = async (c: string): Promise<Doc[]> => {
  const s = await admin().db.collection(`users/${UID}/${c}`).where("manuscriptId", "==", MS).get();
  return s.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...d.data() }));
};
const mineV = async () => (await col("versions")).filter((v) => v.id.startsWith("syn1-") || String(v.versionName).startsWith("syn1 "));
const mineQ = async () => (await col("queries")).filter((q) => q.id.startsWith("syn1-"));
/* ⚠️ the seed's documents carry their own `id` field, and the app reads it: a fixture without one never lists */
const SYN = (id: string, name: string, created: string, extra: Record<string, unknown> = {}) => ({
  id, manuscriptId: MS, userId: UID, componentType: "Synopsis", versionName: name, fileAttached: false, createdDate: created,
  contentType: "text", contentDraft: "", ...extra,
});
const TEXT = "Mara Quill inherits a lighthouse and the debts that came with it.\n\nThe harbour wants it sold; the sea wants it lit.";
const sweep = async () => {
  const { db } = admin();
  for (const v of await mineV()) await db.doc(`users/${UID}/versions/${v.id}`).delete();
  for (const q of await mineQ()) await db.doc(`users/${UID}/queries/${q.id}`).delete();
};
const seedFixture = async () => {
  const { db } = admin();
  const agents = await db.collection(`users/${UID}/agents`).limit(1).get();
  const agentId = agents.docs[0]?.id ?? "a1";
  await db.doc(`users/${UID}/versions/syn1-sent`).set(SYN("syn1-sent", "syn1 Sent", "2026-12-01T10:00:00.000Z", { contentDraft: TEXT, wordCount: 21 }));
  await db.doc(`users/${UID}/versions/syn1-draft`).set(SYN("syn1-draft", "syn1 Draft", "2026-12-02T10:00:00.000Z", { contentDraft: TEXT, wordCount: 21 }));
  await db.doc(`users/${UID}/versions/syn1-empty`).set(SYN("syn1-empty", "syn1 Empty", "2026-12-03T10:00:00.000Z"));
  await db.doc(`users/${UID}/versions/syn1-old`).set(SYN("syn1-old", "syn1 Old", "2026-11-01T10:00:00.000Z", { contentDraft: TEXT, wordCount: 21, status: "Retired" }));
  await db.doc(`users/${UID}/queries/syn1-q1`).set({
    id: "syn1-q1", userId: UID, manuscriptId: MS, agentId, packageId: "", status: "Queried", dateSent: "2026-12-04T00:00:00.000Z",
    sentHow: "individual", sentVersions: ["syn1-sent"], personalisationNotes: "", sendMethod: "Email", materialsWanted: [],
  });
};
test.beforeAll(async () => { await sweep(); });
test.beforeEach(async () => { await sweep(); await seedFixture(); });
test.afterAll(async () => {
  await sweep();
  const left = { versions: (await mineV()).length, queries: (await mineQ()).length };
  console.log("[syn1 fixture put back]", JSON.stringify(left));
  expect(left, "every syn1 synopsis and query deleted").toEqual({ versions: 0, queries: 0 });
});

/* ── planted breaks ── */
const OBS = (body: string) => `new MutationObserver(() => { ${body} }).observe(document, { childList: true, subtree: true, attributes: true, characterData: true });`;
const PLANTS: Record<string, string> = {
  T1: OBS(`for (const t of document.querySelectorAll('[data-shell="tabs"] [data-tab="m-syn"]')) t.remove();`),
  /* not a font change: the brand override forces headings with !important at higher specificity, so a planted font loses */
  T2: OBS(`for (const h of document.querySelectorAll('[data-syn1="h1"]')) if (h.textContent !== "Synopsis") h.textContent = "Synopsis";`),
  T3: `document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "[data-syn1='open'][data-id='syn1-empty'] [data-syn1='head']{min-height:150px !important}" }));`,
  T4: OBS(`for (const n of document.querySelectorAll('[data-syn1="open"] [data-syn1="name"]')) if (n.textContent && n.textContent.startsWith("syn1 New")) n.textContent = "Untitled";`),
  T5: OBS(`for (const n of document.querySelectorAll('[data-syn1="lock-copy"]')) n.remove();`),
  T6: OBS(`for (const n of document.querySelectorAll('[data-syn1="pkg-syn-open"]')) n.remove();`),
  T7: `document.head.appendChild(Object.assign(document.createElement("style"), { textContent: ".pk65 .pk68-top{position:sticky !important;top:0}" }));`,
};
const plantKeys = BREAK === "all" ? Object.keys(PLANTS) : BREAK.split(",").filter(Boolean);
const plant = async (page: Page, k: string) => {
  if (!plantKeys.includes(k)) return;
  await page.addInitScript((src) => {
    const go = () => new Function(src as string)();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }, PLANTS[k]);
};

async function open(page: Page, route: string, size: { width: number; height: number }, rootSel = ROOT) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, route, size);
  await expect(page.locator(rootSel).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}
const vis = (page: Page, sel: string) => page.locator(`${ROOT} ${sel}`).locator("visible=true").first();
const dr = (page: Page) => page.locator(DR);
const focusIn = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a ? (a.dataset.syn1 ?? a.dataset.pk69 ?? a.tagName) : null;
});
const pick = async (page: Page, id: string) => {
  const r = vis(page, `[data-syn1-row="${id}"]`);
  await r.click();
  await expect(vis(page, `[data-syn1="open"][data-id="${id}"]`)).toBeVisible();
};
const scroller = (page: Page, to: number) => page.evaluate(([root, y]) => {
  const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
  let p: HTMLElement | null = el.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  if (p) p.scrollTop = y as number;
  return p ? p.scrollTop : -1;
}, [ROOT, to] as const);

/* ══ T1 — the tab ══ */
for (const width of WIDTHS) {
  test(`T1 the Synopses tab shows, opens the page, overlaps nothing at ${width}`, async ({ page }) => {
    await plant(page, "T1");
    await open(page, "/materials/letters", { width, height: HEIGHT }, "[data-shell='tabs']");
    const m = await page.evaluate(() => {
      const strip = document.querySelector<HTMLElement>('[data-shell="tabs"]')!;
      const tabs = [...strip.querySelectorAll<HTMLElement>("[data-tab]")].filter((t) => t.getClientRects().length);
      const r = (e: Element | null) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
      const search = [...document.querySelectorAll('[data-probe="search"]')].find((e) => e.getClientRects().length) ?? null;
      const quick = [...document.querySelectorAll(".ws-appctl--cap")].find((e) => e.getClientRects().length) ?? null;
      return {
        ids: tabs.map((t) => t.dataset.tab), modes: tabs.map((t) => t.dataset.mode ?? "cur"), more: !!strip.querySelector(".ws-ftmore-wrap"),
        stripRight: Math.round(Math.max(...tabs.map((t) => t.getBoundingClientRect().right))), widths: tabs.map((t) => Math.round(t.getBoundingClientRect().width)),
        search: r(search), quick: r(quick), padding: getComputedStyle(tabs[0]).paddingLeft, gap: getComputedStyle(strip).columnGap,
      };
    });
    console.log(`[T1 ${width}]`, JSON.stringify(m));
    expect(m.ids).toEqual(["m-overview", "m-ms", "m-ver", "m-letters", "m-syn", "m-comps", "q-pkg"]);
    expect(m.modes.every((x) => x === "full" || x === "cur"), "every tab carries its name").toBe(true);
    expect(m.more, "no tab folded into a +N menu").toBe(false);
    for (const k of ["search", "quick"] as const) if (m[k]) expect(m.stripRight, `the last tab ends before ${k}`).toBeLessThanOrEqual(m[k]!.l);
    expect(m.padding).toBe(width < 1400 ? "12px" : "20px");
    await page.locator('[data-shell="tabs"] [data-tab="m-syn"]').click();
    await expect(page).toHaveURL(/\/materials\/synopses$/);
    await expect(vis(page, '[data-syn1="h1"]')).toHaveText("Synopses");
  });
}

/* ══ T2 — the headings ══ */
for (const width of WIDTHS) {
  test(`T2 one h1 in Special Elite; one-line sub; headings match Packages at ${width}`, async ({ page }) => {
    await plant(page, "T2");
    const font = (sel: string) => page.evaluate((s) => {
      const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getClientRects().length)!;
      const c = getComputedStyle(e);
      return `${c.fontFamily}|${c.fontSize}|${c.fontWeight}|${c.lineHeight}|${c.color}`;
    }, sel);
    await open(page, "/queries/packages", { width, height: HEIGHT }, "[data-pk62='page']");
    const pk = { mine: await font('[data-pk62="page"] [data-pk68="mine"]'), perf: await font('[data-pk62="page"] #pk67-pf-h') };
    await open(page, ROUTE, { width, height: HEIGHT });
    const m = await page.evaluate((root) => {
      const r = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const h1s = [...r.querySelectorAll("h1")];
      const sub = r.querySelector<HTMLElement>('[data-syn1="sub"]')!;
      const c = getComputedStyle(h1s[0]);
      return { h1s: h1s.length, text: h1s[0].textContent, family: c.fontFamily, size: c.fontSize,
        subLines: Math.round(sub.getBoundingClientRect().height / parseFloat(getComputedStyle(sub).lineHeight)) };
    }, ROOT);
    const mine = { mine: await font(`${ROOT} [data-syn1="mine"]`), perf: await font(`${ROOT} [data-syn1="perf-h"]`) };
    console.log(`[T2 ${width}]`, JSON.stringify({ m, pk, mine }));
    expect(m.h1s).toBe(1);
    expect(m.text).toBe("Synopses");
    expect(m.family).toMatch(/Special Elite/);
    expect(m.size).toBe("30px");
    expect(m.subLines).toBe(1);
    expect(mine).toEqual(pk);
  });
}

/* ══ T3 — the hawk and header, every kind of synopsis ══ */
for (const width of WIDTHS) {
  test(`T3 the hawk and header measure the same for every synopsis at ${width}`, async ({ page }) => {
    await plant(page, "T3");
    await open(page, ROUTE, { width, height: HEIGHT });
    const read = () => page.evaluate((root) => {
      const r = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      /* the reference places the hawk from the card's padding edge (`.z-hh` is absolute in the card), so measure from there */
      const cardEl = r.querySelector<HTMLElement>('[data-syn1="card"]')!;
      const b = cardEl.getBoundingClientRect(), cs = getComputedStyle(cardEl);
      const card = { top: b.top + parseFloat(cs.borderTopWidth), right: b.right - parseFloat(cs.borderRightWidth) };
      const head = r.querySelector('[data-syn1="head"]')!.getBoundingClientRect();
      const hawk = r.querySelector('[data-syn1="hawk"]')!.getBoundingClientRect();
      return { headH: Math.round(head.height), headTop: Math.round(head.top - card.top),
        hawkH: Math.round(hawk.height), hawkRight: Math.round(card.right - hawk.right), hawkTop: Math.round(hawk.top - card.top), feet: Math.round(hawk.bottom - head.bottom) };
    }, ROOT);
    const got: Record<string, unknown> = {};
    for (const id of ["syn1-sent", "syn1-draft", "syn1-empty", SEED_SYN]) { await pick(page, id); got[id] = await read(); }
    await vis(page, '[data-syn1="tab"][data-k="ret"]').click();
    await pick(page, "syn1-old");
    got["syn1-old"] = await read();
    console.log(`[T3 ${width}]`, JSON.stringify(got));
    const first = got["syn1-sent"];
    for (const [k, v] of Object.entries(got)) expect(v, k).toEqual(first);
    expect((first as { hawkH: number }).hawkH).toBe(138);
    expect((first as { hawkRight: number }).hawkRight).toBe(22);
    expect((first as { hawkTop: number }).hawkTop).toBe(-26);
    expect((first as { feet: number }).feet).toBe(0);
    expect((first as { headH: number }).headH).toBe(112);
  });
}

/* ══ T4 — New ══ */
for (const width of WIDTHS) {
  test(`T4 every opener opens the slide-in; saving shows the new synopsis open at ${width}`, async ({ page }) => {
    await plant(page, "T4");
    await open(page, ROUTE, { width, height: HEIGHT });
    const got: Record<string, unknown> = {};
    for (const [k, sel] of [["head", '[data-syn1="new"]'], ["card", '[data-syn1="list-new"]']] as const) {
      await vis(page, sel).focus(); await vis(page, sel).click();
      await expect(dr(page)).toBeVisible(); await page.waitForTimeout(300);
      const f = await focusIn(page);
      got[`${k}-title`] = await dr(page).locator("h2").textContent();
      await page.keyboard.press("Escape"); await expect(dr(page)).toHaveCount(0); await page.waitForTimeout(250);
      got[k] = { focusOnOpen: f, focusAfter: await focusIn(page) };
    }
    await scroller(page, 900); await page.waitForTimeout(500);
    await vis(page, '[data-pk69="slim-new"]').click();
    await expect(dr(page)).toBeVisible(); await page.waitForTimeout(300);
    const sf = await focusIn(page);
    await page.locator('[data-syn1="drawer-close"]').click(); await expect(dr(page)).toHaveCount(0); await page.waitForTimeout(250);
    got.slim = { focusOnOpen: sf, focusAfter: await focusIn(page) };
    await scroller(page, 0); await page.waitForTimeout(300);
    /* save one */
    const name = `syn1 New ${width}`;
    await vis(page, '[data-syn1="new"]').click();
    await page.locator('[data-syn1="drawer-name"]').fill(name);
    await page.locator('[data-syn1="drawer-text"]').fill("One two three four five.");
    got.words = await page.locator('[data-syn1="drawer-words"]').textContent();
    await page.locator('[data-syn1="drawer-save"]').click();
    await expect(dr(page)).toHaveCount(0);
    await page.waitForTimeout(1200);
    got.open = await vis(page, '[data-syn1="open"] [data-syn1="name"]').textContent();
    const saved = (await mineV()).filter((v) => v.versionName === name);
    got.record = saved.map((v) => ({ componentType: v.componentType, contentDraft: v.contentDraft, wordCount: v.wordCount }));
    console.log(`[T4 ${width}]`, JSON.stringify(got));
    expect(got["head-title"]).toBe("A new synopsis.Let’s get it down.");
    expect(got.head).toEqual({ focusOnOpen: "drawer-name", focusAfter: "new" });
    expect(got.card).toEqual({ focusOnOpen: "drawer-name", focusAfter: "list-new" });
    expect(got.slim).toEqual({ focusOnOpen: "drawer-name", focusAfter: "slim-new" });
    expect(got.words).toBe("5 words");
    expect(got.open).toBe(name);
    expect(got.record).toEqual([{ componentType: "Synopsis", contentDraft: "One two three four five.", wordCount: 5 }]);
  });
}

/* ══ T5 — the lock ══ */
for (const width of WIDTHS) {
  test(`T5 a sent synopsis offers only a copy; an unsent one edits at ${width}`, async ({ page }) => {
    await plant(page, "T5");
    await open(page, ROUTE, { width, height: HEIGHT });
    const got: Record<string, unknown> = {};
    await pick(page, "syn1-sent");
    got.sent = { lock: await vis(page, '[data-syn1="lock-line"]').textContent().catch(() => null), copy: await vis(page, '[data-syn1="lock-copy"]').textContent().catch(() => null) };
    await vis(page, '[data-syn1="edit"]').click();
    await expect(dr(page)).toBeVisible();
    got.sentEdit = { title: await dr(page).locator("h2").textContent(), lock: await page.locator('[data-syn1="drawer-lock"]').count(), text: await page.locator('[data-syn1="drawer-text"]').count() };
    await page.keyboard.press("Escape"); await expect(dr(page)).toHaveCount(0);
    await pick(page, "syn1-draft");
    got.draft = { lock: await page.locator(`${ROOT} [data-syn1="open"] [data-syn1="lock-line"]`).count() };
    await vis(page, '[data-syn1="edit"]').click();
    await expect(dr(page)).toBeVisible();
    got.draftEdit = { lock: await page.locator('[data-syn1="drawer-lock"]').count(), text: await page.locator('[data-syn1="drawer-text"]').inputValue() };
    await page.keyboard.press("Escape"); await expect(dr(page)).toHaveCount(0);
    console.log(`[T5 ${width}]`, JSON.stringify(got));
    expect(got.sent).toEqual({ lock: "It’s gone out, so the text stays as it was sent.Make a copy to change it", copy: "Make a copy to change it" });
    expect(got.sentEdit).toEqual({ title: "syn1 Sent.Your synopsis.", lock: 1, text: 0 });
    expect(got.draft).toEqual({ lock: 0 });
    expect(got.draftEdit).toEqual({ lock: 0, text: TEXT });
  });
}

/* ══ T6 — the links between the pages ══ */
for (const width of WIDTHS) {
  test(`T6 Open on a package lands on it; its Synopsis row lands back here at ${width}`, async ({ page }) => {
    await plant(page, "T6");
    await open(page, `${ROUTE}?syn=${SEED_SYN}`, { width, height: HEIGHT });
    await expect(vis(page, `[data-syn1="open"][data-id="${SEED_SYN}"]`)).toBeVisible();
    await vis(page, `[data-syn1="pkg-open"][data-id="${SEED_PKG}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/queries/packages\\?pkg=${SEED_PKG}$`));
    const pkOpen = page.locator(`[data-pk62="page"] [data-pk62="open"]`).locator("visible=true").first();
    await expect(pkOpen).toHaveAttribute("data-pk62-id", SEED_PKG, { timeout: 15_000 });
    const back = page.locator(`[data-pk62="page"] [data-syn1="pkg-syn-open"]`).locator("visible=true").first();
    await expect(back).toHaveAttribute("data-id", SEED_SYN, { timeout: 15_000 });
    await back.click();
    await expect(page).toHaveURL(new RegExp(`/materials/synopses\\?syn=${SEED_SYN}$`));
    await expect(vis(page, `[data-syn1="open"]`)).toHaveAttribute("data-id", SEED_SYN);
    console.log(`[T6 ${width}]`, JSON.stringify({ landed: SEED_PKG, back: SEED_SYN }));
  });
}

/* ══ T7 — what sticks, the slim bar, no sideways overflow ══ */
for (const width of WIDTHS) {
  test(`T7 only the list sticks; the slim bar after the heading; no sideways overflow at ${width}`, async ({ page }) => {
    await plant(page, "T7");
    await open(page, ROUTE, { width, height: HEIGHT });
    const stuck = () => page.evaluate((root) => {
      const r = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      return [...r.querySelectorAll<HTMLElement>("*")].filter((e) => getComputedStyle(e).position === "sticky" && e.getClientRects().length && !e.closest('[data-pk69="slim"]') && !e.matches('[data-pk69="slim"]'))
        .map((e) => e.dataset.syn1 ?? e.className);
    }, ROOT);
    const slim = () => page.locator(`${ROOT} [data-pk69="slim"]`).getAttribute("data-on");
    const got: Record<string, unknown> = { sticky: await stuck(), slimTop: await slim() };
    got.chain = await page.evaluate((root) => {
      const r = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const out: string[] = [];
      for (let p: HTMLElement | null = r; p && out.length < 12; p = p.parentElement) {
        const c = getComputedStyle(p);
        out.push(`${p.tagName}.${String(p.className).split(" ").slice(0, 2).join(".")}|${c.overflowY}|${p.scrollHeight}/${p.clientHeight}`);
      }
      return out;
    }, ROOT);
    got.scrolled = await scroller(page, 600); await page.waitForTimeout(500);
    got.slimAfter = await slim();
    got.overflow = await page.evaluate((root) => {
      const r = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const d = document.scrollingElement!;
      return { doc: d.scrollWidth - d.clientWidth, page: r.scrollWidth - r.clientWidth };
    }, ROOT);
    console.log(`[T7 ${width}]`, JSON.stringify(got));
    expect(got.sticky).toEqual(["list"]);
    expect(got.slimTop).toBe("false");
    expect(got.slimAfter).toBe("true");
    expect(got.overflow).toEqual({ doc: 0, page: 0 });
  });
}
