/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (brief 2, design-refs/materials-four-tabs-v1) — the Materials page at /materials/library,
 * measured at 1288, 1680 and 1100 on the emulator harness.
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const HEIGHT = 900;
const ROUTE = "/materials/library";
const PAGE = '[data-msh="page"]';
const SHOTS = resolve(REPO, "reports/materials-shelves-v1");
const MS = process.env.MSH_MS ?? "msv12-ms";

const pin = async (page: Page, ms: string) => {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
};
const vis = (page: Page) => page.locator(`${PAGE}:visible`).first();

/* ══ the emulator, for the writing checks (each puts back what it wrote, in the same run) ══ */
const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string };
const UID = HARNESS.uid;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("materialsShelves.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "msh") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "msh");
  adm = { db: getFirestore(app), FieldValue };
  return adm;
}
const msRef = (ms: string) => admin().db.doc(`users/${UID}/manuscripts/${ms}`);
const pkgRef = (id: string) => admin().db.doc(`users/${UID}/packages/${id}`);
const get = async (r: any) => ((await r.get()).data() ?? {}) as Record<string, any>;
/** put a field back exactly: a missing one is deleted, not written as undefined */
const putBack = (v: unknown) => (v === undefined ? admin().FieldValue.delete() : v);

const ADD_MS = "cv25-ms", ADD_PKG = "cv25-pkg-std", SENT_MS = "msv12-ms";
const sup = (page: Page) => page.locator('[data-msh="sup-drawer"]');
const supBtn = (page: Page, k: string) => sup(page).locator(`[data-msh="${k}"]`);

