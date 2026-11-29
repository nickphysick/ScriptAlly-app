/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "Coming up" v1 — THE LOCKS, measured on the rendered page (design-refs/dashboard-coming-up-v6.html), at
 * 1280 × 800 and 1728 × 1117, over a seeded fixture (tests/e2e/comingUpFixture.mjs, dry-run in
 * src/lib/comingUpFixture.test.ts): a past date, two send-by dates, two reply-by dates, stage changes inside the window,
 * bars starting before it, a no-date query that must stay out, and an empty manuscript.
 *
 *   CU-1  every caption's left edge is the same on every row, and right of the today line
 *   CU-2  no caption overlaps any bar box (the bar's pieces, its "!", its page marks)
 *   CU-3  no end-of-bar mark (the old tick's class or its shape) on the Dashboard, the desktop Birds-eye view (All,
 *         Months, Weeks) or the phone Birds-eye world (All, Months, Weeks)
 *   CU-4  no text clipped in the card except a caption ending in "…"
 *   CU-5  the card does not push the Dashboard's other cards: every other card where the baseline build put it, the
 *         grid row no taller than the baseline's, and the card inside the grid
 *   CU-6  the rows: the five fixture rows soonest first, with their words; the glyph 15px with no disc; the type sizes
 *   CU-7  the empty state's words, the Log a query link and the Today pill
 *
 * RED FIRST: `CU_MUTATE=<name>` injects one CSS fault after load (see MUT); each must turn its own lock red.
 * `CU_BASELINE=1` writes the other cards' places to reports/dashboard-coming-up-v1/baseline-<w>x<h>.json, which CU-5
 * then compares against. First recorded on the build before Coming up v1 (ec741d647, where every lock went red);
 * RE-RECORDED on today's Dashboard in Expected back v2.1, so CU-5 guards the page as it is now.
 * ⚠️ IT WRITES TO THE EMULATOR (two manuscripts, seven agents, seven queries, all `cu1-` ids) and deletes them all in
 *    afterAll; every e2e:emu run imports a fresh snapshot and exports nothing anyway.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/dashComingUp.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { CU1_EMPTY, CU1_EXPECT, CU1_MS, cu1Fixture } from "./comingUpFixture.mjs";

const DIR = "reports/dashboard-coming-up-v1";
const SIZES = [{ width: 1280, height: 800 }, { width: 1728, height: 1117 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const UID = Object.keys(HARNESS.docs).find((k) => /^users\/[^/]+$/.test(k))!.split("/")[1];
const BASELINE = process.env.CU_BASELINE === "1";
const MUT_NAME = process.env.CU_MUTATE ?? "";
/* one fault per lock, each injected after load */
const MUT: Record<string, { lock: string; css: string }> = {
  capstep: { lock: "CU-1", css: '.cu1 [data-cu="row"]:nth-of-type(3) [data-cu="caption"] { margin-left: 12px !important; }' },
  capleft: { lock: "CU-1", css: '.cu1 [data-cu="caption"] { margin-left: -14px !important; }' },
  overlap: { lock: "CU-2", css: '.cu1 [data-cu="caption"] { top: 24px !important; }' },
  endtick: { lock: "CU-3", css: '.cu1 [data-cu="evmark"] { width: 2px !important; height: 22px !important; border-radius: 0 !important; }' },
  clip: { lock: "CU-4", css: '.cu1 [data-cu="name"] { max-width: 44px !important; text-overflow: clip !important; }' },
  tall: { lock: "CU-5", css: ".cu1 .cu-body { padding-bottom: 640px !important; }" },
  disc: { lock: "CU-6", css: '.cu1 [data-cu="glyph"] { background: #efe6d6 !important; border-radius: 50% !important; }' },
};
if (MUT_NAME && MUT_NAME !== "all" && !MUT[MUT_NAME]) throw new Error(`CU_MUTATE=${MUT_NAME}: no such mutation (${Object.keys(MUT).join(", ")})`);
/** `CU_MUTATE=all`: every mutation, each its own test at 1280 × 800, each passing only when its own lock went red */
const MUTS: string[] = MUT_NAME === "all" ? Object.keys(MUT) : MUT_NAME ? [MUT_NAME] : [""];

/* ── the emulator ── */
type V = { stringValue: string } | { integerValue: string } | { doubleValue: number } | { booleanValue: boolean } | { nullValue: null } | { mapValue: { fields: Record<string, V> } };
const val = (v: unknown): V => v === null ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  for (let i = 0; ; i++) {
    const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined, signal: AbortSignal.timeout(60_000) });
    if (r.ok || (method === "DELETE" && r.status === 404)) return;
    if (i >= 2) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    await new Promise((res) => setTimeout(res, 1500));
  }
}
type Doc = [string, Record<string, unknown>];
const fx = (): { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] } => cu1Fixture(UID, Date.now()) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
async function seed() {
  const f = fx();
  for (const [id, d] of f.manuscripts) await emu("PATCH", `users/${UID}/manuscripts/${id}`, d);
  for (const [id, d] of f.agents) await emu("PATCH", `users/${UID}/agents/${id}`, d);
  for (const [id, d] of f.queries) await emu("PATCH", `users/${UID}/queries/${id}`, d);
}
async function unseed() {
  const f = fx();
  for (const [id] of f.queries) await emu("DELETE", `users/${UID}/queries/${id}`);
  for (const [id] of f.agents) await emu("DELETE", `users/${UID}/agents/${id}`);
  for (const [id] of f.manuscripts) await emu("DELETE", `users/${UID}/manuscripts/${id}`);
}

