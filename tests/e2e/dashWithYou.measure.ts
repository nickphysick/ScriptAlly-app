/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "With you" + "Expected back" v1 — THE LOCKS, measured on the rendered page
 * (design-refs/dashboard-with-you-expected-back-v4.html) at 1280 × 800 and 1728 × 1117, over four seeded accounts
 * (tests/e2e/withYouFixture.mjs, dry-run in src/lib/withYouFixture.test.ts): a normal week, nothing with you, nothing
 * expected, nothing in either.
 *
 *   WY-1  no query id in both cards
 *   WY-2  Expected back has no past-date or send-by row (every row today or ahead; none of the fixture's past/send-by ids)
 *   WY-3  the header counts: With you's is every task it holds (the fixture's); Expected back's every match (the fixture's)
 *   WY-4  "N more, from Ddd d Mon →": N and the sixth query's reply date
 *   WY-5  every row in both cards is 52px: one rhythm
 *   WY-6  the popover opens on hover, focus and click; a click pins it; Escape and a click away close it; open, it is
 *         wholly inside the window and nothing covers it
 *   WY-7  the footnote: the "i", then "Past its reply date? It moves to With you."
 *   WY-8  no text clipped in either card except where it ends in "…"
 *   WY-9  the Dashboard's other cards are where the baseline build put them: the founding band, the chart, the feed, and
 *         Agents on file at the same distance under the left column's first card
 *   WY-10 the empty states: With you's panel (with and without the next reply), Expected back's words, link and ruler
 *
 * RED FIRST: `WY_BASELINE=1` on the pre-change build (the line dev served, 317af9fe2) writes the other cards' places to
 * reports/dashboard-with-you-v1/baseline-<w>x<h>.json, which WY-9 then compares against, and runs every lock (all but
 * WY-8 and WY-9 must go red there). `WY_MUTATE=<name>|all` injects one CSS fault after load (see MUT), for the two locks
 * the baseline cannot redden; each must turn its own lock red.
 * ⚠️ IT WRITES TO THE EMULATOR: four accounts of its own (Auth emulator, a password made for this run and never written
 *    anywhere), each with a user document copied from the harness's, one manuscript, its agents and queries; afterAll
 *    deletes every one. Every e2e:emu run imports a fresh snapshot and exports nothing anyway.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/dashWithYou.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { WY1_EXPECT, WY1_NEVER_BACK, WY1_STATES, isoAt, wy1Fixture, wy1Ms } from "./withYouFixture.mjs";

