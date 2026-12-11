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

test("look: the page and each open view", async ({ page }) => {
  await pin(page, MS);
  await openRoute(page, ROUTE, { width: 1288, height: HEIGHT });
  const root = vis(page);
  await expect(root).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/look/page-1288.png`, fullPage: true });
  for (const k of ["letters", "comps", "synopses", "supplementary"]) {
    const card = root.locator(`[data-msh="card"][data-k="${k}"]`).first();
    if (!(await card.count())) { console.log(`LOOK ${k}: no card`); continue; }
    await card.click();
    await page.waitForTimeout(800);
    const open = root.locator(`#shelf-${k} [data-msh="open"]`).first();
    console.log(`LOOK ${k}: open=${await open.count()}`);
    if (await open.count()) await open.screenshot({ path: `${SHOTS}/look/open-${k}-1288.png` });
  }
});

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