/* ── the ledger: every check recorded, the run fails at the end if any is red ── */
class Ledger {
  rows: { id: string; where: string; ok: boolean; note: string }[] = [];
  check(id: string, where: string, ok: boolean, note: string) { this.rows.push({ id, where, ok, note }); console.log(`${ok ? "  ✓" : "  ✗"} ${id} · ${where} · ${note}`); }
  write(name: string) { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/${name}.json`, JSON.stringify(this.rows, null, 1)); }
  reds() { return this.rows.filter((r) => !r.ok); }
}
const tag = (mut = "") => (BASELINE ? "baseline" : mut ? `mut-${mut}` : "green");

async function openDash(page: Page, ms: string, vp: { width: number; height: number }, mut = "") {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } }, ms);
  await openRoute(page, "/dashboard", vp);
  await page.waitForFunction(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0);
    return !!root && root.querySelector('[data-d58="page"]')?.getAttribute("data-loading") === "0";
  }, undefined, { timeout: 45_000 });
  await page.waitForTimeout(1500);
  if (mut) { await page.addStyleTag({ content: MUT[mut].css }); await page.waitForTimeout(300); }
}

/** the visible Dashboard, read in the page (no regexes in here: page.evaluate eats their escapes) */
const readDash = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0)!;
  const R = (e: Element | null) => { if (!e) return null; const b = e.getBoundingClientRect(); return { left: b.left, top: b.top + window.scrollY, right: b.right, bottom: b.bottom + window.scrollY, w: b.width, h: b.height }; };
  const card = root.querySelector('[data-d2-card="coming-up"]');
  const rows = [...(card?.querySelectorAll<HTMLElement>('[data-cu="row"]') ?? [])].map((r) => {
    const cap = r.querySelector<HTMLElement>('[data-cu="caption"]'), cs = cap ? getComputedStyle(cap) : null;
    const g = r.querySelector<HTMLElement>('[data-cu="glyph"]'), gs = g ? getComputedStyle(g) : null, svg = g?.querySelector("svg");
    const nm = r.querySelector<HTMLElement>('[data-cu="name"]'), ag = r.querySelector<HTMLElement>('[data-cu="agency"]');
    return {
      id: r.dataset.id ?? "", text: cap?.textContent ?? "", verb: cap?.querySelector("b")?.textContent ?? "", cap: R(cap),
      capCut: cap ? cap.scrollWidth > cap.clientWidth + 1 : false, capEllipsis: cs?.textOverflow ?? "", capFont: cs ? `${cs.fontSize}/${cs.lineHeight}` : "",
      bars: [...r.querySelectorAll('[data-cu="bar"], [data-cu="due-mark"], [data-cu="evmark"]')].map((b) => ({ k: (b as HTMLElement).dataset.cu ?? "", ...R(b)! })),
      fade: r.querySelector<HTMLElement>('[data-cu="bars"]')?.dataset.fade === "1",
      glyph: { w: svg ? svg.getBoundingClientRect().width : 0, bg: gs?.backgroundColor ?? "", radius: gs?.borderRadius ?? "" },
      name: nm ? { font: `${getComputedStyle(nm).fontSize} ${getComputedStyle(nm).fontWeight}`, cut: nm.scrollWidth > nm.clientWidth + 1, ...R(nm)! } : null,
      agency: ag ? { font: `${getComputedStyle(ag).fontSize} ${getComputedStyle(ag).fontStyle}`, cut: ag.scrollWidth > ag.clientWidth + 1, ...R(ag)! } : null,
      track: R(r.querySelector('[data-cu="track"]')),
    };
  });
  const tl = card?.querySelector('[data-cu="today-line"]');
  /* anything in the card's tracks shaped like the old end mark: 3px or narrower, 8–40px tall */
  const tickish = [...(card?.querySelectorAll('[data-cu="track"] *') ?? [])].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.width <= 3 && b.height >= 8 && b.height <= 40; }).length;
  const ruler = [...(card?.querySelectorAll<HTMLElement>('[data-cu="rm"], [data-cu="today-pill"]') ?? [])].map((e) => ({ t: e.textContent ?? "", cut: e.scrollWidth > e.clientWidth + 1 }));
  const frame = R(card?.querySelector(".os-frame") ?? null);
  const place = (sel: string) => R(root.querySelector(sel));
  return {
    present: !!card, rows, todayX: tl ? tl.getBoundingClientRect().left + tl.getBoundingClientRect().width / 2 : null, tickish,
    tickClass: root.querySelectorAll('.dbw-tick, .bw-tick, [data-dbw="tick"], [data-bw="tick"]').length,
    ruler, frame, card: R(card), empty: card?.querySelector<HTMLElement>('[data-cu="body"]')?.dataset.empty ?? null,
    emptyText: [card?.querySelector('[data-cu="empty-head"]')?.textContent ?? "", card?.querySelector('[data-cu="empty-line"]')?.textContent ?? "", card?.querySelector('[data-cu="log"]')?.textContent ?? ""],
    pill: card?.querySelector('[data-cu="today-pill"]')?.textContent ?? null,
    others: { founding: place('[data-d2-card="founding"]'), next: place('[data-d2-card="next"]'), chart: place('[data-d2-card="active"]'), agents: place('[data-d60="agents-hoop"]'), feed: place('[data-d2="feed"]'), left: place('[data-d2="left"]'), right: place('[data-d2="right"]') },
    grid: place('[data-d2="grid"]'),
  };
});
type Dash = Awaited<ReturnType<typeof readDash>>;
const overlaps = (a: { left: number; right: number; top: number; bottom: number }, b: { left: number; right: number; top: number; bottom: number }) =>
  a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

/** the end-mark census on a Birds-eye view: the old class, and the old shape (≤3px wide, 8–40px tall) */
const birdsTicks = (page: Page, scope: string) => page.evaluate((sel) => {
  const roots = [...document.querySelectorAll<HTMLElement>(sel)].filter((e) => e.getBoundingClientRect().width > 0);
  let cls = 0, shape = 0, bars = 0, named = 0;
  const seen: string[] = [];
  for (const r of roots) {
    cls += r.querySelectorAll('.dbw-tick, .bw-tick, [data-dbw="tick"], [data-bw="tick"]').length;
    bars += r.querySelectorAll('[data-dbw="bar"], [data-bw="bar"]').length;
    named += r.querySelectorAll('[data-bw="name"], [data-dbw="row"]').length;
    /* Expected back v2.1 — REFRESHED: an end mark is a thin upright AT A BAR'S END (within 3px of its right edge, across
       its height). Birds-eye v1.3 draws other thin uprights of its own (the today line's pieces, the lift, guides), and
       the old "any thin upright outside the ruler" counted 29 — every one a short stage's own bar sliver. */
    const barBoxes = [...r.querySelectorAll('[data-dbw="bar"], [data-bw="bar"]')].map((e) => e.getBoundingClientRect());
    const hits = [...r.querySelectorAll("i, span, div")].filter((e) => {
      const b = e.getBoundingClientRect();
      if (!(b.width > 0 && b.width <= 3 && b.height >= 8 && b.height <= 40)) return false;
      if (e.closest('[data-dbw="ruler"], [data-bw="ruler"], .dbw-ruler, .bw-ruler')) return false;
      /* a bar is never its own end mark, nor are its hit area and shadow: Birds-eye v1.3 draws a short stage as a bar
         sliver 3px wide or less, with its hit area and shadow the same width (the old detector counted 29 of them) */
      if (e.matches('[data-dbw="bar"], [data-bw="bar"], [data-dbw="hit"], [data-bw="hit"], [data-dbw="shadow"], [data-bw="shadow"]')) return false;
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      return barBoxes.some((x) => Math.abs(cx - x.right) <= 3 && cy >= x.top - 4 && cy <= x.bottom + 4);
    });
    shape += hits.length;
    /* what they are, for the ledger: the tag, class and data attributes of each kind found */
    for (const e of hits) { const d = `${e.tagName.toLowerCase()}.${(e.getAttribute("class") ?? "").trim().replace(/\s+/g, ".")}${[...e.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}=${a.value}]`).join("")}`; if (!seen.includes(d)) seen.push(d); }
  }
  return { roots: roots.length, cls, shape, bars, named, seen: seen.slice(0, 6) };
}, scope);

