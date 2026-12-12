/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169 (design-refs/query-card-v169/) — the locks, on the rendered page, over seedQc169.
 *   T1 the newest event's foot within 24px of the footer's top, at each stage · T2 (thread v1) no airmail edge and no
 *   postmark; the newest full step alone is tilted · T3 (thread v1) the agent's seal beside the bubble with the inbound
 *   marker, every glyph 13px on nothing in the corner, no outbound marker (a pass and the offer keep v169's seal) · H1 the capsule holds the status name, the seal is 56px, the buttons are discs ·
 *   C1 on an Offer nothing on Agent, Materials or Notes is darker than #c9d0da, and its text reads at 4.5:1 · C2 the
 *   Materials groups per stage · D1 every Offer mark on the card and the list is the nib, nothing paints duck egg · D2 the
 *   offer card's words and hawk · E1 every door opens the shared card · M1 reduced motion: nothing animates on open or save.
 *   P1 (the phone, against the base build) is qc169Phone.measure.ts.
 *
 * QC169_MUTATE=<lock> applies that lock's own break and the lock must go red (a comma list, or ALL). QC169_ONLY=<locks>.
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES: the panel leans. ⚠️ Emulator only, and the fixture is removed afterwards.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { openCl26 } from "./cl26Lib";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { liftMotionSuppression, openRoute } from "./measure";

const DIR = "reports/query-card-v169";
const MUT = (process.env.QC169_MUTATE ?? "").split(",").filter(Boolean);
const ONLY = (process.env.QC169_ONLY ?? "").split(",").filter(Boolean);
const on = (l: string) => !ONLY.length || ONLY.includes(l);
const mut = (l: string) => MUT.includes(l) || MUT.includes("ALL");
const STAGES = ["queried", "partial", "full", "offer", "closed"] as const;
const VP = { width: 1440, height: 900 };
test.setTimeout(900_000);
test.beforeAll(() => { mkdirSync(`${DIR}/ledger`, { recursive: true }); mkdirSync(`${DIR}/captures`, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });

class Ledger {
  rows: { name: string; ok: boolean; got: string }[] = [];
  constructor(public id: string) {}
  check(name: string, ok: unknown, got: unknown) { const g = typeof got === "string" ? got : JSON.stringify(got); this.rows.push({ name, ok: !!ok, got: g }); console.log(`${this.id} ${ok ? "ok " : "RED"} ${name} — ${g.slice(0, 300)}`); }
  done(min: number) {
    writeFileSync(`${DIR}/ledger/${mut(this.id) ? "mutant-" : ""}${this.id}.json`, JSON.stringify(this.rows, null, 1));
    expect(this.rows.length, `${this.id}: readings`).toBeGreaterThanOrEqual(min);
    const bad = this.rows.filter((r) => !r.ok).map((r) => `${r.name} — ${r.got}`);
    if (mut(this.id)) expect(bad.length, `${this.id}: its break must turn it red`).toBeGreaterThan(0);
    else expect(bad).toEqual([]);
  }
}
const css = (page: Page, t: string) => page.addStyleTag({ content: t });
const arm = (page: Page, l: string) => page.addInitScript((m) => { (window as unknown as { __qc168mut?: string[] }).__qc168mut = m ? [m] : []; }, mut(l) ? `169${l}` : "");
const start = async (page: Page, l: string) => { await arm(page, l); await openQc169(page, VP); };
const card = async (page: Page, k: string) => { expect(await openCard169(page, `q169-${k}`), k).toBe(true); await page.waitForTimeout(2800); };
const tab = async (page: Page, t: string) => { await page.locator(`${CARD} [data-qc152='tab'][data-tab='${t}']`).click(); await page.mouse.move(2, 2); await page.waitForTimeout(400); };

test("T1 · the newest event sits above the footer", async ({ page }) => {
  test.skip(!on("T1"));
  const L = new Ledger("T1");
  await start(page, "T1");
  if (mut("T1")) await css(page, ".k169 .qc152-th::before { display: none !important; }");
  for (const k of [...STAGES, "psent", "fsent", "nudges", "quiet"]) {
    await card(page, k);
    const r = await page.evaluate((c) => {
      const body = document.querySelector<HTMLElement>(`${c} [data-qc152='body']`)!, th = body.querySelector<HTMLElement>("[data-qc152='thread']")!;
      const last = [...th.querySelectorAll<HTMLElement>(":scope > [data-qc152='msg']")].pop()!;
      return { gap: body.clientHeight - (th.offsetTop - body.offsetTop + last.offsetTop + last.offsetHeight - body.scrollTop), end: body.scrollHeight - body.clientHeight - body.scrollTop };
    }, CARD);
    /* Query card thread v1.1 (C3): the step in focus carries 9px of margin below it, so the room under the newest is
       ~29px (v1's 7px gave 27; v169's bound was 24) */
    L.check(k, r.gap >= 0 && r.gap <= 30, r);
  }
  L.done(9);
});

/* Query card thread v1 — T2 and T3 describe the thread as it now is (design-refs/query-card-thread-v1): no airmail and
   no postmark; the newest full step is the one tilted; the agent's seal sits beside the bubble with the inbound marker;
   no glyph has a disc and none carries the outbound marker; the offer and the pass keep v169's seal in the bubble. */
test("T2 · no airmail, no postmark; the newest full step alone is tilted", async ({ page }) => {
  test.skip(!on("T2"));
  const L = new Ledger("T2");
  await start(page, "T2");
  for (const k of ["partial", "full", "fsent", "rr", "resub", "offer", "told", "long"]) {
    await card(page, k);
    const more = page.locator(`${CARD} [data-qc152='fold']`);
    if (await more.count()) { await more.click(); await page.waitForTimeout(400); }
    const rs = await page.evaluate((c) => [...document.querySelectorAll<HTMLElement>(`${c} [data-qc152='thread'] > [data-qc152='msg']:not(.oc-note)`)].map((m) => {
      const bx = m.querySelector<HTMLElement>(":scope > .qc152-bx")!, s = getComputedStyle(bx);
      return { side: m.dataset.side, status: m.dataset.status ?? m.dataset.kind, role: m.dataset.k169Role, air: /repeating-linear-gradient/.test(s.backgroundImage), border: s.borderTopWidth, pm: !!m.querySelector("[data-k169='postmark']"), rot: s.rotate };
    }), CARD);
    L.check(`${k}: no airmail edge and no postmark`, rs.every((r) => !r.air && !r.pm && r.border !== "6px"), rs);
    /* Thread lifecycle v2 (L6): the live offer tilts 1.2deg like every other live step (its -1.5deg is gone) */
    const last = rs[rs.length - 1], tilted = rs.filter((r) => r.rot !== "none");
    L.check(`${k}: the newest full step alone is tilted, 1.2deg its way`, tilted.length === 1 && tilted[0] === last && last.rot === (last.side === "me" ? "1.2deg" : "-1.2deg"), rs.map((r) => [r.status, r.role, r.rot]));
  }
  L.done(16);
});

test("T3 · the agent's seal beside the bubble with the inbound marker; no disc, no outbound marker", async ({ page }) => {
  test.skip(!on("T3"));
  const L = new Ledger("T3");
  await start(page, "T3");
  for (const k of ["partial", "full", "offer", "rr", "signed", "withdrew", "closed"]) {
    await card(page, k);
    if (mut("T3")) await css(page, ".k169 [data-k169='seal'] [data-k169='marker'] { display: none !important; }");
    const rs = await page.evaluate((c) => [...document.querySelectorAll<HTMLElement>(`${c} [data-qc152='thread'] > [data-qc152='msg']:not(.oc-note)`)].map((m) => {
      const t1 = m.classList.contains("k169-t"), seal = m.querySelector<HTMLElement>(":scope > [data-k169='seal']"), inSeal = m.querySelector<HTMLElement>("[data-qc152='glyph'] [data-k169='seal']");
      const mk = seal?.querySelector<HTMLElement>("[data-k169='marker']") ?? m.querySelector<HTMLElement>("[data-qc152='glyph'] [data-k169='marker']");
      const g = m.querySelector<HTMLElement>("[data-qc152='glyph']"), corner = !!g?.closest("[data-qc152='msg-date']");
      const svg = g?.querySelector<SVGElement>("svg");
      return { side: m.dataset.side, status: m.dataset.status, t1, seal: seal?.textContent ?? inSeal?.textContent ?? null, outside: !!seal, dir: mk?.dataset.dir ?? null, shown: !!mk && mk.offsetWidth > 0,
        live: m.classList.contains("k169-live") && !m.classList.contains("k169-lk-pass"),
        corner, w: svg ? Math.round(parseFloat(getComputedStyle(svg).width)) : null /* its own size: a rect would add the 1.2deg tilt */, disc: g ? getComputedStyle(g).backgroundColor : null, anyOut: !!m.querySelector("[data-k169='marker'][data-dir='out']") };
    }), CARD);
    for (const r of rs) {
      /* Thread lifecycle v2: the offer and the pass are thread bubbles too, their seal beside them; the glyph is 18px over
         the date, 24px in the live step's tile (a live pass keeps the plain column) */
      const gw = r.live ? 24 : 18;
      if (r.side === "them") L.check(`${k}: ${r.status}`, r.t1 && r.outside && r.dir === "in" && r.shown && r.corner && r.w === gw && /rgba\(0, 0, 0, 0\)/.test(r.disc ?? ""), r);
      else L.check(`${k}: yours`, r.t1 && !r.seal && !r.anyOut && r.corner && r.w === gw && /rgba\(0, 0, 0, 0\)/.test(r.disc ?? ""), r);
    }
  }
  L.done(16);
});

test("H1 · the header", async ({ page }) => {
  test.skip(!on("H1"));
  const L = new Ledger("H1");
  await start(page, "H1");
  const WORD: Record<string, string> = { queried: "Queried", partial: "Partial requested", full: "Full requested", offer: "Offer", closed: "Passed", rr: "Revise & resubmit", signed: "Signed" };
  const SINCE: Record<string, RegExp> = { queried: /^With the agent since \d/, partial: /^With you since \d/, full: /^With you since \d/, offer: /^With you since \d/, closed: /^Closed \d/, rr: /^With you since \d/, signed: /^Signed \d/ };
  for (const w of [1440, 1366]) {
    await page.setViewportSize({ width: w, height: 900 });
    for (const k of Object.keys(WORD)) {
      await card(page, k);
      const r = await page.evaluate((c) => {
        const band = document.querySelector<HTMLElement>(`${c} [data-qc152='band']`)!, cap = band.querySelector<HTMLElement>("[data-k169='capsule']");
        const word = band.querySelector<HTMLElement>("[data-qc152='band-word']"), disc = document.querySelector<HTMLElement>(`${c} .qc152-agent .qc152-disc`)!;
        const xs = [...band.querySelectorAll<HTMLElement>(".qc152-x")];
        return { inCap: !!cap && !!word && cap.contains(word), word: word?.textContent, seal: disc.offsetWidth, bg: cap ? getComputedStyle(cap).backgroundColor : null, r: cap ? getComputedStyle(cap).borderRadius : null,
          discs: xs.map((x) => [x.offsetWidth, x.offsetHeight, getComputedStyle(x).borderRadius]), since: document.querySelector<HTMLElement>(`${c} [data-k169='since']`)?.textContent ?? null,
          clear: cap && xs[0] ? xs[0].offsetLeft - (cap.closest<HTMLElement>("[data-qc164='track']")!.offsetLeft + cap.closest<HTMLElement>("[data-qc164='track']")!.offsetWidth) : null };
      }, CARD);
      L.check(`${w} ${k}: the capsule holds the name`, r.inCap && r.word === WORD[k] && /255, 255, 255/.test(r.bg ?? "") && r.r === "18px", r);
      L.check(`${w} ${k}: the seal is 56`, Math.abs(r.seal - 56) <= 1, r.seal);
      L.check(`${w} ${k}: the buttons are discs`, r.discs.length >= 3 && r.discs.every((d) => d[0] === d[1] && d[2] === "50%"), r.discs);
      L.check(`${w} ${k}: who has it`, SINCE[k].test(r.since ?? ""), r.since ?? "none");
      L.check(`${w} ${k}: the track clears the buttons`, (r.clear ?? -1) >= 0, r.clear ?? "none");
    }
  }
  L.done(70);
});

test("C1 · on an Offer, nothing on the tabs is the strip's navy, and it reads", async ({ page }) => {
  test.skip(!on("C1"));
  const L = new Ledger("C1");
  await start(page, "C1");
  for (const k of ["offer", "told", "signed"]) {
    await card(page, k);
    for (const t of ["agent", "materials", "notes"]) {
      await tab(page, t);
      if (mut("C1")) await css(page, "[data-k169='disc'][data-status='Offer'], [data-k169='disc'][data-status='Signed'], .k169 .nx-n { background: #2a3a52 !important; }");
      const r = await page.evaluate((c) => {
        const body = document.querySelector<HTMLElement>(`${c} [data-qc152='body']`)!;
        const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
        const lum = ([a, b, d]: number[]) => { const f = (x: number) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(a) + 0.7152 * f(b) + 0.0722 * f(d); };
        const ground = (e: Element): number[] => { for (let n: Element | null = e; n; n = n.parentElement) { const b = rgb(getComputedStyle(n).backgroundColor); if (b.length === 3 || b[3] > 0.99) return b; } return [255, 255, 255]; };
        const floor = lum([0xc9, 0xd0, 0xda]);
        /* the parts Part C names: discs, tiles, slips and notes (the seal, a marker and the full card's arrow are not stage colour) */
        const parts = [...body.querySelectorAll<HTMLElement>("[data-k169='disc'], .nx-box, .nx-items, .nx-list, .nx-n, .nx-nc")];
        const dark = parts.map((e) => ({ e: e.className, bg: getComputedStyle(e).backgroundColor })).filter((x) => { const b = rgb(x.bg); return (b.length === 3 || b[3] > 0.5) && lum(b) < floor - 0.001; });
        const words = parts.flatMap((p) => [p, ...p.querySelectorAll<HTMLElement>("*")]).filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim()) && e.offsetWidth > 0 && !e.closest("button:disabled") && !e.closest(".qc168-pen") && getComputedStyle(e).opacity !== "0");
        const poor = words.map((e) => { const a = lum(rgb(getComputedStyle(e).color)), b = lum(ground(e)); return { t: (e.textContent ?? "").slice(0, 24), c: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2), col: getComputedStyle(e).color }; }).filter((x) => x.c < 4.5);
        return { parts: parts.length, words: words.length, dark, poor };
      }, CARD);
      L.check(`${k} ${t}: nothing darker than #c9d0da`, r.parts > 0 && r.dark.length === 0, r.dark.length ? r.dark : `${r.parts} parts`);
      L.check(`${k} ${t}: every word at 4.5:1`, r.poor.length === 0, r.poor.length ? r.poor : `${r.words} words`);
    }
  }
  L.done(18);
});

