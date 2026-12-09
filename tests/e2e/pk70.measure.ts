/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v70 (9 Dec) — the New package journey, measured on the emulator's built bundle at 1288 and 1512:
 *   T1  every opener (heading, slim bar, the list's dashed card, How it works, day one) opens it: six steps, only the
 *       first enabled, focus in the name; Escape, ✕ and the scrim close it; focus returns to the opener
 *   T2  each stop shows its words in the footer and nothing is written
 *   T3  a package saved with a letter, version, synopsis and two extras (the seed's one, arriving ticked, and one made in
 *       place) opens showing exactly those under the right groups; the record is exactly that; the Live tab, the toast
 *   T4  "Add a new query letter" makes one with the name only, picks it, marks it New, and it is on the Query letters page
 *   T7  `?new=1&version=` pre-picks the version; Edit keeps its words; nothing overflows sideways
 * (T5 and T6 were dropped by Nick's rulings of 9 Dec: extras have no kind; the lock stays as it is.)
 * The fixture: firebase-admin on the emulator only. Every package, letter and extra this run makes is named "pk70 …" and
 * deleted, and the manuscript's activePackageId and extras put back, in the same run (asserted).
 * PK70_BREAK=all (or a comma list) plants one break per test, made in the page after load; each must fail.
 *
 * Run: npm run e2e:emu -- tests/e2e/pk70.measure.ts --project=measure --workers=1
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

const BREAK = process.env.PK70_BREAK ?? "";
test.describe.configure({ mode: "default" });
test.setTimeout(300_000);

const WIDTHS = [1288, 1512];
const HEIGHT = 900;
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const MS = "seed-ms-1", EMPTY = "cv25-ms-empty";
const J = '[data-pk70="journey"]';

const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string };
const UID = HARNESS.uid;
const MS_DOC = `users/${UID}/manuscripts/${MS}`;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("pk70.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "pk70") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "pk70");
  adm = { db: getFirestore(app), FieldValue };
  return adm;
}
type Doc = { id: string } & Record<string, unknown>;
const pkgsOf = async (ms: string): Promise<Doc[]> => {
  const s = await admin().db.collection(`users/${UID}/packages`).where("manuscriptId", "==", ms).get();
  return s.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...d.data() }));
};
const msDoc = async () => (await admin().db.doc(MS_DOC).get()).data() as Record<string, unknown>;
const mine = async () => (await pkgsOf(MS)).filter((p) => String(p.packageName).startsWith("pk70 "));
const myLetters = async (): Promise<Doc[]> => {
  const s = await admin().db.collection(`users/${UID}/versions`).where("manuscriptId", "==", MS).get();
  return s.docs.map((d: { id: string; data: () => Record<string, unknown> }) => ({ id: d.id, ...d.data() })).filter((v: Doc) => String(v.versionName).startsWith("pk70 "));
};
let was: { active: unknown; extras: unknown } = { active: undefined, extras: undefined };
const sweep = async () => {
  const { db, FieldValue } = admin();
  for (const p of await mine()) await db.doc(`users/${UID}/packages/${p.id}`).delete();
  for (const v of await myLetters()) await db.doc(`users/${UID}/versions/${v.id}`).delete();
  await db.doc(MS_DOC).update({
    activePackageId: was.active === undefined ? FieldValue.delete() : was.active,
    extras: was.extras === undefined ? FieldValue.delete() : was.extras,
  });
};
test.beforeAll(async () => {
  const m = await msDoc();
  /* a run that died part-way leaves its pk70 extras behind: never take those as "what it was" */
  was = { active: m.activePackageId, extras: Array.isArray(m.extras) ? (m.extras as { name: string }[]).filter((e) => !e.name.startsWith("pk70 ")) : m.extras };
  await sweep();
});
/* each test starts from the seed's own extras and packages (T3 at one width must not see T3 at the other) */
test.beforeEach(async () => { await sweep(); });
test.afterAll(async () => {
  await sweep();
  const m = await msDoc();
  const left = { pkgs: (await mine()).length, letters: (await myLetters()).length };
  console.log("[pk70 fixture put back]", JSON.stringify({ active: m.activePackageId, was: was.active, extras: m.extras, left }));
  expect(left, "every pk70 package and letter deleted").toEqual({ pkgs: 0, letters: 0 });
  expect(m.activePackageId, "activePackageId put back").toEqual(was.active);
  expect(m.extras, "the manuscript's extras put back").toEqual(was.extras);
});

