/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do desks v1 — every desk in the agreed layout, read off the rendered page on one seeded account of its own:
 * a nudge (Daniel, a full), gone quiet twice (Aisha, no reply means no; Ezra, an ignored nudge), a partial to send (Greg),
 * an offer (Tom, navy), your own task, what an agent asks for (Mira), and the "fill in what you sent" batch.
 *   D1  1512 × 982 and 1280 × 800: no scroll inside the desk (the questions column) at opening, each step and Ready to
 *       log; the card thread's scroll; no two timeline labels overlap; the footer inside the window
 *   D2  the footer's ways out by desk; one filled button (Log it disabled until every step is answered)
 *   D3  the Next foot follows the answers
 *   D4  Tab: the open step's controls come before the footer; Esc returns to Where to start
 * Screens: opening and Ready to log at 1512 into reports/todo-desks-v1/shots/.
 * ⚠️ IT WRITES TO THE EMULATOR: one account (a password made for this run), its user document copied from the harness's,
 * one manuscript, seven agents, seven queries and one task of your own; afterAll deletes every one. Nothing is logged.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/todoDesks.measure.ts --project measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(900_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-desks-v1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HARNESS_USER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];

/* ── the account ── */
const PW = randomBytes(18).toString("base64url");
const EMAIL = `tdx1-${process.pid}@scriptally.test`;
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
const isoAt = (d: number) => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };
const ymdAt = (d: number) => isoAt(d).slice(0, 10);
const MS = "tdx-ms";
type Doc = [string, Record<string, unknown>];
function fixture(uid: string) {
  const ag = (id: string, name: string, agency: string, weeks: number, extra: Record<string, unknown> = {}): Doc => [id, { id, userId: uid, name, agency, dateAdded: isoAt(-240),
    submissionStatus: "Open", responseTimeWeeks: weeks, materialsWanted: ["Query Letter", "Synopsis"], genres: ["Literary"], mswlNotes: "Quiet, character-led literary fiction.", ...extra }];
  const q = (id: string, agentId: string, status: string, extra: Record<string, unknown>): Doc => [id, { id, userId: uid, agentId, manuscriptId: MS, status, sendMethod: "Email", ...extra }];
  const agents: Doc[] = [
    ag("tdx-d-ag", "Daniel O’Rourke", "Inkwell & Stone", 12, { noResponseMeansNo: false }),
    ag("tdx-a-ag", "Aisha Kapoor", "The Lantern Agency", 7, { noResponseMeansNo: true }),
    ag("tdx-e-ag", "Ezra Holt", "Holt Literary", 6, { noResponseMeansNo: false }),
    ag("tdx-g-ag", "Greg Panetta", "", 8),
    ag("tdx-t-ag", "Tom Ellery", "Curtis Vane", 6),
    ag("tdx-m-ag", "Mira Chen", "Chen & Co", 6, { materialsWanted: [] }),
  ];
  const queries: Doc[] = [
    q("tdx-d", "tdx-d-ag", "Full Sent", { dateSent: isoAt(-160), fullRequestedDate: isoAt(-150), fullSentDate: isoAt(-138), lastStatusChange: isoAt(-138) }),
    q("tdx-a", "tdx-a-ag", "Queried", { dateSent: isoAt(-99), lastStatusChange: isoAt(-99) }),
    /* past the 90-day ceiling, so it has gone quiet (as nudge-or-close v1's a-every) */
    q("tdx-e", "tdx-e-ag", "Queried", { dateSent: isoAt(-99), lastStatusChange: isoAt(-99) }),
    q("tdx-g", "tdx-g-ag", "Partial Requested", { dateSent: isoAt(-17), partialRequestedDate: isoAt(-14), lastStatusChange: isoAt(-14) }),
    q("tdx-t", "tdx-t-ag", "Offer", { dateSent: isoAt(-183), fullSentDate: isoAt(-170), offerDate: isoAt(-15), offerResponseDeadline: isoAt(15), lastStatusChange: isoAt(-15) }),
    q("tdx-m", "tdx-m-ag", "Queried", { dateSent: isoAt(-5), lastStatusChange: isoAt(-5) }),
  ];
  const tasks: Doc[] = [["tdx-own", { id: "tdx-own", userId: uid, text: "Trim the synopsis to one page", createdAt: isoAt(-116), dueDate: ymdAt(-92), done: false }]];
  const manuscripts: Doc[] = [[MS, { id: MS, userId: uid, title: "Murphy’s Day Out", status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 92000 }]];
  return { agents, queries, tasks, manuscripts };
}
async function seed() {
  const a = await authCall("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
  user = { uid: a.localId!, idToken: a.idToken! };
  /* every reminder on: the harness user switches "what they ask for" off (dq_materials), which hides the asks desk */
  await emu("PATCH", `users/${user.uid}`, { ...HARNESS_USER, id: user.uid, email: EMAIL, name: "Wren Ashdown", trialStartDate: isoAt(-30), mutedTaskRules: [] });
  const f = fixture(user.uid);
  for (const [id, d] of f.manuscripts) await emu("PATCH", `users/${user.uid}/manuscripts/${id}`, d);
  for (const [id, d] of f.agents) await emu("PATCH", `users/${user.uid}/agents/${id}`, d);
  for (const [id, d] of f.queries) await emu("PATCH", `users/${user.uid}/queries/${id}`, d);
  for (const [id, d] of f.tasks) await emu("PATCH", `users/${user.uid}/tasks/${id}`, d);
}
async function unseed() {
  if (!user) return;
  const f = fixture(user.uid);
  for (const [id] of f.tasks) await emu("DELETE", `users/${user.uid}/tasks/${id}`);
  for (const [id] of f.queries) await emu("DELETE", `users/${user.uid}/queries/${id}`);
  for (const [id] of f.agents) await emu("DELETE", `users/${user.uid}/agents/${id}`);
  for (const [id] of f.manuscripts) await emu("DELETE", `users/${user.uid}/manuscripts/${id}`);
  await emu("DELETE", `users/${user.uid}`);
  await authCall("accounts:delete", { idToken: user.idToken }).catch(() => {});
  user = null;
}
test.beforeAll(async () => { await seed(); });
const ENV0 = { email: process.env.SA_E2E_EMAIL, password: process.env.SA_E2E_PASSWORD };
test.afterAll(async () => {
  await unseed();
  for (const [k, v] of [["SA_E2E_EMAIL", ENV0.email], ["SA_E2E_PASSWORD", ENV0.password]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

const ledger: { lock: string; where: string; ok: boolean; note: unknown }[] = [];
const check = (lock: string, where: string, ok: boolean, note: unknown) => {
  ledger.push({ lock, where, ok: !!ok, note });
  console.log(`${ok ? "  ✓" : "  ✗"} ${lock} · ${where} · ${typeof note === "string" ? note : JSON.stringify(note)}`);
  expect.soft(ok, `${lock} · ${where} · ${JSON.stringify(note)}`).toBe(true);
};
const fits: Record<string, unknown>[] = [];
test.afterAll(() => {
  writeFileSync(`${DIR}/ledger.json`, JSON.stringify(ledger, null, 1));
  writeFileSync(`${DIR}/fit.json`, JSON.stringify(fits, null, 1));
});

/** the page, signed in as the fixture, opened at 1512 (below 1459 the rail lists no rows) on Where to start */
async function openPage(page: Page) {
  process.env.SA_E2E_EMAIL = EMAIL;
  process.env.SA_E2E_PASSWORD = PW;
  await openRoute(page, "/todo", { width: 1512, height: 982 });
  await page.evaluate((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* */ } }, MS);
  await page.goto("/todo");
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row], [data-twa-open], [data-tsv-then]")].some((e) => e.getBoundingClientRect().width > 0), undefined, { timeout: 60_000 });
  await page.waitForTimeout(800);
}
/** a desk, by its row's key (a query's id, `materials-batch`) or its title */
async function openDesk(page: Page, match: string, vp: { width: number; height: number }) {
  /* a fresh page each time, at 1512, where the list shows every row (after Esc, Where to start's rail lists only its next ones) */
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto("/todo");
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row], [data-twa-open], [data-tsv-then]")].some((e) => e.getBoundingClientRect().width > 0), undefined, { timeout: 60_000 });
  await page.waitForTimeout(600);
  await page.locator(`${PG} [data-twr="unfold"]`).click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(400);
  const find = () => page.evaluate((m) => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const re = new RegExp(`${m}(?![a-z-])`);
    const keyOf = (e: Element) => e.getAttribute("data-tws-row") ?? e.getAttribute("data-twa-open") ?? e.getAttribute("data-tsv-then") ?? "";
    const el = [...root.querySelectorAll<HTMLElement>("[data-tws-row], [data-twa-open], [data-tsv-then]")]
      .find((e) => e.getBoundingClientRect().width > 0 && (re.test(keyOf(e)) || (e.getAttribute("title") ?? "").startsWith(m)));
    if (!el) return false;
    el.click(); return true;
  }, match);
  if (!(await find())) {
    for (const g of ["wait", "nudge", "quiet", "house", "yours"]) { const shut = page.locator(`${PG} .tjl-tray[data-tjl="${g}"][data-shut] .tws-gb`); if (await shut.count()) await shut.first().click().catch(() => {}); }
    await page.waitForTimeout(400);
    expect(await find(), `the row for ${match}`).toBe(true);
  }
  await expect(page.locator(`${PG} [data-tws="questions"]`)).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(900);
  if (vp.width !== 1512) { await page.setViewportSize(vp); await page.waitForTimeout(1400); }
}

const read = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const q = root.querySelector<HTMLElement>('[data-tws="questions"]')!;
  const foot = root.querySelector<HTMLElement>('[data-tws="footer"]');
  const body = root.querySelector<HTMLElement>('[data-tws="side"] [data-qc152="body"]');
  /* v1.1 · ruling 3 — what of the thread is hidden below the card's visible edge, and whether the Next foot is wholly inside the card */
  const foot2 = root.querySelector<HTMLElement>('[data-tws="side"] [data-tdx="next"]');
  const frame = root.querySelector<HTMLElement>('[data-tws="side"] .spanel-own');
  const fr = frame?.getBoundingClientRect(), nr = foot2?.getBoundingClientRect();
  const nextInside = !foot2 || (!!fr && !!nr && nr.top >= fr.top - 1 && nr.bottom <= fr.bottom + 1 && nr.height > 20);
  /* label overlap: every pair of the timeline's labels, by their boxes */
  const labs = [...q.querySelectorAll<HTMLElement>(".tjt .twn-l")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ k: e.getAttribute("data-twn-lab"), r: e.getBoundingClientRect() }));
  const overlaps: string[] = [];
  for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) {
    const a = labs[i].r, b = labs[j].r;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push(`${labs[i].k}×${labs[j].k}`);
  }
  const line = q.querySelector<HTMLElement>(".tjt .twn-line")?.getBoundingClientRect();
  const clipped = line ? labs.filter((l) => l.r.left < q.getBoundingClientRect().left - 1 || l.r.right > q.getBoundingClientRect().right + 1).map((l) => l.k) : [];
  const primary = root.querySelector<HTMLButtonElement>('[data-tws="primary"]');
  const filled = [...q.querySelectorAll<HTMLElement>("button")].filter((b) => b.getBoundingClientRect().width > 0 && getComputedStyle(b).backgroundColor === "rgb(42, 58, 82)").length
    + (primary && !primary.disabled ? 1 : 0);
  /* Tab order: the focusables of the questions column and the footer, in document order */
  const focusables = [...q.querySelectorAll<HTMLElement>("button:not([disabled]), [role=radio]:not([disabled]), input, [tabindex='0']"), ...(foot ? [...foot.querySelectorAll<HTMLElement>("button:not([disabled])")] : [])]
    .filter((e) => e.getBoundingClientRect().width > 0 && e.tabIndex >= 0);
  const firstOpen = focusables.findIndex((e) => !!e.closest('[data-st="on"]'));
  const firstFoot = focusables.findIndex((e) => !!e.closest('[data-tws="footer"]'));
  return {
    qScroll: q.scrollHeight - q.clientHeight, threadScroll: body ? body.scrollHeight - body.clientHeight : null,
    hiddenBelow: body ? Math.max(0, Math.round(body.scrollHeight - body.clientHeight - body.scrollTop)) : null, nextInside,
    footBottom: foot ? Math.round(foot.getBoundingClientRect().bottom) : null, vh: innerHeight, overlaps, clipped,
    exits: foot ? [...foot.querySelectorAll<HTMLElement>("[data-tdx-exit], .tws-sb")].map((b) => b.textContent?.trim()) : [],
    left: foot?.querySelector('[data-tj="left"]')?.textContent?.trim() ?? null, primary: primary ? { text: primary.textContent?.trim(), disabled: primary.disabled } : null,
    filled, next: root.querySelector('[data-tdx="next-event"]')?.textContent?.trim() ?? null, nextWhen: root.querySelector('[data-tdx="next-when"]')?.textContent?.trim() ?? null,
    tab: { openBeforeFoot: firstOpen >= 0 && (firstFoot < 0 || firstOpen < firstFoot), firstIsOpen: firstOpen === 0, n: focusables.length },
    head: q.querySelector("h2")?.textContent?.trim() ?? "",
  };
});
type R = Awaited<ReturnType<typeof read>>;
const press = async (page: Page, sel: string) => {
  /* "footer:" — a button in the desk's footer (Edit, Done) */
  if (sel.startsWith("footer:")) await page.locator(`${PG} [data-tws="footer"] ${sel.slice(7)}`).first().click();
  else await page.locator(`${PG} [data-tws="questions"] ${sel}`).first().click();
  await page.waitForTimeout(900);
};

