/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript foot v1 (6 Dec; ref design-refs/manuscript-foot-v1/manuscript-foot-v1.html) — the MF locks, measured in a
 * browser. Report: reports/manuscript-foot-v1/REPORT.md.
 *
 * Run on the emulators: `npm run e2e:emu -- tests/e2e/manuscriptFootV1.measure.ts --project=measure --workers=1`.
 *
 *   MF_MUTATE=<id>|all   each lock that has an in-page mutation injects it before measuring and must go red.
 *   MF_SHOTS=<dir>       write the report's screenshots there.
 *
 * ⚠️ EVERY SELECTOR BELOW RESOLVES ON THE PRE-CHANGE LINE TOO (the `data-sbl` hooks are kept), so a red run on the base
 * reads real numbers, not "missing".
 */
import { test, expect, type Page } from "@playwright/test";
import * as fs from "node:fs";
import * as path from "node:path";
import { openRoute } from "./measure";

const SIZES: [string, { width: number; height: number }][] = [["1512", { width: 1512, height: 982 }], ["1280", { width: 1280, height: 800 }]];
const MUTATE = process.env.MF_MUTATE ?? "";
const SHOTS = process.env.MF_SHOTS ?? "";
const mutating = (id: string) => MUTATE === "all" || MUTATE === id;

/** The foot, top to bottom, in both states (the ref's notes): Feedback 46 · 16 · hairline 1 · 16 · manuscript 54 · 8 ·
 *  account 48 · 8. */
export const FOOT = { fb: 46, gapFbRule: 16, rule: 1, gapRuleMs: 16, ms: 54, gapMsMe: 8, me: 48, pad: 8 } as const;
export const FOOT_TOTAL = Object.values(FOOT).reduce((a, b) => a + b, 0);

async function sidebarMode(page: Page) {
  await page.addInitScript(() => {
    try { localStorage.setItem("scriptally:sidebar-collapsed", "1"); localStorage.setItem("scriptally:sidebar-pinned", "0"); } catch { /* first visit */ }
  });
}
async function park(page: Page) { await page.mouse.move(900, 600); await page.waitForTimeout(350); }
async function expand(page: Page) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+Backslash");
  await page.waitForTimeout(500);
  expect(await page.locator(".ws-panel").getAttribute("data-sidebar")).toBe("float");
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

interface Slot { name: string; top: number; h: number; bottom: number; w: number; cx: number }
interface Foot {
  state: "rail" | "expanded";
  axis: number;
  foot: Slot | null;
  /** fb, rule, ms, me in DOM order, each with its box */
  slots: Slot[];
  /** the slot's content box (the button / avatar), to check it is centred in its slot */
  inner: Record<string, Slot | null>;
  panelBottom: number;
}

function readFoot(page: Page): Promise<Foot> {
  return page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>(".ws-panel")!;
    const wide = panel.dataset.sidebar !== "rail";
    const root = wide ? panel.querySelector<HTMLElement>(".ws-pin")! : panel.querySelector<HTMLElement>(".wsr")!;
    const box = (name: string, e: Element | null | undefined) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      if (r.height === 0 && r.width === 0) return null;
      return { name, top: r.top, h: r.height, bottom: r.bottom, w: r.width, cx: r.left + r.width / 2 };
    };
    const foot = root.querySelector('[data-sbl="foot"]');
    const all = [...root.querySelectorAll("*")];
    const slots = (["fb", "rule", "ms", "me"] as const)
      .map((n) => root.querySelector(`[data-sbl="${n}"]`))
      .filter((e): e is Element => !!e)
      .sort((a, b) => all.indexOf(a) - all.indexOf(b))
      .map((e) => box(e.getAttribute("data-sbl")!, e)!)
      .filter(Boolean);
    const inner: Record<string, ReturnType<typeof box>> = {
      fb: box("fb", root.querySelector(wide ? '[data-sbl="fb"] .ws-fbb' : '[data-sbl="fb"] .wsr-fb')),
      ms: box("ms", root.querySelector('[data-sbl="ms"] button')),
      me: box("me", root.querySelector(wide ? '[data-sbl="me"] .ws-uacct' : '[data-sbl="me"] .wsr-av')),
    };
    const rail = panel.querySelector<HTMLElement>(".wsr")!.getBoundingClientRect();
    return {
      state: wide ? "expanded" : "rail", axis: rail.left + rail.width / 2,
      foot: box("foot", foot), slots, inner, panelBottom: panel.getBoundingClientRect().bottom,
    } as Foot;
  });
}
const off = (a: number, b: number, tol = 0.5) => Math.abs(a - b) > tol;
const f1 = (n: number | undefined) => (n === undefined ? "—" : n.toFixed(1));

