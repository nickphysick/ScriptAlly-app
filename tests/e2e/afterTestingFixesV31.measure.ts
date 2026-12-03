/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3.1 — Nick's rulings on the v3 report, rendered on the emulator:
 *   R1  a tight end screen gives up its explanatory line too; cjSend, still too tall, shows the latest two steps through
 *       the card's own fold; every end screen measured at 1440 × 900 and 1440 × 790 — no scroll at either
 *   R2  Log a query's "What {First} asks for" on the agent card's pale slate (#eef2f6) with a #c3cedb hairline; the
 *       ticked rows stay navy on sand; every text on the slate 4.5:1 or better
 *   R4  Record a response and the card journeys with no status colour (--sm unset): navy on sand, never the brown; no
 *       #9a7233 / #7a5a22 left in a journey sheet
 *   v3.2 (Nick 3 Dec)  cjSend's done screen alone may scale to 0.75 (`data-floor` on its box; every other end screen
 *       keeps 0.78); its fold stays at two; if it still scrolls at 0.75 the scroll is accepted and read, not failed
 * Every write is undone in the same run; the seeded agent and the one Add an agent adds are deleted through the
 * emulator's REST at the end. The run imports the snapshot and exports nothing.
 *
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/afterTestingFixesV31.measure.ts --project=measure`.
 * ⚠️ `SA_ATF31_DIR` names the report folder (the red-before run against b470ac48f writes beside the green one).
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openApp } from "./pageHeaderV2Lib";
import { DOORS, pressDoor } from "./cardJourneysLib";

const DIR = process.env.SA_ATF31_DIR || "reports/after-testing-fixes-v3-1";
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2";
const VERA = { id: "atf31-vk", name: "Vera Kellaway", first: "Vera" };
const ASKS = ["Query letter", "Synopsis", "First 3 chapters", "A writing CV"];
const NAVY = "rgb(42, 58, 82)", SAND = "rgb(239, 230, 214)", SLATE = "rgb(238, 242, 246)", HAIR = "rgb(195, 206, 219)";
const BROWN = /154, 114, 51|122, 90, 34/;
const settle = (page: Page, ms = 600) => page.waitForTimeout(ms);
const READ: Record<string, unknown> = {};

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: string) { this.rows.push({ where, ok: !!ok, detail }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail}`); this.save(); }
  save() { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1)); let old: Record<string, unknown> = {}; try { old = JSON.parse(readFileSync(`${DIR}/readings.json`, "utf8")); } catch { /* first */ } writeFileSync(`${DIR}/readings.json`, JSON.stringify({ ...old, ...READ }, null, 1)); }
  done(floor: number) {
    this.save();
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`)).toEqual([]);
  }
}
async function shotOf(page: Page, root: string, name: string) {
  mkdirSync(`${DIR}/shots`, { recursive: true });
  await settle(page, 400);
  const panel = page.locator(root).locator("xpath=ancestor::*[contains(concat(' ',normalize-space(@class),' '),' spanel ')][1]");
  await (await panel.count() ? panel : page.locator(root)).first().screenshot({ path: `${DIR}/shots/${name}.png`, animations: "disabled" }).catch(() => {});
}

/* ── the emulator, written and restored through its admin REST ── */
const sv = (s: string) => ({ stringValue: s });
async function seedVera() {
  const fields = {
    id: sv(VERA.id), userId: sv(UID), name: sv(VERA.name), agency: sv("Kellaway Literary"), email: sv("vera@kellaway.example"),
    country: sv("GB"), city: sv("London"), submissionStatus: sv("Open"), submissionMethod: sv("Email"), responseTimeWeeks: { integerValue: "8" },
    genres: { arrayValue: { values: ["Crime", "Thriller"].map(sv) } }, materialsWanted: { arrayValue: { values: ASKS.map(sv) } },
    createdAt: sv(new Date().toISOString()),
  };
  const r = await fetch(`${EMU}/users/${UID}/agents/${VERA.id}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error(`seed: ${r.status} ${await r.text()}`);
}
async function removeAgent(id: string) { await fetch(`${EMU}/users/${UID}/agents/${id}`, { method: "DELETE", headers: { Authorization: "Bearer owner" } }); }
async function agentIdsNamed(name: string): Promise<string[]> {
  const r = await fetch(`${EMU}/users/${UID}/agents?pageSize=500`, { headers: { Authorization: "Bearer owner" } });
  const j = (await r.json()) as { documents?: { name: string; fields?: { name?: { stringValue?: string } } }[] };
  return (j.documents ?? []).filter((d) => d.fields?.name?.stringValue === name).map((d) => d.name.split("/").pop()!);
}

