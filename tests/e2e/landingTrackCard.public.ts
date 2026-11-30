/**
 * Landing track card v1 (ref design-refs/landing-track-card-v1) on the rendered page, at 1512 and 1280 (desktop) and
 * 390 (phone). No sign-in.
 *
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/landingTrackCard.public.ts --project=public
 *
 * LT-1 the pile is whole: every card and the hawk inside the screen and the frame's paint room, nothing clipped.
 * LT-2 each back card's band shows above the front card, its word included.
 * LT-3 at every beat the front card shows the baked word, badge, band colour (the table's) and footer; it then loops.
 * LT-4 reduced motion: the end state, and nothing moving.
 * LT-6 at every beat, and at rest, the hawk's drawn pixels clear the footer button and the quote.
 * LT-5 scrolled away, it holds where it was; seen again, it carries on.
 */
import { test, expect, Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { TRACK_FOOT, TRACK_STAGES, TRACK_STORY } from "../../src/marketing/trackCard";

const OUT = "reports/landing-track-card-v1";
const SIZES = [{ name: "1512", width: 1512, height: 950, frame: ".mk-trkd" }, { name: "1280", width: 1280, height: 800, frame: ".mk-trkd" }, { name: "390", width: 390, height: 844, frame: ".mk-trk" }] as const;
test.describe.configure({ timeout: 180_000 });

const open = async (page: Page, s: typeof SIZES[number], reduce = false) => {
  await page.setViewportSize({ width: s.width, height: s.height });
  if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(`${s.frame} .mk-qc-pile`)).toBeAttached();
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  await page.evaluate((f) => { const el = document.querySelector(f)!, r = el.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - (innerHeight - r.height) / 2, behavior: "instant" as ScrollBehavior }); }, s.frame);
  await page.waitForTimeout(400);
};
/** What the front card says now. The band's newest layer is the colour it is going to. */
const read = (page: Page, frame: string) => page.evaluate((f) => {
  const q = (s: string) => document.querySelector<HTMLElement>(`${f} .mk-qc-front ${s}`);
  const w = q('[data-hc="word"]')!, layers = document.querySelectorAll<HTMLElement>(`${f} .mk-qc-front .mk-qc-bl`), l = layers[layers.length - 1];
  const cs = getComputedStyle(l), wf = getComputedStyle(w);
  return { stage: document.querySelector<HTMLElement>(`${f} .mk-qc-pile`)!.dataset.stage ?? "", story: document.querySelector<HTMLElement>(`${f} .mk-qc-pile`)!.dataset.story ?? "",
    word: w.firstChild?.textContent ?? "", zs: w.querySelectorAll(".mk-qc-zz b").length, font: `${wf.fontFamily} ${wf.fontWeight} ${wf.fontSize}`,
    dir: q(".mk-qc-dir")?.dataset.dir ?? null, badge: q(".mk-qc-dir") ? getComputedStyle(q(".mk-qc-dir")!).backgroundColor : null,
    colour: cs.backgroundColor, image: cs.backgroundImage, opacity: cs.opacity, layers: layers.length, foot: q('[data-hc="foot"]')!.innerText.replace(/\s+/g, " ").trim(), day: q('[data-hc="day"]')!.dataset.n };
}, frame);
/** How far the hawk's drawn pixels stand from the footer button and from the quote's bubble, in CSS px (0 = covering). The
    cards are turned, so each box is tested in its own frame; the hawk is read pixel by pixel, not as his square. */