interface DeskRun { id: string; match: string; exits: string[]; steps: { name: string; sel: string }[]; shots?: [string, string] }
const DESKS: DeskRun[] = [
  { id: "nudge", match: "tdx-d", exits: ["Close it", "Give it longer"], steps: [{ name: "sent", sel: '[data-twn="sent"]' }, { name: "today", sel: '[data-twn-when="today"]' }] },
  /* v1.1 · ruling 1 — Greg's reply time is saved, so "When might Greg reply?" starts answered: ready after two steps */
  { id: "send", match: "tdx-g", exits: ["Withdraw it", "Snooze"], steps: [{ name: "sent", sel: '[data-tj="sent"]' }, { name: "today", sel: '[data-tj-when="today"]' }] },
  /* the others step stays where other queries are open (this account has some) */
  { id: "offer", match: "tdx-t", exits: [], steps: [{ name: "accepted", sel: '[data-tj="answer"] [data-tj-pick="yes"]' }, { name: "today", sel: '[data-tj-when="today"]' }, { name: "others", sel: '[data-tj="others"] [data-tj-pick="no"]' }] },
  { id: "quiet-nrmn", match: "tdx-a", exits: [], steps: [{ name: "close", sel: '[data-tj-pick="close"]' }] },
  { id: "quiet", match: "tdx-e", exits: ["Nudge Ezra instead"], steps: [{ name: "close", sel: '[data-tj-pick="close"]' }] },
  /* v1.1 · ruling 4 — Edit opens the editor, Done returns to the desk, then It's done */
  { id: "own", match: "Trim the synopsis", exits: ["Edit", "Delete it", "Snooze"], steps: [{ name: "edit", sel: 'footer:[data-tdx-exit="edit"]' }, { name: "back", sel: 'footer:[data-tdx-exit="edit"]' }, { name: "done", sel: '[data-tdx="own-done"]' }] },
  { id: "asks", match: "tdx-m-ag", exits: ["Snooze", "I don’t know"], steps: [] },
  { id: "batch", match: "materials-batch", exits: ["Snooze", "I don’t know"], steps: [] },
];