test("S1 adding a supplementary material: the stops, the save, a reload, the New package journey, Edit and Undo", async ({ page }) => {
  const ms0 = await get(msRef(ADD_MS));
  const pk0 = await get(pkgRef(ADD_PKG));
  await msRef(ADD_MS).update({ activePackageId: ADD_PKG });
  const r: Record<string, unknown> = {};
  try {
    await pin(page, ADD_MS);
    await openRoute(page, ROUTE, { width: 1288, height: HEIGHT });
    const root = vis(page);
    await root.locator('[data-msh="add"][data-k="supplementary"]').click();
    await expect(sup(page)).toBeVisible();
    r.title = (await sup(page).locator("h2").innerText()).replace(/\s+/g, " ");
    r.focus = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-c"));
    r.attach = await sup(page).getByText("Attach a file").count();
    const alert = async () => (await supBtn(page, "sup-alert").innerText()).trim();
    await supBtn(page, "sup-save").click();
    r.e1 = await alert();
    await sup(page).locator('[data-msh="sup-type"][data-c="Something else"]').click();
    await supBtn(page, "sup-save").click();
    r.e2 = await alert();
    await page.waitForTimeout(150);
    r.e2focus = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-msh"));
    await supBtn(page, "sup-other").fill("Marketing plan");
    await supBtn(page, "sup-save").click();
    r.e3 = await alert();
    /* the name follows a listed kind until one is typed */
    await sup(page).locator('[data-msh="sup-type"][data-c="Pitch sheet"]').click();
    r.autoName = await supBtn(page, "sup-name").inputValue();
    await sup(page).locator('[data-msh="sup-type"][data-c="Something else"]').click();
    /* the panel moves focus to "What is it?" on the next frame: wait for it, or a quick fill lands in the wrong box */
    await expect(supBtn(page, "sup-other")).toBeFocused();
    await supBtn(page, "sup-other").fill("Marketing plan");
    await supBtn(page, "sup-name").fill("msh Plan");
    await supBtn(page, "sup-text").fill("One two three");
    r.words = await supBtn(page, "sup-words").innerText();
    r.rows = await sup(page).locator('[data-msh="sup-pkg"]').count();
    await sup(page).locator(`[data-msh="sup-pkg"][data-id="${ADD_PKG}"]`).click();
    r.current = await supBtn(page, "sup-current").count();
    await page.screenshot({ path: `${SHOTS}/sup-panel-1288.png` });
    await supBtn(page, "sup-save").click();
    await expect(sup(page)).toHaveCount(0);
    r.toast = await page.getByText("msh Plan saved.").count();
    const open = root.locator('#shelf-supplementary [data-msh="sup-open"]');
    await expect(open).toBeVisible();
    r.openName = await open.locator('[data-msh="sup-name"]').innerText();
    const ms1 = await get(msRef(ADD_MS));
    const x = (ms1.extras ?? []).find((e: any) => e.name === "msh Plan");
    r.stored = x ? { kind: x.kind, text: x.text, stamped: !!x.updatedAt, idOk: /^ext-/.test(x.id) } : null;
    const pk1 = await get(pkgRef(ADD_PKG));
    r.pkg = { ticks: (pk1.extraIds ?? []).includes(x?.id), mirror: pk1.otherMaterials };

    /* a reload: the card is there, with its words */
    await page.reload();
    await page.waitForTimeout(2500);
    const card = vis(page).locator(`[data-msh="card"][data-k="supplementary"][data-id="${x?.id}"]`);
    await expect(card).toBeVisible();
    r.card = (await card.innerText()).replace(/\s+/g, " ").trim();
    /* never two of one name: a second "msh plan" (any case) is refused, and nothing is written */
    await vis(page).locator('[data-msh="add"][data-k="supplementary"]').click();
    await sup(page).locator('[data-msh="sup-type"][data-c="Author bio"]').click();
    await supBtn(page, "sup-name").fill("MSH plan");
    await supBtn(page, "sup-save").click();
    r.e4 = await alert();
    r.e4wrote = ((await get(msRef(ADD_MS))).extras ?? []).length;
    await supBtn(page, "sup-cancel").click();
    await expect(sup(page)).toHaveCount(0);

    /* Edit: the same panel, filled; unticking writes the package; Undo puts both back */
    await page.goto(ROUTE);
    await page.waitForTimeout(2500);
    await vis(page).locator(`[data-msh="card"][data-k="supplementary"][data-id="${x?.id}"]`).click();
    await vis(page).locator('[data-msh="sup-edit"]').click();
    await expect(sup(page)).toBeVisible();
    r.edit = { m: await sup(page).getAttribute("data-m"), name: await supBtn(page, "sup-name").inputValue(), other: await supBtn(page, "sup-other").inputValue(),
      text: await supBtn(page, "sup-text").inputValue(), ticked: await sup(page).locator(`[data-msh="sup-pkg"][data-id="${ADD_PKG}"]`).getAttribute("aria-checked") };
    await sup(page).locator(`[data-msh="sup-pkg"][data-id="${ADD_PKG}"]`).click();
    await supBtn(page, "sup-save").click();
    await expect(sup(page)).toHaveCount(0);
    await page.waitForTimeout(600);
    r.untick = ((await get(pkgRef(ADD_PKG))).extraIds ?? []).includes(x?.id);
    await page.locator(".sa-toast-undo").locator("visible=true").first().click();
    await page.waitForTimeout(1200);
    r.undone = ((await get(pkgRef(ADD_PKG))).extraIds ?? []).includes(x?.id);
  } finally {
    await msRef(ADD_MS).update({ extras: putBack(ms0.extras), activePackageId: putBack(ms0.activePackageId) });
    await pkgRef(ADD_PKG).update({ extraIds: putBack(pk0.extraIds), otherMaterials: putBack(pk0.otherMaterials) });
    for (const d of (await admin().db.collection(`users/${UID}/packages`).where("manuscriptId", "==", ADD_MS).get()).docs) {
      if (String(d.data().packageName).startsWith("msh ")) await d.ref.delete();
    }
  }
  console.log("[S1]", JSON.stringify(r));
  expect(r.title).toBe("Something extra. For when an agent asks.");
  expect(r.focus, "focus starts on the first kind").toBe("Author bio");
  expect(r.attach, "no Storage on dev: Attach a file is hidden").toBe(0);
  expect([r.e1, r.e2, r.e3]).toEqual(["Choose what it is first.", "Say what it is.", "Give it a name."]);
  expect(r.e2focus).toBe("sup-other");
  expect(r.autoName).toBe("Pitch sheet");
  expect(r.e4, "never two of one name").toBe("You already have one with that name.");
  expect(r.e4wrote).toBe(1);
  expect(r.words).toBe("3 words");
  expect(r.rows).toBe(4);
  expect(r.current, "the current-package note").toBe(1);
  expect(r.toast).toBeGreaterThan(0);
  expect(r.openName).toBe("msh Plan");
  expect(r.stored).toEqual({ kind: "Marketing plan", text: "One two three", stamped: true, idOk: true });
  expect(r.pkg).toEqual({ ticks: true, mirror: "msh Plan" });
  expect(r.card).toContain("Marketing plan · 3 words");
  expect(r.card).toContain("Goes out in 1 package");
  expect(r.edit).toEqual({ m: "edit", name: "msh Plan", other: "Marketing plan", text: "One two three", ticked: "true" });
  expect(r.untick).toBe(false);
  expect(r.undone).toBe(true);
});