/* not serial: a red in one test must not skip the others (the baseline is meant to go red everywhere); a restarted worker
   re-runs beforeAll, and seeding is idempotent */
test.beforeAll(async () => { await unseed(); await seed(); });
test.afterAll(async () => { await unseed(); });

for (const mut of MUTS) for (const vp of mut ? [SIZES[0]] : SIZES) {
  const where = `${vp.width}x${vp.height}`;
  test(`CU · the card · ${where}${mut ? ` · mutation ${mut}` : ""}${BASELINE ? " · baseline" : ""}`, async ({ page }) => {
    test.setTimeout(240_000);
    const L = new Ledger();
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await openDash(page, CU1_MS, vp, mut);
    await page.waitForFunction(() => {
      const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0);
      return !root || !root.querySelector('[data-d2-card="coming-up"]') || root.querySelectorAll('[data-d2-card="coming-up"] [data-cu="track"]').length > 0;
    }, undefined, { timeout: 20_000 }).catch(() => {});
    const m: Dash = await readDash(page);
    mkdirSync(`${DIR}/shots`, { recursive: true });
    writeFileSync(`${DIR}/ledger-${tag(mut)}-${where}.json`, JSON.stringify(m, null, 1));
    const card = page.locator('[data-d2-card="coming-up"]:visible');
    if (await card.count()) await card.screenshot({ path: `${DIR}/shots/${tag(mut)}-card-${where}.png` });
    else await page.screenshot({ path: `${DIR}/shots/${tag(mut)}-page-${where}.png` });

    /* population first: the five fixture rows, so no lock below can pass on an empty card */
    L.check("P", where, m.present && m.rows.length === CU1_EXPECT.length && m.todayX != null, `card ${m.present}, ${m.rows.length} rows, today line ${m.todayX}`);

    /* CU-6 · the rows */
    const want = (CU1_EXPECT as { id: string; pre: string; b: string; fade: boolean }[]);
    L.check("CU-6a", where, m.rows.map((r) => r.id).join(",") === want.map((w) => w.id).join(","), m.rows.map((r) => r.id).join(" > "));
    L.check("CU-6b", where, m.rows.length === want.length && m.rows.every((r, i) => r.text.trim() === `${want[i].pre}${want[i].b}` && r.verb === want[i].b), m.rows.map((r) => r.text).join(" | "));
    L.check("CU-6c", where, m.rows.length > 0 && m.rows.every((r) => Math.abs(r.glyph.w - 15) < 0.5 && (r.glyph.bg === "rgba(0, 0, 0, 0)" || r.glyph.bg === "transparent") && (r.glyph.radius === "0px" || r.glyph.radius === "")), JSON.stringify(m.rows.map((r) => r.glyph)));
    L.check("CU-6d", where, m.rows.length > 0 && m.rows.every((r) => r.capFont === "13px/16px" && r.name?.font === "15px 600" && r.agency?.font === "13px italic"), JSON.stringify(m.rows.map((r) => [r.capFont, r.name?.font, r.agency?.font])));
    L.check("CU-6e", where, m.rows.length > 0 && m.rows.every((r, i) => r.fade === want[i]?.fade) && m.rows.some((r) => r.bars.some((b) => b.k === "due-mark")) && m.rows.some((r) => r.bars.some((b) => b.k === "evmark")),
      `fades ${m.rows.map((r) => r.fade).join(",")}; "!" ${m.rows.filter((r) => r.bars.some((b) => b.k === "due-mark")).length}; page marks ${m.rows.reduce((n, r) => n + r.bars.filter((b) => b.k === "evmark").length, 0)}`);

    /* CU-1 · one left edge, right of the today line */
    const lefts = m.rows.map((r) => r.cap?.left ?? NaN);
    const spread = lefts.length ? Math.max(...lefts) - Math.min(...lefts) : NaN;
    L.check("CU-1", where, m.rows.length > 0 && spread < 0.5 && m.todayX != null && lefts.every((x) => x > m.todayX! + 1), `lefts ${lefts.map((x) => x.toFixed(1)).join(",")} · today ${m.todayX?.toFixed(1)}`);

    /* CU-2 · no caption over any bar box (any row's) */
    const hits: string[] = [];
    for (const r of m.rows) for (const o of m.rows) for (const b of o.bars) if (r.cap && overlaps(r.cap, b)) hits.push(`${r.id} × ${o.id}:${b.k}`);
    L.check("CU-2", where, m.rows.length > 0 && hits.length === 0, hits.length ? hits.slice(0, 6).join(" · ") : `${m.rows.reduce((n, r) => n + r.bars.length, 0)} bar boxes, none under a caption`);

    /* CU-3 (Dashboard) · no end mark: neither the old class nor its shape */
    L.check("CU-3a", where, m.rows.length > 0 && m.tickClass === 0 && m.tickish === 0, `class ${m.tickClass}, shape ${m.tickish}`);

    /* CU-4 · nothing clipped but a caption's own ellipsis */
    const cut = [
      ...m.rows.filter((r) => r.name?.cut).map((r) => `name ${r.id}`), ...m.rows.filter((r) => r.agency?.cut).map((r) => `agency ${r.id}`),
      ...m.rows.filter((r) => r.capCut && r.capEllipsis !== "ellipsis").map((r) => `caption ${r.id}`),
      ...m.rows.filter((r) => m.frame && r.cap && r.cap.right > m.frame.right + 0.5).map((r) => `caption ${r.id} past the frame`),
      ...m.rows.filter((r) => r.name && r.track && r.name.right > r.track.left + 0.5).map((r) => `name ${r.id} under the track`),
      ...m.ruler.filter((x) => x.cut).map((x) => `ruler ${x.t}`),
    ];
    L.check("CU-4", where, m.rows.length > 0 && cut.length === 0, cut.length ? cut.join(" · ") : `${m.rows.length * 3 + m.ruler.length} text boxes whole`);

    /* CU-5 · the other cards stay put. Expected back v2.1 — the baseline files were RE-RECORDED on today's Dashboard
       (CU_BASELINE=1 on dashboard-expected-back-v2-1): the ones from before Coming up v1 counted every later change
       (v1.1's heads, With you) as "moved" */
    const bf = `${DIR}/baseline-${where}.json`;
    if (BASELINE && !mut) writeFileSync(bf, JSON.stringify({ others: m.others, grid: m.grid }, null, 1));
    const base = existsSync(bf) ? JSON.parse(readFileSync(bf, "utf8")) as Pick<Dash, "others" | "grid"> : null;
    const moved: string[] = [];
    if (base) for (const k of ["founding", "next", "chart", "agents", "left", "right"] as const) {
      const a = base.others[k], b = m.others[k];
      if (!a || !b) { if (a || b) moved.push(`${k} ${a ? "gone" : "new"}`); continue; }
      if (Math.abs(a.top - b.top) > 1 || Math.abs(a.left - b.left) > 1 || Math.abs(a.w - b.w) > 1) moved.push(`${k} ${a.left.toFixed(0)},${a.top.toFixed(0)} w${a.w.toFixed(0)} → ${b.left.toFixed(0)},${b.top.toFixed(0)} w${b.w.toFixed(0)}`);
    }
    const gridGrew = base?.grid && m.grid ? m.grid.h - base.grid.h : NaN;
    const inside = !!m.card && !!m.grid && m.card.bottom <= m.grid.bottom + 0.5;
    L.check("CU-5", where, m.present && !!base && moved.length === 0 && gridGrew <= 1 && inside,
      `${base ? "" : "no baseline · "}${moved.join(" · ") || "every other card in place"} · grid ${Number.isFinite(gridGrew) ? `${gridGrew >= 0 ? "+" : ""}${gridGrew.toFixed(1)}px` : "?"} on the baseline · card inside the grid ${inside}`);

    L.check("E", where, errs.length === 0, errs.join(" | ") || "no page errors");
    L.write(`${tag(mut)}-card-${where}`);

    /* the cursor line and its chip, for the record (a screenshot; the prompt sets no lock on it) */
    if (!mut && !BASELINE && m.rows.length) {
      const tr = page.locator('[data-d2-card="coming-up"]:visible [data-cu="track"]').nth(1);
      const b = await tr.boundingBox();
      if (b) { await page.mouse.move(b.x + b.width * 0.62, b.y + 30); await page.waitForTimeout(250); await card.screenshot({ path: `${DIR}/shots/${tag()}-hover-${where}.png` }); }
    }
    const reds = L.reds();
    if (mut) {
      /* red first: the mutation must turn its own lock red (the others may follow it) */
      console.log(`  mutation ${mut} → reds: ${reds.map((r) => r.id).join(", ") || "none"}`);
      expect(reds.some((r) => r.id.startsWith(MUT[mut].lock)), `mutation ${mut} left ${MUT[mut].lock} green`).toBe(true);
      return;
    }
    expect(reds.map((r) => `${r.id}: ${r.note}`), `${reds.length} red`).toEqual([]);
  });
}

