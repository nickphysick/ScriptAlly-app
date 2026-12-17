/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Thread edit v1 — SEEN, NOT ASSUMED. The brief's checks a–j at 1288 and 1680 wide, on the seeded fixtures
 * (seedTe1.mjs, `te1-`; each seed is proved to exist before it is used; every save is read back from the store after a
 * reload):
 *   a  the agent's bubbles share one left edge, and the notes share it                                   (RED-BEFORE)
 *   b  every bubble is one width; the date column's x is one across the agent's settled bubbles
 *   c  the gaps between steps are equal except where a stamp sits; no stamp under 14 days, one at 14 or more
 *   d  hovering any step leaves every bubble's box unchanged
 *   e  pressing a pencil: Tracking still shows the thread, the edited bubble's top stays put, nothing of the old editor
 *      is on the page, and the address (with `?q=`) is unchanged                                         (RED-BEFORE)
 *   f  adding a sample: the picker opens empty; with no amount it cannot be saved; with one the chip reads it
 *   g  an open request's materials changed by the pencil and by the journey store the same shape
 *   h  a date changed by the slider and by typing stays within the neighbours
 *   i  delete asks in place; "Keep it" changes nothing; "Yes, delete it" removes the step and the stage and footer follow
 *   j  a chase's date edited, then the chase deleted: the footer's small line follows each time
 * a–e on the Query Centre's card and the To-do desk's card (its drawer); a–c on the card opened from Responses and on the
 * landing card. f–j save once, at the first size.
 *
 *   npm run e2e:emu -- tests/e2e/threadEdit.measure.ts --project=measure --workers=1
 *   TE1_ONLY=ae  … runs a and e alone (the red-before build)
 * The ledger and shots go to reports/thread-edit-v1/ (seeded fixtures only).
 */
import { expect, test, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { CARD, openCard169, openQc169 } from "./qc169Lib";

test.setTimeout(1_500_000);
const DIR = process.env.TE1_OUT ?? "reports/thread-edit-v1";
const SIZES = [{ width: 1288, height: 900 }, { width: 1680, height: 1000 }];
const ONLY = process.env.TE1_ONLY ?? "abcdefghij";
const on = (k: string) => ONLY.includes(k);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const agoDay = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(12, 0, 0, 0); return d; };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dm = (d: Date) => `${d.getDate()} ${MON[d.getMonth()]}`;
/* the seed's days ago (seedTe1.mjs DAYS — not imported: that module seeds when loaded) */
const DAYS = { hist: { q: 90, preq: 60, freq: 40, chase: 37, pass: 33 }, open: { q: 40, preq: 10, chase: 5 } };