const DIR = "reports/dashboard-with-you-v1";
const SIZES = [{ width: 1280, height: 800 }, { width: 1728, height: 1117 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HARNESS_USER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
const BASELINE = process.env.WY_BASELINE === "1";
const MUT_NAME = process.env.WY_MUTATE ?? "";
const MUT: Record<string, { lock: string; css: string }> = {
  clip: { lock: "WY-8", css: '.d58.d2 [data-nu="row-task"] { max-width: 30px !important; text-overflow: clip !important; }' },
  /* the chart card shifted (With you's own height may change: Agents on file is held at its distance under it) */
  moved: { lock: "WY-9", css: '.d58.d2 [data-d2-card="active"] { margin-top: 20px !important; }' },
};
if (MUT_NAME && MUT_NAME !== "all" && !MUT[MUT_NAME]) throw new Error(`WY_MUTATE=${MUT_NAME}: no such mutation (${Object.keys(MUT).join(", ")})`);
const MUTS: string[] = MUT_NAME === "all" ? Object.keys(MUT) : MUT_NAME ? [MUT_NAME] : [];
type State = "week" | "you0" | "back0" | "both0";
type Want = { you: string[]; back: [string, number][]; total: number; more: [number, number] | null; neither: string[]; next?: [string, string] | null };
const WANT = WY1_EXPECT as Record<State, Want>;

/* ── the accounts: one per state, per worker process (a restarted worker re-runs beforeAll) ── */
const PW = randomBytes(18).toString("base64url");
const email = (s: State) => `wy1-${s}-${process.pid}@scriptally.test`;
const users: Partial<Record<State, { uid: string; idToken: string }>> = {};
async function authCall(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const j = (await r.json()) as { localId?: string; idToken?: string; error?: { message: string } };
  if (!r.ok) throw new Error(`auth ${path}: ${j.error?.message ?? r.status}`);
  return j;
}

/* ── the emulator ── */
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
const fx = (s: State, uid: string) => wy1Fixture(s, uid, Date.now()) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
async function seed() {
  for (const s of WY1_STATES as State[]) {
    const a = await authCall("accounts:signUp", { email: email(s), password: PW, returnSecureToken: true });
    const uid = a.localId!;
    users[s] = { uid, idToken: a.idToken! };
    await emu("PATCH", `users/${uid}`, { ...HARNESS_USER, id: uid, email: email(s), name: "Wren Ashdown", trialStartDate: isoAt(Date.now(), -30) });
    const f = fx(s, uid);
    for (const [id, d] of f.manuscripts) await emu("PATCH", `users/${uid}/manuscripts/${id}`, d);
    for (const [id, d] of f.agents) await emu("PATCH", `users/${uid}/agents/${id}`, d);
    for (const [id, d] of f.queries) await emu("PATCH", `users/${uid}/queries/${id}`, d);
  }
}
async function unseed() {
  for (const s of WY1_STATES as State[]) {
    const u = users[s];
    if (!u) continue;
    const f = fx(s, u.uid);
    for (const [id] of f.queries) await emu("DELETE", `users/${u.uid}/queries/${id}`);
    for (const [id] of f.agents) await emu("DELETE", `users/${u.uid}/agents/${id}`);
    for (const [id] of f.manuscripts) await emu("DELETE", `users/${u.uid}/manuscripts/${id}`);
    await emu("DELETE", `users/${u.uid}`);
    await authCall("accounts:delete", { idToken: u.idToken }).catch(() => {});
    delete users[s];
  }
}

/* ── the ledger ── */
class Ledger {
  rows: { id: string; where: string; ok: boolean; note: string }[] = [];
  check(id: string, where: string, ok: boolean, note: string) { this.rows.push({ id, where, ok: !!ok, note }); console.log(`${ok ? "  ✓" : "  ✗"} ${id} · ${where} · ${note}`); }
  write(name: string) { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/${name}.json`, JSON.stringify(this.rows, null, 1)); }
  reds() { return this.rows.filter((r) => !r.ok); }
}
const tag = (mut = "") => (BASELINE ? "baseline" : mut ? `mut-${mut}` : "green");

/** the "more" line's date, as the app says it (lib/deskBirds `weekdayDay`) */
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekdayDay = (d: number) => { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + d); return `${WD[t.getDay()]} ${t.getDate()} ${MON[t.getMonth()]}${t.getFullYear() !== n.getFullYear() ? ` ${t.getFullYear()}` : ""}`; };

async function openDash(page: Page, s: State, vp: { width: number; height: number }, mut = "") {
  process.env.SA_E2E_EMAIL = email(s);
  process.env.SA_E2E_PASSWORD = PW;
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } }, wy1Ms(s));
  await openRoute(page, "/dashboard", vp);
  await page.waitForFunction(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0);
    return !!root && root.querySelector('[data-d58="page"]')?.getAttribute("data-loading") === "0";
  }, undefined, { timeout: 45_000 });
  await page.waitForTimeout(2000);
  if (mut) { await page.addStyleTag({ content: MUT[mut].css }); await page.waitForTimeout(300); }
}

/** the visible Dashboard, read in the page (no regexes in here: page.evaluate eats their escapes) */
const readDash = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0)!;
  const R = (e: Element | null) => { if (!e) return null; const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, w: b.width, h: b.height }; };
  const you = root.querySelector('[data-d2-card="next"]'), back = root.querySelector('[data-d2-card="coming-up"]');
  const txt = (e: Element | null | undefined) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();
  /* every element that holds text of its own, and whether it is cut without an ellipsis */
  const clipped = (card: Element | null) => {
    if (!card) return [] as { t: string; why: string }[];
    const frame = card.querySelector(".os-frame")!.getBoundingClientRect(), out: { t: string; why: string }[] = [];
    for (const e of card.querySelectorAll<HTMLElement>("*")) {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim())) continue;
      const cs = getComputedStyle(e), b = e.getBoundingClientRect();
      if (b.width === 0 || cs.visibility === "hidden") continue;
      const hides = cs.overflowX !== "visible";
      if (hides && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis") out.push({ t: txt(e).slice(0, 40), why: `cut ${e.scrollWidth}>${e.clientWidth}` });
      if (b.right > frame.right + 0.5 || b.left < frame.left - 0.5) out.push({ t: txt(e).slice(0, 40), why: "outside the card" });
    }
    return out;
  };
  const youBody = you?.querySelector<HTMLElement>('[data-d2="next"]');
  const keys = [...(you?.querySelectorAll<HTMLElement>('[data-d2="next-top"], [data-d2="next-row"]') ?? [])].map((e) => e.dataset.key ?? "");
  const place = (sel: string) => R(root.querySelector(sel));
  return {
    you: {
      present: !!you, cntGap: (() => { const t = you?.querySelector(".os-cardttl"), c = you?.querySelector('[data-d2="count"]'); return t && c ? c.getBoundingClientRect().left - t.getBoundingClientRect().right : null; })(),
      title: txt(you?.querySelector(".os-cardttl")), count: you?.querySelector('[data-d2="count"]') ? txt(you.querySelector('[data-d2="count"]')) : null,
      meta: txt(you?.querySelector(".d2-meta")), qids: youBody?.dataset.qids ?? null, keys,
      rows: [...(you?.querySelectorAll<HTMLElement>('[data-d2="next-row"]') ?? [])].map((r) => ({ key: r.dataset.key ?? "", h: r.getBoundingClientRect().height, text: txt(r) })),
      nothing: txt(you?.querySelector('[data-nu="nothing"]')), nextBack: you?.querySelector('[data-nu="next-back"]') ? txt(you.querySelector('[data-nu="next-back"]')) : null,
      panelBg: you?.querySelector(".nu-nothing") ? getComputedStyle(you.querySelector(".nu-nothing")!).backgroundColor : null,
      lead: !!you?.querySelector('[data-d2="next-top"]'), clipped: clipped(you),
    },
    back: {
      present: !!back, cntGap: (() => { const t = back?.querySelector(".os-cardttl"), c = back?.querySelector('[data-d2="count"]'); return t && c ? c.getBoundingClientRect().left - t.getBoundingClientRect().right : null; })(),
      title: txt(back?.querySelector(".os-cardttl")), count: back?.querySelector('[data-d2="count"]') ? txt(back.querySelector('[data-d2="count"]')) : null,
      rows: [...(back?.querySelectorAll<HTMLElement>('[data-cu="row"]') ?? [])].map((r) => ({ id: r.dataset.id ?? "", d: Number(r.dataset.d), h: r.getBoundingClientRect().height })),
      foot: back?.querySelector('[data-cu="foot"]') ? { text: txt(back.querySelector('[data-cu="foot-text"]')), iFirst: !!back.querySelector('[data-cu="foot"] > [data-eb="info"]:first-child'), i: R(back.querySelector('[data-eb="info"]')) } : null,
      more: back?.querySelector('[data-cu="more"]') ? txt(back.querySelector('[data-cu="more"]')) : null,
      empty: [txt(back?.querySelector('[data-cu="empty-head"]')), txt(back?.querySelector('[data-cu="empty-line"]')), txt(back?.querySelector('[data-cu="log"]'))],
      emptyPill: txt(back?.querySelector('[data-cu="empty-ruler"] [data-cu="today-pill"]')),
      clipped: clipped(back),
    },
    others: { founding: place('[data-d2-card="founding"]'), chart: place('[data-d2-card="active"]'), feed: place('[data-d2="feed"]'), right: place('[data-d2="right"]'), agents: place('[data-d60="agents-hoop"]'), first: R(root.querySelector('[data-d2="left"]')?.firstElementChild ?? null) },
  };
});
type Dash = Awaited<ReturnType<typeof readDash>>;

/** the popover, as the page draws it */
const readPop = (page: Page) => page.evaluate(() => {
  const btn = [...document.querySelectorAll<HTMLElement>('[data-eb="info"]')].find((e) => e.getBoundingClientRect().width > 0);
  const id = btn?.getAttribute("aria-describedby"), p = id ? document.getElementById(id) : null;
  if (!btn || !p) return null;
  const b = p.getBoundingClientRect(), cs = getComputedStyle(p);
  const shown = cs.visibility === "visible" && Number(cs.opacity) > 0.9;
  /* nothing over it: the topmost element at its centre and four inset corners is the popover or inside it */
  const pts = [[b.left + b.width / 2, b.top + b.height / 2], [b.left + 6, b.top + 6], [b.right - 6, b.top + 6], [b.left + 6, b.bottom - 6], [b.right - 6, b.bottom - 6]];
  const covered = shown ? pts.filter(([x, y]) => { const e = document.elementFromPoint(x, y); return !e || !p.contains(e); }).length : -1;
  return { open: p.dataset.open === "1", pinned: p.dataset.pinned === "1", shown, expanded: btn.getAttribute("aria-expanded"), text: (p.textContent ?? "").replace(/\s+/g, " ").trim(),
    box: { left: b.left, top: b.top, right: b.right, bottom: b.bottom }, win: { w: window.innerWidth, h: window.innerHeight }, covered, fixed: cs.position === "fixed", parentIsBody: p.parentElement === document.body };
});

test.beforeAll(async () => { await unseed(); await seed(); });
test.afterAll(async () => { await unseed(); });

const STATE_SIZES = (WY1_STATES as State[]).flatMap((s) => SIZES.map((vp) => ({ s, vp })));
for (const run of MUTS.length ? MUTS.map((m) => ({ s: "week" as State, vp: SIZES[0], m })) : STATE_SIZES.map((x) => ({ ...x, m: "" }))) {
  const { s, vp, m: mut } = run;
  const where = `${s} ${vp.width}x${vp.height}`;
  test(`WY · ${where}${mut ? ` · mutation ${mut}` : ""}${BASELINE ? " · baseline" : ""}`, async ({ page }) => {
    test.setTimeout(240_000);
    const L = new Ledger(), want = WANT[s], errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await openDash(page, s, vp, mut);
    const d: Dash = await readDash(page);
    mkdirSync(`${DIR}/shots`, { recursive: true });
    writeFileSync(`${DIR}/read-${tag(mut)}-${s}-${vp.width}x${vp.height}.json`, JSON.stringify(d, null, 1));
    for (const [k, sel] of [["you", '[data-d2-card="next"]:visible'], ["back", '[data-d2-card="coming-up"]:visible']] as const) {
      const c = page.locator(sel).first();
      if (await c.count()) await c.screenshot({ path: `${DIR}/shots/${tag(mut)}-${s}-${k}-${vp.width}x${vp.height}.png` });
    }
    if (s === "week") await page.locator('[data-d2="grid"]:visible').first().screenshot({ path: `${DIR}/shots/${tag(mut)}-week-grid-${vp.width}x${vp.height}.png` }).catch(() => {});

    /* which query ids With you holds: the probe, or (the baseline has none) the fixture ids its drawn tasks name */
    const allIds = [...want.you, ...want.back.map(([id]) => id), ...want.neither, ...WY1_NEVER_BACK];
    const youIds = d.you.qids != null ? d.you.qids.split(" ").filter(Boolean) : [...new Set(allIds.filter((id) => d.you.keys.some((k) => k.endsWith(id))))];
    const backIds = d.back.rows.map((r) => r.id);

    L.check("WY-1", where, d.you.present && d.back.present && backIds.every((id) => !youIds.includes(id)), `both: [${backIds.filter((id) => youIds.includes(id)).join(", ")}] · with you [${youIds.join(" ")}] · expected back [${backIds.join(" ")}]`);
    L.check("WY-2", where, d.back.present && d.back.rows.every((r) => r.d >= 0 && !WY1_NEVER_BACK.includes(r.id)) && JSON.stringify(d.back.rows.map((r) => [r.id, r.d])) === JSON.stringify(want.back),
      `rows ${JSON.stringify(d.back.rows.map((r) => [r.id, r.d]))} · want ${JSON.stringify(want.back)}`);
    L.check("WY-3", where, d.you.title === "With you" && d.back.title === "Expected back" && d.you.count === String(want.you.length) && d.back.count === String(want.total)
      && JSON.stringify([...youIds].sort()) === JSON.stringify(want.you) && (d.you.meta === "See all →" || want.you.length === 0)
      /* the count sits right after its title (the band row's 10px gap), with or without a link to its right */
      && [d.you.cntGap, d.back.cntGap].every((g) => g != null && Math.abs(g - 10) < 0.5),
      `"${d.you.title}" ${d.you.count} (want ${want.you.length}) +${d.you.cntGap?.toFixed(1)}px meta "${d.you.meta}" · "${d.back.title}" ${d.back.count} (want ${want.total}) +${d.back.cntGap?.toFixed(1)}px`);
    const moreWant = want.more ? `${want.more[0]} more, from ${weekdayDay(want.more[1])} →` : null;
    L.check("WY-4", where, d.back.more === moreWant, `"${d.back.more}" · want "${moreWant}"`);
    const hs = [...d.you.rows.map((r) => r.h), ...d.back.rows.map((r) => r.h)];
    L.check("WY-5", where, hs.length > 0 ? hs.every((h) => Math.abs(h - 52) < 0.5) : (want.you.length < 2 && want.back.length === 0), `heights ${hs.map((h) => h.toFixed(1)).join(" ")}`);
    if (want.back.length) L.check("WY-7", where, !!d.back.foot && d.back.foot.iFirst && d.back.foot.text === "Past its reply date? It moves to With you." && Math.round(d.back.foot.i?.w ?? 0) === 15,
      JSON.stringify(d.back.foot));
    const cut = [...d.you.clipped, ...d.back.clipped];
    L.check("WY-8", where, cut.length === 0, cut.length ? JSON.stringify(cut) : "nothing cut without an ellipsis");
    /* WY-9 · the other cards, against the baseline build's places */
    const bpath = `${DIR}/baseline-${vp.width}x${vp.height}-${s}.json`;
    const gap = (o: Dash["others"]) => (o.agents && o.first ? o.agents.top - o.first.bottom : null);
    if (BASELINE) writeFileSync(bpath, JSON.stringify({ others: d.others, gap: gap(d.others) }, null, 1));
    else if (existsSync(bpath)) {
      const b = JSON.parse(readFileSync(bpath, "utf8")) as { others: Dash["others"]; gap: number | null };
      const same = (k: "founding" | "chart" | "feed" | "right") => { const x = d.others[k], y = b.others[k]; return !x || !y ? x === y : Math.abs(x.top - y.top) < 0.5 && Math.abs(x.left - y.left) < 0.5 && Math.abs(x.w - y.w) < 0.5; };
      const moved = (["founding", "chart", "feed", "right"] as const).filter((k) => !same(k));
      const g = gap(d.others), gOk = g == null ? b.gap == null : b.gap != null && Math.abs(g - b.gap) < 0.5 && Math.abs((d.others.agents?.h ?? 0) - (b.others.agents?.h ?? 0)) < 0.5;
      L.check("WY-9", where, moved.length === 0 && gOk, `moved [${moved.join(", ")}] · agents gap ${g?.toFixed(1)} (baseline ${b.gap?.toFixed(1)}) · agents h ${d.others.agents?.h.toFixed(1)} (baseline ${b.others.agents?.h.toFixed(1)}) · left first card h ${d.others.first?.h.toFixed(1)} (baseline ${b.others.first?.h.toFixed(1)})`);
    } else L.check("WY-9", where, false, `no baseline reading at ${bpath}`);
    /* WY-10 · the empty states */
    if (s === "you0" || s === "both0") {
      const nb = want.next ? `Next reply expected: ${want.next[0]}, ${want.next[1]}.` : null;
      L.check("WY-10", where, !d.you.lead && d.you.nothing === "Nothing for you to do." && d.you.nextBack === nb && d.you.panelBg === "rgb(238, 241, 245)", `"${d.you.nothing}" · "${d.you.nextBack}" (want "${nb}") · ${d.you.panelBg}`);
    }
    if (s === "back0" || s === "both0") {
      const w = ["No replies expected in the next six weeks.", "Reply dates show here once a query has one. Anything past its date is in With you.", "Log a query"];
      L.check("WY-10", where, JSON.stringify(d.back.empty) === JSON.stringify(w) && d.back.emptyPill === "Today" && !d.back.foot, `${JSON.stringify(d.back.empty)} · pill "${d.back.emptyPill}" · foot ${!!d.back.foot}`);
    }
    if (s === "week") L.check("WY-x", where, want.neither.every((id) => !youIds.includes(id) && !backIds.includes(id)), `in neither card: ${want.neither.join(", ")} (past its reply date, no task yet)`);
    L.check("ERR", where, errs.length === 0, errs.join(" | ") || "no page errors");
    L.write(`${tag(mut)}-${s}-${vp.width}x${vp.height}`);
    if (mut) {
      const lock = MUT[mut].lock, own = L.rows.filter((r) => r.id === lock);
      expect(own.length > 0 && own.every((r) => !r.ok), `mutation ${mut} must turn ${lock} red`).toBe(true);
    } else expect(L.reds().map((r) => `${r.id} ${r.note}`)).toEqual([]);
  });
}

/* WY-6 · the popover, on the normal week */
if (!MUTS.length) for (const vp of SIZES) {
  const where = `week ${vp.width}x${vp.height}`;
  test(`WY-6 · the popover · ${where}${BASELINE ? " · baseline" : ""}`, async ({ page }) => {
    test.setTimeout(240_000);
    const L = new Ledger();
    await openDash(page, "week", vp);
    const btn = page.locator('[data-eb="info"]:visible').first();
    const has = (await btn.count()) > 0;
    L.check("WY-6", where, has, has ? "the i is on the page" : "no info button");
    if (has) {
      const inside = (p: NonNullable<Awaited<ReturnType<typeof readPop>>>) => p.box.left >= 0 && p.box.top >= 0 && p.box.right <= p.win.w && p.box.bottom <= p.win.h;
      await btn.scrollIntoViewIfNeeded();
      await btn.hover(); await page.waitForTimeout(300);
      const hov = await readPop(page);
      L.check("WY-6", `${where} hover`, !!hov && hov.open && hov.shown && hov.expanded === "true" && inside(hov) && hov.covered === 0 && hov.fixed && hov.parentIsBody, JSON.stringify(hov));
      await page.screenshot({ path: `${DIR}/shots/${tag()}-popover-hover-${vp.width}x${vp.height}.png` });
      await page.mouse.move(4, vp.height - 4); await page.waitForTimeout(300);
      const off = await readPop(page);
      L.check("WY-6", `${where} hover off`, !!off && !off.open && !off.shown, JSON.stringify({ open: off?.open, shown: off?.shown }));
      await btn.focus(); await page.waitForTimeout(300);
      const foc = await readPop(page);
      L.check("WY-6", `${where} focus`, !!foc && foc.open && foc.shown && inside(foc), JSON.stringify({ open: foc?.open, shown: foc?.shown, box: foc?.box }));
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await page.waitForTimeout(300);
      await btn.click(); await page.mouse.move(4, vp.height - 4); await page.waitForTimeout(300);
      const pin = await readPop(page);
      L.check("WY-6", `${where} click pins`, !!pin && pin.open && pin.pinned && pin.shown && inside(pin) && pin.covered === 0, JSON.stringify({ open: pin?.open, pinned: pin?.pinned, box: pin?.box, covered: pin?.covered }));
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      const esc = await readPop(page);
      L.check("WY-6", `${where} Escape`, !!esc && !esc.open && !esc.shown, JSON.stringify({ open: esc?.open, shown: esc?.shown }));
      await btn.click(); await page.waitForTimeout(200);
      await page.mouse.click(Math.round(vp.width / 2), 12); await page.waitForTimeout(300);
      const away = await readPop(page);
      L.check("WY-6", `${where} click away`, !!away && !away.open && !away.shown, JSON.stringify({ open: away?.open, shown: away?.shown }));
      L.check("WY-6", `${where} words`, !!hov && hov.text === "Replies you're waiting on, soonest first. When a reply date passes, the query moves to With you so you can nudge or close it.", hov?.text ?? "");
    }
    L.write(`${tag()}-popover-${vp.width}x${vp.height}`);
    expect(L.reds().map((r) => `${r.id} ${r.where} ${r.note}`)).toEqual([]);
  });
}