/* ── planted breaks: a page script that undoes each test's claim after load (re-applied on every change) ── */
const OBS = (body: string) => `new MutationObserver(() => { ${body} }).observe(document, { childList: true, subtree: true, attributes: true, characterData: true });`;
const PLANTS: Record<string, string> = {
  T1: `document.addEventListener("focusin", (e) => { const t = e.target; if (t && t.matches && t.matches('[data-pk70="name"]')) setTimeout(() => t.blur(), 0); }, true);`,
  T2: OBS(`const a = document.querySelector('[data-pk70="alert"]'); if (a && a.textContent && a.textContent !== "Something went wrong.") a.textContent = "Something went wrong.";`),
  T3: OBS(`for (const h of document.querySelectorAll('[data-pk69="supp"] .n')) if (h.textContent !== "—") h.textContent = "—";`),
  T4: OBS(`for (const i of document.querySelectorAll('[data-pk70="new-tag"]')) i.remove();`),
  T7: OBS(`for (const b of document.querySelectorAll('[data-pk70-row="ver"][aria-pressed="true"]')) b.setAttribute("aria-pressed", "false");`),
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
const jr = (page: Page) => page.locator(J);
const focusIn = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a ? (a.dataset.pk70 ?? a.dataset.pk69 ?? a.dataset.pk68 ?? a.dataset.pk62 ?? a.dataset.pk65 ?? a.tagName) : null;
});
const alertOf = (page: Page) => page.locator('[data-pk70="alert"]').textContent().catch(() => null);
const steps = (page: Page) => jr(page).locator("[data-pk70-step]").evaluateAll((xs) => xs.map((x) => `${x.textContent}:${(x as HTMLButtonElement).disabled ? "off" : "on"}`));
const btn = (page: Page, k: string) => jr(page).locator(`[data-pk70="${k}"]`);
const row = (page: Page, k: string, id: string) => jr(page).locator(`[data-pk70-row="${k}"][data-id="${id}"]`);