const clearance = (page: Page, frame: string) => page.evaluate(async (f) => {
  const img = document.querySelector<HTMLImageElement>(`${f} .mk-trk-hawk`)!; await img.decode();
  const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext("2d")!; g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data, hr = img.getBoundingClientRect();
  const pts: number[][] = []; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 40) pts.push([hr.left + hr.width * (x + .5) / c.width, hr.top + hr.height * (y + .5) / c.height]);
  const front = document.querySelector<HTMLElement>(`${f} [data-hc="front"]`)!, pile = document.querySelector<HTMLElement>(`${f} .mk-qc-pile`)!;
  const o = pile.parentElement!.getBoundingClientRect();
  const M = new DOMMatrix([1, 0, 0, 1, o.left, o.top]).multiply(new DOMMatrix(getComputedStyle(pile).transform)).translate(front.offsetLeft, front.offsetTop).multiply(new DOMMatrix(getComputedStyle(front).transform));
  const scale = Math.hypot(M.a, M.b), inv = M.inverse(), local = pts.map(([x, y]) => new DOMPoint(x, y).matrixTransform(inv));
  const turn = Math.atan2(M.b, M.a);
  const gap = (e: Element | null) => {
    if (!e) return null;
    /* its box in the card's own frame: the centre maps straight back, the size is its layout size */
    const r = e.getBoundingClientRect(), m = new DOMPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2).matrixTransform(inv);
    const w = (e as HTMLElement).offsetWidth / 2, h = (e as HTMLElement).offsetHeight / 2;
    return Math.round(Math.min(...local.map((p) => Math.hypot(Math.max(0, Math.abs(p.x - m.x) - w), Math.max(0, Math.abs(p.y - m.y) - h)))) * scale * 10) / 10;
  };
  const q = front.querySelector('[data-hc="quote"]'), msgs = [...front.querySelectorAll<HTMLElement>('[data-hc="msg"]')].filter((m) => m.offsetParent);
  return { points: pts.length, turn, button: gap(front.querySelector('[data-hc="btn"]')), quote: gap(q instanceof HTMLElement && q.offsetParent ? q.closest(".mk-qc-bw") : null), newest: gap(msgs.length ? msgs[msgs.length - 1].querySelector(".mk-qc-bw") : null) };
}, frame);
const CLEAR = 4;
const shot = async (page: Page, frame: string, name: string) => {
  const r = await page.evaluate((f) => { const b = document.querySelector(f)!.closest(".mk-frow, .mk-wl-feat")!.getBoundingClientRect(); return { x: 0, y: Math.max(0, b.top), width: innerWidth, height: Math.min(innerHeight, b.bottom) - Math.max(0, b.top) }; }, frame);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: r });
};
/** A CSS colour or background, as this browser computes it. */
const computed = (page: Page, bg: string) => page.evaluate((b) => { const d = document.createElement("div"); d.style.background = b; document.body.appendChild(d); const c = getComputedStyle(d), r = { colour: c.backgroundColor, image: c.backgroundImage }; d.remove(); return r; }, bg);

