/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v4 (brief 3, design-refs/materials-four-tabs-v1) — `/materials` in its five states, on the emulator
 * harness, at 1288, 1680 and 1100:
 *
 *   no-ms     no manuscript: a fresh emulator account of its own, made and deleted by this spec
 *   ms-only   a manuscript and nothing else: "DB60 Pre-query" (db60-pre)
 *   few       a few things added, no query: db60-pre with a version and a query letter written here, removed in the run
 *   pkg       up and running with a package in use: "The Smoke Test" (seed-ms-1) with the package "Autumn agents"
 *             written here (Post-R&R version, the Voice-led letter) and set in use, removed in the run. The harness's
 *             own activePackageId (pkg-h22iuu9vx) names no package, so as seeded nothing is in use.
 *   nopkg     up and running with none: "Harbour of Glass" (msv12-ms, no active package)
 *
 * Screenshots go to reports/materials-overview-v4/.
 */
import { test, expect, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const WIDTHS = [1288, 1680, 1100];
const HEIGHT = 900;
const ROUTE = "/materials";
const PAGE = '.mov[data-mov="page"]';
const SHOTS = resolve(REPO, "reports/materials-overview-v4");
const vis = (page: Page) => page.locator(`${PAGE}:visible`).first();
const pin = async (page: Page, ms: string) => {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
};

/* ══ the emulator: the harness account's docs, and a second account with no manuscript ══ */
const HARNESS = JSON.parse(readFileSync(resolve(REPO, "tests/emulator-seed/harness.json"), "utf8")) as { uid: string; docs: Record<string, Record<string, unknown>> };
const UID = HARNESS.uid;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("materialsOverviewV4.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "mov4") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "mov4");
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
async function withEmptyAccount<T>(run: () => Promise<T>): Promise<T> {
  const PW = randomBytes(18).toString("base64url"), EMAIL = `mov4-${process.pid}@scriptally.test`;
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
  }
}

/** "a few things added, no query": a version and a query letter on db60-pre, put back in the same run */
const FEW_MS = "db60-pre", FEW_LETTER = "mov4-few-ql";
async function withFew<T>(run: () => Promise<T>): Promise<T> {
  const ms0 = await get(doc(`manuscripts/${FEW_MS}`));
  const letter = doc(`versions/${FEW_LETTER}`);
  await doc(`manuscripts/${FEW_MS}`).update({ bookVersions: [{ id: "mov4-bv1", name: "First draft", createdDate: "2026-11-02", kind: "original", changes: ["The draft I started querying with"] }] });
  await letter.set({ id: FEW_LETTER, manuscriptId: FEW_MS, userId: UID, componentType: "Query Letter", versionName: "Hook-first", fileAttached: false, createdDate: "2026-11-03", status: "Active", contentDraft: "Dear agent," });
  try { return await run(); } finally {
    await doc(`manuscripts/${FEW_MS}`).update({ bookVersions: putBack(ms0.bookVersions) });
    await letter.delete();
  }
}

/* "a package in use": a package on seed-ms-1 holding the version and letter in use, put back in the same run */
const PKG = "mov4-pkg", PKG_V = "bv-rr", PKG_L = "seed-mat-ql3", PKG_NAME = "Autumn agents";
async function withPkg<T>(run: () => Promise<T>): Promise<T> {
  const ref = doc("manuscripts/seed-ms-1");
  const ms0 = await get(ref);
  await doc(`packages/${PKG}`).set({ id: PKG, userId: UID, manuscriptId: "seed-ms-1", packageName: PKG_NAME, bookVersionId: PKG_V, queryLetterVersionId: PKG_L,
    synopsisVersionId: "", samplePagesVersionId: "", extraIds: [], status: "Active", createdDate: "2026-11-20T09:00:00.000Z" });
  await ref.update({ activePackageId: PKG, inUseBookVersionId: PKG_V, inUseLetterId: PKG_L });
  try { return await run(); } finally {
    await ref.update({ activePackageId: putBack(ms0.activePackageId), inUseBookVersionId: putBack(ms0.inUseBookVersionId), inUseLetterId: putBack(ms0.inUseLetterId) });
    await doc(`packages/${PKG}`).delete();
  }
}

type State = "no-ms" | "ms-only" | "few" | "pkg" | "nopkg";
const MS_OF: Record<Exclude<State, "no-ms">, string> = { "ms-only": "db60-pre", few: "db60-pre", pkg: "seed-ms-1", nopkg: "msv12-ms" };
async function open(page: Page, s: State, width: number, height = HEIGHT) {
  if (s !== "no-ms") await pin(page, MS_OF[s]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, ROUTE, { width, height });
  await expect(vis(page)).toHaveAttribute("data-mov-state", /day-one|running/, { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
}
/** the whole page in one picture: the stage scrolls inside the shell, so the viewport is made as tall as the page */
async function shot(page: Page, name: string, width: number) {
  const h = await vis(page).evaluate((el) => Math.ceil(el.scrollHeight + el.getBoundingClientRect().top + 40));
  await page.setViewportSize({ width, height: Math.min(Math.max(h, HEIGHT), 9000) });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-${width}.png` });
  await page.setViewportSize({ width, height: HEIGHT });
}

const tileN = (page: Page, k: string) => vis(page).locator(`[data-mov="tile-${k}"] .mov-ot-c`).first();
/** the number a tile settles on (it counts up) */
const settled = async (page: Page, k: string) => {
  let last = "", n = 0;
  await expect.poll(async () => { const t = (await tileN(page, k).textContent())?.trim() ?? ""; n = t === last ? n + 1 : 0; last = t; return n; }, { timeout: 15_000, intervals: [250] }).toBeGreaterThan(2);
  return Number(last);
};

test("V-SHOT day one: no manuscript, at 1288, 1680 and 1100", async ({ page }) => {
  await withEmptyAccount(async () => {
    for (const w of WIDTHS) {
      await open(page, "no-ms", w);
      await expect(vis(page)).toHaveAttribute("data-mov-state", "day-one");
      await expect(vis(page).locator('[data-mov="add-ms-step"]')).toBeVisible();
      await shot(page, "no-ms", w);
    }
  });
  await page.context().clearCookies();
  await page.evaluate(() => indexedDB.databases().then((ds) => Promise.all(ds.map((d) => d.name && indexedDB.deleteDatabase(d.name))))).catch(() => {});
});

test("V-SHOT day one with a manuscript, then a few things added", async ({ page }) => {
  for (const w of WIDTHS) {
    await open(page, "ms-only", w);
    await expect(vis(page)).toHaveAttribute("data-mov-state", "day-one");
    await shot(page, "ms-only", w);
  }
  await withFew(async () => {
    for (const w of WIDTHS) {
      await open(page, "few", w);
      await expect(tileN(page, "versions")).toHaveText("1", { timeout: 30_000 });
      await expect(vis(page)).toHaveAttribute("data-mov-state", "day-one");
      /* the adds: a version and a letter in, so the package gate line is gone */
      await expect(vis(page).locator('[data-mov="add-step"][data-k="package"]')).toBeVisible();
      await expect(vis(page).locator(".mov-gate")).toHaveCount(0);
      await shot(page, "few", w);
    }
  });
});

test("V-SHOT up and running, with a package in use and without one; and the journey view", async ({ page }) => {
  await withPkg(async () => {
    for (const w of WIDTHS) {
      await open(page, "pkg", w);
      await expect(vis(page).locator('[data-mov="in-use-card"]')).toHaveAttribute("data-form", "package", { timeout: 30_000 });
      await shot(page, "pkg", w);
    }
  });
  for (const w of WIDTHS) {
    await open(page, "nopkg", w);
    await expect(vis(page)).toHaveAttribute("data-mov-state", "running");
    await expect(vis(page).locator('[data-mov="in-use-card"]')).toHaveAttribute("data-form", "sending");
    await shot(page, "nopkg", w);
  }
  await open(page, "pkg", 1288);
  await vis(page).locator('[data-mov="how"]').click();
  await expect(vis(page)).toHaveAttribute("data-mov-how", "1");
  await expect(vis(page).locator('[data-mov="s1"]')).toBeVisible();
  await expect(vis(page).locator('[data-mov="tiles"]')).toHaveCount(0);
  await expect(vis(page).locator('[data-mov="add-step"]')).toHaveCount(0);
  await shot(page, "pkg-how", 1288);
});

/* M1 — correction 6: each tile's number is its shelf's count circle (live items only, on /materials/library) */
const SHELF_OF: [tile: string, shelf: string][] = [["letters", "letters"], ["comps", "comps"], ["synopsis", "synopses"], ["extras", "supplementary"]];
test("M1 the tiles' counts are the shelves' counts, in every state that has a manuscript", async ({ page }) => {
  const read: Record<string, unknown> = {};
  const check = async (s: Exclude<State, "no-ms">) => {
    await open(page, s, 1288);
    const tiles: Record<string, number> = {};
    for (const [k] of SHELF_OF) tiles[k] = await settled(page, k);
    await page.goto(new URL("/materials/library", page.url()).toString());
    const shelves: Record<string, number> = {};
    for (const [k, sh] of SHELF_OF) {
      const c = page.locator(`[data-msh="shelf"][data-k="${sh}"] [data-msh="count"]:visible`).first();
      await expect(c).toHaveText(/^\d+$/, { timeout: 30_000 });
      shelves[k] = Number((await c.textContent())!.trim());
    }
    read[s] = { tiles, shelves };
    expect(tiles, s).toEqual(shelves);
  };
  await check("ms-only"); await check("pkg"); await check("nopkg");
  await withFew(async () => { await check("few"); });
  test.info().annotations.push({ type: "counts", description: JSON.stringify(read) });
});

/* M2 — "Harbour of Glass" (msv12-ms) by hand, from tests/emulator-seed/harness.json:
     3 versions (none archived; none stored in use; no active package → the newest, "Fast-paced opening"),
     3 query letters, 2 synopses, 1 supplementary ("Author bio"), 3 packages, none active, 8 queries, none withdrawn.
     q1–q4 went with "Autumn round" (v3, letter v3, Synopsis 1 page, Author bio), q5–q6 with "Agents with MSWL" (v2,
     letter v3, Synopsis 3 pages), q7 with "First round" (letter v1, no version), q8 records nothing; no query records
     what sample the agent asked for; no letter names a comparable title.
     Most used of 8: letter v3 6 (75%), "Fast-paced opening" 4 (50%), "Synopsis, 1 page" 4 (50%).
     Missing: no query letter 1 (q8: sent after the first letter was saved), no version 2 (q7, q8: after Original), no sample 8. */
test("M2 up and running without a package: the card, Most used, Not in use and the missing card against hand counts", async ({ page }) => {
  await open(page, "nopkg", 1288);
  const v = vis(page);
  await expect(v.locator('[data-mov="in-use-card"]')).toHaveAttribute("data-form", "sending");
  await expect(v.locator('[data-mov="in-use-note"]')).toHaveText("Not saved as a package.");
  await expect(v.locator('[data-mov="go-back"]')).toHaveCount(0);
  await expect(v.locator('[data-mov="in-use-row"][data-kind="version"]')).toContainText("Fast-paced opening");
  await expect(v.locator('[data-mov="in-use-row"][data-kind="synopsis"]')).toContainText("None chosen");
  await expect(v.locator('[data-mov="in-use-row"][data-kind="supplementary"]')).toContainText("None chosen");
  await expect(v.locator('[data-mov="tile-synopsis-strip"]')).toHaveText("None in use");
  await expect(v.locator('[data-mov="tile-packages-strip"]')).toHaveText("None in use");
  await expect(v.locator('[data-mov="tile-versions-strip"]')).toContainText("Fast-paced opening");
  const most = await v.locator('[data-mov="most-row"]').evaluateAll((els) => els.map((e) => [e.getAttribute("data-kind"), (e.querySelector(".mov-mur-t span")?.textContent ?? "").trim(), Number(e.querySelector("em b")?.textContent), getComputedStyle(e).getPropertyValue("--w").trim()]));
  expect(most).toEqual([["letter", "Query letter v3", 6, "75%"], ["version", "Fast-paced opening", 4, "50%"], ["synopsis", "Synopsis, 1 page", 4, "50%"]]);
  await expect(v.locator('[data-mov="most-used"] .mov-card-p')).toHaveText("What has gone out with the most of your 8 queries.");
  /* the fill is drawn at its share: the ::before's width over the row's */
  const fill = await v.locator('[data-mov="most-row"]').first().evaluate((e) => parseFloat(getComputedStyle(e, "::before").width) / e.getBoundingClientRect().width);
  expect(fill).toBeGreaterThan(0.74); expect(fill).toBeLessThan(0.76);
  /* eight shown, then See all */
  await expect(v.locator('[data-mov="not-row"]')).toHaveCount(8);
  await expect(v.locator('[data-mov="see-all"]')).toHaveText("See all (10)");
  await v.locator('[data-mov="see-all"]').click();
  await expect(v.locator('[data-mov="not-row"]')).toHaveCount(10);
  const not = await v.locator('[data-mov="not-row"]').evaluateAll((els) => els.map((e) => [e.getAttribute("data-kind"), (e.querySelector("span:last-child")?.textContent ?? "").trim()]));
  const want = [
    ["version", "Dual timeline edit \u00b7 last sent in July"], ["version", "Prologue first, wilderness world building" + "Never sent"],
    ["synopsis", "Synopsis, 1 page \u00b7 last sent in September"], ["synopsis", "Synopsis, 3 pages \u00b7 last sent in July"],
    ["supplementary", "Author bio \u00b7 last sent in September"],
    ["package", "Autumn round \u00b7 last sent in September"], ["package", "Agents with MSWL \u00b7 last sent in July"], ["package", "First round \u00b7 last sent in March"],
  ];
  for (const w of want) expect(not, JSON.stringify(not)).toContainEqual(w);
  /* two of the three letters are not in use (which one is, is the letters page's own reader) */
  expect(not.filter((x) => x[0] === "letter")).toHaveLength(2);
  expect(not).toHaveLength(10);
  const m = await v.locator('[data-mov="missing-n"]').evaluateAll((els) => els.map((e) => [e.getAttribute("data-k"), Number(e.querySelector("b")?.textContent)]));
  expect(m).toEqual([["letter", 1], ["version", 2], ["sample", 8]]);
  /* See these queries opens the Query Centre on exactly the queries counted */
  await v.locator('[data-mov="see-these"]').click();
  await expect(page).toHaveURL(/#?\/queries\?ids=/);
  const ids = new URL(page.url().replace("/#/", "/")).searchParams.get("ids")!.split(",").sort();
  expect(ids).toEqual(["msv12-q-1", "msv12-q-2", "msv12-q-3", "msv12-q-4", "msv12-q-5", "msv12-q-6", "msv12-q-7", "msv12-q-8"]);
});

/* M3 — the card's two forms on "The Smoke Test" with "Autumn agents" in use (withPkg), and Go back with its Undo.
   The in-use letter is moved off the package's (as the letters page would) and back by the page's own Go back and
   Undo, each read back from the database. */
test("M3 a package in use: Current package; a letter changed: Currently being sent, Changed, Go back, and Undo", async ({ page }) => {
  const msRef = doc("manuscripts/seed-ms-1");
  await withPkg(async () => {
    await open(page, "pkg", 1288);
    const v = vis(page);
    const card = v.locator('[data-mov="in-use-card"]');
    await expect(card).toHaveAttribute("data-form", "package", { timeout: 30_000 });
    await expect(card.locator("h2")).toHaveText("Current package");
    await expect(v.locator('[data-mov="in-use-note"]')).toContainText(PKG_NAME);
    await expect(v.locator('[data-mov="in-use-note"]')).toContainText("0 queries sent with it");
    await expect(v.locator('[data-mov="change-package"]')).toBeVisible();
    await expect(v.locator('[data-mov="changed"]')).toHaveCount(0);
    await expect(v.locator('[data-mov="in-use-row"][data-kind="version"]')).toContainText("Post-R&R (T. Marsh)");
    await expect(v.locator('[data-mov="in-use-row"][data-kind="letter"]')).toContainText("Voice-led");
    await expect(v.locator('[data-mov="tile-packages-strip"]')).toContainText(PKG_NAME);
    /* move the letter off the package's */
    await msRef.update({ inUseLetterId: "seed-mat-ql2" });
    await expect(card).toHaveAttribute("data-form", "sending", { timeout: 30_000 });
    await expect(card.locator("h2")).toHaveText("Currently being sent");
    await expect(v.locator('[data-mov="in-use-row"][data-kind="letter"] [data-mov="changed"]')).toBeVisible();
    await expect(v.locator('[data-mov="changed"]')).toHaveCount(1);
    await expect(v.locator('[data-mov="in-use-note"]')).toHaveText(`Not saved as a package. The query letter is different from ${PKG_NAME}.`);
    await expect(v.locator('[data-mov="save-package"]')).toBeVisible();
    await expect(v.locator('[data-mov="go-back"]')).toHaveText(`Go back to ${PKG_NAME}`);
    await shot(page, "pkg-changed", 1288);
    /* Go back: the letter back to the package's; then the toast's Undo puts the moved one back */
    await v.locator('[data-mov="go-back"]').click();
    await expect(card).toHaveAttribute("data-form", "package", { timeout: 30_000 });
    const undo = page.locator(".sa-toast-undo:visible").first();
    await expect(undo).toBeVisible();
    await expect(page.locator(".sa-toast:visible, [class*='sa-toast']:visible").filter({ hasText: `Back to ${PKG_NAME}` }).first()).toBeVisible();
    expect((await get(msRef)).inUseLetterId).toBe(PKG_L);
    expect((await get(msRef)).inUseBookVersionId).toBe(PKG_V);
    /* the toast is the undo: clicked within its ~6s, nothing navigates first */
    await undo.click();
    await expect(card).toHaveAttribute("data-form", "sending", { timeout: 30_000 });
    await expect.poll(async () => (await get(msRef)).inUseLetterId).toBe("seed-mat-ql2");
    expect((await get(msRef)).inUseBookVersionId).toBe(PKG_V);
    /* Save as a package: New package, pre-filled with the in-use version */
    await v.locator('[data-mov="save-package"]').click();
    await expect(page).toHaveURL(new RegExp(`new=1&version=${PKG_V}`));
  });
});

/* M4 — the header sits where the other navy headers sit: the Overview's header box against Analytics' */
test("M4 the header's place and size match another navy header, at each width", async ({ page }) => {
  const box = async (route: string) => {
    await openRoute(page, route, { width: 1288, height: HEIGHT });
    const h = page.locator(".wsnh:visible").first();
    await expect(h).toBeVisible({ timeout: 30_000 });
    return h.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width) }; });
  };
  for (const w of WIDTHS) {
    await pin(page, "seed-ms-1");
    await page.setViewportSize({ width: w, height: HEIGHT });
    const a = await box("/queries/analytics");
    const b = await box(ROUTE);
    expect(b, `at ${w}`).toEqual(a);
  }
  /* the drawing is in the slot, loaded */
  const img = vis(page).locator(".wsnh-art img");
  await expect(img).toHaveAttribute("src", /packages-hero-boxes\.png/);
  expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

/* M5 — Versions opens its New version panel from ?new=1 (the Overview's "Add a version") */
test("M5 Add a version opens Versions' New version panel", async ({ page }) => {
  await pin(page, "seed-ms-1");
  await openRoute(page, "/manuscripts/versions?new=1", { width: 1288, height: HEIGHT });
  await expect(page.locator('[data-journey="vv9-new"]:visible').first()).toBeVisible({ timeout: 30_000 });
  await expect(page).not.toHaveURL(/new=1/);
});
