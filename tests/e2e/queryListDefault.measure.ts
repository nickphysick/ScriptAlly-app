/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — four seeded campaigns (tests/e2e/qldFixture.mjs), read off the rendered List at 1440 × 900 and
 * 1280 × 800: the groups and their counts, the first rows and their Next text, the calm line, the folds, the panel's
 * counts beside the List's; then a stored choice survives a reload, a v1 record is reset once, the folds' keyboard and
 * memory, the contrast. QLD_BASELINE=1 only records (the build before this change).
 * ⚠️ WRITES TO THE EMULATOR: one account of its own, deleted in afterAll.
 * Run: npm run e2e:emu -- tests/e2e/queryListDefault.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute, visiblePage } from "./measure";
import { QLD, isoAt, qldFixture, qldMs } from "./qldFixture.mjs";

const DIR = "reports/query-list-default-v1";
const BASE = process.env.QLD_BASELINE === "1", TAG = BASE ? "before" : "after";
const SIZES = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HUSER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
const PW = randomBytes(18).toString("base64url"), EMAIL = `qld-${process.pid}@scriptally.test`;
const OLD = { email: process.env.SA_E2E_EMAIL, pw: process.env.SA_E2E_PASSWORD };
let user: { uid: string; idToken: string } | null = null;
let NOW = 0;
test.setTimeout(420_000);

async function auth(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const j = (await r.json()) as { localId?: string; idToken?: string };
  if (!r.ok) throw new Error(`auth ${path} ${JSON.stringify(j)}`);
  return j;
}
const val = (v: unknown): unknown => v == null ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, signal: AbortSignal.timeout(30_000),
    body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined });
  if (!r.ok && !(method === "DELETE" && r.status === 404)) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
}
const paths = (uid: string, k: string) => { const f = qldFixture(uid, NOW, k) as unknown as Record<string, [string, Record<string, unknown>][]> & { log: [string, string, Record<string, unknown>][] };
  return [...f.manuscripts.map(([i, d]) => [`manuscripts/${i}`, d] as const), ...f.agents.map(([i, d]) => [`agents/${i}`, d] as const), ...f.queries.map(([i, d]) => [`queries/${i}`, d] as const),
    ...f.log.map(([q, i, d]) => [`queries/${q}/activity/${i}`, d] as const), ...f.log.map(([, i, d]) => [`activities/${i}`, d] as const)]; };