/* ── Phase A — the foot's order and spacing ─────────────────────────────────────────────────────────────────────── */
const MUTATIONS: Record<string, string> = {
  /* the old order, drawn: the hairline and the manuscript back above Feedback */
  A1: "[data-sbl='foot'] { display: flex !important; flex-direction: column !important; } [data-sbl='rule'] { order: 0 !important; } [data-sbl='ms'] { order: 1 !important; } [data-sbl='fb'] { order: 2 !important; } [data-sbl='me'] { order: 3 !important; }",
  /* the manuscript slot 2px taller */
  A2: ".wsr-slot--ms, .ws-sslot--ms { height: 56px !important; }",
  /* the rail's foot padding back at 14 */
  A3: ".wsr-footer { padding-bottom: 14px !important; }",
};

test.describe("manuscript foot v1 — Phase A, the foot", () => {
  for (const [name, vp] of SIZES) {
    test(`MF-A1 ${name}: Feedback, hairline, manuscript, account — in that order, in the DOM and on screen, both states`, async ({ page }) => {
      await sidebarMode(page);
      await openRoute(page, "/dashboard", vp);
      if (mutating("A1")) await page.addStyleTag({ content: MUTATIONS.A1 });
      await park(page);
      const probs: string[] = [];
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const F = await readFoot(page);
        console.log(`[MF-A1] ${name} ${st}`, JSON.stringify(F.slots.map((s) => `${s.name}@${f1(s.top)}`)));
        expect(F.slots.length, `${st}: the four slots render`).toBe(4);
        const dom = F.slots.map((s) => s.name).join(",");
        if (dom !== "fb,rule,ms,me") probs.push(`${st}: DOM order ${dom}`);
        const vis = [...F.slots].sort((a, b) => a.top - b.top).map((s) => s.name).join(",");
        if (vis !== "fb,rule,ms,me") probs.push(`${st}: visual order ${vis}`);
      }
      expect(probs).toEqual([]);
    });

    test(`MF-A2 ${name}: each slot's height and each gap, to the pixel, both states`, async ({ page }) => {
      await sidebarMode(page);
      await openRoute(page, "/dashboard", vp);
      for (const id of ["A2", "A3"]) if (mutating(id)) await page.addStyleTag({ content: MUTATIONS[id] });
      await park(page);
      const probs: string[] = [];
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const F = await readFoot(page);
        const s = Object.fromEntries(F.slots.map((x) => [x.name, x]));
        expect(Object.keys(s).length, `${st}: the four slots render`).toBe(4);
        const got = {
          fb: s.fb.h, gapFbRule: s.rule.top - s.fb.bottom, rule: s.rule.h, gapRuleMs: s.ms.top - s.rule.bottom,
          ms: s.ms.h, gapMsMe: s.me.top - s.ms.bottom, me: s.me.h, pad: (F.foot?.bottom ?? 0) - s.me.bottom,
        };
        console.log(`[MF-A2] ${name} ${st}`, JSON.stringify(Object.fromEntries(Object.entries(got).map(([k, v]) => [k, +v.toFixed(2)]))),
          "foot", f1(F.foot?.top), f1(F.foot?.h), "panel bottom", f1(F.panelBottom));
        for (const [k, want] of Object.entries(FOOT)) if (off(got[k as keyof typeof got], want)) probs.push(`${st}: ${k} ${got[k as keyof typeof got].toFixed(2)}, want ${want}`);
        if (F.foot && off(F.foot.bottom, F.panelBottom)) probs.push(`${st}: the foot ends at ${f1(F.foot.bottom)}, the panel at ${f1(F.panelBottom)}`);
        /* the hairline: 32 wide on the axis on the rail; the row's width in the full sidebar */
        if (st === "rail" && (off(s.rule.w, 32) || off(s.rule.cx, F.axis))) probs.push(`rail: hairline ${f1(s.rule.w)} wide at ${f1(s.rule.cx)}, want 32 on ${F.axis}`);
        if (st === "expanded" && F.foot && off(s.rule.w, F.foot.w)) probs.push(`expanded: hairline ${f1(s.rule.w)}, the row ${f1(F.foot.w)}`);
        /* each control centred in its slot */
        for (const k of ["fb", "ms", "me"]) {
          const i = F.inner[k];
          if (!i) { probs.push(`${st}: no ${k} control`); continue; }
          const slotMid = s[k].top + s[k].h / 2, mid = i.top + i.h / 2;
          if (off(mid, slotMid, 1)) probs.push(`${st}: ${k} control centred at ${f1(mid)}, slot centre ${f1(slotMid)}`);
          if (i.h > s[k].h + 0.5) probs.push(`${st}: ${k} control ${f1(i.h)} tall overflows its ${s[k].h} slot`);
        }
        if (st === "rail" && F.inner.me && (off(F.inner.me.h, 32) || off(F.inner.me.w, 32))) probs.push(`rail: avatar ${f1(F.inner.me.w)}×${f1(F.inner.me.h)}, want 32`);
      }
      expect(probs).toEqual([]);
    });

    test(`MF-A3 ${name}: the hairline and the manuscript slot sit at one top in both states; the foot is one height`, async ({ page }) => {
      await sidebarMode(page);
      await openRoute(page, "/dashboard", vp);
      if (mutating("A3")) await page.addStyleTag({ content: MUTATIONS.A3 });
      await park(page);
      const a = await readFoot(page);
      await expand(page);
      const b = await readFoot(page);
      const at = (F: Foot, n: string) => F.slots.find((s) => s.name === n);
      const probs: string[] = [];
      for (const n of ["fb", "rule", "ms", "me"]) {
        const x = at(a, n), y = at(b, n);
        console.log(`[MF-A3] ${name} ${n} rail ${f1(x?.top)}/${f1(x?.h)} expanded ${f1(y?.top)}/${f1(y?.h)}`);
        if (!x || !y || off(x.top, y.top)) probs.push(`${n}: rail ${f1(x?.top)} → expanded ${f1(y?.top)}`);
      }
      console.log(`[MF-A3] ${name} foot rail ${f1(a.foot?.top)}/${f1(a.foot?.h)} expanded ${f1(b.foot?.top)}/${f1(b.foot?.h)} want ${FOOT_TOTAL}`);
      if (!a.foot || !b.foot || off(a.foot.h, b.foot.h)) probs.push(`foot height rail ${f1(a.foot?.h)}, expanded ${f1(b.foot?.h)}`);
      if (a.foot && off(a.foot.h, FOOT_TOTAL)) probs.push(`foot ${f1(a.foot.h)}, want ${FOOT_TOTAL}`);
      expect(probs).toEqual([]);
    });
  }

  test("MF-AS shots", async ({ page }) => {
    test.skip(!SHOTS, "MF_SHOTS unset");
    for (const [name, vp] of SIZES) {
      await sidebarMode(page);
      await openRoute(page, "/dashboard", vp);
      await park(page);
      await shot(page, `foot-rail-${name}`);
      await expand(page);
      await shot(page, `foot-expanded-${name}`);
    }
  });
});

