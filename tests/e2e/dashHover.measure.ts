/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard hover v1 — THE LOCKS, measured on the rendered page (design-refs/dashboard-hover-v1.html at its defaults: Lift,
 * Draw the journey, Slide right, Sheen only) at 1280 × 800 and 1728 × 1117, on one seeded account of its own: the With
 * you fixture's "week" (tests/e2e/withYouFixture.mjs — a journey card, rows under it, Expected back rows past and ahead).
 *
 *   H-1  hovering each card lifts it 3px (the rendered box) and leave restores it; it comes forward (z-index 4)
 *   H-2  the head's "→" steps 4px right on hover
 *   H-3  no layout shift: every other card's box is unchanged while each card and row is hovered
 *   H-4  the journey plays once per arrival: nothing at rest (no animation on the fill); on enter `data-play` and one
 *        nu-draw; pointer moves inside do not re-fire it; after leave + enter it plays again
 *   H-5  a With you row's text slides 4px right on hover
 *   H-6  Expected back: a sheen only on rows with a date ahead, from the today line to the bar's end; it runs on hover
 *   H-7  prefers-reduced-motion: no transform or animation on the cards, the track, the rows or the sheen; the tint stays
 *   H-8  nothing clipped in either card while hovered
 *   H-9  (recorded) the hawk's shadow on the page, and the hovered card's z-index
 *
 * RED FIRST: run against the build before the change (the line dev served, b214a24d7): H-1, H-2, H-4, H-5 and H-6 must
 * fail there. ⚠️ IT WRITES TO THE EMULATOR: one account (Auth emulator, a password made for this run), its user document
 * copied from the harness's, one manuscript, its agents and queries; afterAll deletes every one.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/dashHover.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { KILL_MOTION_ID, openRoute } from "./measure";
import { isoAt, wy1Fixture, wy1Ms } from "./withYouFixture.mjs";

