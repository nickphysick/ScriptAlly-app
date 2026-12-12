/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Partial sent rose v1 (design-refs/partial-sent-rose-v1/) — the checks, on the rendered page at 1288, over the emulator's
 * harness account (it writes nothing):
 *   a  Partial sent: the query card's header strip, the grid card's band, a Birds-eye bar and the Dashboard's Coming up bar
 *      compute to #ebb0ae
 *   b  the same four at Partial requested are unchanged (#f1d9cf)
 *   c  Birds-eye: a Partial sent bar's edges (its hatched stretch included) are #d98f93; a Partial sent disc's ring is #c9767d
 *   d  the contrast of the date text on a Partial sent bubble, and of the ink on #ebb0ae (reported, not judged)
 * Readings go to reports/partial-sent-rose-v1/readings.json.
 * Run (through the slot): SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/partialSentRose.measure.ts --project=measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { CARD, openCard169 } from "./qc169Lib";
import { CU1_MS, cu1Fixture } from "./comingUpFixture.mjs";

const DIR = "reports/partial-sent-rose-v1";
const VP = { width: 1288, height: 900 };
const ROSE = "rgb(235, 176, 174)", BLUSH = "rgb(241, 217, 207)", EDGE = "rgb(217, 143, 147)", RING = "rgb(201, 118, 125)", OLD_EDGE = "rgb(226, 176, 156)";
const PS = "Partial Sent", PR = "Partial Requested";
test.setTimeout(600_000);

/* ── the Dashboard's Expected back (ComingUp) needs dated rows the harness lacks: dashComingUp's fixture (Ruth at Partial sent,
   Daniel at Partial requested), written for the Dashboard step and deleted after it, as dashComingUp.measure.ts does ── */
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const UID = Object.keys(HARNESS.docs).find((k) => /^users\/[^/]+$/.test(k))!.split("/")[1];
const val = (v: unknown): unknown => v === null ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, signal: AbortSignal.timeout(30_000),
    body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined });
  if (!r.ok && !(method === "DELETE" && r.status === 404)) throw new Error(`${method} ${path}: ${r.status}`);
}
type Doc = [string, Record<string, unknown>];
const fx = () => cu1Fixture(UID, Date.now()) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
const COLL = ["manuscripts", "agents", "queries"] as const;
async function seed() { const f = fx(); for (const c of COLL) for (const [id, d] of f[c]) await emu("PATCH", `users/${UID}/${c}/${id}`, d); }
async function unseed() { const f = fx(); for (const c of [...COLL].reverse()) for (const [id] of f[c]) await emu("DELETE", `users/${UID}/${c}/${id}`); }
test.afterAll(async () => { await unseed(); });

const rows: { check: string; ok: boolean; got: unknown }[] = [];
const note = (check: string, ok: boolean, got: unknown) => { rows.push({ check, ok, got }); console.log(`${ok ? "ok " : "RED"} ${check} — ${JSON.stringify(got).slice(0, 400)}`); };

