/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68.1 (9 Dec) — New package asks for everything in one drawer, measured on the emulator's built
 * bundle at 1288 and 1512:
 *   T1  every opener (the heading, the dashed card, day one, How it works) opens it with focus in the name; Escape, ✕
 *       and the scrim close it; focus goes back to the opener
 *   T2  each stop shows its words by the foot and nothing is written
 *   T3  a version, a letter and two extras saved shows exactly those (the record, and the card's "{letter} · {version}");
 *       the drawer closes, the Live tab shows, the new package is open, the toast says "{name} saved."
 *   T4  the switch on makes it the one in use; off leaves the one in use alone
 *   T5  `?new=1&version=` preselects that version; the pills are in the Versions page's number order
 *   T6  Edit still shows the name, "Who is it for?" and the icon; no sideways overflow with either drawer open
 * The fixture: firebase-admin on the emulator only. Every package T3/T4 saves is named "pk681 …" and deleted, and the
 * manuscript's activePackageId put back, in the same run (asserted).
 * PK681_BREAK=all (or a comma list of T1…T6) plants one break per test, made in the page after load; each must fail.
 *
 * Run: npm run e2e:emu -- tests/e2e/pk681.measure.ts --project=measure --workers=1
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

const BREAK = process.env.PK681_BREAK ?? "";
test.describe.configure({ mode: "default" });
test.setTimeout(300_000);

const WIDTHS = [1288, 1512];
const HEIGHT = 900;
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const MS = "seed-ms-1", EMPTY = "cv25-ms-empty";
const DRAWER = '[data-pk681="new"]';

const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string; docs: Record<string, Record<string, unknown>> };
const UID = HARNESS.uid;
const MS_DOC = `users/${UID}/manuscripts/${MS}`;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("pk681.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "pk681") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "pk681");
  adm = { db: getFirestore(app), FieldValue };
  return adm;
}
const pkgsOf = async (ms: string) => {
  const { db } = admin();
  const s = await db.collection(`users/${UID}/packages`).where("manuscriptId", "==", ms).get();
  return s.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...d.data() })) as ({ id: string } & Record<string, unknown>)[];
};
const activeOf = async () => (await admin().db.doc(MS_DOC).get()).data()?.activePackageId as string | undefined;
const mine = async () => (await pkgsOf(MS)).filter((p) => String(p.packageName).startsWith("pk681 "));
const sweep = async (was: unknown) => {
  const { db, FieldValue } = admin();
  for (const p of await mine()) await db.doc(`users/${UID}/packages/${p.id}`).delete();
  await db.doc(MS_DOC).update({ activePackageId: was === undefined ? FieldValue.delete() : was });
};
let wasActive: unknown;
test.beforeAll(async () => { wasActive = await activeOf(); await sweep(wasActive); });
test.afterAll(async () => {
  await sweep(wasActive);
  const left = (await mine()).length, back = await activeOf();
  console.log("[pk681 fixture put back]", JSON.stringify({ activePackageId: back, was: wasActive, left }));
  expect(left, "every pk681 package deleted").toBe(0);
  expect(back, "activePackageId put back").toEqual(wasActive);
});

/* ── planted breaks: a page script that undoes each test's claim after load (re-applied on every change) ── */
const PLANTS: Record<string, string> = {
  T1: `document.addEventListener("focusin", (e) => { const t = e.target; if (t && t.matches && t.matches('[data-pk681="name"]')) setTimeout(() => t.blur(), 0); }, true);`,
  T2: `new MutationObserver(() => { const a = document.querySelector('[data-pk681="alert"]'); if (a && a.textContent !== "Something went wrong.") a.textContent = "Something went wrong."; }).observe(document, { childList: true, subtree: true, characterData: true });`,
  T3: `new MutationObserver(() => { for (const h of document.querySelectorAll('[data-pk68="has"]')) if (h.textContent !== "—") h.textContent = "—"; }).observe(document, { childList: true, subtree: true, characterData: true });`,
  T4: `new MutationObserver(() => { for (const r of document.querySelectorAll('[data-in-use]')) r.removeAttribute("data-in-use"); }).observe(document, { childList: true, subtree: true, attributes: true });`,
  T5: `new MutationObserver(() => { for (const b of document.querySelectorAll('[data-pk681-pill="ver"][aria-pressed="true"]')) b.setAttribute("aria-pressed", "false"); }).observe(document, { childList: true, subtree: true, attributes: true });`,
  T6: `new MutationObserver(() => { const r = [...document.querySelectorAll("${ROOT}")].find((x) => x.getClientRects().length); if (r && !r.querySelector("#pk681-wide")) { const d = document.createElement("div"); d.id = "pk681-wide"; d.style.cssText = "width:4000px;height:2px"; r.appendChild(d); } }).observe(document, { childList: true, subtree: true });`,
};
const plantKeys = BREAK === "all" ? Object.keys(PLANTS) : BREAK.split(",").filter(Boolean);
const plant = async (page: Page, k: string) => {
  if (!plantKeys.includes(k)) return;
  await page.addInitScript((src) => {
    const go = () => new Function(src as string)();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }, PLANTS[k]);
};