type Row = { where: string; ok: boolean; got: string };
const rows: Row[] = [];
const check = (where: string, ok: unknown, got: unknown) => { const g = typeof got === "string" ? got : JSON.stringify(got); rows.push({ where, ok: !!ok, got: g.slice(0, 900) }); console.log(`  ${ok ? "ok " : "RED"} ${where} — ${g.slice(0, 300)}`); };
const pause = (page: Page, ms = 700) => page.waitForTimeout(ms);
const shot = async (page: Page, name: string) => { await page.screenshot({ path: `${DIR}/shots/${name}.png` }).catch(() => {}); };
const card = (id: string) => `${CARD}[data-id='${id}']`;
const seed = (a = "") => execSync(`node tests/e2e/seedTe1.mjs ${a}`, { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" });
type Stored = { q: { status: string } | null; steps: Record<string, unknown>[] };
const stored = (id: string): Stored => JSON.parse(seed(`--read ${id}`).split("\n").find((l) => l.startsWith("TE1READ "))!.slice(8));
const stepOf = (s: Stored, id: string) => s.steps.find((x) => x.id === id) ?? null;
const dayOf = (v: unknown) => { const d = new Date(String(v)); return iso(d); };

/* ── the geometry: layout offsets inside the thread (the card leans, so never bounding boxes) ── */
type Item = { kind: "msg" | "wait"; side: string; note: boolean; live: boolean; top: number; h: number; left: number; w: number; metaL: number | null; label: string; act: string | null };
const GEO = ([root, landing]: [string, boolean]): Item[] | null => {
  const c = document.querySelector<HTMLElement>(root);
  const th = c?.querySelector<HTMLElement>(landing ? "[data-hc='thread']" : "[data-qc152='thread']");
  if (!th) return null;
  const abs = (e: HTMLElement | null) => { let x = 0, y = 0; for (let n: HTMLElement | null = e; n; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y }; };
  const o = abs(th);
  const out: Item[] = [];
  for (const el of Array.from(th.children) as HTMLElement[]) {
    if (el.offsetParent === null || getComputedStyle(el).display === "none" || el.dataset.leaving !== undefined) continue;
    const isMsg = landing ? el.matches("[data-hc='msg']") : el.matches("[data-qc152='msg']");
    const isWait = landing ? el.matches("[data-hc='later']") : el.matches("[data-qc152='wait']");
    if (!isMsg && !isWait) continue;
    const p = abs(el);
    if (isWait) { out.push({ kind: "wait", side: "", note: false, live: false, top: p.y - o.y, h: el.offsetHeight, left: 0, w: 0, metaL: null, label: (el.textContent ?? "").trim(), act: null }); continue; }
    const bx = el.querySelector<HTMLElement>(landing ? ".mk-qc-bx" : "[data-qc152='bubble']")!;
    const meta = bx.querySelector<HTMLElement>(landing ? "[data-hc='meta']" : ":scope > [data-qc152='msg-date']");
    const b = abs(bx), m = meta ? abs(meta) : null;
    out.push({ kind: "msg", side: landing ? (el.classList.contains("mk-me") ? "me" : "them") : el.dataset.side ?? "", note: el.classList.contains("oc-note"),
      live: landing ? el.classList.contains("mk-now") : el.classList.contains("k169-live"),
      top: p.y - o.y, h: el.offsetHeight, left: b.x - o.x, w: bx.offsetWidth, metaL: m ? m.x - o.x : null, label: (el.querySelector(landing ? "[data-hc='title']" : "[data-qc152='msg-title']")?.textContent ?? "").trim(), act: el.dataset.activity ?? null });
  }
  return out;
};
const geo = (page: Page, root: string, landing = false) => page.evaluate(GEO, [root, landing] as [string, boolean]);
const same = (xs: number[], tol = 0.6) => xs.length > 0 && xs.every((x) => Math.abs(x - xs[0]) <= tol);

function checkA(name: string, g: Item[] | null) {
  const them = (g ?? []).filter((i) => i.kind === "msg" && i.side === "them" && !i.note), notes = (g ?? []).filter((i) => i.kind === "msg" && i.note);
  check(`${name}: a · the agent's bubbles share one left edge (${them.length})`, them.length + notes.length > 1 && same(them.map((i) => i.left)), them.map((i) => [i.label.slice(0, 24), i.left]));
  if (notes.length) check(`${name}: a · the notes share it (${notes.length})`, them.length > 0 && same([...them, ...notes].map((i) => i.left)), notes.map((i) => [i.label.slice(0, 24), i.left]));
}
function checkB(name: string, g: Item[] | null) {
  const msgs = (g ?? []).filter((i) => i.kind === "msg");
  check(`${name}: b · every bubble is one width (${msgs.length})`, msgs.length > 1 && same(msgs.map((i) => i.w)), msgs.map((i) => [i.side, i.note ? "note" : "", i.w]));
  const settled = msgs.filter((i) => i.side === "them" && !i.note && !i.live && i.metaL != null);
  if (settled.length > 1) check(`${name}: b · the date column's x is one across the agent's settled bubbles (${settled.length})`, same(settled.map((i) => i.metaL!), 1), settled.map((i) => i.metaL));
}
function checkC(name: string, g: Item[] | null, stamps: string[]) {
  const it = g ?? [];
  const gaps: number[] = [];
  for (let k = 1; k < it.length; k++) if (it[k].kind === "msg" && it[k - 1].kind === "msg") gaps.push(+(it[k].top - (it[k - 1].top + it[k - 1].h)).toFixed(1));
  /* layout offsets are whole pixels: a 0.5px share can land either side */
  check(`${name}: c · the gaps between steps are equal where no stamp sits (${gaps.length})`, gaps.length > 0 && same(gaps, 1), gaps);
  const labels = it.filter((i) => i.kind === "wait").map((i) => i.label);
  check(`${name}: c · stamps only at 14 days or more: ${JSON.stringify(stamps)}`, JSON.stringify(labels) === JSON.stringify(stamps) && labels.every((l) => parseInt(l, 10) >= 14), labels);
}
async function checkD(page: Page, name: string, root: string) {
  const before = await geo(page, root);
  const n = (before ?? []).filter((i) => i.kind === "msg").length;
  const moved: string[] = [];
  for (let k = 0; k < n; k++) {
    await page.locator(`${root} [data-qc152='thread'] > [data-qc152='msg']`).nth(k).locator("[data-qc152='bubble']").first().hover({ timeout: 5_000 }).catch(() => {});
    await pause(page, 250);
    const g = await geo(page, root);
    const a = (before ?? []).filter((i) => i.kind === "msg"), b = (g ?? []).filter((i) => i.kind === "msg");
    a.forEach((x, j) => { const y = b[j]; if (!y || Math.abs(x.left - y.left) > 0.5 || Math.abs(x.top - y.top) > 0.5 || Math.abs(x.w - y.w) > 0.5 || Math.abs(x.h - y.h) > 0.5) moved.push(`hover ${k} moved ${j}`); });
  }
  await page.mouse.move(2, 2);
  check(`${name}: d · hovering each of ${n} steps leaves every bubble's box unchanged`, n > 0 && moved.length === 0, moved.length ? moved : "unchanged");
}
async function pressPen(page: Page, root: string, act: string) {
  const row = page.locator(`${root} [data-qc152='thread'] > [data-qc152='msg'][data-activity='${act}']`).first();
  await row.locator("[data-qc152='bubble']").first().hover({ timeout: 8_000 }).catch(() => {});
  await pause(page, 300);
  await row.locator("[data-qc168='pen']").first().click({ timeout: 8_000 });
  await pause(page, 900);
}
const OLD_EDITOR = "[data-qc1522='step-edit'], .qc1522-edit, [data-qc168='tick'], [data-qc168='cross']";
async function checkE(page: Page, name: string, root: string, act: string, needQ = true) {
  const top0 = (await geo(page, root))?.find((i) => i.act === act)?.top ?? null;
  const url0 = page.url();
  const ok = await pressPen(page, root, act).then(() => true, (e) => { console.log(`pen: ${String(e).slice(0, 160)}`); return false; });
  const g = await geo(page, root);
  const top1 = g?.find((i) => i.act === act)?.top ?? null;
  const tab = await page.locator(`${root} [data-qc152='tab'][aria-selected='true']`).first().getAttribute("data-tab").catch(() => null);
  const thread = await page.locator(`${root} [data-qc152='thread']`).first().isVisible().catch(() => false);
  const editing = await page.locator(`${root} [data-te1='edit']`).count();
  const old = await page.locator(OLD_EDITOR).count();
  /* BAKED 8 — the footer, and the reply door above it, step back */
  const back = await page.evaluate((r) => [...document.querySelectorAll<HTMLElement>(`${r} [data-qc1522='footer'], ${r} [data-crv1='door']`)].map((e) => `${e.dataset.crv1 ? "door" : "footer"} ${getComputedStyle(e).opacity} ${getComputedStyle(e).pointerEvents}`), root);
  check(`${name}: e · ${back.some((b) => b.startsWith("door")) ? "the footer and the reply door step" : "the footer steps"} back (dimmed, not clickable)`, back.length > 0 && back.every((b) => parseFloat(b.split(" ")[1]) < 0.5 && b.endsWith("none")), back);
  await shot(page, `e-${name.replace(/\W+/g, "-")}`);
  check(`${name}: e · the pencil opens the bubble in place (Tracking shows the thread)`, ok && editing === 1 && tab === "tracking" && thread, { ok, editing, tab, thread });
  check(`${name}: e · the edited bubble's top stays put`, top0 != null && top1 != null && Math.abs(top0 - top1) <= 0.6, { top0, top1 });
  check(`${name}: e · nothing of the old editor is on the page`, old === 0, `${old} element(s)`);
  /* the Query Centre's card carries `?q=`; the To-do drawer never did (its address is the page's own) */
  check(`${name}: e · the address${needQ ? " (with ?q=)" : ""} is unchanged`, page.url() === url0 && (!needQ || /[?&]q=/.test(page.url())), { before: url0, after: page.url() });
  await page.keyboard.press("Escape");
  await pause(page, 600);
  check(`${name}: e · Escape cancels`, (await page.locator(`${root} [data-te1='edit']`).count()) === 0, "closed");
}

async function openCardById(page: Page, id: string) {
  let ok = await openCard169(page, id);
  if (!ok) {
    /* not in the list's default view (a closed query): its own address */
    await page.goto(`/queries?q=${id}`);
    ok = await page.locator(card(id)).waitFor({ timeout: 20_000 }).then(() => true, () => false);
  }
  await pause(page, 1500);
  await page.mouse.move(2, 2);
  return ok;
}

test.beforeAll(() => { mkdirSync(`${DIR}/shots`, { recursive: true }); console.log(seed().trim()); });
test.afterAll(() => { console.log(seed("--clean").trim()); writeFileSync(`${DIR}/ledger.json`, JSON.stringify(rows, null, 1)); });

test("QC · the Query Centre's card: a–e, and the saves f–j", async ({ page }) => {
  page.setDefaultTimeout(30_000);
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });
  const dialogs: string[] = [];
  page.on("dialog", (d) => { dialogs.push(d.message()); void d.dismiss(); });
  for (const [si, vp] of SIZES.entries()) {
    const sz = `${vp.width}`;
    await openQc169(page, vp);
    /* the saves (f–j) run at the first size, so the seeds are proved there */
    for (const id of si === 0 ? ["te1-hist", "te1-open", "te1-samp", "te1-pen", "te1-jour", "te1-date", "te1-del", "te1-chase"] : []) {
      const s = stored(id);
      check(`${sz} seed ${id} exists`, !!s.q && s.steps.length >= 3, `${s.q?.status} · ${s.steps.length} steps`);
    }
    /* a–d on a long history and an open request */
    for (const [id, stamps] of [["te1-hist", ["30 days later", "20 days later"]], ["te1-open", ["30 days later"]]] as [string, string[]][]) {
      const ok = await openCardById(page, id);
      check(`${sz} ${id}: the card is open`, ok, String(ok));
      const g = await geo(page, card(id));
      await shot(page, `qc-${id}-${sz}`);
      if (on("a")) checkA(`${sz} qc ${id}`, g);
      if (on("b")) checkB(`${sz} qc ${id}`, g);
      if (on("c")) checkC(`${sz} qc ${id}`, g, stamps);
      if (on("d")) await checkD(page, `${sz} qc ${id}`, card(id));
      if (on("e")) await checkE(page, `${sz} qc ${id}`, card(id), `${id}-preq`);
      /* BAKED 5 — the partial a full replaced is faded, and full strength on hover */
      if (id === "te1-hist" && on("b")) {
        const rp = page.locator(`${card(id)} [data-qc152='msg'][data-activity='te1-hist-preq']`).first();
        const op = () => rp.evaluate((e) => [e.classList.contains("k169-rp") ? "rp" : "-", getComputedStyle(e).opacity].join(" ")).catch(() => "? ?");
        const cls = await rp.evaluate((e) => `${e.className} | anim ${getComputedStyle(e).animationName}`).catch(() => "(no row)");
        console.log(`fade probe: ${cls}`);
        /* nothing focused inside it (the pencil keeps focus after Escape, and focus brings it back to full, BAKED 5) */
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await page.mouse.move(2, 2); await pause(page, 500);
        const o0 = (await op()).split(" ")[1];
        await rp.locator("[data-qc152='bubble']").hover().catch(() => {});
        await pause(page, 600);
        const o1 = (await op()).split(" ")[1];
        await page.mouse.move(2, 2);
        check(`${sz} qc te1-hist: the replaced partial is faded, full on hover`, parseFloat(o0) < 0.7 && parseFloat(o1) === 1, { rest: o0, hover: o1 });
      }
    }
    if (si > 0) continue;

    /* ── f · add a sample (te1-samp's open partial: take its sample off, then add one) ── */
    if (on("f")) {
      await openCardById(page, "te1-samp");
      const C = card("te1-samp");
      await pressPen(page, C, "te1-samp-preq");
      await page.locator(`${C} [data-te1='chip'][data-kind='sample'] [data-te1='chip-x']`).first().click();
      await page.locator(`${C} [data-te1='add']`).first().click();
      await page.locator(`${C} [data-te1='add-kind'][data-k='sample']`).first().click();
      await pause(page, 400);
      const amt = page.locator(`${C} [data-te1='sample-picker'] [data-qad-amount] input`).first();
      const a0 = await amt.inputValue().catch(() => "(no box)");
      const addOff = await page.locator(`${C} [data-te1='sample-add']`).first().isDisabled().catch(() => false);
      const hint = await page.locator(`${C} [data-te1='hint']`).first().innerText().catch(() => "");
      const saveN = await page.locator(`${C} [data-te1='save']`).count();
      await shot(page, "f-sample-empty");
      check("f · the sample picker opens empty", a0 === "", `"${a0}"`);
      check("f · with no amount it cannot be added or saved (the journey's hint shows)", addOff && saveN === 0 && hint === "Say how much of the sample", { addOff, saveN, hint });
      await amt.fill("25"); await amt.press("Tab"); await pause(page, 300);
      await page.locator(`${C} [data-te1='sample-add']`).first().click();
      await pause(page, 300);
      const chip = await page.locator(`${C} [data-te1='chip'][data-kind='sample']`).first().innerText().catch(() => "");
      check("f · with an amount the chip reads it", /25/.test(chip), chip);
      await page.locator(`${C} [data-te1='save']`).first().click();
      await pause(page, 2500);
      await shot(page, "f-saved");
    }
    /* ── g · the pencil (te1-pen) and the journey (te1-jour): 40 pages, no synopsis ── */
    if (on("g")) {
      await openCardById(page, "te1-pen");
      const C = card("te1-pen");
      await pressPen(page, C, "te1-pen-preq");
      await page.locator(`${C} [data-te1='chip-sample']`).first().click();
      const amt = page.locator(`${C} [data-te1='sample-picker'] [data-qad-amount] input`).first();
      await amt.fill("40"); await amt.press("Tab"); await pause(page, 300);
      await page.locator(`${C} [data-te1='sample-add']`).first().click();
      await page.locator(`${C} [data-te1='chip'][data-kind='synopsis'] [data-te1='chip-x']`).first().click();
      await page.locator(`${C} [data-te1='save']`).first().click();
      await pause(page, 2500);
      /* the journey: the card's door, "Changed what they want" (an open partial asked again) */
      await openCardById(page, "te1-jour");
      const J = '[data-rar="root"]';
      await page.locator(`${card("te1-jour")} [data-crv1="door-link"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page, 1200);
      await page.locator(`${J} [data-rar="kind"][data-k="pr"]`).first().click({ timeout: 10_000 }).catch((e) => console.log(`g kind: ${String(e).slice(0, 120)}`));
      await pause(page);
      await page.locator(`${J} [data-rar="when-opt"][data-k="today"]`).first().click({ timeout: 10_000 }).catch(() => {});
      await pause(page);
      const tile = (k: string) => page.locator(`${J} [data-rar="tile"][data-k="${k}"]`).first();
      if ((await tile("sample").getAttribute("data-on").catch(() => null)) !== "1") await tile("sample").locator("button").first().click().catch(() => {});
      if ((await tile("syn").getAttribute("data-on").catch(() => null)) === "1") await tile("syn").locator("button").first().click().catch(() => {});
      await pause(page, 400);
      const ja = page.locator(`${J} [data-rar="sample-control"] [data-qad-amount] input`).first();
      await ja.fill("40").catch(() => {}); await ja.press("Tab").catch(() => {}); await pause(page, 300);
      await page.locator(`${J} [data-rar="asked-go"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page);
      await page.locator(`${J} [data-rar="opt-row"][data-g="sentQ"][data-k="no"] button`).first().click({ timeout: 8_000 }).catch(() => {});
      await page.locator(`${J} [data-rar="sent-go"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page);
      await shot(page, "g-journey-check");
      await page.locator(`${J} [data-rar="record"]`).first().click({ timeout: 10_000 }).catch((e) => console.log(`g record: ${String(e).slice(0, 120)}`));
      await pause(page, 3000);
      for (let n = 0; n < 3 && (await page.locator(J).first().isVisible().catch(() => false)); n++) { await page.keyboard.press("Escape"); await pause(page, 500); }
    }
    /* ── h · the date (te1-date's partial: between the query, 40 days ago, and the chase, 5) ── */
    if (on("h")) {
      await openCardById(page, "te1-date");
      const C = card("te1-date");
      await pressPen(page, C, "te1-date-preq");
      await page.locator(`${C} [data-te1='date']`).first().click();
      await pause(page, 400);
      const sl = page.locator(`${C} [data-te1='date-slider']`).first();
      const typed = page.locator(`${C} [data-te1='date-typed']`).first();
      const lo = iso(agoDay(DAYS.open.q)), hi = iso(agoDay(DAYS.open.chase));
      await sl.focus(); await page.keyboard.press("Home"); await pause(page, 200);
      const sHome = await typed.inputValue();
      await page.keyboard.press("End"); await pause(page, 200);
      const sEnd = await typed.inputValue();
      check(`h · the slider runs from the step before (${lo}) to the next step (${hi})`, sHome === lo && sEnd === hi, { sHome, sEnd });
      await typed.fill(iso(agoDay(1))); await pause(page, 200);
      const tLate = await typed.inputValue();
      await typed.fill(iso(agoDay(80))); await pause(page, 200);
      const tEarly = await typed.inputValue();
      check("h · a typed date outside the neighbours is kept within them", tLate === hi && tEarly === lo, { typedLate: tLate, typedEarly: tEarly });
      await typed.fill(iso(agoDay(20))); await pause(page, 200);
      await shot(page, "h-date-panel");
      await page.locator(`${C} [data-te1='save']`).first().click();
      await pause(page, 2500);
    }
    /* ── i · delete (te1-del's partial) ── */
    if (on("i")) {
      await openCardById(page, "te1-del");
      const C = card("te1-del");
      const before = stored("te1-del").steps.length;
      await pressPen(page, C, "te1-del-preq");
      await page.locator(`${C} [data-te1='delete']`).first().click();
      await pause(page, 300);
      const ask = await page.locator(`${C} [data-te1='delete-ask']`).first().innerText().catch(() => "");
      await shot(page, "i-delete-ask");
      check("i · delete asks in place (no browser dialog)", /^Delete this step\?/.test(ask) && /Yes, delete it/.test(ask) && /Keep it/.test(ask) && dialogs.length === 0, { ask, dialogs });
      await page.locator(`${C} [data-te1='keep-it']`).first().click();
      await pause(page, 300);
      const stillEditing = await page.locator(`${C} [data-te1='edit']`).count();
      await page.keyboard.press("Escape"); await pause(page, 1200);
      check("i · \"Keep it\" changes nothing", stillEditing === 1 && stored("te1-del").steps.length === before, { stillEditing, steps: stored("te1-del").steps.length, before });
      await pressPen(page, C, "te1-del-preq");
      await page.locator(`${C} [data-te1='delete']`).first().click();
      await page.locator(`${C} [data-te1='delete-yes']`).first().click();
      await pause(page, 3000);
    }
    /* ── j · the chase's date, then the chase deleted (te1-chase) ── */
    if (on("j")) {
      await openCardById(page, "te1-chase");
      const C = card("te1-chase");
      const sub0 = await page.locator(`${C} [data-qc152='reply-sub']`).first().innerText().catch(() => "");
      check(`j · before: the footer says Cara chased on ${dm(agoDay(DAYS.open.chase))}`, sub0.includes(`chased on`) && sub0.includes(dm(agoDay(DAYS.open.chase))), sub0);
      await pressPen(page, C, "te1-chase-chase");
      await shot(page, "j-note-edit");
      await page.locator(`${C} [data-te1='date']`).first().click();
      await page.locator(`${C} [data-te1='date-typed']`).first().fill(iso(agoDay(2)));
      await pause(page, 200);
      await page.locator(`${C} [data-te1='save']`).first().click();
      await pause(page, 2500);
    }

    /* ── what the saves left: after a reload, from the store and on the card ── */
    await page.reload();
    await openQc169(page, vp);
    if (on("f")) {
      const s = stored("te1-samp"), st = stepOf(s, "te1-samp-preq");
      check("f · after a reload: the stored request has the new sample", JSON.stringify(st?.materials).includes('"n":25'), st?.materials);
      await openCardById(page, "te1-samp");
      check("f · after a reload: the bubble reads it", /25/.test(await page.locator(`${card("te1-samp")} [data-activity='te1-samp-preq']`).first().innerText().catch(() => "")), "read");
    }
    if (on("g")) {
      const a = stepOf(stored("te1-pen"), "te1-pen-preq"), b = stepOf(stored("te1-jour"), "te1-jour-preq");
      const shape = (x: Record<string, unknown> | null) => x ? { keys: Object.keys(x).filter((k) => !["id", "queryId", "agentName"].includes(k)).sort(), materials: x.materials, note: String(x.note ?? "").replace(/^(Changed \d+ \w+ \d+\.).*$/, "$1") } : null;
      check("g · the pencil and the journey store the same shape", !!a && !!b && JSON.stringify(shape(a)) === JSON.stringify(shape(b)) && /^Changed /.test(String(a.note)), { pencil: shape(a), journey: shape(b) });
      check("g · neither saved a second request step", stored("te1-pen").steps.length === 3 && stored("te1-jour").steps.length === 3, [stored("te1-pen").steps.length, stored("te1-jour").steps.length]);
    }
    if (on("h")) {
      const st = stepOf(stored("te1-date"), "te1-date-preq");
      check(`h · after a reload: the step's date is the typed one (${iso(agoDay(20))})`, !!st && dayOf(st.createdAt) === iso(agoDay(20)), st?.createdAt);
    }
    if (on("i")) {
      const s = stored("te1-del");
      await openCardById(page, "te1-del");
      const stage = await page.locator(`${card("te1-del")}`).first().getAttribute("data-stage").catch(() => null);
      const foot = await page.locator(`${card("te1-del")} [data-qc1522='footer']`).first().innerText().catch(() => "");
      await shot(page, "i-after");
      check("i · \"Yes, delete it\" removed the step; the stage and the footer follow", !stepOf(s, "te1-del-preq") && s.q?.status === "Queried" && !/partial/i.test(foot), { status: s.q?.status, stage, foot: foot.replace(/\s+/g, " ").slice(0, 120) });
    }
    if (on("j")) {
      await openCardById(page, "te1-chase");
      const C = card("te1-chase");
      const sub1 = await page.locator(`${C} [data-qc152='reply-sub']`).first().innerText().catch(() => "");
      check(`j · the chase moved: the footer says chased on ${dm(agoDay(2))}`, sub1.includes(dm(agoDay(2))), sub1);
      await pressPen(page, C, "te1-chase-chase");
      await page.locator(`${C} [data-te1='delete']`).first().click();
      await page.locator(`${C} [data-te1='delete-yes']`).first().click();
      await pause(page, 3000);
      await page.reload();
      await openQc169(page, vp);
      await openCardById(page, "te1-chase");
      const sub2 = await page.locator(`${card("te1-chase")} [data-qc152='reply-sub']`).first().innerText().catch(() => "");
      check("j · the chase deleted: the footer's chased line is gone", !stepOf(stored("te1-chase"), "te1-chase-chase") && !/chased/.test(sub2), { sub: sub2 });
      await shot(page, "j-after");
    }
  }
  expect(rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.got}`)).toEqual([]);
});

/* ── the To-do desk's card, opened in its drawer: a–e ── */
test("DESK · the To-do desk's card: a–e", async ({ page }) => {
  page.setDefaultTimeout(30_000);
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });
  const at0 = rows.length;
  for (const vp of SIZES) {
    const sz = `${vp.width}`;
    await openRoute(page, "/todo", vp);
    /* the list's first tasks are about queries ("Send … your full"): press each until the desk shows a query's card */
    const preview = page.locator("[data-tws='preview'][data-kind='query']:visible").first();
    /* a seeded query with the agent's history (a request and a chase) first, else the list's first query tasks */
    const taskRows = page.locator("[data-tws-row]:visible");
    await taskRows.first().waitFor({ timeout: 60_000 }).catch(() => {});
    const seeded = taskRows.filter({ hasText: /Oona|Pip|Sasha|Dot|Cara/ });
    if (await seeded.count()) { await seeded.first().scrollIntoViewIfNeeded().catch(() => {}); await seeded.first().click({ timeout: 5000 }).catch(() => {}); await preview.waitFor({ timeout: 6000 }).catch(() => {}); }
    for (let k = 0; k < 6 && !(await preview.count()); k++) {
      await taskRows.nth(k).click({ timeout: 5000 }).catch(() => {});
      await preview.waitFor({ timeout: 6000 }).catch(() => {});
    }
    const nPrev = await page.locator("[data-tws='preview']").count();
    const kinds = await page.locator("[data-tws='preview']").evaluateAll((es) => es.map((e) => `${e.getAttribute("data-kind")}:${(e as HTMLElement).offsetWidth}`));
    await preview.click({ timeout: 10_000 }).catch((e) => console.log(`desk click: ${String(e).slice(0, 200)}`));
    const ok = await page.locator(CARD).first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    if (!ok) await shot(page, `desk-${sz}-not-open`);
    check(`${sz} desk: the drawer's card is open`, ok, { ok, previews: nPrev, kinds, cards: await page.locator("[data-qc152='card']").count(), panels: await page.locator("[data-qp='panel']").count() });
    if (!ok) continue;
    await pause(page, 2500); await page.mouse.move(2, 2);
    const id = await page.locator(CARD).first().getAttribute("data-id");
    const root = `${CARD}[data-id='${id}']`;
    const g = await geo(page, root);
    await shot(page, `desk-${sz}`);
    if (on("a")) checkA(`${sz} desk ${id}`, g);
    if (on("b")) checkB(`${sz} desk ${id}`, g);
    if (on("c")) { const it = g ?? []; const gaps: number[] = []; for (let k = 1; k < it.length; k++) if (it[k].kind === "msg" && it[k - 1].kind === "msg") gaps.push(+(it[k].top - (it[k - 1].top + it[k - 1].h)).toFixed(1));
      check(`${sz} desk ${id}: c · gaps equal where no stamp sits; every stamp 14 days or more`, (gaps.length === 0 || same(gaps)) && it.filter((i) => i.kind === "wait").every((i) => parseInt(i.label, 10) >= 14), { gaps, stamps: it.filter((i) => i.kind === "wait").map((i) => i.label) }); }
    if (on("d")) await checkD(page, `${sz} desk ${id}`, root);
    const act = g?.find((i) => i.kind === "msg" && i.act)?.act ?? null;
    if (on("e") && act) await checkE(page, `${sz} desk ${id}`, root, act, false);
  }
  expect(rows.slice(at0).filter((r) => !r.ok).map((r) => `${r.where} — ${r.got}`)).toEqual([]);
});

/* ── the card opened from Responses: a–c ── */
test("RSP · the card opened from Responses: a–c", async ({ page }) => {
  page.setDefaultTimeout(30_000);
  /* the seeded queries are the harness book's (seed-ms-1): Responses lists the active book's */
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });
  const at0 = rows.length;
  for (const vp of SIZES) {
    const sz = `${vp.width}`;
    await openRoute(page, "/queries/responses", vp);
    /* a card with the agent's history to measure (two or more of the agent's steps or notes): each Responses card in turn */
    const cards = page.locator("[data-qc173='card']:not([data-preview])");
    await cards.first().waitFor({ timeout: 20_000 }).catch(() => {});
    let ok = false, best = 0;
    const n = Math.min(16, await cards.count());
    for (let k = 0; k < n; k++) {
      await cards.nth(k).click({ timeout: 10_000 }).catch((e) => console.log(`rsp click: ${String(e).slice(0, 160)}`));
      ok = await page.locator(CARD).first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
      if (!ok) continue;
      await pause(page, 1200);
      if (((await geo(page, CARD)) ?? []).filter((i) => i.kind === "msg" && i.side === "them").length >= 2) { best = -1; break; }
      if (k === n - 1) break;
      await page.keyboard.press("Escape"); await pause(page, 800);
    }
    if (best !== -1) console.log("rsp: no card with two of the agent's steps; measuring the last one opened");
    if (!ok) await shot(page, `responses-${sz}-not-open`);
    check(`${sz} responses: the card is open`, ok, String(ok));
    if (!ok) continue;
    await pause(page, 2500); await page.mouse.move(2, 2);
    const id = await page.locator(CARD).first().getAttribute("data-id");
    const g = await geo(page, `${CARD}[data-id='${id}']`);
    await shot(page, `responses-${sz}`);
    if (on("a")) checkA(`${sz} responses ${id}`, g);
    if (on("b")) checkB(`${sz} responses ${id}`, g);
    if (on("c")) { const it = g ?? []; const gaps: number[] = []; for (let k = 1; k < it.length; k++) if (it[k].kind === "msg" && it[k - 1].kind === "msg") gaps.push(+(it[k].top - (it[k - 1].top + it[k - 1].h)).toFixed(1));
      check(`${sz} responses ${id}: c · gaps equal where no stamp sits; every stamp 14 days or more`, (gaps.length === 0 || same(gaps)) && it.filter((i) => i.kind === "wait").every((i) => parseInt(i.label, 10) >= 14), { gaps, stamps: it.filter((i) => i.kind === "wait").map((i) => i.label) }); }
  }
  expect(rows.slice(at0).filter((r) => !r.ok).map((r) => `${r.where} — ${r.got}`)).toEqual([]);
});