/* ══ T1 — the openers, six steps, the closes, focus ══ */
for (const width of WIDTHS) {
  test(`T1 every opener; six steps; Escape, ✕ and the scrim close it; focus returns at ${width}`, async ({ page }) => {
    await plant(page, "T1");
    const size = { width, height: HEIGHT };
    const got: Record<string, unknown> = {};
    await open(page, ROUTE, MS, size);
    for (const how of ["escape", "x", "scrim"] as const) {
      await vis(page, '[data-pk68="new"]').focus();
      await vis(page, '[data-pk68="new"]').click();
      await expect(jr(page)).toBeVisible();
      await page.waitForTimeout(350);
      const f = await focusIn(page);
      if (how === "escape") { got.steps = await steps(page); got.title = await jr(page).locator(".pk70-t h2").textContent(); }
      if (how === "escape") await page.keyboard.press("Escape");
      else if (how === "x") await btn(page, "close").click();
      else await page.locator('[data-pk62="drawer-layer"]').click({ position: { x: 12, y: HEIGHT / 2 } });
      await expect(jr(page)).toHaveCount(0);
      await page.waitForTimeout(250);
      got[`head-${how}`] = { focusOnOpen: f, focusAfter: await focusIn(page) };
    }
    await vis(page, '[data-pk68="list-new"]').click();
    await expect(jr(page)).toBeVisible(); await page.waitForTimeout(350);
    const cardF = await focusIn(page);
    await page.keyboard.press("Escape"); await expect(jr(page)).toHaveCount(0); await page.waitForTimeout(250);
    got.card = { focusOnOpen: cardF, focusAfter: await focusIn(page) };
    /* the slim bar: shows once the heading has scrolled away */
    await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      let p: HTMLElement | null = el.parentElement;
      while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
      if (p) p.scrollTop = 900;
    }, ROOT);
    await page.waitForTimeout(500);
    await vis(page, '[data-pk69="slim-new"]').click();
    await expect(jr(page)).toBeVisible(); await page.waitForTimeout(350);
    const slimF = await focusIn(page);
    await page.keyboard.press("Escape"); await expect(jr(page)).toHaveCount(0); await page.waitForTimeout(250);
    got.slim = { focusOnOpen: slimF, focusAfter: await focusIn(page) };
    await page.evaluate(() => { for (const e of document.querySelectorAll<HTMLElement>("*")) if (e.scrollTop) e.scrollTop = 0; });
    await page.waitForTimeout(300);
    await vis(page, '[data-pk68="how"]').click();
    await vis(page, '[data-pk65="hero-new"]').click();
    await expect(jr(page)).toBeVisible(); await page.waitForTimeout(350);
    got.how = { focusOnOpen: await focusIn(page) };
    await page.keyboard.press("Escape"); await expect(jr(page)).toHaveCount(0);
    await open(page, ROUTE, EMPTY, size);
    await vis(page, '[data-pk65="hero-new"]').click();
    await expect(jr(page)).toBeVisible(); await page.waitForTimeout(350);
    const dayF = await focusIn(page);
    await page.keyboard.press("Escape"); await expect(jr(page)).toHaveCount(0); await page.waitForTimeout(250);
    got.dayOne = { focusOnOpen: dayF, focusAfter: await focusIn(page) };
    console.log(`[T1 ${width}]`, JSON.stringify(got));
    expect(got.title).toBe("A new package.Let’s put it together.");
    expect(got.steps).toEqual(["1Name:on", "2Letter:off", "3Sample:off", "4Synopsis:off", "5Supplementary:off", "6Save:off"]);
    for (const k of ["head-escape", "head-x", "head-scrim"]) expect(got[k], k).toEqual({ focusOnOpen: "name", focusAfter: "new" });
    expect(got.card).toEqual({ focusOnOpen: "name", focusAfter: "list-new" });
    expect(got.slim).toEqual({ focusOnOpen: "name", focusAfter: "slim-new" });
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
    await expect(jr(page)).toBeVisible();
    const r: Record<string, unknown> = {};
    await btn(page, "next").click(); await page.waitForTimeout(250);
    r.name = { words: await alertOf(page), role: await page.locator('[data-pk70="alert"]').getAttribute("role"), step: await jr(page).getAttribute("data-step") };
    await btn(page, "name").fill(`pk70 T2 ${width}`);
    await btn(page, "name").press("Enter");
    r.letterFoot = { skip: await btn(page, "skip").count(), next: await btn(page, "next").count() };
    await btn(page, "skip").click();
    await btn(page, "next").click(); await page.waitForTimeout(250);
    r.version = { words: await alertOf(page), step: await jr(page).getAttribute("data-step") };
    await row(page, "ver", "bv-world").click();
    r.synFoot = { next: await btn(page, "next").count() };
    await row(page, "syn", "none").click();
    await btn(page, "next").click();
    await btn(page, "use").click();
    await btn(page, "save").click(); await page.waitForTimeout(300);
    r.letter = await alertOf(page);
    await page.waitForTimeout(800);
    r.written = (await pkgsOf(MS)).length - before;
    r.open = await jr(page).count();
    console.log(`[T2 ${width}]`, JSON.stringify(r));
    await page.keyboard.press("Escape");
    expect(r.name).toEqual({ words: "Give the package a name first.", role: "alert", step: "name" });
    expect(r.letterFoot, "Letter with none picked: Skip for now, no Continue").toEqual({ skip: 1, next: 0 });
    expect(r.version).toEqual({ words: "Pick the version the sample comes from.", step: "ver" });
    expect(r.synFoot, "Synopsis: nothing to continue with until a row is picked").toEqual({ next: 0 });
    expect(r.letter).toBe("It needs a query letter before it can go out.");
    expect(r.written, "nothing written").toBe(0);
    expect(r.open, "the journey stays").toBe(1);
  });
}