/** ONE READING OF AN END SCREEN: scale, tight / over, scroll, the stamp against the footer, what the space still shows, the fold */
async function readEnd(page: Page, root: string) {
  return page.evaluate((rootSel) => {
    const r = document.querySelector<HTMLElement>(rootSel);
    const box = r?.querySelector<HTMLElement>('[data-pvt="box"]');
    const space = box?.closest<HTMLElement>("[data-pvt-space]") ?? null;
    const stamp = box?.querySelector<HTMLElement>(".laq-stamp, .aag-stamp");
    const foot = r?.querySelector<HTMLElement>(".laq-cf");
    const shown = (e: Element | null | undefined) => { if (!e) return false; const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && b.height > 0; };
    const jqc = box?.querySelector<HTMLElement>('[data-jqc="card"]');
    const fold = jqc?.querySelector<HTMLElement>('[data-qc152="fold"]');
    return {
      box: !!box, scale: box ? parseFloat(box.dataset.scale ?? "1") : null, floor: box?.dataset.floor ?? null, tight: space?.hasAttribute("data-pvt-tight") ?? null, over: space?.hasAttribute("data-pvt-over") ?? null,
      cardH: box?.querySelector<HTMLElement>('[data-pvt="card"]')?.offsetHeight ?? null,
      stampBottom: stamp ? Math.round(stamp.getBoundingClientRect().bottom * 10) / 10 : null, footTop: foot ? Math.round(foot.getBoundingClientRect().top * 10) / 10 : null,
      scrolls: space ? space.scrollHeight > space.clientHeight + 1 : null, scrollBy: space ? space.scrollHeight - space.clientHeight : null,
      illo: shown(space?.querySelector(".qi-slot, .aag-scout")), head: shown(space?.querySelector(".laq-yh")), line: shown(space?.querySelector(".laq-yl")),
      steps: jqc ? [...jqc.querySelectorAll('[data-qc152="msg"]')].filter(shown).length : null,
      fold: fold ? (fold.textContent ?? "").trim() : null, foldAttr: jqc?.getAttribute("data-jqc-fold") ?? null,
    };
  }, root);
}
type End = Awaited<ReturnType<typeof readEnd>>;
const row = (e: End) => ({ scale: e.scale, floor: e.floor, scroll: e.scrollBy, tight: e.tight, over: e.over, line: e.line, steps: e.steps, fold: e.fold, cardH: e.cardH, stamp: e.stampBottom, foot: e.footTop });
function endChecks(L: Ledger, tag: string, e: End, h: 900 | 790, aag = false) {
  L.check(`${tag} · the preview is there`, e.box, String(e.box));
  /* v3.2: cjSend's done screen alone may go to 0.75; if it still scrolls there, the scroll is accepted (Nick 3 Dec) */
  const send = tag.startsWith("cjSend"), min = send ? 0.75 : 0.78;
  L.check(`${tag} · scale ≥ ${min}`, (e.scale ?? 0) >= min - 0.0005, String(e.scale));
  if (send && e.scrolls && (e.scale ?? 1) <= 0.7505) L.check(`${tag} · scrolls at the 0.75 floor (accepted, v3.2)`, true, `by ${e.scrollBy}`);
  else L.check(`${tag} · the screen does not scroll`, e.scrolls === false, `by ${e.scrollBy}`);
  L.check(`${tag} · stamp above the footer`, e.stampBottom != null && e.footTop != null && e.stampBottom <= e.footTop, `stamp ${e.stampBottom} / footer ${e.footTop}`);
  if (h === 790 && !aag) L.check(`${tag} · tight: no illustration, headline or explanatory line`, e.tight === true && !e.illo && !e.head && !e.line, JSON.stringify({ tight: e.tight, illo: e.illo, head: e.head, line: e.line }));
  if (h === 900 && !aag && !e.tight) L.check(`${tag} · not tight: the explanatory line shows`, e.line, String(e.line));
}