test(`CU · the empty state${BASELINE ? " · baseline" : ""}`, async ({ page }) => {
  test.skip(!!MUT_NAME, "mutation runs cover the card");
  test.setTimeout(180_000);
  const L = new Ledger(), where = "1280x800 empty";
  await openDash(page, CU1_EMPTY, SIZES[0]);
  await page.waitForTimeout(800);
  const m = await readDash(page);
  const card = page.locator('[data-d2-card="coming-up"]:visible');
  mkdirSync(`${DIR}/shots`, { recursive: true });
  if (await card.count()) await card.screenshot({ path: `${DIR}/shots/${tag()}-empty-1280x800.png` });
  L.check("CU-7", where, m.present && m.empty === "1" && m.rows.length === 0
    /* Expected back v2.1 — REFRESHED to the words v1.1 gave the empty card (lib/comingUp CU_EMPTY_HEAD / CU_EMPTY_LINE) */
    && m.emptyText[0] === "No replies expected in the next six weeks." && m.emptyText[1] === "Reply dates show here once a query has one. Two weeks past its date, a query moves to With you." && m.emptyText[2] === "Log a query" && m.pill === "Today",
    JSON.stringify({ present: m.present, empty: m.empty, text: m.emptyText, pill: m.pill }));
  L.write(`${tag()}-empty`);
  const reds = L.reds();
  expect(reds.map((r) => `${r.id}: ${r.note}`), `${reds.length} red`).toEqual([]);
});