test("C2 · the Materials groups follow what happened", async ({ page }) => {
  test.skip(!on("C2"));
  const L = new Ledger("C2");
  await start(page, "C2");
  const WANT: Record<string, string[]> = {
    queried: ["With your query:sent"], partial: ["With your query:sent", "For the partial:pending"], full: ["With your query:sent", "With the partial:sent", "For the full:pending"],
    offer: ["With your query:sent", "With the partial:sent", "With the full:sent"], closed: ["With your query:sent"], withdrew: ["With your query:sent"],
    rr: ["With your query:sent", "With the full:sent", "For the resubmission:pending"], resub: ["With your query:sent", "With the full:sent", "With the resubmission:sent"],
  };
  const COUNT: Record<string, string> = { queried: "3", partial: "5", full: "6", offer: "6", closed: "3", withdrew: "3", rr: "4", resub: "5" };
  for (const [k, want] of Object.entries(WANT)) {
    await card(page, k);
    await tab(page, "materials");
    const r = await page.evaluate((c) => ({
      groups: [...document.querySelectorAll<HTMLElement>(`${c} [data-qc158='group']`)].map((g) => `${[...g.querySelector("[data-qc158='heading']")!.childNodes].find((n) => n.nodeType === 3)?.textContent}:${g.hasAttribute("data-pending") ? "pending" : "sent"}`),
      dirs: [...document.querySelectorAll<HTMLElement>(`${c} [data-qc158='group'] [data-k169='marker']`)].map((m) => m.dataset.dir),
      lines: [...document.querySelectorAll<HTMLElement>(`${c} [data-k169='pend-line']`)].map((m) => m.textContent),
      count: document.querySelector<HTMLElement>(`${c} [data-tab='materials'] [data-k169='count']`)?.textContent ?? null,
    }), CARD);
    L.check(`${k}: groups`, JSON.stringify(r.groups) === JSON.stringify(want), r.groups);
    L.check(`${k}: markers`, JSON.stringify(r.dirs) === JSON.stringify(want.map((w) => (w.endsWith("pending") ? "in" : "out"))), r.dirs);
    L.check(`${k}: the line beneath, only where it is pending`, r.lines.length === want.filter((w) => w.endsWith("pending")).length, r.lines);
    L.check(`${k}: the tab's count`, r.count === COUNT[k], r.count ?? "none");
  }
  L.done(32);
});