const prefs = () => {
  try {
    localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.removeItem("qh.qc.filters"); sessionStorage.setItem("qh.qc.view150", "list");
    localStorage.setItem("sa.guide.queries", "1"); localStorage.setItem("sa.guide.queries-explainer", "1");
  } catch { /* private mode */ }
};
/** every VISIBLE element matching `sel`, with the computed properties named */
const read = (page: Page, sel: string, props: string[]) => page.evaluate(([s, p]) => [...document.querySelectorAll<HTMLElement>(s as string)]
  .filter((e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed")
  .map((e) => { const cs = getComputedStyle(e); return Object.fromEntries([...(p as string[]).map((k) => [k, cs.getPropertyValue(k)]), ["id", e.closest("[data-id]")?.getAttribute("data-id") ?? ""]]); }), [sel, props] as const);

test("Partial sent rose v1 · a–d at 1288", async ({ page }) => {
  mkdirSync(DIR, { recursive: true });
  await page.addInitScript(prefs);
  await openRoute(page, "/queries", VP);
  await page.locator(".qc151.qc153 [data-qcv='row']").first().waitFor({ timeout: 60_000 });

  /* a/b · the query card's header strip, and d · the bubble and the strip's ink */
  for (const [st, want] of [[PS, ROSE], [PR, BLUSH]] as const) {
    const id = await page.evaluate((s) => document.querySelector(`.qc151.qc153 [data-qcv='row'][data-status='${s}']`)?.getAttribute("data-id") ?? null, st);
    if (!id) { note(`${st}: query card strip`, false, "no such row in the list"); continue; }
    expect(await openCard169(page, id), id).toBe(true);
    await page.waitForTimeout(2500);
    const strip = await read(page, `${CARD} [data-qc152='band']`, ["background-color", "color"]);
    note(`${st}: query card strip = ${want}`, strip[0]?.["background-color"] === want, strip[0]);
    if (st === PS) {
      /* d · every text run inside a rose-filled shape in the card: its colour, composited over the rose */
      const d = await page.evaluate(([c, rose]) => {
        const out: { where: string; text: string; color: string; ratio: number }[] = [];
        const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
        const lum = ([r, g, b]: number[]) => { const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const ground = rgb(rose as string);
        for (const box of [...document.querySelectorAll<HTMLElement>(`${c} *`)].filter((e) => getComputedStyle(e).backgroundColor === rose && e.offsetParent !== null)) {
          const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const t = (n.textContent ?? "").trim(), el = n.parentElement!;
            if (!t || el.offsetParent === null) continue;
            const [r, g, b, a = 1] = rgb(getComputedStyle(el).color), o = Number(getComputedStyle(el).opacity) || 1, al = a * o;
            const mix = [r, g, b].map((v, i) => v * al + ground[i] * (1 - al));
            const [x, y] = [lum(mix), lum(ground)].sort((p, q) => q - p);
            out.push({ where: `${box.className || box.tagName}`.slice(0, 40), text: t.slice(0, 30), color: getComputedStyle(el).color, ratio: Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100 });
          }
        }
        return out;
      }, [CARD, ROSE] as const);
      note("d: text on the rose inside a Partial sent card (reported)", true, d);
      await page.screenshot({ path: `${DIR}/card-partial-sent-1288.png` });
    }
    await page.keyboard.press("Escape"); await page.waitForTimeout(900);
  }

  /* a/b/c · Birds-eye */
  await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
  await page.locator('[data-dbw="sheet"]').waitFor(); await page.waitForTimeout(2500);
  for (const [st, want] of [[PS, ROSE], [PR, BLUSH]] as const) {
    const bars = await read(page, `[data-dbw='bar'][data-st='${st}'][data-cur='1'][data-k='stage']`, ["background-color", "box-shadow"]);
    note(`${st}: Birds-eye bar = ${want}`, bars.length > 0 && bars.every((b) => b["background-color"] === want), { n: bars.length, first: bars[0] });
    /* the current stage and what follows it carry the edge; an earlier stage carries it faded half to white (`fadedEdge`) */
    const edged = (await read(page, `[data-dbw='bar'][data-st='${st}'][data-ink='0']`, ["box-shadow", "background-image"]))
      .filter((b) => !b["box-shadow"].startsWith("color("));
    const faded = (await read(page, `[data-dbw='bar'][data-st='${st}'][data-ink='0']`, ["box-shadow"])).filter((b) => b["box-shadow"].startsWith("color("));
    const wantEdge = st === PS ? EDGE : OLD_EDGE;
    note(`${st}: Birds-eye bar edges are ${wantEdge}`, edged.length > 0 && edged.every((b) => b["box-shadow"].includes(wantEdge)), { n: edged.length, first: edged[0] });
    note(`${st}: earlier-stage pieces' faded edge (reported)`, true, { n: faded.length, values: [...new Set(faded.map((b) => b["box-shadow"].replace(/ 0px.*/, "")))] });
    const hatched = edged.filter((b) => b["background-image"].includes("repeating-linear-gradient"));
    note(`${st}: hatched stretches (edge ${wantEdge}, stripes of the band)`, hatched.every((b) => b["box-shadow"].includes(wantEdge) && b["background-image"].includes(want)), { n: hatched.length, first: hatched[0] });
    const discs = await read(page, `[data-dbw='disc'][data-st='${st}']`, ["background-color", "box-shadow"]);
    const wantRing = st === PS ? RING : OLD_EDGE;
    note(`${st}: Birds-eye disc ring = ${wantRing}`, discs.length > 0 && discs.every((x) => x["box-shadow"].includes(wantRing)), { n: discs.length, first: discs[0] });
  }
  await page.screenshot({ path: `${DIR}/birds-1288.png` });

  /* a/b · the grid card (Responses' read-on grid) */
  await openRoute(page, "/queries/responses", VP); await page.waitForTimeout(2500);
  for (const [st, want] of [[PS, ROSE], [PR, BLUSH]] as const) {
    const g = await read(page, `[data-qc173='card'][data-status='${st}'] [data-qc173='band']`, ["background-color", "border-bottom-color"]);
    note(`${st}: grid card band = ${want}`, g.length > 0 && g.every((x) => x["background-color"] === want), { n: g.length, first: g[0] });
  }

  /* a/b · the Dashboard's Coming up */
  await seed();
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); } catch { /* */ } }, CU1_MS);
  await openRoute(page, "/dashboard", VP);
  await page.waitForFunction(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0);
    return !!root && root.querySelector('[data-d58="page"]')?.getAttribute("data-loading") === "0";
  }, undefined, { timeout: 45_000 });
  await page.waitForTimeout(2500);
  for (const [st, want] of [[PS, ROSE], [PR, BLUSH]] as const) {
    const c = await read(page, `[data-cu='bar'][data-st='${st}'][data-cur='1']`, ["background-color", "box-shadow"]);
    /* ⚠️ Expected back holds only queries waiting on the agent: a Partial requested query is the writer's move (With you,
       "Send partial") and draws no bar there, so the requested half reads "none drawn" */
    if (st === PR) note(`${st}: no Expected back bar (the writer's move)`, c.length === 0, { n: c.length });
    else note(`${st}: Coming up bar = ${want}`, c.length > 0 && c.every((x) => x["background-color"] === want), { n: c.length, first: c[0] });
  }
  await page.screenshot({ path: `${DIR}/dashboard-1288.png` });

  writeFileSync(`${DIR}/readings.json`, JSON.stringify(rows, null, 1));
  expect(rows.filter((r) => !r.ok).map((r) => r.check)).toEqual([]);
});