async function contrastOn(page: Page, sel: string, groundSel: string) {
  return page.evaluate(([s, g]) => {
    const lum = (c: string) => { const m = c.match(/[\d.]+/g)!.map(Number); const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    const mix = (fg: string, bg: string) => { const a = fg.match(/[\d.]+/g)!.map(Number); const b = bg.match(/[\d.]+/g)!.map(Number); const al = a[3] ?? 1; return `rgb(${a[0] * al + b[0] * (1 - al)}, ${a[1] * al + b[1] * (1 - al)}, ${a[2] * al + b[2] * (1 - al)})`; };
    const el = document.querySelector<HTMLElement>(s), gr = document.querySelector<HTMLElement>(g);
    if (!el || !gr) return null;
    const bg = getComputedStyle(gr).backgroundColor, fg = mix(getComputedStyle(el).color, bg);
    const [l1, l2] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return { text: (el.textContent ?? "").trim().slice(0, 40), fg: getComputedStyle(el).color, bg, ratio: Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100 };
  }, [sel, groundSel] as [string, string]);
}

/**
 * R4 — A SELECTION WITH NO STATUS COLOUR: the journey's root without --sm / --st2 (as before a query is picked), with a
 * selected option and a ticked tile drawn into it from the sheet's own classes; read what they compute to, then remove them.
 */
async function fallbackIn(page: Page, rootSel: string) {
  return page.evaluate(([rs, brownSrc]) => {
    const root = document.querySelector<HTMLElement>(rs);
    if (!root) return null;
    const keep = { sm: root.style.getPropertyValue("--sm"), st2: root.style.getPropertyValue("--st2") };
    root.style.removeProperty("--sm"); root.style.removeProperty("--st2");
    const host = root.querySelector<HTMLElement>(".laq-in") ?? root;
    const probe = document.createElement("div");
    probe.setAttribute("data-atf31", "probe");
    probe.innerHTML = '<div class="laq-opt is-on"><span class="laq-rdo"></span></div><div class="laq-gt is-on"><span class="laq-ck"></span></div>';
    host.appendChild(probe);
    const g = (sel: string) => getComputedStyle(probe.querySelector<HTMLElement>(sel)!);
    const out = {
      inheritedSm: getComputedStyle(root).getPropertyValue("--sm").trim() || "(unset)",
      opt: { ring: g(".laq-opt").boxShadow, ground: g(".laq-opt").backgroundColor, dot: g(".laq-rdo").backgroundColor, dotRing: g(".laq-rdo").borderTopColor },
      gt: { ring: g(".laq-gt").boxShadow, ground: g(".laq-gt").backgroundColor, tick: g(".laq-ck").backgroundColor },
      brown: [] as string[],
    };
    const re = new RegExp(brownSrc);
    for (const el of [root, ...root.querySelectorAll("*")]) {
      const s = getComputedStyle(el);
      if (re.test([s.color, s.backgroundColor, s.borderTopColor, s.boxShadow, s.outlineColor, s.fill, s.stroke].join(" "))) out.brown.push(`${el.tagName.toLowerCase()}.${(el as HTMLElement).className?.toString().split(" ").slice(0, 2).join(".")}`);
    }
    probe.remove();
    if (keep.sm) root.style.setProperty("--sm", keep.sm);
    if (keep.st2) root.style.setProperty("--st2", keep.st2);
    return out;
  }, [rootSel, BROWN.source] as [string, string]);
}
function fallbackChecks(L: Ledger, tag: string, f: Awaited<ReturnType<typeof fallbackIn>>) {
  L.check(`${tag} · R4 no status colour inherited`, !!f && f.inheritedSm === "(unset)", JSON.stringify(f?.inheritedSm));
  L.check(`${tag} · R4 a selected option: navy ring and dot on the sand`, !!f && f.opt.ring.includes(NAVY) && f.opt.ground === SAND && f.opt.dot === NAVY && f.opt.dotRing === NAVY, JSON.stringify(f?.opt));
  L.check(`${tag} · R4 a ticked tile: navy ring and tick on the sand`, !!f && f.gt.ring.includes(NAVY) && f.gt.ground === SAND && f.gt.tick === NAVY, JSON.stringify(f?.gt));
  L.check(`${tag} · R4 no brown anywhere in the journey`, !!f && f.brown.length === 0, JSON.stringify(f?.brown.slice(0, 8)));
}

/* ══ Log a query ═════════════════════════════════════════════════════════════════════════════════ */
const Q = (k: string) => `[data-qls="root"] [data-qls="${k}"]`;
async function openLaq(page: Page, h: number) {
  await openApp(page, "/dashboard", { width: 1440, height: h });
  await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click(); await settle(page, 300);
  await page.locator("[data-shell=quick-menu] [data-quick='query']").click();
  await page.locator('[data-qls="root"]').waitFor({ timeout: 20_000 }); await settle(page, 400);
  await page.locator(Q("find")).fill(VERA.name);
  const r = page.locator(`[data-qls="agent"][data-id="${VERA.id}"]`);
  await r.waitFor({ state: "visible", timeout: 60_000 }); await r.click(); await settle(page);
  await page.locator('[data-qls="when-opt"][data-k="today"]').click(); await settle(page);
  const pcs = page.locator('[data-qls="fork-tile"][data-k="pcs"]');
  if (await pcs.count()) { await pcs.click(); await settle(page); }
  await page.locator(Q("pieces")).waitFor({ timeout: 10_000 });
}
async function laqToCheck(page: Page) {
  await page.locator(Q("use-ask")).click(); await settle(page, 800);
  if (await page.locator(Q("pieces-continue")).isVisible().catch(() => false)) { await page.locator(Q("pieces-continue")).click(); await settle(page); }
  await page.locator('[data-qls="how-opt"]').first().click(); await settle(page);
  await page.locator(Q("nudge-continue")).click(); await settle(page, 900);
  await expect(page.locator('[data-qls="root"]')).toHaveAttribute("data-step", "check", { timeout: 10_000 });
}
async function laqLogAndRead(page: Page) {
  await page.locator(Q("log")).click();
  await page.locator(Q("yay")).waitFor({ timeout: 45_000 });
  await settle(page, 1800);
  return readEnd(page, '[data-qls="root"]');
}
async function laqUndo(page: Page) {
  await page.locator(Q("undo")).click();
  await expect(page.locator('[data-qls="root"]')).toHaveAttribute("data-step", "check", { timeout: 45_000 });
  await settle(page, 600);
}
async function closeJourneys(page: Page) {
  for (let i = 0; i < 6; i++) {
    if (!(await page.locator("[data-side-panel]").filter({ visible: true }).count())) break;
    await page.keyboard.press("Escape"); await settle(page, 350);
    for (const d of ['[data-aag="leave-discard"]', '[data-qls="leave-discard"]', '[data-rar="leave-discard"]', '[data-cj="leave-discard"]']) {
      const x = page.locator(d).filter({ visible: true });
      if (await x.count()) { await x.first().click(); await settle(page, 350); }
    }
  }
}

test.beforeAll(async () => { await seedVera(); });
test.afterAll(async () => { await removeAgent(VERA.id); for (const id of await agentIdsNamed("Wren Atfthreeone")) await removeAgent(id); });

test("R2 · What Vera asks for on the slate; the ticks stay navy on sand", async ({ page }) => {
  test.setTimeout(180_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("r2-asks");
  await openLaq(page, 900);
  await page.locator('[data-qls="piece"]').first().waitFor({ timeout: 10_000 });
  if (!(await page.locator('[data-qls="piece"][data-on="1"]').count())) { await page.locator('[data-qls="piece"] > button').first().click(); await settle(page, 400); }
  const col = await page.evaluate(() => {
    const a = document.querySelector<HTMLElement>('[data-qls="asks"]');
    const on = document.querySelector<HTMLElement>('[data-qls="piece"][data-on="1"]');
    const s = a ? getComputedStyle(a) : null;
    return { kind: a?.dataset.kind ?? null, ground: s?.backgroundColor ?? null, hairline: s ? `${s.boxShadow} | ${s.borderTopColor} ${s.borderTopWidth}` : null,
      footRule: a?.querySelector<HTMLElement>(".laq-af") ? getComputedStyle(a.querySelector<HTMLElement>(".laq-af")!).borderTopColor : null,
      tickedGround: on ? getComputedStyle(on).backgroundColor : null, tickedRing: on ? getComputedStyle(on).boxShadow : null };
  });
  READ.asks = col;
  L.check("R2 · the ask card is the agent's card (not the empty one)", col.kind === "card", String(col.kind));
  L.check("R2 · the ask card's ground is the pale slate #eef2f6", col.ground === SLATE, String(col.ground));
  L.check("R2 · a #c3cedb hairline round it", (col.hairline ?? "").includes(HAIR), String(col.hairline));
  L.check("R2 · a ticked row is still navy on the sand", col.tickedGround === SAND && (col.tickedRing ?? "").includes(NAVY), `${col.tickedGround} / ${col.tickedRing}`);
  const g = '[data-qls="asks"]';
  const reads = {
    heading: await contrastOn(page, `${g} .laq-ah b`, g), from: await contrastOn(page, `${g} .laq-ah span`, g),
    item: await contrastOn(page, `${g} li b`, g), foot: await contrastOn(page, `${g} .laq-af`, g),
    fit: await contrastOn(page, `${g} .laq-af b`, g),
  };
  READ.asksContrast = reads;
  for (const [k, v] of Object.entries(reads)) {
    if (v == null) { L.check(`R2 · READ ${k}: not on this card`, true, "absent"); continue; }
    L.check(`R2 · ${k} on the slate ≥ 4.5:1`, v.ratio >= 4.5, JSON.stringify(v));
  }
  await shotOf(page, '[data-qls="root"]', "r2-laq-materials-1440x900");
  await closeJourneys(page);
  L.done(8);
});

test("R1 · Log a query: logged, 900 and 790", async ({ page }) => {
  test.setTimeout(300_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("r1-laq");
  await openLaq(page, 900);
  await laqToCheck(page);
  const e9 = await laqLogAndRead(page); READ.laq900 = row(e9);
  endChecks(L, "laq 900", e9, 900);
  await shotOf(page, '[data-qls="root"]', "laq-logged-1440x900");
  await laqUndo(page);
  await page.setViewportSize({ width: 1440, height: 790 }); await settle(page, 600);
  const e7 = await laqLogAndRead(page); READ.laq790 = row(e7);
  endChecks(L, "laq 790", e7, 790);
  await shotOf(page, '[data-qls="root"]', "laq-logged-1440x790");
  await laqUndo(page);
  await closeJourneys(page);
  L.done(9);
});

/* ══ Record a response ═══════════════════════════════════════════════════════════════════════════ */
const RR = (k: string) => `[data-rar="root"] [data-rar="${k}"]`;
async function rarToCheck(page: Page) {
  const r = page.locator(`${RR("who-row")}[data-status="Queried"]`).first();
  await r.waitFor({ timeout: 15_000 }); await r.click(); await settle(page);
  await page.locator(`${RR("kind")}[data-k="pr"]`).click(); await settle(page);
  await page.locator(`${RR("when-opt")}[data-k="today"]`).click(); await settle(page);
  await page.locator(RR("asked-go")).first().click(); await settle(page);
  await page.locator(`${RR("opt-row")}[data-k="no"] > button`).click(); await settle(page);
  await page.locator(RR("sent-go")).first().click(); await settle(page);
  await page.locator('[data-rar="root"][data-step="check"]').waitFor({ timeout: 10_000 });
}
async function rarRecord(page: Page) {
  await page.locator(RR("record")).first().click();
  await page.locator('[data-rar="root"][data-step="done"]').waitFor({ timeout: 45_000 });
  await settle(page, 1800);
  return readEnd(page, '[data-rar="root"]');
}
async function rarUndo(page: Page) {
  await page.locator(RR("undo")).first().click();
  await page.locator('[data-rar="root"][data-step="check"]').waitFor({ timeout: 45_000 });
  await settle(page, 600);
}
test("R1 + R4 · Record a response: no-colour fallback; done, 900 and 790", async ({ page }) => {
  test.setTimeout(300_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("r1-r4-rar");
  await openApp(page, "/dashboard", { width: 1440, height: 900 });
  await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click(); await settle(page, 300);
  await page.locator("[data-shell=quick-menu] [data-quick='record']").click();
  await page.locator('[data-rar="root"]').waitFor({ timeout: 15_000 }); await settle(page);
  const f = await fallbackIn(page, '[data-rar="root"]'); READ.rarFallback = f;
  fallbackChecks(L, "rar", f);
  await rarToCheck(page);
  const e9 = await rarRecord(page); READ.rar900 = row(e9);
  endChecks(L, "rar 900", e9, 900);
  await shotOf(page, '[data-rar="root"]', "rar-done-1440x900");
  await rarUndo(page);
  await page.setViewportSize({ width: 1440, height: 790 }); await settle(page, 600);
  const e7 = await rarRecord(page); READ.rar790 = row(e7);
  endChecks(L, "rar 790", e7, 790);
  await shotOf(page, '[data-rar="root"]', "rar-done-1440x790");
  await rarUndo(page);
  await closeJourneys(page);
  L.done(13);
});

/* ══ the card journeys ═══════════════════════════════════════════════════════════════════════════ */
const C = (k: string) => `[data-cj="root"] [data-cj="${k}"]`;
const CJ: Record<string, { door: "send" | "close" | "offer" | "reopen"; statuses?: string[]; walk: (p: Page) => Promise<void> }> = {
  cjSend: { door: "send", statuses: ["Partial Requested", "Full Requested"], walk: async (p) => {
    await p.locator(C("went-ask")).click(); await settle(p);
    await p.locator(`${C("sent-at")}[data-k="today"]`).click(); await settle(p);
    await p.locator(C("go")).click(); await settle(p, 900);
  } },
  cjClose: { door: "close", statuses: ["Partial Sent", "Full Sent", "Queried"], walk: async (p) => { await p.locator(`${C("why")}[data-k="noreply"]`).click(); await settle(p, 900); } },
  cjOffer: { door: "offer", walk: async (p) => {
    await p.locator(`${C("answer")}[data-k="no"]`).click(); await settle(p, 900);
    await p.locator(`${C("when")}[data-k="today"]`).click(); await settle(p, 900);
  } },
  cjReopen: { door: "reopen", walk: async (p) => {
    await p.locator(`${C("why")}[data-k="soon"]`).click(); await settle(p, 900);
    await p.locator(C("go")).click(); await settle(p, 900);
  } },
};
async function openDoor(page: Page, k: keyof typeof DOORS, statuses?: readonly string[]): Promise<string | null> {
  const want = statuses ?? DOORS[k].statuses;
  const r = await fetch(`${EMU}/users/${UID}/queries?pageSize=500`, { headers: { Authorization: "Bearer owner" } });
  const j = (await r.json()) as { documents?: { name: string; fields?: { status?: { stringValue?: string } } }[] };
  const ids = (j.documents ?? []).filter((d) => want.includes(d.fields?.status?.stringValue ?? "")).map((d) => d.name.split("/").pop()!).filter((id) => !id.startsWith("practice"));
  await openApp(page, "/queries", { width: 1440, height: 900 });
  for (const id of ids.slice(0, 12)) {
    await page.goto(`/queries?q=${encodeURIComponent(id)}`);
    const panel = page.locator(`[data-qp="panel"][data-qp-id="${id}"]`);
    if (!(await panel.waitFor({ timeout: 10_000 }).then(() => true).catch(() => false))) continue;
    await settle(page, 600);
    if (await panel.locator('[data-qc1522="footer"] button').filter({ hasText: k === "close" ? /^Close (it|the query)/ : DOORS[k].label }).count()) return id;
  }
  return null;
}
async function cjSave(page: Page) {
  await page.locator(C("save")).click();
  await page.locator('[data-cj="root"][data-step="done"]').waitFor({ timeout: 45_000 });
  await settle(page, 1800);
  return readEnd(page, '[data-cj="root"]');
}
async function cjUndo(page: Page) {
  await page.locator(C("undo")).click();
  await page.locator('[data-cj="root"][data-step="log"]').waitFor({ timeout: 45_000 });
  await settle(page, 600);
}
for (const [name, j] of Object.entries(CJ)) {
  test(`R1 + R4 · ${name}: no-colour fallback; done, 900 and 790`, async ({ page }) => {
    test.setTimeout(300_000);
    page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
    const L = new Ledger(`r1-r4-${name}`);
    const id = await openDoor(page, j.door, j.statuses);
    L.check(`${name} · a card with the door`, !!id, id ?? "none");
    if (!id) { L.done(1); return; }
    if (j.door === "close") { await page.locator(`[data-qp="panel"][data-qp-id="${id}"] [data-qc1522="footer"] button`).filter({ hasText: /^Close (it|the query)/ }).first().click(); await settle(page, 700); }
    else await pressDoor(page, id, j.door);
    await page.locator('[data-cj="root"]').waitFor({ timeout: 15_000 });
    const f = await fallbackIn(page, '[data-cj="root"]'); READ[`${name}Fallback`] = f;
    fallbackChecks(L, name, f);
    await j.walk(page);
    await page.locator('[data-cj="root"][data-step="log"]').waitFor({ timeout: 10_000 });
    const e9 = await cjSave(page); READ[`${name}900`] = row(e9);
    endChecks(L, `${name} 900`, e9, 900);
    await shotOf(page, '[data-cj="root"]', `${name}-done-1440x900`);
    await cjUndo(page);
    await page.setViewportSize({ width: 1440, height: 790 }); await settle(page, 600);
    const e7 = await cjSave(page); READ[`${name}790`] = row(e7);
    endChecks(L, `${name} 790`, e7, 790);
    if (name === "cjSend" && e7.over) L.check("cjSend 790 · still too tall when tight: the latest two steps, through the card's fold", e7.foldAttr === "2" && e7.steps === 2 && /earlier steps? · show/.test(e7.fold ?? ""), JSON.stringify({ attr: e7.foldAttr, steps: e7.steps, fold: e7.fold }));
    /* v3.2 — cjSend's done screen carries the 0.75 floor; every other screen keeps 0.78; the fold stays at two */
    if (name === "cjSend") {
      L.check("cjSend · v3.2: the done screen's floor is 0.75, at 900 and 790", e9.floor === "0.75" && e7.floor === "0.75", `${e9.floor} / ${e7.floor}`);
      L.check("cjSend 790 · v3.2: still folded to the latest two (no further)", e7.foldAttr === "2" && e7.steps === 2, JSON.stringify({ attr: e7.foldAttr, steps: e7.steps, fold: e7.fold }));
    } else L.check(`${name} · v3.2: the floor stays 0.78`, e9.floor === "0.78" && e7.floor === "0.78", `${e9.floor} / ${e7.floor}`);
    if (name !== "cjSend") L.check(`${name} · no fold on this journey`, e7.foldAttr == null && e9.foldAttr == null, `${e9.foldAttr} / ${e7.foldAttr}`);
    await shotOf(page, '[data-cj="root"]', `${name}-done-1440x790`);
    await cjUndo(page);
    await closeJourneys(page);
    L.done(14); /* cjSend's fold row is there only when its card is still too tall: 14 or 15 */
  });
}

/* ══ Add an agent (measured for the table; its rulings: no change) ═══════════════════════════════ */
const AG = (k: string) => `[data-aag="root"] [data-aag="${k}"]`;
test("R1 · Add an agent: added, 900 and 790 (unchanged)", async ({ page }) => {
  test.setTimeout(300_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("r1-aag");
  for (const h of [900, 790] as const) {
    const name = "Wren Atfthreeone";
    await openApp(page, "/dashboard", { width: 1440, height: h });
    await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click(); await settle(page, 300);
    await page.locator("[data-shell=quick-menu] [data-quick='agent']").click();
    await page.locator('[data-aag="root"]').waitFor({ timeout: 15_000 }); await settle(page, 400);
    for (const [k, v] of [["name", name], ["agency", "Fenwick & Rowe"]]) { const fl = page.locator(`[data-aag="root"] [data-aag="${k}"]`); await fl.click({ timeout: 5000 }).catch(() => {}); await fl.fill(v, { timeout: 5000 }).catch(() => {}); }
    await page.locator(AG("add-later")).filter({ visible: true }).first().click(); await settle(page, 1500);
    await page.locator(AG("add")).filter({ visible: true }).first().click().catch(() => {});
    await page.locator('[data-aag="root"] [data-aag="done"]').waitFor({ timeout: 45_000 });
    await settle(page, 1800);
    const e = await readEnd(page, '[data-aag="root"]'); READ[`aag${h}`] = row(e);
    endChecks(L, `aag ${h}`, e, h, true);
    L.check(`aag ${h} · its line stays (not the query journeys' rule)`, e.line, String(e.line));
    await shotOf(page, '[data-aag="root"]', `aag-added-1440x${h}`);
    await closeJourneys(page);
    for (const id of await agentIdsNamed(name)) await removeAgent(id);
  }
  L.done(10);
});

/* ══ R4 · the sheets ═════════════════════════════════════════════════════════════════════════════ */
test("R4 · no #9a7233 or #7a5a22 in any journey sheet", async () => {
  const L = new Ledger("r4-sheets");
  const dir = "src/components/queries/centre";
  for (const f of ["qcLogStages.css", "qcRespondStages.css", "qcCardJourney.css", "qcAddAgent.css", "previewTilt.css"]) {
    const hits = readFileSync(`${dir}/${f}`, "utf8").split("\n").map((l, i) => (/#9a7233|#7a5a22/i.test(l) ? `${f}:${i + 1}` : "")).filter(Boolean);
    L.check(`R4 · ${f}: no brown`, hits.length === 0, JSON.stringify(hits));
  }
  L.done(5);
});