test("D1 · the nib and the navy", async ({ page }) => {
  test.skip(!on("D1"));
  const L = new Ledger("D1");
  const NIB = "M12 5.2C14.5 7.9", STAR = "M12.00 2.40A2.78", EGG = /rgb\((197, 224, 216|238, 246, 243|169, 205, 194|127, 179, 165)\)/;
  await start(page, "D1");
  const read = (root: string) => page.evaluate(([root, NIB, STAR, EGG]) => {
    const els = [...document.querySelectorAll(`${root} *`)], egg = new RegExp(EGG);
    const paths = els.filter((e) => e.tagName.toLowerCase() === "path").map((e) => e.getAttribute("d") ?? "");
    return { nibs: paths.filter((d) => d.startsWith(NIB)).length, stars: paths.filter((d) => d.startsWith(STAR) || d.startsWith("M12.00 3.20A2.55")).length,
      egg: els.filter((e) => { const s = getComputedStyle(e); return egg.test(`${s.backgroundColor} ${s.backgroundImage} ${s.boxShadow} ${s.color} ${s.borderTopColor}`); }).length };
  }, [root, NIB, STAR, EGG.source]);
  for (const k of ["offer", "told", "signed"]) {
    await card(page, k);
    if (mut("D1")) await page.evaluate((c) => { const p = [...document.querySelectorAll(`${c} path`)].find((e) => (e.getAttribute("d") ?? "").startsWith("M12 5.2C")); p?.setAttribute("d", "M12.00 2.40A2.78 2.78 0 0 1 16 3Z"); }, CARD);
    const r = await read(CARD);
    L.check(`${k}: the card`, r.nibs > 0 && r.stars === 0 && r.egg === 0, r);
  }
  const strip = await page.evaluate((c) => { const b = document.querySelector<HTMLElement>(`${c} [data-qc152='band']`)!; return [getComputedStyle(b).backgroundColor, getComputedStyle(b).color]; }, CARD);
  L.check("the strip is navy, its ink cream", strip[0] === "rgb(42, 58, 82)" && strip[1] === "rgb(244, 238, 229)", strip);
  await page.locator(`${CARD} [data-qc149c='close']`).click();
  await page.waitForTimeout(700);
  for (const [n, path] of [["the list", ""], ["Responses", "/queries/responses"], ["the Dashboard", "/dashboard"], ["the Contact list", "/agents"], ["the To-do list", "/todo"], ["Analytics", "/queries/analytics"]] as const) {
    if (path) { await openRoute(page, path, VP); await page.waitForTimeout(2500); }
    const r = await read("body");
    L.check(`${n}: no star, no duck egg`, r.stars === 0 && r.egg === 0, r);
  }
  L.done(10);
});