for (const vp of [{ width: 1512, height: 982 }, { width: 1280, height: 800 }]) {
  test(`D1–D4 · every desk at ${vp.width} × ${vp.height}`, async ({ page }) => {
    await openPage(page);
    /* v1.1 · ruling 5 — Snooze only on the send, own-task and housekeeping rows (read once, at 1512, off the list) */
    if (vp.width === 1512) {
      await openDesk(page, "tdx-d", vp);
      const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws="page"] [data-tws-row]')].filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => ({ kind: e.getAttribute("data-kind"), snooze: !!e.querySelector('[aria-label="Snooze"], [aria-label="Move it"]'), dismiss: !!e.querySelector('[aria-label="Dismiss"]') })));
      /* nudge and gone quiet: no Snooze, no Dismiss; an offer: no Snooze (its Dismiss says an offer can't be dismissed, as built) */
      const bad = rows.filter((r) => (r.kind === "nudge" || r.kind === "quiet") ? r.snooze || r.dismiss : r.kind === "offer" ? r.snooze : (r.kind === "send" || r.kind === "own") && !r.snooze);
      check("D6 rows", "list @1512", rows.length >= 5 && bad.length === 0, { rows, bad });
    }
    for (const d of DESKS) {
      await openDesk(page, d.match, vp);
      const at = `${d.id} @${vp.width}`;
      const r0 = await read(page);
      fits.push({ desk: d.id, vp: vp.width, step: "open", qScroll: r0.qScroll, threadScroll: r0.threadScroll, hiddenBelow: r0.hiddenBelow, overlaps: r0.overlaps });
      /* the asks desk's preview is the agent card, scrolled to the section asked about (not a thread): read, reported, not gated */
      check("D5 thread", `${at} open`, d.id === "asks" ? true : (r0.hiddenBelow ?? 0) === 0 && r0.nextInside, { hiddenBelow: r0.hiddenBelow, nextInside: r0.nextInside, agentCard: d.id === "asks" });
      if (vp.width === 1512) await page.screenshot({ path: `${DIR}/shots/${d.id}-open.png` });
      check("D1 no scroll", `${at} open`, r0.qScroll <= 1 && (r0.footBottom ?? 0) <= r0.vh, { qScroll: r0.qScroll, foot: r0.footBottom, vh: r0.vh });
      check("D1 labels", `${at} open`, r0.overlaps.length === 0, r0.overlaps);
      check("D2 exits", at, d.exits.every((x) => r0.exits.includes(x)) && (d.id === "offer" || d.id === "quiet-nrmn" ? r0.exits.length === 0 : true) && !r0.exits.includes("Dismiss"), r0.exits);
      if (d.steps.length) check("D2 Log it waits", at, !!r0.primary?.disabled, r0.primary);
      check("D4 tab", at, r0.tab.openBeforeFoot || !d.steps.length, r0.tab);
      const nextOpen = r0.next;
      let last: R = r0;
      for (const s of d.steps) {
        await press(page, s.sel);
        last = await read(page);
        fits.push({ desk: d.id, vp: vp.width, step: s.name, qScroll: last.qScroll, threadScroll: last.threadScroll, hiddenBelow: last.hiddenBelow, overlaps: last.overlaps });
        check("D5 thread", `${at} ${s.name}`, (last.hiddenBelow ?? 0) === 0 && last.nextInside, { hiddenBelow: last.hiddenBelow, nextInside: last.nextInside });
        check("D1 no scroll", `${at} ${s.name}`, last.qScroll <= 1 && (last.footBottom ?? 0) <= last.vh, { qScroll: last.qScroll, foot: last.footBottom });
        check("D1 labels", `${at} ${s.name}`, last.overlaps.length === 0, last.overlaps);
      }
      if (d.steps.length) {
        if (vp.width === 1512) await page.screenshot({ path: `${DIR}/shots/${d.id}-ready.png` });
        check("D2 ready", at, last.left === "Ready to log" && !last.primary?.disabled && last.filled === 1, { left: last.left, primary: last.primary, filled: last.filled });
        /* v1.1 · ruling 1 — a saved reply time reads "Reply expected" from the start, so the send's foot is already its last word */
        if (nextOpen != null) check("D3 next follows", at, d.id === "send" ? nextOpen === "Reply expected" && last.next === "Reply expected" : last.next !== nextOpen, { open: nextOpen, ready: last.next, when: last.nextWhen });
      }
      /* Esc: back to Where to start */
      await page.keyboard.press("Escape");
      await page.waitForTimeout(800);
      const start = await page.locator(`${PG} [data-twa="title"]`).isVisible().catch(() => false);
      check("D4 esc", at, start, start);
    }
  });
}
