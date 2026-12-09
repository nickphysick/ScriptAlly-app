/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v69 (9 Dec; design-refs/packages-synopses-v69) — THE BRIEF'S FIVE CHECKS, measured on the rendered
 * page at 1288 and 1680, on several packages (seed-ms-1's live list) and on one (its Retired tab). Succeeds pk68.measure.
 *   C1 the name computes to Special Elite 26px; the header is 112px for every package (one not sent, one with no letter
 *      and a retired one included); the hawk's offset from the card's top and right is the same for all (26px above the
 *      card's inner edge, 22px in, 138px, feet on the header's edge); no button over it.
 *   C2 a package with a synopsis shows it third under "Core materials" and not under "Supplementary materials".
 *   C3 after scrolling 600px: the list in view, the open package's header not, the slim bar showing with a working
 *      "+ New package". At the top of the page the slim bar is hidden and cannot be focused or pressed.
 *   C4 pressing a retired package's name in Package performance opens it on the Retired tab with "My packages" at the
 *      top (just under the slim bar); hovering a segment in the first and last performance rows: every corner of the
 *      hover box is the top-most thing at its position.
 *   C5 nothing overflows sideways (Live, Retired, scrolled).
 * The fixture is pk68.measure's (firebase-admin on the emulator only): an unsent package and one with no letter on
 * seed-ms-1, seed-pkg-3 in use, 14 more queries on seed-pkg-1; all put back in the same run (asserted).
 * PK69_SHOTS=<dir> keeps screenshots.
 *
 * Run: npm run e2e:emu -- tests/e2e/pk69.measure.ts --project=measure --workers=1
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { targetEnv, EMULATOR_PROJECT, ROOT as REPO } from "./fsTarget.mjs";

const SHOTS = process.env.PK69_SHOTS ?? "";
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
const UNSENT_ID = "pk69-unsent", NOLETTER_ID = "pk69-noletter";
const EXTRA_Q = Array.from({ length: 14 }, (_, k) => `pk69-q-${k}`);
const Q_DOC = (id: string) => `users/${UID}/queries/${id}`;
let adm: { db: any; FieldValue: any } | null = null;
function admin() {
  if (adm) return adm;
  targetEnv();
  if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("pk69.measure writes the emulator only; FIRESTORE_EMULATOR_HOST is unset.");
  const req = createRequire(resolve(REPO, "functions/package.json"));
  const a = req("firebase-admin");
  const { getFirestore, FieldValue } = req("firebase-admin/firestore");
  const app = a.apps.find((x: { name: string }) => x.name === "pk69") ?? a.initializeApp({ projectId: EMULATOR_PROJECT }, "pk69");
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
  console.log("[pk69 fixture put back]", JSON.stringify({ activePackageId: back, was: wasActive, left }));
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

/* the hawk against the card, the header's height and the name's face, any header button over the hawk */
const hawk = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const card = el.querySelector<HTMLElement>('[data-pk68="card"]')!, img = card.querySelector<HTMLElement>(':scope > [data-pk68="hawk"]');
  const head = el.querySelector<HTMLElement>('[data-pk62="open"] [data-pk68="head"]')!;
  const name = head.querySelector<HTMLElement>('[data-pk63="name"]')!, ns = getComputedStyle(name);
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
    feetOnHead: r1(i.bottom - h.bottom), headH: r1(h.height), over, face: ns.fontFamily, size: ns.fontSize, weight: ns.fontWeight, lh: ns.lineHeight,
    oneLine: name.scrollHeight <= name.clientHeight + 1 && ns.whiteSpace === "nowrap", sticky: getComputedStyle(head).position,
  };
}, ROOT);