test("D2 · the offer card, and the pass", async ({ page }) => {
  test.skip(!on("D2"));
  const L = new Ledger("D2");
  await start(page, "D2");
  /* Thread lifecycle v2 (L5, L6): live, the offer is the "Congratulations!" card with its picture to the left of the tile
     and its date in the tile; once a later step takes the focus (telling others, signing) it settles to one line */
  for (const [k, first, live] of [["offer", "Greg", true], ["told", "Tom", false], ["signed", "Sam", false]] as const) {
    await card(page, k);
    if (mut("D2")) await page.evaluate((c) => { const b = document.querySelector(`${c} .k169-offer [data-qc152='msg-title']`); if (b?.firstChild) b.firstChild.textContent = "Good news! "; document.querySelector(`${c} [data-k169='hawk']`)?.remove(); }, CARD);
    const r = await page.evaluate((c) => {
      const m = document.querySelector<HTMLElement>(`${c} .k169-offer`)!, t = m.querySelector<HTMLElement>("[data-qc152='msg-title']")!, hawk = m.querySelector<HTMLImageElement>("[data-k169='hawk']"), tile = m.querySelector<HTMLElement>("[data-k169='tile']");
      return { live: m.classList.contains("k169-live"), lead: t.firstChild?.textContent, text: t.textContent, line: t.querySelector(".k169-ot2")?.textContent ?? null, hawk: hawk ? [hawk.naturalWidth > 0, hawk.offsetWidth, getComputedStyle(hawk).borderRadius, hawk.offsetLeft + hawk.offsetWidth <= (tile?.offsetLeft ?? 0)] : null, font: getComputedStyle(t).font, date: tile?.querySelector(".k169-dt")?.textContent ?? null };
    }, CARD);
    if (live) {
      L.check(`${k}: live, the words`, r.live && r.lead === "Congratulations!" && r.line === `${first} offered to represent you`, r);
      L.check(`${k}: live, the hawk to the left of the tile`, !!r.hawk && r.hawk[0] && r.hawk[1] === 100 && r.hawk[2] === "50%" && r.hawk[3], r.hawk ?? "none");
      L.check(`${k}: live, the type and the date in the tile`, /600/.test(r.font) && /23px/.test(r.font) && !!r.date, [r.font, r.date]);
    } else {
      L.check(`${k}: settled, one line`, !r.live && r.text === `${first} offered to represent you` && r.line === null, r);
      L.check(`${k}: settled, no hawk, no tile`, !r.hawk && r.date === null, r);
      L.check(`${k}: settled, the 16px title`, /16px/.test(r.font), r.font);
    }
  }
  await card(page, "closed");
  const p = await page.evaluate((c) => { const m = document.querySelector<HTMLElement>(`${c} .k169-pass`)!, b = m.querySelector<HTMLElement>(".qc152-bx")!, t = m.querySelector<HTMLElement>("[data-qc152='msg-title']")!, s = getComputedStyle(b); return { live: m.classList.contains("k169-live"), bg: s.backgroundColor, bd: [s.borderTopWidth, s.borderTopColor], sh: s.boxShadow, rot: s.rotate, img: s.backgroundImage, f: getComputedStyle(t).fontSize, tile: !!m.querySelector("[data-k169='tile']"), pm: !!m.querySelector("[data-k169='postmark']"), words: /Congratulations/.test(document.querySelector(c)!.textContent ?? "") }; }, CARD);
  /* L7: a live pass is the Closed band with the Closed edge, no ink line, block, tile or tilt; the 19px title */
  L.check("the pass is plain grey", p.live && p.bg === "rgb(236, 234, 230)" && p.bd[0] === "1px" && p.bd[1] === "rgb(222, 219, 213)" && p.sh === "none" && p.rot === "none" && p.img === "none" && p.f === "19px" && !p.tile && !p.pm && !p.words, p);
  L.done(10);
});