/* ══ T3 — what is chosen is what is saved, and shown under the right groups ══ */
for (const width of WIDTHS) {
  test(`T3 a letter, version, synopsis and two extras saved show exactly those at ${width}`, async ({ page }) => {
    await plant(page, "T3");
    const name = `pk70 T3 ${width}`, extra = `pk70 extra ${width}`;
    await open(page, ROUTE, MS, { width, height: HEIGHT });
    await vis(page, '[data-pk68="new"]').click();
    await expect(jr(page)).toBeVisible();
    await btn(page, "name").fill(name);
    await btn(page, "next").click();
    await row(page, "let", "seed-mat-ql2").click();
    await row(page, "ver", "bv-world").click();
    await row(page, "syn", "seed-mat-syn").click();
    const ext0 = await jr(page).locator('[data-pk70-row="ext"]').evaluateAll((xs) => xs.map((x) => `${x.querySelector("b")?.textContent}:${x.getAttribute("aria-checked")}`));
    const synInExt = await jr(page).locator('[data-pk70-row="ext"]', { hasText: "One-page" }).count();
    await btn(page, "add").click();
    await btn(page, "add-name").fill(extra);
    await btn(page, "add-ok").click();
    await expect(jr(page).locator('[data-pk70-row="ext"]', { hasText: extra })).toHaveCount(1, { timeout: 15_000 });
    /* the row can show (the local snapshot) a moment before the write is confirmed and the journey ticks it */
    await expect(jr(page).locator('[data-pk70-row="ext"][aria-checked="true"]', { hasText: extra })).toHaveCount(1, { timeout: 15_000 });
    const ext1 = await jr(page).locator('[data-pk70-row="ext"]').evaluateAll((xs) => xs.map((x) => `${x.querySelector("b")?.textContent}:${x.getAttribute("aria-checked")}`));
    await btn(page, "next").click();
    const sum = await jr(page).locator("[data-pk70-sum]").evaluateAll((xs) => xs.map((x) => `${x.getAttribute("data-pk70-sum")}=${x.querySelector("b")?.textContent}`));
    await btn(page, "save").click();
    await expect(jr(page)).toHaveCount(0, { timeout: 15_000 });
    await page.waitForTimeout(1000);
    const p = (await mine()).find((x) => x.packageName === name);
    const exId = ((await msDoc()).extras as { id: string; name: string }[]).find((e) => e.name === extra)?.id;
    const ui = await page.evaluate(({ root }) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const o = el.querySelector('[data-pk62="open"]');
      return {
        open: o?.getAttribute("data-pk62-id") ?? null,
        live: el.querySelector('[role="tab"][aria-selected="true"]')?.id ?? null,
        core: [...(o?.querySelectorAll('[data-pk69="core"] [data-pk63="piece-name"]') ?? [])].map((x) => x.textContent),
        supp: [...(o?.querySelectorAll('[data-pk69="supp"] .n') ?? [])].map((x) => x.textContent),
        toast: [...document.querySelectorAll("[role='status'], [role='alert'], .toast, [data-toast]")].map((x) => x.textContent ?? "").find((t) => t.includes("saved.")) ?? null,
      };
    }, { root: ROOT });
    const rec = p ? Object.fromEntries(Object.entries(p).filter(([k]) => !["userId", "createdDate", "status", "id"].includes(k))) : null;
    console.log(`[T3 ${width}]`, JSON.stringify({ ext0, synInExt, ext1, sum, rec, ui }));
    expect(ext0, "the seed's one extra arrives ticked").toEqual(["Author bio:true"]);
    expect(synInExt, "the synopsis never appears in step 5").toBe(0);
    expect(ext1, "the one made in place arrives ticked and marked New").toEqual(["Author bio:true", `${extra}New:true`]);
    expect(sum).toEqual(["let=Comps-forward", "ver=Worldbuilding-first", "syn=One-page", `ext=Author bio, ${extra}`]);
    expect(rec).toEqual({
      manuscriptId: MS, packageName: name, bookVersionId: "bv-world", queryLetterVersionId: "seed-mat-ql2", synopsisVersionId: "seed-mat-syn",
      samplePagesVersionId: "", extraIds: ["ext-qqffe7eah", exId], otherMaterials: `Author bio, ${extra}`, icon: "box", edition: 1,
    });
    expect(ui.open, "the new package is open").toBe(p!.id);
    expect(ui.live, "the Live tab").toMatch(/live/);
    expect(ui.core, "Core materials: letter, sample, synopsis").toEqual(["Comps-forward", "Worldbuilding-first", "One-page"]);
    expect(ui.supp, "Supplementary materials: both extras").toEqual(["Author bio", extra]);
    expect(ui.toast ?? "").toContain(`${name} saved.`);
  });
}