for (const s of SIZES) {
  test(`LT-1/2/4 · ${s.name}: whole, the backs showing, still under reduced motion`, async ({ page }) => {
    mkdirSync(OUT, { recursive: true });
    await open(page, s, true);
    const g = await page.evaluate((f) => {
      const fr = document.querySelector(f)!, box = (e: Element) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
      const row = box(fr.closest(".mk-frow, .mk-wl-feat")!), cards = ["front", "back1", "back2"].map((k) => ({ k, ...box(fr.querySelector(`[data-hc="${k}"]`)!) })), hawk = box(fr.querySelector(".mk-trk-hawk")!);
      /* what is really on top at each back card's word and band: pointer events are off, so the hit test needs them on */
      const st = document.createElement("style"); st.textContent = `${f} .mk-qc-pile, ${f} .mk-qc-pile * { pointer-events: auto !important }`; document.head.appendChild(st);
      const seen = ["back1", "back2"].map((k) => {
        const c = fr.querySelector(`[data-hc="${k}"]`)!, band = c.querySelector(".mk-qc-band")!, w = c.querySelector('[data-hc="word"]')!;
        const hit = (x: number, y: number) => { const e = document.elementFromPoint(x, y); return !!e && band.contains(e); };
        const wr = w.getBoundingClientRect(), n = 24; let on = 0; for (let i = 0; i < n; i++) if (hit(wr.left + wr.width * (i + .5) / n, wr.top + wr.height / 2)) on++;
        /* the band's visible share, sampled over its box in the card's own (turned) frame */
        const m = new DOMMatrixReadOnly(getComputedStyle(c).transform), pm = new DOMMatrixReadOnly(getComputedStyle(fr.querySelector(".mk-qc-pile")!).transform);
        const o = (fr.querySelector(".mk-trk-card") as HTMLElement).getBoundingClientRect(), el = c as HTMLElement, bh = (band as HTMLElement).offsetHeight;
        let vis = 0, all = 0; for (let x = 12; x < 528; x += 12) for (let y = 12; y < 8 + bh; y += 6) {
          const X = el.offsetLeft + m.a * x + m.c * y, Y = el.offsetTop + m.b * x + m.d * y; all++;
          if (hit(o.left + pm.a * X + pm.e, o.top + pm.d * Y + pm.f)) vis++;
        }
        return { k, word: on / n, share: vis / all };
      });
      st.remove();
      const pb = fr.getBoundingClientRect();
      const body = fr.querySelector(".mk-qc-front .mk-qc-body")!.getBoundingClientRect(), last = [...fr.querySelectorAll('.mk-qc-front [data-hc="msg"]')].pop()!.getBoundingClientRect();
      return { row, frame: { l: pb.left, t: pb.top, r: pb.right, b: pb.bottom }, cards, hawk, seen, vw: innerWidth, hscroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, anims: document.getAnimations().filter((a) => { const t = (a.effect as KeyframeEffect).target; return !!t && fr.contains(t); }).length, lastInBody: last.bottom <= body.bottom + 12 };
    }, s.frame);
    const end = await read(page, s.frame), clear = await clearance(page, s.frame);
    console.log(`LT-6 ${s.name} end`, JSON.stringify(clear));
    expect(clear.points, "the hawk was read").toBeGreaterThan(1000);
    expect(clear.button, "the hawk clears the footer button").toBeGreaterThanOrEqual(CLEAR);
    expect(clear.quote, "the hawk clears the quote").toBeGreaterThanOrEqual(CLEAR);
    writeFileSync(`${OUT}/geometry-${s.name}.json`, JSON.stringify({ ...g, end, clear }, null, 1));
    await shot(page, s.frame, `after-${s.name}-end`);
    console.log(`LT-1 ${s.name}`, JSON.stringify({ frame: g.frame, cards: g.cards, hawk: g.hawk, seen: g.seen, hscroll: g.hscroll }));
    for (const b of [...g.cards, g.hawk]) {
      expect(b.l, "inside the screen's left").toBeGreaterThanOrEqual(0); expect(b.r, "inside the screen's right").toBeLessThanOrEqual(g.vw);
      expect(b.t, "inside the section's top").toBeGreaterThanOrEqual(g.row.t); expect(b.b, "inside the section's foot").toBeLessThanOrEqual(g.row.b);
      expect(Math.max(g.frame.l - b.l, b.r - g.frame.r, g.frame.t - b.t, b.b - g.frame.b), "inside the frame's paint room").toBeLessThanOrEqual(60);
    }
    expect(g.hscroll, "no sideways scroll").toBeLessThanOrEqual(0);
    for (const b of g.seen) { expect(b.word, `${b.k}: its word shows`).toBeGreaterThanOrEqual(.95); expect(b.share, `${b.k}: its band shows`).toBeGreaterThan(.2); }
    expect(g.anims, "nothing animates under reduced motion").toBe(0);
    expect(g.lastInBody, "the newest message is in view").toBe(true);
    expect([end.day, end.word, end.dir, end.story]).toEqual(["110", "Full requested", "in", ""]);
    await page.waitForTimeout(2500);
    expect(await read(page, s.frame), "still, three seconds on").toEqual(end);
  });

  test(`LT-3/5 · ${s.name}: the journey, beat by beat, and round again`, async ({ page }) => {
    await open(page, s);
    const seen: Record<string, unknown>[] = [];
    for (const [i, b] of TRACK_STORY.entries()) {
      /* the day comes from the count, the stage lands with it, the footer last */
      const f = TRACK_FOOT[b.stage];
      await expect.poll(async () => { const r = await read(page, s.frame); return r.stage === b.stage && r.foot.startsWith(f.title); }, { timeout: 25_000, intervals: [60], message: `${b.stage} lands` }).toBe(true);
      await page.waitForTimeout(950);
      const r = await read(page, s.frame), want = TRACK_STAGES[b.stage], bg = await computed(page, want.band);
      const clear = await clearance(page, s.frame); console.log(`LT-6 ${s.name} ${i + 1}`, JSON.stringify(clear));
      expect(clear.button, "the hawk clears the footer button").toBeGreaterThanOrEqual(CLEAR);
      if (b.msg?.quote) expect(clear.quote, "the hawk clears the quote").toBeGreaterThanOrEqual(CLEAR);
      seen.push({ beat: i, ...r, clear }); await shot(page, s.frame, `after-${s.name}-${i + 1}-${b.stage}`);
      expect(r.word).toBe(want.word); expect(r.dir, "badge").toBe(want.dir); expect(r.zs, "z's").toBe(b.stage === "quiet" ? 3 : 0);
      if (want.dir) expect(r.badge, "navy badge").toBe("rgb(42, 58, 82)");
      expect(r.colour, "band colour").toBe(bg.colour); expect(r.image, "band fade").toBe(bg.image);
      expect([r.opacity, r.layers], "the crossfade has settled").toEqual(["1", 1]);
      expect(r.font).toMatch(/^"Special Elite".* 400 19px$/);
      const line = await page.evaluate((fr) => getComputedStyle(document.querySelector(`${fr} .mk-qc-front [data-hc="btn"]`)!).boxShadow, s.frame);
      expect(line, "the quiet button's outline").toBe(f.primary ? "none" : "rgb(42, 58, 82) 0px 0px 0px 1.5px inset");
      expect(r.foot).toBe(`${f.title} ${f.line} ${f.button}`);
      if (i === 1) {
        /* LT-5: away, it holds; back, it carries on. */
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })); await page.waitForTimeout(500);
        const a = await read(page, s.frame); await page.waitForTimeout(3000); const c = await read(page, s.frame);
        expect(c, "held while away").toEqual(a); expect(a.stage).not.toBe("fullRequested");
        await page.evaluate((fr) => { const el = document.querySelector(fr)!, x = el.getBoundingClientRect(); window.scrollTo({ top: x.top + scrollY - (innerHeight - x.height) / 2, behavior: "instant" as ScrollBehavior }); }, s.frame);
      }
    }
    expect(Number((await read(page, s.frame)).day)).toBe(110);
    writeFileSync(`${OUT}/beats-${s.name}.json`, JSON.stringify(seen, null, 1));
    await expect.poll(async () => (await read(page, s.frame)).stage, { timeout: 15_000, message: "and it loops" }).toBe("queried");
  });
}