test("E1 · every door opens the one card", async ({ page }) => {
  test.skip(!on("E1"));
  const L = new Ledger("E1");
  await start(page, "E1");
  const shared = async (name: string) => {
    const ok = await page.locator(`${CARD}`).first().waitFor({ timeout: 9000 }).then(() => true, () => false);
    const r = ok ? await page.evaluate((c) => { const e = document.querySelector<HTMLElement>(c)!; return { cls: e.className, capsule: !!e.querySelector("[data-k169='capsule']") }; }, CARD) : null;
    L.check(name, !!r && /\bk169\b/.test(r.cls) && r.capsule, r ?? "no card");
    const x = page.locator(`${CARD} [data-qc149c='close']`);
    if (await x.count()) { await x.first().click().catch(() => {}); await page.waitForTimeout(600); }
  };
  const soft = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log(`${name}: ${String(e).split("\n")[0]}`); } await shared(name); };
  await soft("the Queries list", () => page.evaluate(() => document.getElementById("query-row-q169-full")!.click()));
  await soft("a link (?q=)", () => openRoute(page, "/queries?q=q169-partial", VP));
  await soft("Birds-eye", async () => {
    await page.getByRole("button", { name: /Birds-eye/ }).or(page.getByRole("radio", { name: /Birds-eye/ })).or(page.getByRole("tab", { name: /Birds-eye/ })).first().click({ timeout: 6000 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { const b = document.querySelector<HTMLElement>("[data-dbw='bar'][data-st='Offer']")!; const r = b.getBoundingClientRect(); const o = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; for (const t of ["pointerdown", "pointerup", "click"]) b.dispatchEvent(new PointerEvent(t, { ...o, pointerId: 1 })); });
    await page.locator("[data-dbw='peek-open']").first().click({ timeout: 6000 });
  });
  await soft("Responses: the carousel", async () => { await openRoute(page, "/queries/responses", VP); await page.waitForTimeout(2000); await page.locator("[data-qc173='card']:not([data-preview])").first().click({ timeout: 8000 }); });
  await soft("Responses: the collection", () => page.locator("[aria-label$='Open the card.']:visible").first().click({ timeout: 8000 }));
  await soft("the Dashboard: With you", async () => { await openRoute(page, "/dashboard", VP); await page.waitForTimeout(2000); await page.locator("[data-d2='next-row']").first().click({ timeout: 8000 }); });
  /* the fixture's queries are another book's, so the feed shows none of them on this account: its own "Open query" buttons
     call the same door (Dash58 onOpen), which the "With you" row just used; pressed here when the account has an entry */
  await openRoute(page, "/dashboard", VP); await page.waitForTimeout(1500);
  const earlier = page.getByText("Show earlier").first();
  if (await earlier.count()) { await earlier.click(); await page.waitForTimeout(900); }
  const fold = page.locator("[data-df1='collapsed-toggle']:visible").first();
  if (await fold.count()) { await fold.click(); await page.waitForTimeout(600); }
  if (await page.locator("[data-df1='open-query']:visible, [data-df1='row-go']:visible").count()) await soft("the Dashboard: the feed", () => page.locator("[data-df1='open-query']:visible, [data-df1='row-go']:visible").first().click({ timeout: 6000 }));
  else console.log("E1: no feed entry about a query on this account");
  await soft("the Dashboard: Record a response", async () => {
    await openRoute(page, "/dashboard", VP); await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "Record a response" }).first().click({ timeout: 6000 });
    await page.waitForTimeout(1200);
    /* the journey is the header's own; its way to the card is "Open {first}'s card" once something is recorded, which this
       lock does not do (E1's journeys case records one on q169-queried and reads the card) */
    L.check("the Dashboard: Record a response opens its journey", await page.locator("[data-side-panel]:visible, .laq-panel:visible, [data-rar]:visible").count(), "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    await openRoute(page, "/queries?q=q169-queried", VP);
  });
  await soft("Search", async () => { await openRoute(page, "/dashboard", VP); await page.waitForTimeout(800); await page.keyboard.press("Meta+k"); await page.waitForTimeout(500); await page.keyboard.type("Ellery"); await page.waitForTimeout(1500); await page.getByRole("button", { name: /Open the query/ }).first().click({ timeout: 6000 }); });
  await soft("the agent card", async () => {
    await openCl26(page, VP);
    const row = page.locator(".aglist [data-cl26='row']", { hasText: "Ellery & Finch" }).first();
    await row.scrollIntoViewIfNeeded();
    await row.locator("[data-cl26='name']").click();
    await page.waitForTimeout(1200);

    await page.locator("[data-acv2='qbox']:visible").first().click({ timeout: 6000 });
  });
  /* the To-do desk draws the card itself, and its press opens the real one */
  await openRoute(page, "/todo", VP);
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: /^Start with/ }).first().click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const desk = await page.evaluate(() => { const e = document.querySelector<HTMLElement>(".tws-pvz [data-qc152='card']"); if (!e) return null; const b = e.querySelector<HTMLElement>("[data-qc152='body']")!, th = e.querySelector<HTMLElement>("[data-qc152='thread']")!; const last = [...th.children].filter((x) => x instanceof HTMLElement && !x.classList.contains("k169-wm")).pop() as HTMLElement; return { cls: e.className, card: e.offsetHeight, own: e.parentElement!.clientHeight, body: b.clientHeight, th: th.offsetHeight, disp: getComputedStyle(b).display, foot: th.offsetHeight - last.offsetTop - last.offsetHeight }; });
  L.check("the To-do desk's card", !!desk && /\bk169\b/.test(desk.cls), desk ?? "no card");
  L.check("the To-do desk's card: the newest is at its foot", !!desk && Math.abs(desk.card - desk.own) <= 1 && Math.abs(desk.th - desk.body) <= 1 && desk.foot <= 24, desk ?? "no card");
  await soft("the To-do desk's press", () => page.locator("[data-tws='preview']").first().click({ timeout: 6000 }));
  L.done(12);
});