test("S2 a sent package cannot be ticked", async ({ page }) => {
  const ms0 = await get(msRef(SENT_MS));
  const r: Record<string, unknown> = {};
  try {
    await pin(page, SENT_MS);
    await openRoute(page, ROUTE, { width: 1288, height: HEIGHT });
    await vis(page).locator('[data-msh="add"][data-k="supplementary"]').click();
    await expect(sup(page)).toBeVisible();
    const rows = sup(page).locator('[data-msh="sup-pkg"]');
    r.rows = await rows.count();
    r.sent = await sup(page).locator('[data-msh="sup-pkg"][data-sent="1"]').count();
    const one = rows.first();
    r.disabled = await one.isDisabled();
    r.checked = await one.getAttribute("aria-checked");
    r.line = (await one.locator("em").innerText()).trim();
    await one.click({ force: true });
    r.after = await one.getAttribute("aria-checked");
    await page.screenshot({ path: `${SHOTS}/sup-sent-packages-1288.png` });
    await supBtn(page, "sup-cancel").click();
    r.wrote = JSON.stringify((await get(msRef(SENT_MS))).extras) !== JSON.stringify(ms0.extras);
  } finally {
    await msRef(SENT_MS).update({ extras: putBack(ms0.extras) });
  }
  console.log("[S2]", JSON.stringify(r));
  expect(r).toEqual({ rows: 3, sent: 3, disabled: true, checked: "false", line: "Already sent, so its contents are fixed. Make a copy to add this.", after: "false", wrote: false });
});

test("S3 the New package journey lists a supplementary material added on the Materials page", async ({ page }) => {
  const ms0 = await get(msRef(SENT_MS));
  const r: Record<string, unknown> = {};
  try {
    await pin(page, SENT_MS);
    await openRoute(page, ROUTE, { width: 1288, height: HEIGHT });
    await vis(page).locator('[data-msh="add"][data-k="supplementary"]').click();
    await sup(page).locator('[data-msh="sup-type"][data-c="Chapter outline"]').click();
    await supBtn(page, "sup-name").fill("msh Outline");
    await supBtn(page, "sup-save").click();
    await expect(sup(page)).toHaveCount(0);
    const x = ((await get(msRef(SENT_MS))).extras ?? []).find((e: any) => e.name === "msh Outline");
    r.saved = !!x;
    await page.goto("/queries/packages");
    await page.waitForTimeout(2500);
    const pk = page.locator("[data-pk62='page']").locator("visible=true").first();
    const count = async () => (await admin().db.collection(`users/${UID}/packages`).where("manuscriptId", "==", SENT_MS).get()).size;
    const nPk = await count();
    await pk.locator('[data-pk68="new"]').locator("visible=true").first().click();
    const J = page.locator('[data-pk70="journey"]');
    await expect(J).toBeVisible();
    await J.locator('[data-pk70="name"]').fill("msh journey");
    await J.locator('[data-pk70="name"]').press("Enter");
    const steps: string[] = [];
    for (let i = 0; i < 6; i++) {
      const step = String(await J.getAttribute("data-step"));
      steps.push(step);
      if (step === "ext") break;
      if (step === "let") { await J.locator('[data-pk70-row="let"]').first().click(); }
      else await J.locator(`[data-pk70-row="${step}"]`).first().click();
      await page.waitForTimeout(250);
      if ((await J.getAttribute("data-step")) === step && (await J.locator('[data-pk70="next"]').count())) await J.locator('[data-pk70="next"]').click();
      await page.waitForTimeout(250);
    }
    r.steps = steps.join(">");
    r.row = (await J.locator(`[data-pk70-row="ext"][data-id="${x?.id}"]`).innerText().catch(() => "")).trim();
    await page.screenshot({ path: `${SHOTS}/sup-in-new-package-1288.png` });
    await J.locator('[data-pk70="close"]').click();
    r.wrote = (await count()) - nPk;
  } finally {
    await msRef(SENT_MS).update({ extras: putBack(ms0.extras) });
  }
  console.log("[S3]", JSON.stringify(r));
  expect(r.saved).toBe(true);
  expect(String(r.steps).endsWith("ext")).toBe(true);
  expect(r.row).toContain("msh Outline");
  expect(r.wrote, "the journey was closed: nothing written").toBe(0);
});