/* ── Phase B — the manuscript tile ──────────────────────────────────────────────────────────────────────────────── */
const NAVY = "rgb(42, 58, 82)";
const CREAM = "rgb(244, 238, 229)";
/** the ring at rest (cream 16%) and lifted (cream 50%), as `getComputedStyle` writes them */
const RING_REST = "rgba(244, 238, 229, 0.16) 0px 0px 0px 1px inset";
const RING_LIFT = "rgba(244, 238, 229, 0.5) 0px 0px 0px 1px inset";
const TILE_MUTATIONS: Record<string, string> = {
  /* the cream fill restored */
  B1: ".sbl-mstile { background: var(--ink-cream) !important; color: var(--sp-anthracite) !important; }",
  /* the ring left at rest on hover */
  B2: ".wsr .wsr-msb:hover .sbl-mstile, .ws-ms--side .ws-ms-btn:hover .sbl-mstile { box-shadow: inset 0 0 0 1px rgba(244, 238, 229, 0.16) !important; }",
};

interface TileStyle { w: number; h: number; bg: string; color: string; ring: string; radius: string; family: string; size: string; after: string; text: string }
function readTile(page: Page, layer: string): Promise<TileStyle | null> {
  return page.evaluate((layer) => {
    const t = document.querySelector<HTMLElement>(`${layer} [data-sbl="ms"] [data-ms="tile"]`);
    if (!t) return null;
    const cs = getComputedStyle(t), r = t.getBoundingClientRect();
    const glyph = t.querySelector<HTMLElement>(".sbl-mstile-t") ?? t;
    const g = getComputedStyle(glyph);
    return { w: r.width, h: r.height, bg: cs.backgroundColor, color: g.color, ring: cs.boxShadow, radius: cs.borderTopLeftRadius,
      family: g.fontFamily, size: g.fontSize, after: getComputedStyle(t, "::after").content, text: (t.textContent ?? "").trim() };
  }, layer);
}