test("E1b · Pip is the one card", async ({ page }) => {
  test.skip(!on("E1"));
  const L = new Ledger("E1");
  const flags = (a: string) => execSync(`node tests/e2e/guideFlags.mjs --page queries ${a}`, { encoding: "utf8", timeout: 60_000, killSignal: "SIGKILL" }).trim().split("\n").pop()!;
  const was = flags("");
  flags(`--restore '${JSON.stringify({ seen: true })}'`);
  await start(page, "E1");
  await page.locator("[data-pck='pill']:visible").first().click();
  await page.locator("[data-pck='popover']").waitFor({ timeout: 5000 });
  await page.locator("[data-pck='item'][data-k='resp'] > button").click();
  await page.waitForTimeout(1500);
  await page.locator("[data-qc139='practice'], #query-row-practice-pip, [data-k='practice']").first().waitFor({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>("[data-qcv='row']")].find((x) => x.getBoundingClientRect().height > 0 && /Pip Ledger/.test(x.textContent ?? "")); e?.click(); });
  await page.waitForTimeout(3200);
  const r = await page.evaluate((c) => { const e = document.querySelector<HTMLElement>(c); return e ? { cls: e.className, tag: e.querySelector("[data-qc139='ptag']")?.textContent ?? null, pens: e.querySelectorAll(".qc168-pen").length, door: !!e.querySelector("[data-door='resp']") } : null; }, CARD);
  await page.screenshot({ path: `${DIR}/captures/pip.png` });
  flags(`--restore '${was}'`);
  L.check("Pip", !!r && /\bk169\b/.test(r.cls) && r.tag === "PRACTICE" && r.pens === 0 && r.door, r ?? "no card");
  L.done(1);
});