/* ══ C1 — the name, the header, the hawk ══ */
for (const width of WIDTHS) {
  test(`C1 the name, the header and the hawk at ${width}`, async ({ page }) => {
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
    await shot(page, `c1-${width}-live`);
    await vis(page, '[data-pk67="tab"][data-k="ret"]').click();
    await page.waitForTimeout(500); await scrollTo(page, 0); await page.waitForTimeout(150);
    got[`${RETIRED} (retired)`] = await hawk(page);
    await shot(page, `c1-${width}-retired`);
    console.log(`[C1 ${width}]`, JSON.stringify(got));
    expect(ids, "the fixture's packages are listed").toEqual(expect.arrayContaining([UNSENT_ID, NOLETTER_ID, LONG, IN_USE]));
    for (const [k, r] of Object.entries(got)) {
      expect(r.shown, `${k}: the hawk shows`).toBe(true);
      if (!r.shown) continue;
      expect(r.face, `${k}: the name in Special Elite`).toMatch(/^"?Special Elite/);
      expect([r.size, r.weight], `${k}: 26px, 400`).toEqual(["26px", "400"]);
      expect(r.oneLine, `${k}: one line`).toBe(true);
      expect(r.headH, `${k}: the header is 112px`).toBe(112);
      expect(r.sticky, `${k}: the header does not stick`).not.toBe("sticky");
      expect([r.top, r.right, r.h, r.feetOnHead], `${k}: 26px above the card's inner edge, 22px in, 138px, feet on the header's edge`).toEqual([-26, 22, 138, 0]);
      expect(r.over, `${k}: no button over the hawk`).toEqual([]);
    }
  });
}

/* ══ C2 — the synopsis is third under Core materials ══ */
for (const width of WIDTHS) {
  test(`C2 the groups at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    await vis(page, `[data-pk62-row="${LONG}"]`).click();
    await page.waitForTimeout(500);
    const r = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const op = el.querySelector<HTMLElement>('[data-pk62="open"]')!;
      const rows = (s: string) => [...op.querySelectorAll<HTMLElement>(`[data-pk69="${s}"] [data-k]`)].map((x) => `${x.dataset.k}: ${x.querySelector("dt")!.textContent} — ${x.querySelector("dd")!.textContent}`);
      const grp = [...op.querySelectorAll<HTMLElement>(".pk68-grp")].map((g) => { const cs = getComputedStyle(g); return `${g.textContent} | ${cs.fontSize} ${cs.fontWeight} ${cs.color}`; });
      const tiles = [...op.querySelectorAll<HTMLElement>('[data-pk69="core"] .pk68-ki, [data-pk69="supp"] .pk68-ki')].map((t) => getComputedStyle(t).backgroundColor);
      return { core: rows("core"), supp: rows("supp"), grp, tiles };
    }, ROOT);
    await shot(page, `c2-${width}`);
    console.log(`[C2 ${width}]`, JSON.stringify(r));
    expect(r.core.map((x) => x.split(":")[0]), "Core materials: letter, sample, synopsis").toEqual(["let", "ver", "syn"]);
    expect(r.core[2], "the synopsis row's words").toMatch(/^syn: Synopsis — .+Sent when the agent asks for one$/);
    expect(r.supp[0], "one Supplementary row").toMatch(/^asks: Sent if an agent asks — /);
    const synName = r.core[2].replace(/^syn: Synopsis — /, "").replace(/Sent when the agent asks for one$/, "");
    expect(r.supp.join(" "), "the synopsis is not among the supplementary materials").not.toContain(synName);
    expect(r.grp.map((g) => g.split(" | ")[0]), "the two labels").toEqual(["Core materials", "Supplementary materials"]);
    for (const g of r.grp) expect(g, "13px semi-bold").toContain("| 13px 600");
    expect(r.tiles.slice(0, 3).every((c) => c === r.tiles[0]) && r.tiles[3] !== r.tiles[0], `three navy tiles, then an outlined one (${r.tiles.join(", ")})`).toBe(true);
  });
}

const slim = (page: Page) => page.evaluate(([root, sc]) => {
  const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
  const port = (0, eval)(sc as string) as HTMLElement, p = port.getBoundingClientRect();
  const bar = el.querySelector<HTMLElement>('[data-pk69="slim"]')!, inner = bar.firstElementChild as HTMLElement, btn = bar.querySelector<HTMLButtonElement>('[data-pk69="slim-new"]')!;
  const at = (s: string) => { const r = el.querySelector<HTMLElement>(s)!.getBoundingClientRect(); return { t: Math.round(r.top - p.top), b: Math.round(r.bottom - p.top) }; };
  const ir = inner.getBoundingClientRect(), br = btn.getBoundingClientRect();
  const before = document.activeElement;
  btn.focus();
  const focusable = document.activeElement === btn;
  (before as HTMLElement | null)?.focus?.({ preventScroll: true });
  const hit = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
  const ttl = bar.querySelector("b")!, ts = getComputedStyle(ttl);
  return {
    on: bar.dataset.on, opacity: getComputedStyle(inner).opacity, inert: bar.inert, top: Math.round(ir.top - p.top), h: Math.round(ir.height),
    wide: Math.round(ir.width), btnH: Math.round(br.height), focusable, pressable: hit === btn || btn.contains(hit),
    title: `${ttl.textContent} | ${ts.fontFamily.split(",")[0]} ${ts.fontSize}`, bg: getComputedStyle(inner).backgroundColor,
    list: at('[data-pk62="list"]'), head: at('[data-pk62="open"] [data-pk68="head"]'), y: port.scrollTop, portH: Math.round(p.height),
    end: Math.round(port.scrollHeight - port.clientHeight - port.scrollTop),
  };
}, [ROOT, SCROLLER]);

/* ══ C3 — what stays put; the slim bar ══ */
for (const width of WIDTHS) {
  test(`C3 the slim bar and the list at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    await vis(page, `[data-pk62-row="${LONG}"]`).click();
    await page.waitForTimeout(500);
    await scrollTo(page, 0); await page.waitForTimeout(300);
    const atTop = await slim(page);
    await scrollTo(page, 600); await page.waitForTimeout(400);
    const down = await slim(page);
    await shot(page, `c3-${width}`);
    await vis(page, '[data-pk69="slim-new"]').click();
    await page.waitForTimeout(600);
    const drawer = await page.locator('[role="dialog"]').locator("visible=true").first().textContent().catch(() => null);
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    console.log(`[C3 ${width}]`, JSON.stringify({ atTop, down, drawer: drawer?.slice(0, 60) }));
    expect([atTop.on, atTop.opacity, atTop.inert], "at the top: hidden, inert").toEqual(["false", "0", true]);
    expect(atTop.focusable, "at the top: the slim button cannot be focused").toBe(false);
    expect(atTop.pressable, "at the top: the slim button cannot be pressed").toBe(false);
    /* 600px asked; the scroller stops at its end (598 on the harness at 900px tall) */
    expect(down.y >= 590 || down.end <= 1, `scrolled 600px or to the end (${down.y}, ${down.end} left)`).toBe(true);
    expect([down.on, down.opacity, down.inert], "after 600px: showing").toEqual(["true", "1", false]);
    expect([down.top, down.h, down.btnH], "at the top of the scroll area, 52px, a 32px button").toEqual([0, 52, 32]);
    expect(down.title, "Special Elite 19px").toMatch(/^Submission packages \| "?Special Elite"? 19px$/);
    expect(down.focusable && down.pressable, "after 600px: the slim button works").toBe(true);
    expect(down.list.t >= 52 && down.list.t < down.portH, `the list is in view below the bar (${down.list.t})`).toBe(true);
    expect(down.head.b, "the open package's header has scrolled away").toBeLessThanOrEqual(0);
    expect(drawer ?? "", "the slim + New package opens New package").toContain("New package");
  });
}