test(`CU-3 · no end mark on the desktop Birds-eye view or the phone world${BASELINE ? " · baseline" : ""}`, async ({ page }) => {
  test.skip(!!MUT_NAME, "mutation runs cover the card");
  test.setTimeout(240_000);
  const L = new Ledger();
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "cu1-ms"); localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } });
  /* the desktop: the Dashboard's own link opens the Queries page on Birds-eye */
  await openRoute(page, "/queries?view=calendar", SIZES[0]);
  await page.waitForSelector('[data-dbw="sheet"]', { timeout: 45_000 }).catch(() => {});
  for (const lv of ["All", "Months", "Weeks"] as const) {
    const b = page.locator(`[data-dbw="level"][data-t="${lv}"]:visible`);
    if (await b.count()) { await b.first().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(900); }
    const t = await birdsTicks(page, '[data-dbw="sheet"]');
    if (lv === "Months") await page.screenshot({ path: `${DIR}/shots/${tag()}-desk-birds-months.png` });
    L.check("CU-3b", `desktop ${lv}`, t.roots > 0 && t.bars > 0 && t.cls === 0 && t.shape === 0, `sheet ${t.roots}, ${t.bars} bars, class ${t.cls}, shape ${t.shape}${t.seen.length ? ` · ${t.seen.join(" ")}` : ""}`);
  }
  /* the phone world, at every level; then again under "With you" — few enough rows that they are NAMED (the old tick
     drew only on a named row, rows 24px or more apart, with its date still ahead), so the lock has rows that could carry it */
  await page.setViewportSize({ width: 390, height: 784 });
  await page.goto("/queries/all?view=birds");
  await page.waitForSelector('[data-bw="world"]', { timeout: 45_000 }).catch(() => {});
  await page.waitForTimeout(2500);
  let namedSeen = 0;
  for (const f of ["all", "you"] as const) {
    if (f !== "all") {
      await page.locator('[data-bw="filter"]:visible').first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(250);
      await page.locator(`[data-bw="fpick"][data-k="${f}"]`).first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(900);
    }
    for (const lv of ["All", "Months", "Weeks"] as const) {
      const chip = page.locator('[data-bw="level-chip"]:visible');
      if ((await chip.count()) && (await chip.getAttribute("aria-expanded")) !== "true") { await chip.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(250); }
      const b = page.locator(`[data-bw="level"][data-t="${lv}"]`);
      if (await b.count()) { await b.first().click({ timeout: 3000, force: true }).catch(() => {}); await page.waitForTimeout(900); }
      const t = await birdsTicks(page, '[data-bw="world"]');
      namedSeen += t.named;
      if (lv === "Weeks") await page.screenshot({ path: `${DIR}/shots/${tag()}-phone-world-${f}-weeks.png` });
      L.check("CU-3c", `phone ${f} ${lv}`, t.roots > 0 && t.bars > 0 && t.cls === 0 && t.shape === 0, `world ${t.roots}, ${t.bars} bars, ${t.named} named, class ${t.cls}, shape ${t.shape}`);
    }
  }
  L.check("CU-3c", "phone population", namedSeen > 0, `${namedSeen} named rows across the six views`);
  L.write(`${tag()}-birds`);
  const reds = L.reds();
  expect(reds.map((r) => `${r.id} ${r.where}: ${r.note}`), `${reds.length} red`).toEqual([]);
});