test("E1c · a journey over the card: the new event, the earlier reply, the new stage", async ({ page }) => {
  test.skip(!on("E1"));
  const L = new Ledger("E1");
  await start(page, "E1");
  const state = () => page.evaluate((c) => { const e = document.querySelector<HTMLElement>(c); if (!e) return null; const ms = [...e.querySelectorAll<HTMLElement>("[data-qc152='thread'] > [data-qc152='msg']")]; return { k169: e.classList.contains("k169"), word: e.querySelector("[data-qc152='band-word']")?.textContent, cap: !!e.querySelector("[data-k169='capsule'] [data-qc152='band-word']"), band: getComputedStyle(e.querySelector("[data-qc152='band']")!).backgroundColor, roles: ms.map((m) => `${m.dataset.status ?? m.dataset.kind}:${m.dataset.k169Role ?? "-"}`) }; }, CARD);
  /* Mark full sent */
  await card(page, "full");
  await page.locator(`${CARD} [data-qc152='reply-btn']`).click(); await page.waitForTimeout(1200);
  await page.locator("[data-cj='root'] [data-cj='went-ask']").click(); await page.waitForTimeout(600);
  await page.locator("[data-cj='root'] [data-cj='sent-at'][data-k='today']").click(); await page.waitForTimeout(600);
  await page.locator("[data-cj='root'] [data-cj='slider'] .sa-wk-unkbtn").click(); await page.waitForTimeout(400);
  await page.locator("[data-cj='root'] [data-cj='go']").click(); await page.waitForTimeout(1300);
  await page.screenshot({ path: `${DIR}/captures/journey-send-review.png` });
  const pv = await page.evaluate(() => { const e = document.querySelector<HTMLElement>("[data-cj='root'] [data-qc154='card'][data-k169='preview']"); if (!e) return null; const cap = e.querySelector<HTMLElement>("[data-k169='capsule']")!, hd = e.querySelector<HTMLElement>("[data-qc154='band']")!; return { word: cap?.textContent, fits: hd.scrollWidth <= hd.clientWidth + 1, label: e.querySelectorAll("[data-pc3='label']").length }; });
  L.check("the review's preview card takes the new header", !!pv && pv.word === "Full sent" && pv.fits && pv.label === 0, pv ?? "no preview");
  await page.locator("[data-cj='root'] [data-cj='save']").click();
  await page.locator("[data-cj='root'][data-step='done']").waitFor({ timeout: 45_000 });
  await page.locator("[data-cj='root'] [data-cj='done-btn']").click(); await page.waitForTimeout(2500);
  const s = await state();
  await page.screenshot({ path: `${DIR}/captures/journey-send-after.png` });
  L.check("after Mark full sent: the card moved on", !!s && s.k169 && s.cap && s.word === "Full sent" && s.roles[s.roles.length - 1] === "Full Sent:now" && s.roles[s.roles.length - 2] === "Full Requested:past", s ?? "no card");
  /* Record a response: the full asked for, on a query whose partial went */
  await card(page, "psent");
  /* RE-POINTED (v169.1): on a gone-quiet card this door is in the strip's ⋯ */
  await page.locator(`${CARD} [data-qc168='band-more']`).click(); await page.waitForTimeout(400);
  await page.locator("[data-act='replied']").click(); await page.waitForTimeout(1400);
  const R = (k: string) => page.locator(`[data-rar='${k}']`).or(page.locator(`[data-rr='${k}']`)).first();
  await page.locator("[data-rar='kind'][data-k='fr'], [data-rr2='kind'][data-k='fr']").first().click({ timeout: 8000 }).catch(async () => { await page.getByRole("button", { name: /full manuscript/i }).first().click({ timeout: 6000 }); });
  await page.waitForTimeout(600);
  await page.locator("[data-rar='when-opt'][data-k='today']").first().click(); await page.waitForTimeout(600);
  await R("asked-go").click(); await page.waitForTimeout(600);
  await page.locator("[data-rar='opt-row'][data-k='no'] > button, [data-rar='opt-row'][data-k='none'] > button").first().click({ timeout: 6000 }).catch(async () => { await page.locator("[data-rar='opt-row'] > button").last().click(); });
  await page.waitForTimeout(700);
  for (let i = 0; i < 4 && !(await page.locator("[data-rar='record']:visible").count()); i++) { await page.locator("[data-rar='sent-go']:visible, [data-rar='go']:visible, [data-rar$='-go']:visible").last().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(800); }
  await page.screenshot({ path: `${DIR}/captures/journey-record-review.png` });
  await page.locator("[data-rar='record']").first().click();
  await page.waitForTimeout(3500);
  await page.locator("[data-rar='open-card']").first().click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(3200);
  const t = await state();
  await page.screenshot({ path: `${DIR}/captures/journey-record-after.png` });
  L.check("after Record a response: the old reply goes quiet, the new one is in focus", !!t && t.k169 && t.word === "Full requested" && t.roles.includes("Partial Requested:past") && t.roles[t.roles.length - 1] === "Full Requested:now", t ?? "no card");
  seed169();
  L.done(3);
});