/* ══ T4 — Add a new query letter ══ */
for (const width of WIDTHS) {
  test(`T4 "Add a new query letter" makes one, picks it, and it is on Query letters at ${width}`, async ({ page }) => {
    await plant(page, "T4");
    const letter = `pk70 letter ${width}`;
    await open(page, ROUTE, MS, { width, height: HEIGHT });
    await vis(page, '[data-pk68="new"]').click();
    await expect(jr(page)).toBeVisible();
    await btn(page, "name").fill(`pk70 T4 ${width}`);
    await btn(page, "next").click();
    await btn(page, "add").click();
    const form = { note: await jr(page).locator('[data-pk70="add-form"] p').textContent(), focus: await focusIn(page) };
    await btn(page, "add-name").fill(letter);
    await btn(page, "add-ok").click();
    await expect(jr(page)).toHaveAttribute("data-step", "ver", { timeout: 15_000 });
    const made = (await myLetters()).find((v) => v.versionName === letter);
    await btn(page, "back").click();
    await expect(row(page, "let", made?.id ?? "none")).toHaveCount(1, { timeout: 15_000 });
    const r = await row(page, "let", made!.id).evaluate((x) => ({ pressed: x.getAttribute("aria-pressed"), tag: x.querySelector('[data-pk70="new-tag"]')?.textContent ?? null }));
    await page.keyboard.press("Escape");
    await openRoute(page, "/materials/letters", { width, height: HEIGHT });
    await page.waitForTimeout(1500);
    const onPage = await page.getByText(letter, { exact: true }).locator("visible=true").count();
    console.log(`[T4 ${width}]`, JSON.stringify({ form, made: made && { type: made.componentType, text: made.contentDraft ?? null }, r, onPage }));
    expect(form).toEqual({ note: "It’s added to Query letters, ready for you to write.", focus: "add-name" });
    expect(made?.componentType).toBe("Query Letter");
    expect(r).toEqual({ pressed: "true", tag: "New" });
    expect(onPage, "on the Query letters page").toBeGreaterThan(0);
  });
}

/* ══ T7 — ?new=1&version=; Edit; no sideways overflow ══ */
const overflow = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  let p: HTMLElement | null = el.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  const d = document.querySelector<HTMLElement>('[data-pk62="drawer"]');
  const b = d?.querySelector<HTMLElement>(".pk70-b");
  return {
    page: Math.max(0, el.scrollWidth - el.clientWidth), scroller: p ? Math.max(0, p.scrollWidth - p.clientWidth) : 0,
    doc: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    drawer: d ? Math.max(0, d.scrollWidth - d.clientWidth) + (b ? Math.max(0, b.scrollWidth - b.clientWidth) : 0) : null,
  };
}, ROOT);
for (const width of WIDTHS) {
  test(`T7 ?new=1&version= pre-picks; Edit keeps its words; no sideways overflow at ${width}`, async ({ page }) => {
    await plant(page, "T7");
    await open(page, `${ROUTE}?new=1&version=bv-rr`, MS, { width, height: HEIGHT });
    await expect(jr(page)).toBeVisible({ timeout: 15_000 });
    const o: Record<string, unknown> = { name: await overflow(page) };
    await btn(page, "name").fill("pk70 T7");
    await btn(page, "next").click(); await btn(page, "skip").click();
    const vers = await jr(page).locator('[data-pk70-row="ver"]').evaluateAll((xs) => xs.map((x) => `${x.getAttribute("data-id")}:${x.getAttribute("aria-pressed")}:${x.querySelector("em")?.textContent}`));
    o.ver = await overflow(page);
    await page.keyboard.press("Escape");
    await expect(jr(page)).toHaveCount(0);
    await vis(page, '[data-pk62="open"] [data-pk68="head"]').getByRole("button", { name: "Edit", exact: true }).click();
    const ed = page.locator('[data-pk70="edit"]');
    await expect(ed).toBeVisible();
    const words = await ed.evaluate((d) => ({
      title: d.querySelector("#k62-hdrT")?.textContent, labels: [...d.querySelectorAll(".pk70-fld > label, .pk70-fld > .pk70-lab")].map((s) => s.textContent),
      icons: d.querySelectorAll('[role="radiogroup"] [role="radio"]').length, ok: d.querySelector('[data-pk62="d-ok"]')?.textContent, steps: d.querySelectorAll("[data-pk70-step]").length,
    }));
    o.edit = await overflow(page);
    await page.keyboard.press("Escape");
    o.page = await overflow(page);
    console.log(`[T7 ${width}]`, JSON.stringify({ vers, words, o }));
    expect(vers.map((v) => v.split(":").slice(0, 2).join(":"))).toEqual(["bv-prologue:false", "bv-world:false", "bv-rr:true"]);
    for (const v of vers) expect(v, "each row says Version n").toMatch(/:Version \d+/);
    expect(words).toEqual({ title: "Edit package", labels: ["Name", "Who is it for?", "Icon"], icons: words.icons, ok: "Save", steps: 0 });
    expect(words.icons).toBeGreaterThan(1);
    for (const [k, v] of Object.entries(o)) expect(v, k).toEqual({ page: 0, scroller: 0, doc: 0, drawer: k === "page" ? null : 0 });
  });
}