/* ══ C4 — a retired name in Package performance; the hover box ══ */
for (const width of WIDTHS) {
  test(`C4 performance names and the hover box at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    await vis(page, '[data-pk67="perf"]').scrollIntoViewIfNeeded();
    await vis(page, `[data-pk67="row"][data-id="${RETIRED}"] [data-pk67="name"]`).click();
    await page.waitForTimeout(700);
    const opened = await page.evaluate(([root, sc]) => {
      const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
      const port = (0, eval)(sc as string) as HTMLElement, p = port.getBoundingClientRect();
      return {
        tab: el.querySelector<HTMLElement>('[data-pk67="tab"][aria-selected="true"]')?.dataset.k, open: el.querySelector<HTMLElement>('[data-pk62="open"]')?.dataset.pk62Id,
        mine: Math.round(el.querySelector<HTMLElement>('[data-pk68="mine"]')!.getBoundingClientRect().top - p.top),
        end: Math.round(port.scrollHeight - port.clientHeight - port.scrollTop),
        slimOn: el.querySelector<HTMLElement>('[data-pk69="slim"]')!.dataset.on, tag: el.querySelector('[data-pk67="row"][data-id] [data-pk67="name"]')!.tagName,
      };
    }, [ROOT, SCROLLER]);
    await shot(page, `c4-${width}-opened`);
    /* the hover box: its pseudo-element takes no pointer, so for the hit test only the HOVERED one is given one (paint order
       unchanged). Not every segment's: the unhovered boxes are transparent but would then catch the test (measured). */
    await page.addStyleTag({ content: ".pk65 .pk67-bar .pk65-sg[data-tip]:hover::after { pointer-events: auto !important; }" });
    const rows = await page.evaluate((root) => [...[...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!
      .querySelectorAll<HTMLElement>('[data-pk67="row"]')].filter((r) => r.querySelector('[data-pk67="seg"]')).map((r) => r.dataset.id!), ROOT);
    const boxes: unknown[] = [];
    let allTop = true;
    for (const id of [rows[0], rows[rows.length - 1]]) {
      const segs = page.locator(`${ROOT} [data-pk67="row"][data-id="${id}"] [data-pk67="seg"]`).locator("visible=true");
      for (const k of [...new Set([0, (await segs.count()) - 1])]) {
        const seg = segs.nth(k);
        /* the perf card ~240px down, so a box above its first row stays inside the scroll area */
        await page.evaluate(([sc, rid]) => { const port = (0, eval)(sc as string) as HTMLElement; const t = document.querySelector<HTMLElement>(`[data-pk67="row"][data-id="${rid}"]`)!;
          port.scrollTop += t.getBoundingClientRect().top - port.getBoundingClientRect().top - 240; }, [SCROLLER, id]);
        await page.waitForTimeout(200);
        await seg.hover();
        await page.waitForTimeout(250);
        const b = await seg.evaluate((s) => {
          const cs = getComputedStyle(s, "::after"), r = s.getBoundingClientRect();
          const pad = cs.boxSizing === "border-box" ? [0, 0] : [parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)];
          const w = parseFloat(cs.width) + pad[0], h = parseFloat(cs.height) + pad[1];
          const cx = r.left + r.width / 2, bottom = r.top - 8, top = bottom - h, left = cx - w / 2, right = cx + w / 2;
          const pts = [[left + 3, top + 3], [right - 3, top + 3], [left + 3, bottom - 3], [right - 3, bottom - 3]];
          const hits = pts.map(([x, y]) => { const e = document.elementFromPoint(x, y); return e === s ? "box" : e ? `${e.tagName}.${(e as HTMLElement).className}` : "nothing"; });
          return { sizing: cs.boxSizing, w: Math.round(w), h: Math.round(h), opacity: cs.opacity, centred: Math.round(((left + right) / 2 - cx) * 10) / 10, above: Math.round(r.top - bottom), hits };
        });
        boxes.push({ id, k, ...b });
        if (b.hits.some((x) => x !== "box") || b.opacity !== "1") allTop = false;
        if (k === 0) await shot(page, `c4-${width}-tip-${id}`);
      }
    }
    console.log(`[C4 ${width}]`, JSON.stringify({ opened, boxes }));
    expect(opened.tab, "the Retired tab").toBe("ret");
    expect(opened.open, "the retired package is open").toBe(RETIRED);
    expect(opened.tag, "the name is a button").toBe("BUTTON");
    /* 60px down (scroll-margin-top, clear of the slim bar), or as near as the page's end allows */
    expect((opened.mine >= 56 && opened.mine <= 64) || (opened.end <= 1 && opened.mine > 0), `My packages at the top (${opened.mine}px, ${opened.end}px of scroll left)`).toBe(true);
    expect(rows.length, "rows with a bar").toBeGreaterThan(1);
    expect(allTop, `every corner of every hover box is top-most: ${JSON.stringify(boxes)}`).toBe(true);
  });
}

/* ══ C5 — sideways ══ */
for (const width of WIDTHS) {
  test(`C5 nothing sideways at ${width}`, async ({ page }) => {
    await open(page, ROUTE, { width, height: HEIGHT });
    const side = () => page.evaluate((sc) => { const p = (0, eval)(sc as string) as HTMLElement; return [p.scrollWidth - p.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth]; }, SCROLLER);
    const live = await side();
    await scrollTo(page, 600); await page.waitForTimeout(300);
    const scrolled = await side();
    await vis(page, '[data-pk67="tab"][data-k="ret"]').click(); await page.waitForTimeout(400);
    const ret = await side();
    console.log(`[C5 ${width}]`, JSON.stringify({ live, scrolled, ret }));
    for (const [k, v] of Object.entries({ live, scrolled, ret })) expect(v, `${k}: nothing sideways (sheet, window)`).toEqual([0, 0]);
  });
}