/* ── the landing card: a–c (its story's end, with motion reduced) ── */
test("LAND · the landing card: a–c", async ({ page }) => {
  const at0 = rows.length;
  for (const vp of SIZES) {
    const sz = `${vp.width}`;
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(vp);
    await page.goto("/");
    const ROOT = ".mk-qc-pile--desk [data-hc='front']";
    const ok = await page.locator(ROOT).first().waitFor({ timeout: 20_000 }).then(() => true, () => false);
    check(`${sz} landing: the card is there`, ok, String(ok));
    if (!ok) continue;
    await page.locator(ROOT).first().scrollIntoViewIfNeeded();
    await pause(page, 600);
    const g = await geo(page, ROOT, true);
    await page.locator(ROOT).first().screenshot({ path: `${DIR}/shots/landing-${sz}.png` }).catch(() => {});
    if (on("a")) checkA(`${sz} landing`, g);
    if (on("b")) { const msgs = (g ?? []).filter((i) => i.kind === "msg"); check(`${sz} landing: b · every bubble is one width (${msgs.length})`, msgs.length > 1 && same(msgs.map((i) => i.w)), msgs.map((i) => [i.side, i.w])); }
    if (on("c")) { const it = g ?? []; const gaps: number[] = []; for (let k = 1; k < it.length; k++) if (it[k].kind === "msg" && it[k - 1].kind === "msg") gaps.push(+(it[k].top - (it[k - 1].top + it[k - 1].h)).toFixed(1));
      check(`${sz} landing: c · gaps equal where no stamp sits; every stamp 14 days or more`, gaps.length > 0 && same(gaps) && it.filter((i) => i.kind === "wait").every((i) => parseInt(i.label, 10) >= 14), { gaps, stamps: it.filter((i) => i.kind === "wait").map((i) => i.label) }); }
  }
  expect(rows.slice(at0).filter((r) => !r.ok).map((r) => `${r.where} — ${r.got}`)).toEqual([]);
});