/* ══ M — the page at each width: four shelves, their counts against the data, the cards, the open views, folding ══ */
const SHELVES = ["letters", "comps", "synopses", "supplementary"] as const;
const userRef = () => admin().db.doc(`users/${UID}`);
const expectedCounts = async (ms: string) => {
  const m = await get(msRef(ms));
  const vs = (await admin().db.collection(`users/${UID}/versions`).where("manuscriptId", "==", ms).get()).docs.map((d: any) => d.data());
  const live = (t: string) => vs.filter((v: any) => v.componentType === t && (v.status ?? "Active") !== "Retired").length;
  /* the old pages' own counts: live letters (QueryLettersPage), every comp (ComparableTitlesPage), live synopses (SynopsesPage), the extras */
  return { letters: live("Query Letter"), comps: (m.comps ?? []).length, synopses: live("Synopsis"), supplementary: (m.extras ?? []).length };
};

for (const width of [1288, 1680, 1100]) {
  test(`M1 the four shelves, their counts and cards, each open view, and folding remembered at ${width}`, async ({ page }) => {
    const prefs0 = (await get(userRef())).todoPrefs?.materials;
    const r: Record<string, unknown> = {};
    try {
      await pin(page, MS);
      await openRoute(page, ROUTE, { width, height: HEIGHT });
      const root = vis(page);
      await expect(root).toBeVisible();
      r.order = await root.locator('[data-msh="shelf"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-k")));
      r.names = await root.locator('[data-msh="name"]').allInnerTexts();
      const want = await expectedCounts(MS);
      const got: Record<string, unknown> = {}, cards: Record<string, number> = {};
      for (const k of SHELVES) {
        got[k] = Number(await root.locator(`#shelf-${k} [data-msh="count"]`).innerText());
        cards[k] = await root.locator(`#shelf-${k} [data-msh="grid"]`).first().locator('[data-msh="card"]').count();
      }
      r.counts = got; r.want = want; r.cards = cards;
      r.overflowX = await page.evaluate(() => { const e = document.querySelector('[data-msh="page"]') as HTMLElement | null; return e ? e.scrollWidth - e.clientWidth : -1; });
      r.cardMinW = await root.locator('[data-msh="card"]').evaluateAll((els) => Math.min(...els.map((e) => Math.round(e.getBoundingClientRect().width))));
      await page.screenshot({ path: `${SHOTS}/page-${width}.png` });
      for (const k of SHELVES) await root.locator(`#shelf-${k}`).screenshot({ path: `${SHOTS}/shelf-${k}-${width}.png` });
      /* each shelf's first card opens its open view in place; choosing it again closes it */
      const opened: Record<string, unknown> = {};
      for (const k of SHELVES) {
        const card = root.locator(`#shelf-${k} [data-msh="card"]`).first();
        await card.click();
        const open = root.locator(`#shelf-${k} [data-msh="open"]`);
        await expect(open).toBeVisible();
        const sel = await card.getAttribute("aria-pressed");
        const bg = await card.evaluate((e) => getComputedStyle(e).backgroundColor);
        const w = await open.evaluate((e) => Math.round(e.getBoundingClientRect().width));
        const gw = await root.locator(`#shelf-${k} [data-msh="grid"]`).first().evaluate((e) => Math.round(e.getBoundingClientRect().width));
        await open.evaluate((e) => e.scrollIntoView({ block: "start" }));
        await page.screenshot({ path: `${SHOTS}/open-${k}-${width}.png` });
        await expect(open, `${k} still open after its screenshot`).toBeVisible();
        await open.locator('[data-msh="close"]').click();
        opened[k] = { sel, navy: bg, fullWidth: w === gw, closed: await open.count() === 0 };
      }
      r.opened = opened;
      /* folding: the letters shelf shut stays shut after a reload, then opens again */
      await root.locator('#shelf-letters [data-msh="fold"]').click();
      r.shut = { expanded: await root.locator('#shelf-letters [data-msh="fold"]').getAttribute("aria-expanded"), body: await root.locator('#shelf-letters [data-msh="body"]').count() };
      await page.waitForTimeout(800);
      r.stored = (await get(userRef())).todoPrefs?.materials?.shut ?? null;
      await page.reload();
      await page.waitForTimeout(2500);
      const root2 = vis(page);
      r.afterReload = await root2.locator('#shelf-letters [data-msh="fold"]').getAttribute("aria-expanded");
      await root2.locator('#shelf-letters [data-msh="fold"]').click();
      await page.waitForTimeout(800);
      r.reopened = { expanded: await root2.locator('#shelf-letters [data-msh="fold"]').getAttribute("aria-expanded"), stored: (await get(userRef())).todoPrefs?.materials?.shut ?? null };
    } finally {
      await userRef().update({ "todoPrefs.materials": putBack(prefs0) });
    }
    console.log(`[M1 ${width}]`, JSON.stringify(r));
    expect(r.order).toEqual([...SHELVES]);
    expect(r.names).toEqual(["Query letters", "Comparable titles", "Synopses", "Supplementary materials"]);
    expect(r.counts, "each shelf's count is its old page's").toEqual(r.want);
    expect(r.cards, "one card per item").toEqual(r.want);
    expect(r.overflowX, "no sideways scroll").toBeLessThanOrEqual(0);
    expect(Number(r.cardMinW)).toBeGreaterThanOrEqual(290);
    for (const k of SHELVES) expect((r.opened as any)[k], k).toEqual({ sel: "true", navy: "rgb(42, 58, 82)", fullWidth: true, closed: true });
    expect(r.shut).toEqual({ expanded: "false", body: 0 });
    expect(r.stored).toEqual(["letters"]);
    expect(r.afterReload, "folding is remembered").toBe("false");
    expect(r.reopened).toEqual({ expanded: "true", stored: [] });
  });
}

/* ══ H — each hash opens its shelf (even one folded shut) and brings it into view ══ */
test("H1 #letters, #comps, #synopses and #supplementary each open their shelf and scroll to it", async ({ page }) => {
  const prefs0 = (await get(userRef())).todoPrefs?.materials;
  const r: Record<string, unknown> = {};
  try {
    await userRef().update({ "todoPrefs.materials": { shut: [...SHELVES] } });
    await pin(page, MS);
    await openRoute(page, ROUTE, { width: 1288, height: HEIGHT });
    r.allShut = await vis(page).locator('[data-msh="fold"][aria-expanded="false"]').count();
    for (const k of SHELVES) {
      await page.goto(`${ROUTE}#${k}`);
      await page.waitForTimeout(1500);
      const sh = vis(page).locator(`#shelf-${k}`);
      /* on screen: its heading inside the window (the last, short shelves cannot scroll to the very top) */
      const top = await sh.evaluate((e) => Math.round(e.getBoundingClientRect().top));
      r[k] = { open: await sh.locator('[data-msh="fold"]').getAttribute("aria-expanded"), inView: top >= 0 && top < HEIGHT - 120 };
    }
  } finally {
    await userRef().update({ "todoPrefs.materials": putBack(prefs0) });
  }
  console.log("[H1]", JSON.stringify(r));
  expect(r.allShut).toBe(4);
  for (const k of SHELVES) expect(r[k], k).toEqual({ open: "true", inView: true });
});

/* ══ R — every old address and deep link lands in the right place ══ */
test("R1 the old addresses, their deep links and the repointed links land on the right shelf, item or journey", async ({ page }) => {
  const RET = "msh-ret-syn";
  await admin().db.doc(`users/${UID}/versions/${RET}`).set({
    id: RET, manuscriptId: MS, userId: UID, componentType: "Synopsis", versionName: "msh Retired synopsis", fileAttached: false,
    createdDate: "2026-10-01T10:00:00.000Z", contentType: "text", contentDraft: "Old words.", wordCount: 2, status: "Retired",
  });
  const r: Record<string, unknown> = {};
  try {
    await pin(page, MS);
    await openRoute(page, ROUTE, { width: 1288, height: HEIGHT });
    const land = async (from: string) => {
      await page.goto(from);
      await page.waitForTimeout(2000);
      const u = new URL(page.url());
      return { path: u.pathname, hash: u.hash, search: u.search };
    };
    const inView = async (k: string) => vis(page).locator(`#shelf-${k}`).evaluate((e, h) => { const t = e.getBoundingClientRect().top; return t >= 0 && t < h - 120; }, HEIGHT);
    r.letters = { ...(await land("/materials/letters")), inView: await inView("letters") };
    r.comps = { ...(await land("/manuscripts/comps")), inView: await inView("comps") };
    r.synopses = { ...(await land("/materials/synopses")), inView: await inView("synopses") };
    /* ?syn= opens that synopsis in place: a live one, and a retired one with the retired ones shown */
    await land("/materials/synopses?syn=msv12-syn-3");
    r.synLive = await vis(page).locator('#shelf-synopses [data-msh="open"]').getAttribute("data-id").catch(() => null);
    await land(`/materials/synopses?syn=${RET}`);
    r.synRetired = { open: await vis(page).locator('#shelf-synopses [data-msh="open"]').getAttribute("data-id").catch(() => null),
      shown: await vis(page).locator('#shelf-synopses [data-msh="retired-toggle"]').getAttribute("aria-expanded") };
    /* ?new=1 opens New synopsis; ?new={shelf} opens each shelf's add journey */
    r.synNew = { ...(await land("/materials/synopses?new=1")), drawer: await page.locator('[data-syn1="drawer"]').count() };
    await page.keyboard.press("Escape");
    r.supNew = { ...(await land("/materials/library?new=supplementary")), drawer: await page.locator('[data-msh="sup-drawer"]').count() };
    await page.keyboard.press("Escape");
    /* the synopses strip on The book (repointed) */
    await page.goto("/manuscripts");
    await page.waitForTimeout(2500);
    await page.locator('[data-ms30="open-synopses"]').locator("visible=true").first().click();
    await page.waitForTimeout(1500);
    r.strip = { path: new URL(page.url()).pathname, hash: new URL(page.url()).hash, inView: await inView("synopses") };
    /* the tabs: four, Materials lit on its page */
    const tabs = page.locator('[data-shell="tab"], [data-sib]').locator("visible=true");
    r.tabs = await page.locator("[data-tab]").locator("visible=true").evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("data-tab")))]);
    await land(ROUTE);
    r.current = await page.locator('[data-tab][aria-current="page"]').locator("visible=true").first().getAttribute("data-tab");
    r.tabLabels = await page.locator("[data-tab]").locator("visible=true").evaluateAll((els) => [...new Set(els.map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim()))]);
    void tabs;
  } finally {
    await admin().db.doc(`users/${UID}/versions/${RET}`).delete();
  }
  console.log("[R1]", JSON.stringify(r));
  expect(r.letters).toEqual({ path: "/materials/library", hash: "#letters", search: "", inView: true });
  expect(r.comps).toEqual({ path: "/materials/library", hash: "#comps", search: "", inView: true });
  expect(r.synopses).toEqual({ path: "/materials/library", hash: "#synopses", search: "", inView: true });
  expect(r.synLive).toBe("msv12-syn-3");
  expect(r.synRetired).toEqual({ open: RET, shown: "true" });
  expect(r.synNew).toMatchObject({ path: "/materials/library", drawer: 1 });
  expect(r.supNew).toMatchObject({ path: "/materials/library", drawer: 1 });
  expect(r.strip).toEqual({ path: "/materials/library", hash: "#synopses", inView: true });
  expect(r.tabs).toEqual(["m-overview", "m-ms", "m-lib", "q-pkg"]);
  expect(r.current).toBe("m-lib");
});

/* ══ R2 — the Overview's letters and comps tiles land on their shelves (in-app links, not the redirect) ══ */
test("R2 the Overview's Query letters and Comps tiles open their shelf on the Materials page", async ({ page }) => {
  await pin(page, MS);
  await openRoute(page, "/materials", { width: 1288, height: HEIGHT });
  const r: Record<string, unknown> = {};
  for (const [k, probe] of [["letters", "tile-letters"], ["comps", "tile-comps"]] as const) {
    await page.goto("/materials");
    await page.waitForTimeout(2000);
    await page.locator(`[data-mov="${probe}"]`).locator("visible=true").first().click();
    await page.waitForTimeout(1500);
    const u = new URL(page.url());
    const top = await vis(page).locator(`#shelf-${k}`).evaluate((e) => Math.round(e.getBoundingClientRect().top));
    r[k] = { path: u.pathname, hash: u.hash, inView: top >= 0 && top < HEIGHT - 120 };
  }
  console.log("[R2]", JSON.stringify(r));
  expect(r.letters).toEqual({ path: "/materials/library", hash: "#letters", inView: true });
  expect(r.comps).toEqual({ path: "/materials/library", hash: "#comps", inView: true });
});