test("M1 · reduced motion: nothing animates on open or on save", async ({ browser }) => {
  test.skip(!on("M1"));
  const L = new Ledger("M1");
  const ctx = await browser.newContext({ storageState: await (async () => (await import("node:fs")).readdirSync("tests/e2e/.auth").map((f) => `tests/e2e/.auth/${f}`)[0])().catch(() => undefined) as string | undefined, reducedMotion: "reduce", viewport: VP, baseURL: process.env.SA_E2E_BASE_URL });
  const page = await ctx.newPage();
  await arm(page, "M1");
  await openQc169(page, VP);
  await page.emulateMedia({ reducedMotion: "reduce" });
  if (mut("M1")) await css(page, ".k169 .qc152-th > * { animation: k169In 5s both !important; }");
  const anims = () => page.evaluate((c) => { const e = document.querySelector<HTMLElement>(c); return e ? document.getAnimations().filter((a) => { const t = (a.effect as KeyframeEffect | null)?.target; return !!t && e.contains(t) && a.playState === "running"; }).map((a) => (a as CSSAnimation).animationName ?? "waapi") : ["no card"]; }, CARD);
  for (const k of STAGES) {
    await page.evaluate((i) => document.getElementById(`query-row-${i}`)?.click(), `q169-${k}`);
    await page.locator(`${CARD}[data-id='q169-${k}']`).waitFor({ timeout: 9000 });
    const a = [...(await anims()), ...(await (page.waitForTimeout(120), anims()))];
    L.check(`${k}: on open`, a.length === 0, a.length ? a : "none");
    L.check(`${k}: no arrival class`, !(await page.locator(`${CARD}.k169-play`).count()), "");
  }
  /* a save: the writer's nudge-free path — a note through the writing box, then a step's date through its pencil is the same
     landing; here a material is removed from a group and undone in the same run */
  await page.evaluate(() => document.getElementById("query-row-q169-full")?.click());
  await page.locator(`${CARD}[data-id='q169-full']`).waitFor();
  await page.locator(`${CARD} [data-tab='materials']`).click();
  await page.waitForTimeout(400);
  await page.evaluate((c) => (document.querySelector<HTMLElement>(`${c} [data-qc168-k^='grp:']`))?.click(), CARD);
  await page.waitForTimeout(400);
  await page.evaluate((c) => (document.querySelector<HTMLElement>(`${c} .qc168-mx`))?.click(), CARD);
  await page.waitForTimeout(200);
  await page.evaluate((c) => (document.querySelector<HTMLElement>(`${c} .qc168-tc.k`))?.click(), CARD);
  await page.locator(`${CARD} [data-qc1522='toast']`).waitFor({ timeout: 15_000 }).catch(() => {});
  L.check("the save landed", await page.locator(`${CARD} [data-qc1522='toast']`).count(), "");
  const b = (await anims()).filter((x) => x !== "qc168-in");
  L.check("on save", b.length === 0, b.length ? b : "none");
  await page.locator(`${CARD} [data-qc1522='undo']`).click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await ctx.close();
  L.done(11);
});