test.describe("manuscript foot v1 — Phase B, the tile", () => {
  for (const [name, vp] of SIZES) {
    test(`MF-B1 ${name}: the tile is 36, navy, a cream ring at 16%, cream typewriter initials at 15px, no rule, in both states`, async ({ page }) => {
      await sidebarMode(page);
      await openRoute(page, "/dashboard", vp);
      if (mutating("B1")) await page.addStyleTag({ content: TILE_MUTATIONS.B1 });
      await park(page);
      const probs: string[] = [];
      for (const st of ["rail", "expanded"] as const) {
        if (st === "expanded") await expand(page);
        const t = await readTile(page, st === "rail" ? ".wsr" : ".ws-pin");
        console.log(`[MF-B1] ${name} ${st}`, JSON.stringify(t));
        if (!t) { probs.push(`${st}: no tile`); continue; }
        if (!t.text) probs.push(`${st}: the tile has no initials`);
        if (off(t.w, 36) || off(t.h, 36)) probs.push(`${st}: ${t.w}×${t.h}, want 36`);
        if (t.radius !== "9px") probs.push(`${st}: radius ${t.radius}`);
        if (t.bg !== NAVY) probs.push(`${st}: fill ${t.bg}`);
        if (t.color !== CREAM) probs.push(`${st}: initials ${t.color}`);
        if (t.ring !== RING_REST) probs.push(`${st}: ring ${t.ring}`);
        if (!/Special Elite/.test(t.family)) probs.push(`${st}: face ${t.family}`);
        if (t.size !== "15px") probs.push(`${st}: size ${t.size}`);
        if (t.after !== "none" && t.after !== "normal") probs.push(`${st}: ::after draws ${t.after}`);
      }
      expect(probs).toEqual([]);
    });

    test(`MF-B2 ${name}: hover lifts the ring to cream 50%; the rail's label still reads Manuscript`, async ({ page }) => {
      await sidebarMode(page);
      await openRoute(page, "/dashboard", vp);
      if (mutating("B2")) await page.addStyleTag({ content: TILE_MUTATIONS.B2 });
      await park(page);
      const probs: string[] = [];
      for (const st of ["rail", "expanded"] as const) {
        if (st === "expanded") { await park(page); await expand(page); }
        const layer = st === "rail" ? ".wsr" : ".ws-pin";
        await page.locator(`${layer} [data-sbl="ms"] button`).first().hover();
        await page.waitForTimeout(250);
        const t = await readTile(page, layer);
        console.log(`[MF-B2] ${name} ${st} hover ring`, t?.ring);
        if (t?.ring !== RING_LIFT) probs.push(`${st}: hover ring ${t?.ring}`);
        if (st === "rail") {
          const lbl = await page.locator('.wsr [data-sbl="ms"] .wsr-lbl').textContent();
          if (lbl !== "Manuscript") probs.push(`rail: label ${lbl}`);
        }
      }
      expect(probs).toEqual([]);
    });
  }
});