async function open(page: Page, route: string, ms: string, size: { width: number; height: number }) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, route, size);
  await expect(page.locator(`${ROOT} [data-pk65="landing"], ${ROOT} [data-pk65="workspace"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}
const vis = (page: Page, sel: string) => page.locator(`${ROOT} ${sel}`).locator("visible=true").first();
const drawer = (page: Page) => page.locator(DRAWER);
const focusIn = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a ? (a.dataset.pk681 ?? a.dataset.pk68 ?? a.dataset.pk62 ?? a.dataset.pk65 ?? a.tagName) : null;
});
const alertOf = (page: Page) => page.locator('[data-pk681="alert"]').textContent().catch(() => null);
const saveNew = (page: Page) => drawer(page).locator('[data-pk681="save"]').click();
const pill = (page: Page, k: string, id: string) => drawer(page).locator(`[data-pk681-pill="${k}"][data-id="${id}"]`);

/* ══ T1 — the openers, the closes, focus ══ */
for (const width of WIDTHS) {
  test(`T1 every opener; Escape, ✕ and the scrim close it; focus returns at ${width}`, async ({ page }) => {
    await plant(page, "T1");
    const size = { width, height: HEIGHT };
    const got: Record<string, unknown> = {};
    await open(page, ROUTE, MS, size);
    /* the heading: three ways to close, focus back to the button each time */
    for (const how of ["escape", "x", "scrim"] as const) {
      await vis(page, '[data-pk68="new"]').focus();
      await vis(page, '[data-pk68="new"]').click();
      await expect(drawer(page)).toBeVisible();
      await page.waitForTimeout(250);
      const f = await focusIn(page);
      if (how === "escape") await page.keyboard.press("Escape");
      else if (how === "x") await drawer(page).getByRole("button", { name: "Close" }).click();
      else await page.locator('[data-pk62="drawer-layer"]').click({ position: { x: 12, y: HEIGHT / 2 } });
      await expect(drawer(page)).toHaveCount(0);
      await page.waitForTimeout(250);
      got[`head-${how}`] = { focusOnOpen: f, focusAfter: await focusIn(page) };
    }
    /* the dashed card */
    await vis(page, '[data-pk68="list-new"]').click();
    await expect(drawer(page)).toBeVisible(); await page.waitForTimeout(250);
    const cardF = await focusIn(page);
    await page.keyboard.press("Escape"); await expect(drawer(page)).toHaveCount(0); await page.waitForTimeout(250);
    got.card = { focusOnOpen: cardF, focusAfter: await focusIn(page) };
    /* How it works → + New package (How it works leaves first, so focus has no opener to go back to) */
    await vis(page, '[data-pk68="how"]').click();
    await vis(page, '[data-pk65="hero-new"]').click();
    await expect(drawer(page)).toBeVisible(); await page.waitForTimeout(250);
    got.how = { focusOnOpen: await focusIn(page) };
    await page.keyboard.press("Escape"); await expect(drawer(page)).toHaveCount(0);
    /* day one */
    await open(page, ROUTE, EMPTY, size);
    await vis(page, '[data-pk65="hero-new"]').click();
    await expect(drawer(page)).toBeVisible(); await page.waitForTimeout(250);
    const dayF = await focusIn(page);
    await page.keyboard.press("Escape"); await expect(drawer(page)).toHaveCount(0); await page.waitForTimeout(250);
    got.dayOne = { focusOnOpen: dayF, focusAfter: await focusIn(page) };
    console.log(`[T1 ${width}]`, JSON.stringify(got));
    for (const k of ["head-escape", "head-x", "head-scrim"]) expect(got[k], k).toEqual({ focusOnOpen: "name", focusAfter: "new" });
    expect(got.card).toEqual({ focusOnOpen: "name", focusAfter: "list-new" });
    expect(got.how).toEqual({ focusOnOpen: "name" });
    expect(got.dayOne).toEqual({ focusOnOpen: "name", focusAfter: "hero-new" });
  });
}

/* ══ T2 — the stops ══ */
for (const width of WIDTHS) {
  test(`T2 each stop shows its words and nothing is written at ${width}`, async ({ page }) => {
    await plant(page, "T2");
    const before = (await pkgsOf(MS)).length;
    await open(page, ROUTE, MS, { width, height: HEIGHT });
    await vis(page, '[data-pk68="new"]').click();
    await expect(drawer(page)).toBeVisible();
    const r: Record<string, unknown> = {};
    await saveNew(page); await page.waitForTimeout(300);
    r.name = { words: await alertOf(page), role: await page.locator('[data-pk681="alert"]').getAttribute("role").catch(() => null), focus: await focusIn(page) };
    await drawer(page).locator('[data-pk681="name"]').fill("pk681 T2");
    await saveNew(page); await page.waitForTimeout(300);
    r.version = await alertOf(page);
    await pill(page, "ver", "bv-world").click();
    await drawer(page).locator('[data-pk681="use"]').click();
    await saveNew(page); await page.waitForTimeout(300);
    r.letter = await alertOf(page);
    await page.waitForTimeout(800);
    r.written = (await pkgsOf(MS)).length - before;
    r.open = await drawer(page).count();
    console.log(`[T2 ${width}]`, JSON.stringify(r));
    await drawer(page).locator('[data-pk681="cancel"]').click();
    expect(r.name).toEqual({ words: "Give the package a name first.", role: "alert", focus: "name" });
    expect(r.version).toBe("Pick the version the sample comes from.");
    expect(r.letter).toBe("It needs a query letter before it can go out.");
    expect(r.written, "nothing written").toBe(0);
    expect(r.open, "the drawer stays").toBe(1);
  });
}

/* ══ T3 — what is chosen is what is saved ══ */
for (const width of WIDTHS) {
  test(`T3 a version, a letter and two extras saved show exactly those at ${width}`, async ({ page }) => {
    await plant(page, "T3");
    const name = `pk681 T3 ${width}`;
    await open(page, ROUTE, MS, { width, height: HEIGHT });
    await vis(page, '[data-pk68="new"]').click();
    await expect(drawer(page)).toBeVisible();
    await drawer(page).locator('[data-pk681="name"]').fill(name);
    await pill(page, "ver", "bv-world").click();
    await pill(page, "let", "seed-mat-ql2").click();
    await pill(page, "syn", "seed-mat-syn").click();
    await pill(page, "ext", "ext-qqffe7eah").click();
    const pressed = await drawer(page).locator('[aria-pressed="true"]').evaluateAll((xs) => xs.map((x) => `${x.getAttribute("data-pk681-pill")}:${x.getAttribute("data-id")}:${!!x.querySelector("svg")}`));
    await saveNew(page);
    await expect(drawer(page)).toHaveCount(0, { timeout: 15_000 });
    await page.waitForTimeout(800);
    const p = (await mine()).find((x) => x.packageName === name);
    const ui = await page.evaluate(({ root, id }) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      return {
        open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null,
        live: el.querySelector('[role="tab"][aria-selected="true"]')?.id ?? null,
        card: el.querySelector(`[data-pk62-row="${id}"] [data-pk68="has"]`)?.textContent ?? null,
        toast: [...document.querySelectorAll("[role='status'], [role='alert'], .toast, [data-toast]")].map((x) => x.textContent ?? "").find((t) => t.includes("saved.")) ?? null,
      };
    }, { root: ROOT, id: p?.id ?? "" });
    const rec = p ? Object.fromEntries(Object.entries(p).filter(([k]) => !["userId", "createdDate", "status", "id"].includes(k))) : null;
    console.log(`[T3 ${width}]`, JSON.stringify({ pressed, rec, ui }));
    expect(pressed.sort()).toEqual(["ext:ext-qqffe7eah:true", "let:seed-mat-ql2:true", "syn:seed-mat-syn:true", "ver:bv-world:true"]);
    expect(rec).toEqual({
      manuscriptId: MS, packageName: name, bookVersionId: "bv-world", queryLetterVersionId: "seed-mat-ql2", synopsisVersionId: "seed-mat-syn",
      samplePagesVersionId: "", extraIds: ["ext-qqffe7eah"], otherMaterials: "Author bio", icon: "box",
      edition: 1, /* db.addPackage's own (lib/db.tsx), as every new package */
    });
    expect(ui.open, "the new package is open").toBe(p!.id);
    expect(ui.live, "the Live tab").toMatch(/live/);
    expect(ui.card).toBe("Comps-forward · Worldbuilding-first");
    expect(ui.toast ?? "").toContain(`${name} saved.`);
  });
}

/* ══ T4 — the switch ══ */
for (const width of WIDTHS) {
  test(`T4 the switch on makes it the one in use; off leaves the one in use alone at ${width}`, async ({ page }) => {
    await plant(page, "T4");
    await open(page, ROUTE, MS, { width, height: HEIGHT });
    const make = async (name: string, on: boolean) => {
      await vis(page, '[data-pk68="new"]').click();
      await expect(drawer(page)).toBeVisible();
      await drawer(page).locator('[data-pk681="name"]').fill(name);
      await pill(page, "ver", "bv-prologue").click();
      await pill(page, "let", "seed-mat-ql3").click();
      const sw = drawer(page).locator('[data-pk681="use"]');
      const startsOff = await sw.getAttribute("aria-checked");
      if (on) await sw.click();
      await saveNew(page);
      await expect(drawer(page)).toHaveCount(0, { timeout: 15_000 });
      await page.waitForTimeout(1000);
      return startsOff;
    };
    const was = await activeOf();
    const off1 = await make(`pk681 T4 on ${width}`, true);
    const onId = (await mine()).find((x) => x.packageName === `pk681 T4 on ${width}`)!.id;
    const afterOn = await activeOf();
    const badgeOn = await vis(page, `[data-pk62-row="${onId}"]`).getAttribute("data-in-use");
    const off2 = await make(`pk681 T4 off ${width}`, false);
    const afterOff = await activeOf();
    console.log(`[T4 ${width}]`, JSON.stringify({ was, onId, afterOn, badgeOn, afterOff, switchOnOpen: [off1, off2] }));
    await sweep(wasActive);
    expect([off1, off2], "the switch is off on open").toEqual(["false", "false"]);
    expect(afterOn, "switch on: the new one is in use").toBe(onId);
    expect(badgeOn, "its card says In use").toBe("true");
    expect(afterOff, "switch off: the one in use is left alone").toBe(onId);
  });
}

/* ══ T5 — ?new=1&version= ══ */
for (const width of WIDTHS) {
  test(`T5 ?new=1&version= preselects that version at ${width}`, async ({ page }) => {
    await plant(page, "T5");
    await open(page, `${ROUTE}?new=1&version=bv-rr`, MS, { width, height: HEIGHT });
    await expect(drawer(page)).toBeVisible({ timeout: 15_000 });
    const pills = await drawer(page).locator('[data-pk681-pill="ver"]').evaluateAll((xs) => xs.map((x) => [x.getAttribute("data-id"), x.getAttribute("aria-pressed")]));
    console.log(`[T5 ${width}]`, JSON.stringify(pills));
    await page.keyboard.press("Escape");
    expect(pills).toEqual([["bv-prologue", "false"], ["bv-world", "false"], ["bv-rr", "true"]]);
  });
}

/* ══ T6 — Edit unchanged; no sideways overflow ══ */
const overflow = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  let p: HTMLElement | null = el.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  const d = document.querySelector<HTMLElement>('[data-pk62="drawer"]');
  return {
    page: Math.max(0, el.scrollWidth - el.clientWidth), scroller: p ? Math.max(0, p.scrollWidth - p.clientWidth) : 0,
    doc: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    drawer: d ? Math.max(0, d.scrollWidth - d.clientWidth) : null,
  };
}, ROOT);
for (const width of WIDTHS) {
  test(`T6 Edit still asks the name, "Who is it for?" and the icon; no sideways overflow at ${width}`, async ({ page }) => {
    await plant(page, "T6");
    await open(page, ROUTE, MS, { width, height: HEIGHT });
    await vis(page, '[data-pk68="new"]').click();
    await expect(drawer(page)).toBeVisible();
    const newO = await overflow(page);
    await page.keyboard.press("Escape");
    await vis(page, '[data-pk62="open"] [data-pk68="head"]').getByRole("button", { name: "Edit", exact: true }).click();
    const ed = page.locator('[data-pk62="drawer"]');
    await expect(ed).toBeVisible();
    const words = await ed.evaluate((d) => ({
      title: d.querySelector("#k62-hdrT")?.textContent, labels: [...d.querySelectorAll(".k62-fld > span")].map((s) => s.textContent),
      icons: d.querySelectorAll('[role="radiogroup"] [role="radio"]').length, ok: d.querySelector('[data-pk62="d-ok"]')?.textContent,
    }));
    const editO = await overflow(page);
    await page.keyboard.press("Escape");
    const pageO = await overflow(page);
    console.log(`[T6 ${width}]`, JSON.stringify({ words, newO, editO, pageO }));
    expect(words.title).toBe("Edit package");
    expect(words.labels).toEqual(["Name", "Who is it for?", "Icon"]);
    expect(words.icons).toBeGreaterThan(1);
    expect(words.ok).toBe("Save");
    for (const [k, o] of Object.entries({ newO, editO, pageO })) expect(o, k).toEqual({ page: 0, scroller: 0, doc: 0, drawer: k === "pageO" ? null : 0 });
  });
}