const DIR = "reports/dashboard-hover-v1";
const SIZES = [{ width: 1280, height: 800 }, { width: 1728, height: 1117 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HARNESS_USER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
const TAG = process.env.DH_BASELINE === "1" ? "baseline" : "green";
const STATE = "week";

/* ── the account ── */
const PW = randomBytes(18).toString("base64url");
const EMAIL = `dh1-${process.pid}@scriptally.test`;
let user: { uid: string; idToken: string } | null = null;
async function authCall(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const j = (await r.json()) as { localId?: string; idToken?: string; error?: { message: string } };
  if (!r.ok) throw new Error(`auth ${path}: ${j.error?.message ?? r.status}`);
  return j;
}
type V = { stringValue: string } | { integerValue: string } | { doubleValue: number } | { booleanValue: boolean } | { nullValue: null } | { mapValue: { fields: Record<string, V> } } | { arrayValue: { values: V[] } };
const val = (v: unknown): V => v === null || v === undefined ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } }
  : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  for (let i = 0; ; i++) {
    const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined, signal: AbortSignal.timeout(60_000) });
    if (r.ok || (method === "DELETE" && r.status === 404)) return;
    if (i >= 2) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    await new Promise((res) => setTimeout(res, 1500));
  }
}
type Doc = [string, Record<string, unknown>];
const fx = (uid: string) => wy1Fixture(STATE, uid, Date.now()) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
async function seed() {
  const a = await authCall("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
  user = { uid: a.localId!, idToken: a.idToken! };
  await emu("PATCH", `users/${user.uid}`, { ...HARNESS_USER, id: user.uid, email: EMAIL, name: "Wren Ashdown", trialStartDate: isoAt(Date.now(), -30) });
  const f = fx(user.uid);
  for (const [id, d] of f.manuscripts) await emu("PATCH", `users/${user.uid}/manuscripts/${id}`, d);
  for (const [id, d] of f.agents) await emu("PATCH", `users/${user.uid}/agents/${id}`, d);
  for (const [id, d] of f.queries) await emu("PATCH", `users/${user.uid}/queries/${id}`, d);
}
async function unseed() {
  if (!user) return;
  const f = fx(user.uid);
  for (const [id] of f.queries) await emu("DELETE", `users/${user.uid}/queries/${id}`);
  for (const [id] of f.agents) await emu("DELETE", `users/${user.uid}/agents/${id}`);
  for (const [id] of f.manuscripts) await emu("DELETE", `users/${user.uid}/manuscripts/${id}`);
  await emu("DELETE", `users/${user.uid}`);
  await authCall("accounts:delete", { idToken: user.idToken }).catch(() => {});
  user = null;
}

class Ledger {
  rows: { id: string; where: string; ok: boolean; note: string }[] = [];
  check(id: string, where: string, ok: boolean, note: string) { this.rows.push({ id, where, ok: !!ok, note }); console.log(`${ok ? "  ✓" : "  ✗"} ${id} · ${where} · ${note}`); }
  write(name: string) { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/${name}.json`, JSON.stringify(this.rows, null, 1)); }
  reds() { return this.rows.filter((r) => !r.ok); }
}

async function openDash(page: Page, vp: { width: number; height: number }) {
  process.env.SA_E2E_EMAIL = EMAIL;
  process.env.SA_E2E_PASSWORD = PW;
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } }, wy1Ms(STATE));
  await openRoute(page, "/dashboard", vp);
  await page.waitForFunction(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0);
    return !!root && root.querySelector('[data-d58="page"]')?.getAttribute("data-loading") === "0";
  }, undefined, { timeout: 45_000 });
  /* the page's own arrival (Expected back's bars, the first paint) is over before anything is measured */
  await page.waitForTimeout(2500);
  /* ⚠️ the harness kills motion on every page (openRoute's KILL_MOTION style): it is removed here, because the motion
     IS what is measured. Every other style tag stays. */
  const killed = await page.evaluate((id) => { let n = 0; for (const s of document.querySelectorAll("style")) if ((s.textContent ?? "").includes(id)) { s.remove(); n++; } return n; }, KILL_MOTION_ID);
  if (killed === 0) throw new Error("the harness's motion kill was not found: the motion could not be measured");
  await page.mouse.move(2, vp.height - 2);
  await page.waitForTimeout(400);
}

/** the boxes that must not move, and the two cards */
const boxes = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0)!;
  /* relative to the page's own box, so scrolling a target into view is not read as movement */
  const o = root.getBoundingClientRect();
  const R = (sel: string) => { const e = root.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { top: +(b.top - o.top).toFixed(2), left: +(b.left - o.left).toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) }; };
  return {
    next: R('[data-d2-card="next"]'), back: R('[data-d2-card="coming-up"]'),
    founding: R('[data-d2-card="founding"]'), chart: R('[data-d2-card="active"]'), feed: R('[data-d2="feed"]'), agents: R('[data-d60="agents-hoop"]'),
    nextAr: R('[data-d2-card="next"] .d2-meta button'), backAr: R('[data-d2-card="coming-up"] .d2-meta button'),
    nextArrow: R('[data-d2-card="next"] .d2-ar'), backArrow: R('[data-d2-card="coming-up"] .d2-ar'),
  };
});
type Boxes = Awaited<ReturnType<typeof boxes>>;
/** layout boxes ignoring transforms (offset geometry), for "no layout shift" */
const layout = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0)!;
  const out: Record<string, string> = {};
  for (const [k, sel] of [["next", '[data-d2-card="next"]'], ["back", '[data-d2-card="coming-up"]'], ["founding", '[data-d2-card="founding"]'], ["chart", '[data-d2-card="active"]'], ["feed", '[data-d2="feed"]'], ["agents", '[data-d60="agents-hoop"]']] as const) {
    const e = root.querySelector<HTMLElement>(sel);
    out[k] = e ? `${e.offsetLeft},${e.offsetTop},${e.offsetWidth},${e.offsetHeight}` : "absent";
  }
  return out;
});
const others = (b: Boxes, skip: "next" | "back" | "") => (["next", "back", "founding", "chart", "feed", "agents"] as const).filter((k) => k !== skip).map((k) => [k, b[k]] as const);
const sameBox = (a: Boxes[keyof Boxes], c: Boxes[keyof Boxes]) => (!a || !c ? a === c : Math.abs(a.top - c.top) < 0.5 && Math.abs(a.left - c.left) < 0.5 && Math.abs(a.w - c.w) < 0.5 && Math.abs(a.h - c.h) < 0.5);

/** the journey: data-play, plays, and the animations on the fill, stops and button */
const journey = (page: Page) => page.evaluate(() => {
  const card = [...document.querySelectorAll<HTMLElement>('[data-d2-card="next"]')].find((e) => e.getBoundingClientRect().width > 0);
  const names = (e: Element | null | undefined) => (e ? (e.getAnimations() as CSSAnimation[]).map((a) => a.animationName ?? "").filter(Boolean) : []);
  const fill = card?.querySelector(".nu-fill");
  return {
    play: card?.hasAttribute("data-play") ?? false, plays: Number(card?.dataset.plays ?? 0),
    fill: names(fill), fillStart: fill ? (fill.getAnimations() as CSSAnimation[]).map((a) => a.startTime) : [],
    stops: [...(card?.querySelectorAll<HTMLElement>('[data-nu="stop"]') ?? [])].map((s) => ({ reached: s.dataset.reached, cur: s.classList.contains("is-cur"), anim: names(s) })),
    button: names(card?.querySelector(".nu-lead .d2-open")),
  };
});
/** what moves or animates anywhere in the two cards (for reduced motion) */
const motion = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  for (const sel of ['[data-d2-card="next"]', '[data-d2-card="coming-up"]']) {
    const card = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0);
    if (!card) continue;
    if (getComputedStyle(card).transform !== "none") out.push(`${sel} transform ${getComputedStyle(card).transform}`);
    for (const e of card.querySelectorAll<HTMLElement>("*")) {
      const a = (e.getAnimations() as CSSAnimation[]).filter((x) => x.playState === "running" || x.pending);
      if (a.length) out.push(`${e.className} ${a.map((x) => x.animationName ?? "transition").join(",")}`);
      const t = getComputedStyle(e).transform;
      if (t !== "none" && e.matches(".nu-two, .nu-fill, .nu-stp, .cu-sheen, .d2-ar, .d2-open")) out.push(`${e.className} transform ${t}`);
    }
  }
  return out;
});

/** the clip check (from dashWithYou): text cut without an ellipsis, or outside its card */
const clipped = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  for (const sel of ['[data-d2-card="next"]', '[data-d2-card="coming-up"]']) {
    const card = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0);
    if (!card) continue;
    const frame = card.querySelector(".os-frame")!.getBoundingClientRect();
    for (const e of card.querySelectorAll<HTMLElement>("*")) {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim())) continue;
      const cs = getComputedStyle(e), b = e.getBoundingClientRect();
      if (b.width === 0 || cs.visibility === "hidden") continue;
      if (cs.overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis") out.push(`${(e.textContent ?? "").trim().slice(0, 30)}: cut`);
      if (b.right > frame.right + 0.5 || b.left < frame.left - 0.5) out.push(`${(e.textContent ?? "").trim().slice(0, 30)}: outside`);
    }
  }
  return out;
});

/** a target's centre, scrolled into view first (Expected back's rows sit below the fold at 1280 × 800) */
const centre = async (page: Page, sel: string) => {
  const l = page.locator(sel).first();
  if (!(await l.count())) return null;
  await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(150);
  const b = await l.boundingBox(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null;
};

test.beforeAll(async () => { await unseed(); await seed(); });
/* ⚠️ the sign-in this spec points the harness at is put back when it is done: its account is deleted, and a later spec in
   the same worker would otherwise sign in as it ("No account found with that email", dashV2 A, Expected back v2.1) */
const ENV0 = { email: process.env.SA_E2E_EMAIL, password: process.env.SA_E2E_PASSWORD };
test.afterAll(async () => {
  await unseed();
  for (const [k, v] of [["SA_E2E_EMAIL", ENV0.email], ["SA_E2E_PASSWORD", ENV0.password]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

for (const vp of SIZES) {
  const where = `${vp.width}x${vp.height}`;
  test(`DH · hover · ${where}${TAG === "baseline" ? " · baseline" : ""}`, async ({ page }) => {
    test.setTimeout(300_000);
    const L = new Ledger(), errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await openDash(page, vp);
    mkdirSync(`${DIR}/shots`, { recursive: true });
    const rest = await boxes(page), restLayout = await layout(page);
    const j0 = await journey(page);
    L.check("H-4", `${where} at rest`, !j0.play && j0.fill.length === 0 && j0.stops.every((s) => s.anim.length === 0), `nothing plays on load: ${JSON.stringify({ play: j0.play, fill: j0.fill, stops: j0.stops.map((s) => s.anim) })}`);

    /* H-1 / H-2 / H-3 · each card: lift, arrow, nothing else moves */
    for (const [k, sel] of [["next", '[data-d2-card="next"] .os-band'], ["back", '[data-d2-card="coming-up"] .os-band']] as const) {
      const c = await centre(page, `${sel}:visible`);
      if (!c) { L.check("H-1", `${where} ${k}`, false, "no card"); continue; }
      await page.mouse.move(c.x, c.y); await page.waitForTimeout(500);
      const on = await boxes(page), onLayout = await layout(page);
      const z = await page.evaluate((s) => getComputedStyle([...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0)!).zIndex, k === "next" ? '[data-d2-card="next"]' : '[data-d2-card="coming-up"]');
      const dy = (on[k]!.top - rest[k]!.top);
      L.check("H-1", `${where} ${k} lift`, Math.abs(dy + 3) < 0.5 && Math.abs(on[k]!.left - rest[k]!.left) < 0.5 && z === "4", `top ${rest[k]!.top} → ${on[k]!.top} (Δ${dy.toFixed(2)}) · z-index ${z}`);
      const ar = k === "next" ? [rest.nextArrow, on.nextArrow] : [rest.backArrow, on.backArrow];
      const card = k === "next" ? [rest.next, on.next] : [rest.back, on.back];
      const adx = ar[0] && ar[1] && card[0] && card[1] ? (ar[1].left - card[1].left) - (ar[0].left - card[0].left) : null;
      L.check("H-2", `${where} ${k} arrow`, adx != null && Math.abs(adx - 4) < 0.5, `"→" moved ${adx?.toFixed(2)}px right within its card (arrow span ${ar[0] ? "present" : "absent"})`);
      const moved = others(on, k).filter(([n, b]) => !sameBox(b, rest[n as keyof Boxes]));
      L.check("H-3", `${where} ${k} hovered`, moved.length === 0 && JSON.stringify(onLayout) === JSON.stringify(restLayout), `other boxes moved [${moved.map(([n]) => n).join(", ")}] · layout ${JSON.stringify(onLayout) === JSON.stringify(restLayout) ? "unchanged" : JSON.stringify(onLayout)}`);
      const cut = await clipped(page);
      L.check("H-8", `${where} ${k} hovered`, cut.length === 0, cut.join(" | ") || "nothing cut");
      await page.screenshot({ path: `${DIR}/shots/${TAG}-hover-${k}-${where}.png` });
      await page.mouse.move(2, vp.height - 2); await page.waitForTimeout(500);
      const off = await boxes(page);
      L.check("H-1", `${where} ${k} restored`, sameBox(off[k], rest[k]), `top ${off[k]?.top} (rest ${rest[k]?.top})`);
    }

    /* H-9 · recorded: the hawk's shadow */
    const hawk = await page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>("img")].filter((i) => /hawk-shadow/.test(i.src) && i.getBoundingClientRect().width > 0).map((i) => ({ src: i.src.split("/").pop(), z: getComputedStyle(i).zIndex, cls: i.className })));
    L.check("H-9", `${where} (recorded)`, true, `hawk shadow images on the page: ${JSON.stringify(hawk)}`);

    /* H-4 · the journey: once per arrival */
    const band = await centre(page, '[data-d2-card="next"] .os-band:visible');
    const body = await centre(page, '[data-d2-card="next"] [data-d2="next-top"]:visible');
    if (band && body) {
      /* the lift check above already arrived on the card once: count from here */
      const p0 = (await journey(page)).plays;
      await page.mouse.move(band.x, band.y); await page.waitForTimeout(80);
      const j1 = await journey(page);
      for (let i = 0; i < 12; i++) { await page.mouse.move(band.x + (i % 4) * 20 - 30, band.y + (i % 3) * 12 + 20); await page.waitForTimeout(25); }
      await page.mouse.move(body.x, body.y); await page.waitForTimeout(80);
      const j2 = await journey(page);
      const reached = j1.stops.filter((s) => s.reached === "1");
      L.check("H-4", `${where} enter`, j1.play && j1.plays === p0 + 1 && j1.fill.includes("nu-draw") && reached.every((s) => s.anim.includes("nu-pop")) && j1.stops.filter((s) => s.cur).every((s) => s.anim.includes("nu-ring")) && j1.stops.filter((s) => s.reached !== "1").every((s) => s.anim.length === 0) && j1.button.includes("nu-lift"),
        JSON.stringify({ play: j1.play, plays: j1.plays, fill: j1.fill, stops: j1.stops, button: j1.button }));
      L.check("H-4", `${where} moves inside`, j2.plays === p0 + 1 && JSON.stringify(j2.fillStart) === JSON.stringify(j1.fillStart), `plays ${p0} → ${j1.plays} on entry → ${j2.plays} after 12 moves inside · fill start ${JSON.stringify(j1.fillStart)} → ${JSON.stringify(j2.fillStart)}`);
      await page.waitForTimeout(1200);
      const j3 = await journey(page);
      L.check("H-4", `${where} plays once`, j3.fill.length === 0 || (await page.evaluate(() => (([...document.querySelectorAll('[data-d2-card="next"] .nu-fill')].find((e) => e.getBoundingClientRect().width > 0)?.getAnimations() ?? []) as CSSAnimation[]).every((a) => a.playState === "finished"))), `after 1.2s: ${JSON.stringify(j3.fill)} (finished, never looping)`);
      await page.mouse.move(2, vp.height - 2); await page.waitForTimeout(300);
      const j4 = await journey(page);
      await page.mouse.move(band.x, band.y); await page.waitForTimeout(80);
      const j5 = await journey(page);
      L.check("H-4", `${where} leave + enter replays`, !j4.play && j5.play && j5.plays === p0 + 2 && j5.fill.includes("nu-draw"), `after leave play ${j4.play} · after re-entry play ${j5.play}, plays ${j5.plays}, fill ${JSON.stringify(j5.fill)}`);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${DIR}/shots/${TAG}-journey-mid-${where}.png`, clip: await page.locator('[data-d2-card="next"]:visible').first().boundingBox() ?? undefined }).catch(() => {});
      await page.mouse.move(2, vp.height - 2); await page.waitForTimeout(500);
    } else L.check("H-4", where, false, "no journey card");

    /* H-5 · a With you row slides 4px */
    const rowSel = '[data-d2-card="next"] [data-d2="next-row"]:visible';
    if (await page.locator(rowSel).count()) {
      const rc = await centre(page, rowSel);
      await page.mouse.move(2, 2); await page.waitForTimeout(400);
      const two0 = await page.locator(`${rowSel} .nu-two`).first().boundingBox();
      await page.mouse.move(rc!.x, rc!.y); await page.waitForTimeout(400);
      const two1 = await page.locator(`${rowSel} .nu-two`).first().boundingBox();
      const before = await boxes(page);
      const moved = others(before, "next").filter(([n, b]) => !sameBox(b, rest[n as keyof Boxes]));
      L.check("H-5", `${where} row`, !!two0 && !!two1 && Math.abs(two1.x - two0.x - 4) < 0.5, `text x ${two0?.x.toFixed(2)} → ${two1?.x.toFixed(2)}`);
      L.check("H-3", `${where} With you row hovered`, moved.length === 0, `other boxes moved [${moved.map(([n]) => n).join(", ")}]`);
      const cut = await clipped(page);
      L.check("H-8", `${where} With you row hovered`, cut.length === 0, cut.join(" | ") || "nothing cut");
      await page.mouse.move(2, 2); await page.waitForTimeout(400);
      const two2 = await page.locator(`${rowSel} .nu-two`).first().boundingBox();
      L.check("H-5", `${where} row leave`, !!two0 && !!two2 && Math.abs(two2.x - two0.x) < 0.5, `back to ${two2?.x.toFixed(2)}`);
    } else L.check("H-5", where, false, "no With you row");

    /* H-6 · the sheen */
    const sheen = await page.evaluate(() => {
      const card = [...document.querySelectorAll<HTMLElement>('[data-d2-card="coming-up"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const tl = card.querySelector('[data-cu="today-line"]')?.getBoundingClientRect();
      return [...card.querySelectorAll<HTMLElement>('[data-cu="row"]')].map((r) => {
        const s = r.querySelector<HTMLElement>('[data-cu="sheen"]'), sb = s?.getBoundingClientRect();
        const bars = [...r.querySelectorAll<HTMLElement>('[data-cu="bar"]')].map((b) => b.getBoundingClientRect());
        const end = bars.length ? Math.max(...bars.map((b) => b.right)) : null;
        const over = s ? [...r.querySelectorAll<HTMLElement>('[data-cu="caption"], [data-cu="due-mark"], [data-cu="evmark"]')].map((m) => Number(getComputedStyle(m).zIndex) > Number(getComputedStyle(s).zIndex)) : [];
        return { id: r.dataset.id, d: Number(r.dataset.d), sheen: !!s, left: sb ? +(sb.left - (tl ? tl.left + tl.width / 2 : 0)).toFixed(2) : null, right: sb && end != null ? +(sb.right - end).toFixed(2) : null, under: over.every(Boolean) };
      });
    });
    L.check("H-6", `${where} where`, sheen.length > 0 && sheen.every((r) => r.sheen === r.d > 0) && sheen.some((r) => r.d < 0) && sheen.some((r) => r.sheen),
      `rows ${JSON.stringify(sheen.map((r) => [r.id, r.d, r.sheen]))}`);
    L.check("H-6", `${where} width`, sheen.filter((r) => r.sheen).every((r) => r.left != null && Math.abs(r.left) < 1.5 && r.right != null && Math.abs(r.right) < 1.5 && r.under),
      `from the today line ${JSON.stringify(sheen.filter((r) => r.sheen).map((r) => [r.id, r.left, r.right, r.under]))} (left Δ from the today line, right Δ from the bar's end, under caption/marks)`);
    const ahead = sheen.find((r) => r.sheen);
    if (ahead) {
      const sel = `[data-d2-card="coming-up"] [data-cu="row"][data-id="${ahead.id}"]`;
      const rc = await centre(page, `${sel}:visible`);
      await page.mouse.move(rc!.x - 60, rc!.y); await page.waitForTimeout(120);
      const run = await page.evaluate((s) => { const e = document.querySelector(`${s} [data-cu="sheen"]`); return e ? (e.getAnimations() as CSSAnimation[]).map((a) => a.animationName) : []; }, sel);
      const tint = await page.evaluate((s) => getComputedStyle(document.querySelector(s)!).backgroundColor, sel);
      L.check("H-6", `${where} hover`, run.includes("cu-sheen") && tint === "rgb(250, 248, 245)", `animations ${JSON.stringify(run)} · tint ${tint}`);
      const before = await boxes(page);
      const moved = others(before, "back").filter(([n, b]) => !sameBox(b, rest[n as keyof Boxes]));
      L.check("H-3", `${where} Expected back row hovered`, moved.length === 0, `other boxes moved [${moved.map(([n]) => n).join(", ")}]`);
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${DIR}/shots/${TAG}-sheen-${where}.png`, clip: await page.locator('[data-d2-card="coming-up"]:visible').first().boundingBox() ?? undefined }).catch(() => {});
      await page.mouse.move(2, vp.height - 2); await page.waitForTimeout(400);
    }
    L.check("ERR", where, errs.length === 0, errs.join(" | ") || "no page errors");
    L.write(`${TAG}-hover-${where}`);
    expect(L.reds().map((r) => `${r.id} ${r.where} ${r.note}`)).toEqual([]);
  });

  /* H-7 · reduced motion: nothing moves anywhere; the tint stays */
  test(`DH · reduced motion · ${where}${TAG === "baseline" ? " · baseline" : ""}`, async ({ page }) => {
    test.setTimeout(240_000);
    const L = new Ledger();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDash(page, vp);
    const rest = await boxes(page);
    const seen: string[] = [];
    for (const sel of ['[data-d2-card="next"] .os-band', '[data-d2-card="coming-up"] .os-band', '[data-d2-card="next"] [data-d2="next-top"]', '[data-d2-card="next"] [data-d2="next-row"]', '[data-d2-card="coming-up"] [data-cu="row"]']) {
      const c = await centre(page, `${sel}:visible`);
      if (!c) continue;
      await page.mouse.move(c.x, c.y); await page.waitForTimeout(120);
      seen.push(...(await motion(page)).map((m) => `${sel}: ${m}`));
      const on = await boxes(page);
      if (!sameBox(on.next, rest.next) || !sameBox(on.back, rest.back)) seen.push(`${sel}: a card moved`);
    }
    const j = await journey(page);
    const tint = await page.evaluate(() => { const r = [...document.querySelectorAll<HTMLElement>('[data-d2-card="coming-up"] [data-cu="row"]')].find((e) => e.matches(":hover")); return r ? getComputedStyle(r).backgroundColor : null; });
    const sheenShown = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-cu="sheen"]')].some((s) => getComputedStyle(s).display !== "none"));
    L.check("H-7", `${where}`, seen.length === 0 && !j.play && !sheenShown && tint === "rgb(250, 248, 245)", `${seen.length ? seen.join(" | ") : "nothing moved or animated"} · journey play ${j.play} · sheen shown ${sheenShown} · tint ${tint}`);
    L.write(`${TAG}-reduced-${where}`);
    expect(L.reds().map((r) => `${r.id} ${r.where} ${r.note}`)).toEqual([]);
  });
}