test.beforeAll(async () => {
  NOW = Date.now();
  const a = await auth("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
  user = { uid: a.localId!, idToken: a.idToken! };
  await emu("PATCH", `users/${user.uid}`, { ...HUSER, id: user.uid, email: EMAIL, name: "Wren Ashdown", trialStartDate: isoAt(NOW, -3) });
  process.env.SA_E2E_EMAIL = EMAIL; process.env.SA_E2E_PASSWORD = PW;
});
test.afterAll(async () => {
  if (user) {
    await campaign(null);
    await emu("DELETE", `users/${user.uid}`);
    await auth("accounts:delete", { idToken: user.idToken }).catch(() => {});
  }
  process.env.SA_E2E_EMAIL = OLD.email; process.env.SA_E2E_PASSWORD = OLD.pw;
});

/** one campaign at a time (the List is not scoped to a manuscript) */
let on: string | null = null;
async function campaign(k: string | null) {
  if (k === on || !user) return;
  const each = async (c: string, m: "PATCH" | "DELETE") => { const all = paths(user!.uid, c); for (let i = 0; i < all.length; i += 12) await Promise.all(all.slice(i, i + 12).map(([p, d]) => emu(m, `users/${user!.uid}/${p}`, m === "PATCH" ? d : undefined))); };
  if (on) await each(on, "DELETE");
  if (k) await each(k, "PATCH");
  on = k;
}
async function open(page: Page, ms: string, vp: { width: number; height: number }) {
  await campaign(ms);
  await openRoute(page, "/queries", vp);
  await page.evaluate((id) => { localStorage.setItem("scriptally_active_manuscript_id", id); localStorage.removeItem("qh.qc.view"); localStorage.removeItem("qh.qc.view.v2"); sessionStorage.removeItem("qh.qc.folds153"); sessionStorage.removeItem("qh.qc.filters"); localStorage.setItem("sa.guide.queries", "1"); }, qldMs(ms));
  await page.goto("/queries?" + Date.now());
  await ready(page);
  return visiblePage(page);
}
async function ready(page: Page) {
  await page.locator("[data-qc172='row'], [data-qc153='fold']").first().waitFor({ timeout: 40_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800);
  await page.mouse.move(5, 5);
}
const t = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
async function read(page: Page, V: string) {
  return page.evaluate((V) => {
    const tx = (e: Element | null | undefined) => (e ? (e as HTMLElement).innerText.replace(/\s+/g, " ").trim() : "");
    const list = document.querySelector(`${V}[data-qc151='table']`)!;
    const items = [...list.querySelectorAll("[data-qld='top'], [data-qld='calm'], [data-qc1511='group']")];
    return {
      group: tx(document.querySelector(`${V}[data-qc153='group'] b`)), sort: tx(document.querySelector(`${V}[data-qc153='sort'], ${V}[data-qc153='bar'] .qc153-dd`)),
      count: tx(document.querySelector(`${V}.qc154-tn`)),
      calm: tx(list.querySelector("[data-qld='calm']")), oldPanel: !!list.querySelector("[data-qc155='panel'][data-kind='quiet']"),
      top: tx(list.querySelector("[data-qld='top']")),
      groups: items.filter((e) => e.matches("[data-qc1511='group']")).map((g) => ({
        k: (g as HTMLElement).dataset.k, head: tx(g.querySelector("[data-qc153='heading']")), n: +((g.querySelector("[data-qc154='head']") as HTMLElement)?.dataset.count ?? g.querySelectorAll("[data-qc172='row']").length),
        fold: tx(g.querySelector("[data-qld='fold']")), discs: g.querySelectorAll("[data-qld='fold'] .qld-st i").length, hide: !!g.querySelector("[data-qld='hide']"),
        rows: [...g.querySelectorAll<HTMLElement>("[data-qc172='row']")].map((r) => ({ name: tx(r.querySelector(".qr170-who b")), next: tx(r.querySelector(".qr170-n")), nextMs: r.dataset.next ?? "", pile: r.dataset.pile ?? "",
          outline: !!r.querySelector(".qr170-n .qr170-act"), over: (() => { const n = r.querySelector<HTMLElement>(".qr170-n")!; return Math.round(Math.max(0, ...[...n.querySelectorAll<HTMLElement>("*")].map((e) => e.scrollWidth - e.clientWidth).filter((x) => x > 1), n.scrollWidth - n.clientWidth)); })() })),
      })),
      panel: Object.fromEntries([...document.querySelectorAll<HTMLElement>(`${V}.qs172-rb`)].map((b) => [b.dataset.k!, +(b.querySelector("em")?.textContent ?? 0)])),
      panelLabels: [...document.querySelectorAll<HTMLElement>(`${V}.qs172-rb .l`)].map((e) => e.innerText),
    };
  }, V);
}
const ACT = ["offer", "req", "nodate", "nudge", "close"], ORDER = [...ACT, "window", "closed"];
const WANT: Record<string, Record<string, number>> = {
  one: { window: 1 }, week: { window: 3 }, fort: { req: 1, window: 5, closed: 1 },
  full: { offer: 2, req: 5, nodate: 3, nudge: 4, close: 8, window: 6, closed: 4 },
};
/* This file's own campaigns. qldFixture is shared: Desktop Birds-eye v1.4.1 and v1.4.2 added undated and v142 for their own measures, so a campaign added there later must not fail these tests. */
const OWN = ["one", "week", "fort", "full"] as const;
for (const vp of SIZES) test(`campaigns at ${vp.width}`, async ({ page }) => {
  const out: Record<string, unknown> = {};
  for (const k of OWN) {
    const V = await open(page, k, vp);
    const rest = await read(page, V);
    mkdirSync(DIR, { recursive: true });
    await page.screenshot({ path: `${DIR}/${TAG}-${k}-${vp.width}.png` });
    for (const b of await page.locator(`${V}[data-qld='show']`).all().then((x) => x.map((_, i) => i))) { void b; await page.locator(`${V}[data-qld='show']`).first().click(); await page.waitForTimeout(150); }
    const all = await read(page, V);
    out[k] = { rest, all };
    if (BASE) continue;
    expect.soft(rest.group, k).toBe("What’s next");
    expect.soft(Object.fromEntries(rest.groups.map((g) => [g.k, g.n])), k).toEqual(WANT[k]);
    expect.soft(rest.groups.map((g) => g.k), k).toEqual(ORDER.filter((x) => WANT[k][x]));
    const act = ACT.reduce((n, x) => n + (WANT[k][x] ?? 0), 0), total = QLD[k as keyof typeof QLD].length;
    expect.soft(rest.count).toBe(`${act} need you · ${total} in all`);
    expect.soft(rest.oldPanel).toBe(false);
    const p = (x: string) => rest.panel[x === "window" ? "wait" : x] ?? 0;
    for (const x of ORDER) expect.soft(p(x), `${k} panel ${x}`).toBe(WANT[k][x] ?? 0);
    expect.soft(rest.panel.act).toBe(act);
    expect.soft(rest.panelLabels[0]).toBe("Needs action");
    if (act) { expect.soft(rest.calm).toBe(""); expect.soft(rest.top).toContain("Needs action"); }
    else { expect.soft(rest.top).toBe(""); expect.soft(rest.calm).toMatch(/^✓ ?Nothing needs you right now\. The first reply due is \w+'s, by \d+ [A-Z][a-z]{2,3}\.$/); }
    const fold = (x: string) => rest.groups.find((g) => g.k === x)?.fold ?? "";
    expect.soft(!!fold("closed")).toBe(!!WANT[k].closed);
    expect.soft(!!fold("close")).toBe((WANT[k].close ?? 0) > 5);
    if (k === "full") { expect.soft(fold("close")).toContain("8 have gone quiet for 4 weeks or more"); expect.soft(rest.groups.find((g) => g.k === "close")!.discs).toBe(5); expect.soft(fold("closed")).toContain("4 closed"); }
    for (const g of all.groups) {
      const ms = g.rows.map((r) => (r.nextMs ? +r.nextMs : null));
      const dated = ms.filter((x): x is number => x != null);
      if (g.k !== "closed") { expect.soft(dated, `${k} ${g.k} earliest first`).toEqual([...dated].sort((a, b) => a - b)); expect.soft(ms.slice(dated.length).every((x) => x == null), `${k} ${g.k} undated last`).toBe(true); }
      for (const r of g.rows) {
        expect.soft(r.pile, r.name).toBe(g.k);
        expect.soft(r.outline, `${r.name} a pill`).toBe(ACT.includes(g.k!));
        expect.soft(r.over, `${vp.width} ${k} ${r.name}: "${r.next}" clipped`).toBe(0);
      }
      console.log(`${vp.width} ${k} ${g.k} ${g.n}: ${g.rows.slice(0, 3).map((r) => `${r.name} — ${r.next}`).join(" | ")}`);
    }
    if (k === "full") {
      await page.screenshot({ path: `${DIR}/${TAG}-full-open-${vp.width}.png`, fullPage: false });
      const c = all.groups.find((g) => g.k === "closed")!.rows;
      expect.soft(c.map((r) => +r.nextMs)).toEqual(c.map((r) => +r.nextMs).sort((a, b) => b - a));
    }
    console.log(`${vp.width} ${k}: calm "${rest.calm}" · folded ${rest.groups.filter((g) => g.fold).map((g) => g.k).join(",") || "none"} · panel ${JSON.stringify(rest.panel)} · ${rest.count}`);
  }
  mkdirSync(`${DIR}/ledger`, { recursive: true });
  writeFileSync(`${DIR}/ledger/${TAG}-${vp.width}.json`, JSON.stringify(out, null, 1));
});

test("memory, keyboard, contrast", async ({ page }) => {
  test.skip(BASE);
  const vp = SIZES[0];
  let V = await open(page, "full", vp);
  const reload = async () => { await page.goto("/queries?" + Date.now()); await ready(page); V = await visiblePage(page); };
  /* a v1 record (None, Where it stands) is reset once */
  await page.evaluate(() => { localStorage.removeItem("qh.qc.view.v2"); localStorage.setItem("qh.qc.view", JSON.stringify({ v: 1, group: "none", sort: { key: "due", reversed: false }, density: "comfortable", sort151: { key: "stage", desc: true } })); });
  await reload();
  let r = await read(page, V);
  expect(r.group).toBe("What’s next");
  expect(await page.locator(`${V}.qc169-thc button.on`).innerText()).toMatch(/Next\s*↑/);
  /* the folds: keyboard, aria-expanded, focus, remembered */
  const show = page.locator(`${V}[data-k='close'] [data-qld='show']`);
  expect(await show.getAttribute("aria-expanded")).toBe("false");
  await show.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  const hide = page.locator(`${V}[data-k='close'] [data-qld='hide']`);
  expect(await hide.getAttribute("aria-expanded")).toBe("true");
  expect(await hide.evaluate((e) => e === document.activeElement)).toBe(true);
  await reload();
  r = await read(page, V);
  expect(r.groups.find((g) => g.k === "close")!.rows.length).toBe(8);
  expect(r.groups.find((g) => g.k === "closed")!.fold).not.toBe("");
  await page.locator(`${V}[data-k='close'] [data-qld='hide']`).focus(); await page.keyboard.press("Space"); await page.waitForTimeout(200);
  await reload();
  expect((await read(page, V)).groups.find((g) => g.k === "close")!.fold).not.toBe("");
  /* picking a pile shows only that group */
  await page.locator(`${V}.qs172-rb[data-k='close']`).click(); await page.waitForTimeout(400);
  r = await read(page, V);
  expect(r.groups.map((g) => [g.k, g.rows.length])).toEqual([["close", 8]]);
  expect(r.calm).toBe("");
  await page.locator(`${V}.qs172-rb[data-k='close']`).click(); await page.waitForTimeout(300);
  await page.locator(`${V}.qs172-rb[data-k='window']`).count();
  await page.locator(`${V}.qs172-rb[data-k='wait']`).click(); await page.waitForTimeout(400);
  expect((await read(page, V)).calm).toBe("");
  await page.locator(`${V}.qs172-rb[data-k='wait']`).click(); await page.waitForTimeout(300);
  /* other sorts inside the groups */
  await page.locator(`${V}.c-ag button`).click(); await page.waitForTimeout(300);
  r = await read(page, V);
  for (const g of r.groups.filter((x) => x.rows.length)) expect.soft(g.rows.map((x) => x.name)).toEqual([...g.rows.map((x) => x.name)].sort((a, b) => a.localeCompare(b)));
  expect(r.groups.map((g) => g.k)).toEqual(ORDER);
  /* a stored choice survives a reload: None, by agent */
  await page.locator(`${V}[data-qc153='group']`).click(); await page.waitForTimeout(250);
  await page.getByText("No grouping", { exact: true }).click(); await page.waitForTimeout(300);
  await reload();
  r = await read(page, V);
  expect(r.group).toBe("None"); expect(r.groups.length).toBe(1); expect(r.top).toBe("");
  expect(await page.locator(`${V}.qc169-thc button.on`).innerText()).toMatch(/Agent/);
  /* contrast against the row's white */
  V = await open(page, "full", vp);
  const con = await page.evaluate((V) => {
    const lum = (c: number[]) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const rgba = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
    const ratio = (s: string) => { const [r, g, b, a = 1] = rgba(s); const m = [r, g, b].map((v) => v * a + 255 * (1 - a)); return 1.05 / (lum(m) + 0.05); };
    const out: Record<string, number> = {};
    for (const e of document.querySelectorAll<HTMLElement>(`${V}.qr170-n b, ${V}.qr170-n em`)) out[`${e.tagName} ${getComputedStyle(e).color}`] = ratio(getComputedStyle(e).color);
    for (const p of document.querySelectorAll<HTMLElement>(`${V}.qr170-act`)) { const c = getComputedStyle(p), [x, y] = [lum(rgba(c.color)), lum(rgba(c.backgroundColor))].sort((m, n) => n - m); out[`pill ${c.color} on ${c.backgroundColor}`] = (x + 0.05) / (y + 0.05); }
    return out;
  }, V);
  console.log("contrast", JSON.stringify(con));
  for (const [k, v] of Object.entries(con)) expect.soft(v, k).toBeGreaterThanOrEqual(4.5);
  /* the slide-out card agrees with the row's pile, one per pile */
  const cards: Record<string, string> = {};
  for (const k of ["offer", "req", "nodate", "nudge", "window"]) {
    await page.locator(`${V}[data-k='${k}'] [data-qc172='row']`).first().locator(".qr170-who").click();
    await page.waitForTimeout(1200);
    cards[k] = t(await page.locator("[data-qc1522='footer']:visible").first().innerText({ timeout: 4000 }).catch(() => "?"));
    await page.screenshot({ path: `${DIR}/after-card-${k}.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(700);
  }
  writeFileSync(`${DIR}/ledger/memory.json`, JSON.stringify({ con, cards }, null, 1));
  console.log(JSON.stringify(cards));
});

/* ══ Query list headings v1 — the What's next headings as Birds-eye lines (design-refs/query-list-headings-v1/) ══
   QLH_BASELINE=1 records the headings' text and the Status / None headings' computed style on the base build (the
   red-before); without it, every lock below runs and the text and the other groupings are compared with that record.
   Run: npm run e2e:emu -- tests/e2e/queryListDefault.measure.ts --project measure -g "headings" */
const QLH = "reports/query-list-headings-v1", QBASE = process.env.QLH_BASELINE === "1", QTAG = QBASE ? "before" : "after";
type Head = { k: string; kind: string; text: string; label: string | null; count: string | null; aria: string | null; h: number; bg: string; shadow: string; pad: string; mt: number;
  bt: string; first: boolean; right: number; bodyRight: number; emRight: number | null; hideRight: number | null; prevGap: number | null; prevBorder: string | null; sectionBorder: string;
  name: Record<string, string>; cnt: Record<string, string>; before: string; reason: Record<string, string> | null; dot: { w: number; h: number; bg: string; left: number; nameLeft: number } | null };
async function heads(page: Page, V: string): Promise<{ heads: Head[]; key: Record<string, string> }> {
  await page.locator(`${V}[data-qc151='table'] .qc169-body`).waitFor({ timeout: 20_000 }).catch(async (e) => { await page.screenshot({ path: `${QLH}/no-list.png` }); console.log("no list:", await page.evaluate(() => [location.href, document.querySelectorAll('[data-qc151=\"table\"]').length, document.querySelectorAll('[data-sa-vis=\"1\"]').length].join(' '))); throw e; });
  return page.evaluate((V) => {
    const list = document.querySelector(`${V}[data-qc151='table']`)!;
    const body = list.querySelector(".qc169-body")!.getBoundingClientRect();
    const st = (e: Element | null, p: string[]) => { if (!e) return {}; const c = getComputedStyle(e); return Object.fromEntries(p.map((x) => [x, c.getPropertyValue(x)])); };
    const F = ["font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-transform", "color"];
    const out = [...list.querySelectorAll<HTMLElement>("[data-qld='top'], [data-qc153='heading']")].map((h) => {
      const sec = h.closest<HTMLElement>("[data-qc1511='group']"), c = getComputedStyle(h), r = h.getBoundingClientRect();
      const em = h.querySelector("em"), hide = h.querySelector("[data-qld='hide']"), dot = h.querySelector<HTMLElement>(".qld-dot"), b = h.querySelector("b")!;
      const prev = (sec ?? h).previousElementSibling as HTMLElement | null;
      const prevLast = prev && prev.matches("[data-qc1511='group']") ? (prev.querySelector(".qc154-grid > :last-child, [data-qld='fold']") as HTMLElement | null) : null;
      const top = h.matches("[data-qld='top']") ? h : sec!;
      return {
        k: sec?.dataset.k ?? "top", kind: h.classList.contains("qld-pile") ? "pile" : h.classList.contains("qld-tl") || h.matches("[data-qld='top']") ? "top" : "other",
        text: h.textContent ?? "", label: h.getAttribute("data-label"), count: h.getAttribute("data-count"), aria: sec?.getAttribute("aria-label") ?? null,
        h: Math.round(r.height * 10) / 10, bg: c.backgroundColor, shadow: c.boxShadow, pad: c.padding, mt: parseFloat(c.marginTop), bt: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`,
        first: !top.previousElementSibling || top.previousElementSibling.matches("[data-qld='calm']"),
        right: r.right, bodyRight: body.right, emRight: em && em.textContent ? em.getBoundingClientRect().right : null, hideRight: hide ? hide.getBoundingClientRect().right : null,
        prevGap: prevLast ? Math.round((r.top - prevLast.getBoundingClientRect().bottom) * 10) / 10 : null,
        prevBorder: prevLast ? `${getComputedStyle(prevLast).borderBottomWidth}` : null, sectionBorder: sec ? getComputedStyle(sec).borderTopWidth : "",
        name: st(b, F), cnt: st(h.querySelector("small"), F), before: h.querySelector("small") ? getComputedStyle(h.querySelector("small")!, "::before").content : "",
        reason: em && em.textContent ? st(em, [...F, "text-align"]) : null,
        dot: dot ? { w: dot.getBoundingClientRect().width, h: dot.getBoundingClientRect().height, bg: getComputedStyle(dot).backgroundColor, left: dot.getBoundingClientRect().right, nameLeft: b.getBoundingClientRect().left } : null,
      };
    });
    const key = Object.fromEntries([...document.querySelectorAll<HTMLElement>(`${V}.qs172-rb`)].map((x) => [x.dataset.k!, x.querySelector("i") ? getComputedStyle(x.querySelector("i")!).backgroundColor : ""]));
    return { heads: out, key };
  }, V);
}
/** the list scrolls inside the page, so a shot of the whole card is taken with the window made tall, then put back */
async function shot(page: Page, sel: string, path: string, vp: { width: number; height: number }) {
  await page.setViewportSize({ width: vp.width, height: 3200 }); await page.waitForTimeout(500);
  await page.locator(sel).screenshot({ path });
  await page.setViewportSize(vp); await page.waitForTimeout(500);
}
async function regroup(page: Page, V: string, line: string) {
  await page.locator(`${V}[data-qc153='group']`).click(); await page.waitForTimeout(250);
  /* at 800 high the menu's last item can sit below the fold: dispatch the click rather than scroll for it */
  await page.getByText(line, { exact: true }).dispatchEvent("click"); await page.waitForTimeout(500);
}
const lum = (s: string) => { const [r, g, b] = (s.match(/[\d.]+/g) ?? []).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
const textOf = (hs: Head[]) => hs.map((h) => ({ k: h.k, text: h.text, label: h.label, count: h.count, aria: h.aria }));
const styleOf = (hs: Head[]) => hs.map((h) => ({ k: h.k, h: h.h, bg: h.bg, shadow: h.shadow, pad: h.pad, mt: h.mt, bt: h.bt, name: h.name, cnt: h.cnt, before: h.before, reason: h.reason, dot: !!h.dot }));

for (const vp of SIZES) test(`headings at ${vp.width}`, async ({ page }) => {
  mkdirSync(`${QLH}/shots`, { recursive: true }); mkdirSync(`${QLH}/ledger`, { recursive: true });
  const rec: Record<string, unknown> = {}, con: Record<string, number> = {};
  const was = QBASE ? null : JSON.parse(readFileSync(`${QLH}/ledger/before-${vp.width}.json`, "utf8")) as Record<string, { text: ReturnType<typeof textOf>; style?: ReturnType<typeof styleOf> }>;
  for (const k of OWN) {
    const V = await open(page, k, vp);
    await shot(page, `${V}.qc169-card`, `${QLH}/shots/${QTAG}-${k}-${vp.width}.png`, vp);
    const { heads: hs, key } = await heads(page, V);
    rec[k] = { text: textOf(hs) };
    if (k === "full") {
      await page.locator(`${V}[data-k='close'] [data-qld='show']`).click(); await page.waitForTimeout(300);
      await shot(page, `${V}[data-qc1511='group'][data-k='close']`, `${QLH}/shots/${QTAG}-close-open-${vp.width}.png`, vp);
      const open2 = (await heads(page, V)).heads;
      rec["full-close-open"] = { text: textOf(open2) };
      if (!QBASE) {
        const c = open2.find((h) => h.k === "close")!;
        expect.soft(c.hideRight, "Hide at the 18px inset").not.toBeNull();
        expect.soft(Math.round(c.bodyRight - 1 - 18 - c.hideRight!), "Hide's right edge at the card's 18px inset").toBe(0);
        expect.soft(c.emRight! <= c.hideRight!, "reason before Hide").toBe(true);
        expect.soft(c.h, "close pile still 34 with Hide").toBe(34);
      }
      await page.locator(`${V}[data-k='close'] [data-qld='hide']`).click(); await page.waitForTimeout(300);
    }
    if (QBASE) continue;
    expect.soft(textOf(hs), `${k} text, label, count`).toEqual(was![k].text);
    const piles = hs.filter((h) => h.kind === "pile"), tops = hs.filter((h) => h.kind === "top");
    for (const p of piles) {
      const m = `${vp.width} ${k} ${p.k}`;
      expect.soft(p.h, `${m} height`).toBe(34);
      expect.soft(p.bg, `${m} ground`).toBe("rgb(250, 248, 245)");
      expect.soft(p.shadow, `${m} hairlines`).toBe("rgb(240, 235, 228) 0px 1px 0px 0px inset, rgb(240, 235, 228) 0px -1px 0px 0px inset");
      expect.soft(p.pad, `${m} padding`).toBe("0px 18px");
      expect.soft(p.dot && [p.dot.w, p.dot.h], `${m} dot size`).toEqual([8, 8]);
      expect.soft(p.dot?.bg, `${m} dot = the panel key's`).toBe(key[p.k]);
      expect.soft(Math.round(p.dot!.nameLeft - p.dot!.left), `${m} dot 8px before the name`).toBe(8);
      expect.soft(p.name, `${m} name`).toMatchObject({ "font-size": "13px", "font-weight": "600", "letter-spacing": "0.78px", "text-transform": "uppercase", color: "rgb(74, 79, 90)" });
      expect.soft(p.name["font-family"], `${m} name serif`).toMatch(/Source Serif/);
      expect.soft(p.cnt, `${m} count`).toMatchObject({ "font-size": "14px", "font-weight": "400", "letter-spacing": "normal", "text-transform": "none", color: "rgb(91, 79, 71)" });
      expect.soft(p.before, `${m} count's "· "`).toBe('"· "');
      expect.soft(p.sectionBorder, `${m} no group border`).toBe("0px");
      if (p.reason) { expect.soft(p.reason, `${m} reason`).toMatchObject({ "font-size": "14px", "font-style": "italic", color: "rgb(91, 79, 71)", "text-align": "right" });
        if (p.hideRight == null) expect.soft(Math.round(p.bodyRight - 1 - 18 - p.emRight!), `${m} reason at the 18px inset`).toBe(0); }
      if (p.prevGap != null) { expect.soft(p.prevGap, `${m} flush under the last pile's last row`).toBe(0); expect.soft(p.prevBorder, `${m} no line under the last row`).toBe("0px"); }
      con[`${k} ${p.k} name on ground`] = ratio(p.name.color, p.bg); con[`${k} ${p.k} count on ground`] = ratio(p.cnt.color, p.bg);
      if (p.reason) con[`${k} ${p.k} reason on ground`] = ratio(p.reason.color, p.bg);
    }
    for (const h of tops) {
      const m = `${vp.width} ${k} ${h.k}`;
      expect.soft({ name: h.name, cnt: h.cnt, pad: h.pad }, `${m} same as Needs action / each other`).toEqual({ name: tops[0].name, cnt: tops[0].cnt, pad: tops[0].pad });
      expect.soft(h.name, `${m} name`).toMatchObject({ "font-size": "22px", "font-weight": "400", color: "rgb(28, 19, 15)" });
      expect.soft(h.name["font-family"], `${m} typewriter`).toMatch(/Special Elite/);
      expect.soft(h.cnt, `${m} count`).toMatchObject({ "font-size": "16px", color: "rgb(91, 79, 71)" });
      expect.soft(h.pad, `${m} padding`).toBe("20px 18px 10px");
      expect.soft(h.before, `${m} no "· "`).toMatch(/^(none|normal)$/);
      if (h.first) { expect.soft(h.mt, `${m} first: no space`).toBe(0); expect.soft(h.bt, `${m} first: no rule`).toMatch(/^0px/); }
      else { expect.soft(h.mt, `${m} 14px above`).toBe(14); expect.soft(h.bt, `${m} the rule`).toBe("1px solid rgb(226, 221, 211)"); }
      if (h.reason) { expect.soft(h.reason["text-align"], `${m} reason right`).toBe("right"); if (h.hideRight == null) expect.soft(Math.round(h.bodyRight - 1 - 18 - h.emRight!), `${m} reason at the 18px inset`).toBe(0);
        con[`${k} ${h.k} reason on white`] = ratio(h.reason.color, "rgb(255, 255, 255)"); }
      if (h.hideRight != null) expect.soft(Math.round(h.bodyRight - 1 - 18 - h.hideRight), `${m} Hide at the 18px inset`).toBe(0);
    }
    expect.soft(hs.every((h) => h.kind !== "other"), `${k} every What's next heading is a pile or top-level`).toBe(true);
    if (k === "one" || k === "week") expect.soft(tops.find((h) => h.k === "window")?.first, `${k} No action needed follows the calm line`).toBe(true);
    console.log(`${vp.width} ${k}: ${hs.map((h) => `${h.kind}:${h.k} h${h.h} mt${h.mt}`).join(" | ")}`);
  }
  /* a pile picked in the panel: the only group, the same pile line */
  {
    const V = await open(page, "full", vp);
    await page.locator(`${V}.qs172-rb[data-k='req']`).click(); await page.waitForTimeout(400);
    const only = (await heads(page, V)).heads;
    rec["only-req"] = { text: textOf(only) };
    if (!QBASE) { const p = only.find((h) => h.k === "req")!; expect.soft([p.kind, p.h, p.bg], "picked pile is a pile line").toEqual(["pile", 34, "rgb(250, 248, 245)"]); expect.soft(textOf(only)).toEqual(was!["only-req"].text); }
    await page.locator(`${V}.qs172-rb[data-k='req']`).click(); await page.waitForTimeout(300);
    /* the other groupings compute exactly as on the base build */
    for (const [g, line] of [["status", "Queried, partial requested, partial sent and so on"], ["none", "One list, in the order you sort by"]] as const) {
      await regroup(page, V, line);
      const hs = (await heads(page, V)).heads;
      rec[`group-${g}`] = { text: textOf(hs), style: styleOf(hs) };
      if (!QBASE) { expect.soft(textOf(hs), `${g} text`).toEqual(was![`group-${g}`].text); expect.soft(styleOf(hs), `${g} style`).toEqual(was![`group-${g}`].style); }
    }
    await regroup(page, V, "What it needs from you: send, nudge, wait or close");
  }
  writeFileSync(`${QLH}/ledger/${QTAG}-${vp.width}.json`, JSON.stringify(rec, null, 1));
  if (!QBASE) { writeFileSync(`${QLH}/ledger/contrast-${vp.width}.json`, JSON.stringify(con, null, 1)); console.log("contrast", JSON.stringify(con));
    for (const [k, v] of Object.entries(con)) expect.soft(v, k).toBeGreaterThanOrEqual(4.5); }
});

/* ══ Next cell pill v1 — the Next cell's action back to the 28 Nov pill (design-refs/next-cell-pill-v1/), on the row
   and on the query card's footer. NCP_BASELINE=1 records the base build (row heights, each cell's words, the journey a
   press opens, the card footer's height); without it every lock runs against that record.
   Run: npm run e2e:emu -- tests/e2e/queryListDefault.measure.ts --project measure -g "pill" */
const NCP = "reports/next-cell-pill-v1", NBASE = process.env.NCP_BASELINE === "1", NTAG = NBASE ? "before" : "after";
const PILES = ["offer", "req", "nodate", "nudge", "close"] as const;
type Cell = { id: string; pile: string; rowH: number; value: string; line: string; tag: string | null; pill: Record<string, string | number | boolean> | null; em: Record<string, string | number | boolean> | null };
/** every row's Next cell (or the card footers' with `scope` = a card selector), read the same way on both builds */
async function cells(page: Page, V: string, scope?: string): Promise<Cell[]> {
  return page.evaluate(([V, scope]) => {
    const els = scope ? [...document.querySelectorAll<HTMLElement>(scope)].filter((e) => e.getBoundingClientRect().width > 1) : [...document.querySelectorAll<HTMLElement>(`${V}[data-qc172='row']`)];
    return els.map((row) => {
      const cell = row.querySelector<HTMLElement>(scope ? ".qc173-ft" : ".qr170-n")!;
      const p = cell.querySelector<HTMLElement>(".qr170-act"), old = cell.querySelector<HTMLElement>(".qld-nx");
      const em = cell.querySelector<HTMLElement>("em"), c = p ? getComputedStyle(p) : null, cr = cell.getBoundingClientRect();
      const arrow = p?.querySelector<HTMLElement>("span");
      const value = (p ? (p.textContent ?? "").replace("→", "") : cell.querySelector("b")?.textContent ?? "").trim();
      return {
        id: row.dataset.id ?? "", pile: row.dataset.pile ?? "", rowH: Math.round(row.getBoundingClientRect().height * 10) / 10, value, line: (em?.textContent ?? "").trim(),
        tag: (p ?? old)?.tagName ?? null,
        pill: p && c ? {
          tag: p.tagName, cls: p.className, h: Math.round(p.getBoundingClientRect().height * 10) / 10, font: `${c.fontWeight} ${c.fontSize} ${c.fontFamily.split(",")[0]}`, bg: c.backgroundColor, color: c.color,
          radius: c.borderRadius, pad: `${c.paddingTop} ${c.paddingRight} ${c.paddingBottom} ${c.paddingLeft}`, shadow: c.boxShadow, ws: c.whiteSpace, gap: c.columnGap,
          over: p.scrollWidth - p.clientWidth, inside: p.getBoundingClientRect().left >= cr.left - 0.5 && p.getBoundingClientRect().right <= cr.right + 0.5,
          arrow: arrow ? `${arrow.textContent}|${arrow.getAttribute("aria-hidden")}|${getComputedStyle(arrow).fontWeight} ${getComputedStyle(arrow).fontSize} ${getComputedStyle(arrow).fontFamily.split(",")[0]}` : "",
          emInside: !!em && p.contains(em), tab: p.tabIndex,
        } : null,
        em: em && em.textContent ? { color: getComputedStyle(em).color, font: `${getComputedStyle(em).fontStyle} ${getComputedStyle(em).fontSize}`, ws: getComputedStyle(em).whiteSpace,
          gap: p ? Math.round((em.getBoundingClientRect().top - p.getBoundingClientRect().bottom) * 10) / 10 : -1, oneLine: em.getBoundingClientRect().height < parseFloat(getComputedStyle(em).fontSize) * 1.6,
          clipped: em.scrollWidth > em.clientWidth } : null,
      };
    });
  }, [V, scope ?? ""] as const);
}
/** what a press opened: the standard journey's kind, or the query's own panel */
async function opened(page: Page) {
  return page.evaluate(() => {
    const vis = (s: string) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 1);
    const cj = vis('[data-cj="root"]');
    return { journey: cj.length === 1 ? cj[0].dataset.kind ?? "?" : cj.length ? `${cj.length} journeys` : null, panel: vis("[data-qc1522='footer']").length > 0 };
  });
}
async function shut(page: Page) { for (let i = 0; i < 2; i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(600); } await page.mouse.move(5, 5); }
const PRESS = ".qr170-n button";
/** open every fold (Consider closing folds at more than five), so every row is on the page */
async function unfold(page: Page, V: string) { for (let i = 0; i < 4 && (await page.locator(`${V}[data-qld='show']`).count()); i++) { await page.locator(`${V}[data-qld='show']`).first().click(); await page.waitForTimeout(200); } await page.locator(`${V}[data-qc172='row']`).first().waitFor();
  /* the rows arrive in more than one render: wait until the count holds */
  for (let n = -1, i = 0; i < 20; i++) { await page.waitForTimeout(600); const m = await page.locator(`${V}[data-qc172='row']`).count(); if (m > 0 && m === n) break; n = m; } }

for (const vp of SIZES) test(`pill at ${vp.width}`, async ({ page }) => {
  test.setTimeout(600_000);
  page.setDefaultTimeout(20_000);
  mkdirSync(`${NCP}/shots`, { recursive: true }); mkdirSync(`${NCP}/ledger`, { recursive: true });
  const was = NBASE ? null : JSON.parse(readFileSync(`${NCP}/ledger/before-${vp.width}.json`, "utf8")) as { rows: Record<string, Cell[]>; journeys: Record<string, unknown>; footer: Record<string, unknown> };
  const rec: { rows: Record<string, Cell[]>; journeys: Record<string, unknown>; footer: Record<string, unknown>; changed: unknown[]; tones: Record<string, string[]>; con: Record<string, number> } = { rows: {}, journeys: {}, footer: {}, changed: [], tones: {}, con: {} };
  for (const k of OWN) {
    const V = await open(page, k, vp);
    await unfold(page, V);
    await shot(page, `${V}.qc169-card`, `${NCP}/shots/${NTAG}-list-${k}-${vp.width}.png`, vp);
    const cs = await cells(page, V);
    rec.rows[k] = cs;
    if (NBASE) continue;
    const before = new Map(was!.rows[k].map((c) => [c.id, c]));
    expect.soft(cs.map((c) => c.id).sort(), `${k} same rows`).toEqual([...before.keys()].sort());
    for (const c of cs) {
      const b = before.get(c.id)!;
      expect.soft(c.rowH, `${k} ${c.id} row height (base ${b.rowH})`).toBeLessThanOrEqual(b.rowH + 0.5);
      if (c.value !== b.value) rec.changed.push({ k, id: c.id, pile: c.pile, before: b.value, after: c.value });
      expect.soft(c.line, `${k} ${c.id} reason line unchanged`).toBe(b.line);
      const act = (PILES as readonly string[]).includes(c.pile);
      if (!act) { expect.soft(c.pill, `${k} ${c.id} ${c.pile}: no pill`).toBeNull(); continue; }
      const p = c.pill!;
      (rec.tones[c.pile] ??= []).includes(String(p.cls)) || rec.tones[c.pile].push(String(p.cls));
      expect.soft(p.h, `${k} ${c.id} pill 32 high (one line)`).toBe(32);
      expect.soft(p.ws, `${k} ${c.id} pill never wraps`).toBe("nowrap");
      expect.soft(p.over, `${k} ${c.id} pill text not clipped`).toBeLessThanOrEqual(0);
      expect.soft(p.inside, `${k} ${c.id} pill inside its column`).toBe(true);
      expect.soft(p.radius, `${k} ${c.id} radius`).toBe("16px");
      expect.soft(p.gap, `${k} ${c.id} gap to the arrow`).toBe("8px");
      expect.soft(String(p.arrow), `${k} ${c.id} arrow`).toMatch(/^→\|true\|600 15px /);
      expect.soft(p.emInside, `${k} ${c.id} reason outside the pill`).toBe(false);
      expect.soft(p.tag, `${k} ${c.id} pressable where the base was`).toBe(b.tag === "BUTTON" ? "BUTTON" : "SPAN");
      const size = vp.width >= 1520 ? "14px" : vp.width >= 1400 ? "13.5px" : "13px", pad = vp.width >= 1520 ? "14px" : vp.width >= 1400 ? "12px" : "11px";
      expect.soft(p.font, `${k} ${c.id} font`).toMatch(new RegExp(`^400 ${size.replace(".", "\\.")} `));
      expect.soft(p.pad, `${k} ${c.id} padding`).toBe(`0px ${pad} 0px ${pad}`);
      const navy = String(p.cls).includes("t-navy");
      expect.soft([p.bg, p.color, p.shadow], `${k} ${c.id} tone`).toEqual(navy ? ["rgb(42, 58, 82)", "rgb(251, 247, 240)", "none"] : ["rgb(255, 255, 255)", "rgb(42, 58, 82)", "rgb(195, 203, 214) 0px 0px 0px 1.5px inset"]);
      if (c.em) {
        expect.soft(c.em.color, `${k} ${c.id} reason colour`).toBe("rgb(91, 79, 71)");
        expect.soft(c.em.font, `${k} ${c.id} reason font`).toBe("italic 12.5px");
        expect.soft(c.em.gap, `${k} ${c.id} reason 4px under the pill`).toBe(4);
        expect.soft(c.em.oneLine, `${k} ${c.id} reason one line`).toBe(true);
        expect.soft(c.em.ws, `${k} ${c.id} reason never wraps (an ellipsis instead)`).toBe("nowrap");
      }
      rec.con[`${navy ? "navy" : "light"} pill`] = ratio(String(p.color), String(p.bg));
      if (c.em) rec.con["reason on white"] = ratio(String(c.em.color), "rgb(255, 255, 255)");
    }
  }
  /* full: per pile, the press opens what the base's box opened; the reason opens no journey; the card footer */
  const V = await open(page, "full", vp);
  await unfold(page, V);
  for (const k of PILES) {
    const row = page.locator(`${V}[data-qc172='row'][data-pile='${k}']`).first();
    const id = await row.getAttribute("data-id");
    await row.scrollIntoViewIfNeeded();
    const press = row.locator(NBASE ? ".qr170-n .qld-nx" : ".qr170-n .qr170-act");
    await press.click(); await page.waitForTimeout(1500);
    const o = await opened(page);
    const card = (await cells(page, V, "[data-qc173='card']"))[0] ?? null;
    if (card) await page.locator("[data-qc173='card']:visible").first().screenshot({ path: `${NCP}/shots/${NTAG}-card-${k}-${vp.width}.png` }).catch(() => {});
    const ft = await page.evaluate(() => { const f = [...document.querySelectorAll<HTMLElement>("[data-qc173='card'] .qc173-ft")].find((e) => e.getBoundingClientRect().width > 1); return f ? Math.round(f.getBoundingClientRect().height * 10) / 10 : null; });
    await shut(page);
    let reason: unknown = null;
    if (!NBASE && (await row.locator(".qr170-n em").count())) {
      await row.locator(".qr170-n em").click(); await page.waitForTimeout(1500);
      reason = await opened(page); await shut(page);
    }
    rec.journeys[k] = { id, opened: o, reason }; rec.footer[k] = { h: ft, pill: card?.pill ?? null, em: card?.em ?? null };
    if (NBASE) continue;
    const b = was!.journeys[k] as { id: string; opened: unknown }, bf = was!.footer[k] as { h: number | null };
    expect.soft(o, `${k} the press opens what the box opened`).toEqual(b.opened);
    expect.soft((reason as { journey: unknown } | null)?.journey ?? null, `${k} the reason opens no journey`).toBeNull();
    if (bf.h != null) expect.soft(ft ?? 0, `${k} card footer no taller (base ${bf.h})`).toBeLessThanOrEqual(bf.h + 0.5);
    const rp = rec.rows.full.find((c) => c.id === id)?.pill;
    if (card?.pill && rp) for (const f of ["h", "font", "bg", "color", "radius", "pad", "shadow", "gap", "arrow", "ws"]) expect.soft(card.pill[f], `${k} card footer ${f} = the row's`).toBe(rp[f]);
  }
  /* keyboard: the pill is reachable from its row, and shows its ring */
  if (!NBASE) {
    const row = page.locator(`${V}[data-qc172='row'][data-pile='req']`).first();
    await row.focus(); let tabs = 0;
    for (; tabs < 8 && !(await page.evaluate(() => document.activeElement?.classList.contains("qr170-act"))); tabs++) { await page.keyboard.press("Tab"); await page.waitForTimeout(150); }
    const f = await page.evaluate(() => { const a = document.activeElement as HTMLElement; const c = getComputedStyle(a); return { pill: a.classList.contains("qr170-act"), ring: `${c.outlineWidth} ${c.outlineStyle} ${c.outlineColor} ${c.outlineOffset}` }; });
    expect.soft(f, "keyboard reaches the pill and rings it").toEqual({ pill: true, ring: "2px solid rgb(42, 58, 82) 2px" });
    /* the arrow slides 4px on row hover, and not under reduced motion */
    await page.mouse.move(5, 5); await page.waitForTimeout(300);
    await row.hover(); await page.waitForTimeout(500);
    const slide = await row.locator(".qr170-act > span").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
    await page.emulateMedia({ reducedMotion: "reduce" }); await page.waitForTimeout(200);
    const still = await row.locator(".qr170-act > span").evaluate((e) => getComputedStyle(e).transitionDuration);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect.soft(slide, "arrow slides 4px on hover").toBe(4);
    expect.soft(still, "no transition under reduced motion").toBe("0s");
    Object.assign(rec, { keyboard: { ...f, tabs }, slide, still });
  }
  /* the Responses page's read-on card (pressable, not a preview) */
  await page.goto("/queries/responses?" + Date.now());
  await page.locator("[data-qc173='card']").first().waitFor({ timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const rs = await cells(page, V, "[data-qc173='card']");
  const rsH = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-qc173='card'] .qc173-ft")].filter((e) => e.getBoundingClientRect().width > 1).map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10));
  if (rs.length) await page.locator("[data-qc173='card']:visible").first().screenshot({ path: `${NCP}/shots/${NTAG}-responses-card-${vp.width}.png` }).catch(() => {});
  rec.footer.responses = { h: rsH, cells: rs };
  if (!NBASE) {
    const b = was!.footer.responses as { h: number[] };
    rsH.forEach((h, i) => expect.soft(h, `responses card ${i} footer no taller (base ${b.h[i]})`).toBeLessThanOrEqual((b.h[i] ?? 0) + 0.5));
    for (const c of rs) if (c.pill) {
      expect.soft(c.pill.h, `responses card ${c.id} pill 32`).toBe(32);
      expect.soft(c.pill.over, `responses card ${c.id} not clipped`).toBeLessThanOrEqual(0);
      expect.soft(c.pill.emInside, `responses card ${c.id} reason outside`).toBe(false);
    }
  }
  writeFileSync(`${NCP}/ledger/${NTAG}-${vp.width}.json`, JSON.stringify(rec, null, 1));
  console.log(vp.width, "changed", JSON.stringify(rec.changed), "tones", JSON.stringify(rec.tones), "con", JSON.stringify(rec.con));
});
