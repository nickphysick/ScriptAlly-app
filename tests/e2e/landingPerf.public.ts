/**
 * The landing page's "Every query tracked" card, kept light (landing perf fix v1, 1 Nov): PERF-1 … PERF-4,
 * measured on a PRODUCTION build served locally (the `public` project, no sign-in).
 *
 *   npx vite build && npx vite preview --host 127.0.0.1 --port 4471 --strictPort
 *   SA_E2E_BASE_URL=http://127.0.0.1:4471 npx playwright test --project=public landingPerf
 *
 * RE-POINTED (landing track card v1, 30 Nov): the story loops, so "at rest" is its six-second hold
 * (`data-story="hold"`). PERF-5, which compared the October card with its own reference, is retired with that card.
 *
 * ⚠️ EACH LOCK ASSERTS ITS POPULATION OR ITS POSITIVE CONTROL FIRST, so none can pass on an empty set.
 */
import { test, expect, Page, BrowserContext } from "@playwright/test";

test.describe.configure({ timeout: 180_000 });

const LAYOUTS = [
  { name: "desk", vp: { width: 1440, height: 900 }, dsf: 2, frame: ".mk-trkd", maxLayers: 60 },
  { name: "phone", vp: { width: 390, height: 844 }, dsf: 3, frame: ".mk-trk", maxLayers: 40 },
] as const;

async function open(ctx: BrowserContext, frame: string) {
  const page = await ctx.newPage();
  await page.route(/googletagmanager\.com|google-analytics\.com/, (r) => r.abort());
  await page.goto("/");
  await expect(page.locator(frame)).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  return page;
}
const centre = (page: Page, frame: string) => page.evaluate((f) => {
  const el = document.querySelector(f)!, r = el.getBoundingClientRect();
  window.scrollTo({ top: r.top + scrollY - (innerHeight - r.height) / 2, behavior: "instant" as ScrollBehavior });
}, frame);
/** Wait for the story to rest: the hold at its end. */
const rest = async (page: Page, frame: string) => {
  await page.waitForSelector(frame + ' [data-story="hold"]', { timeout: 120_000 });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(700);
};
const inFrame = (page: Page, frame: string) => page.evaluate((f) => {
  const fr = document.querySelector(f)!;
  return document.getAnimations().filter((a) => { const t = (a.effect as KeyframeEffect | null)?.target; return !!t && fr.contains(t); }).map((a) => ({
    state: a.playState, fill: (a.effect as KeyframeEffect).getTiming().fill, infinite: (a.effect as KeyframeEffect).getTiming().iterations === Infinity,
  }));
}, frame);

for (const L of LAYOUTS) {
  test.describe(`${L.name} ${L.vp.width}×${L.vp.height}`, () => {
    test.use({ viewport: L.vp, deviceScaleFactor: L.dsf });

    test("PERF-1 · after the story rests, few compositor layers", async ({ context }) => {
      const page = await open(context, L.frame);
      const cdp = await context.newCDPSession(page);
      let layers: { width: number; height: number }[] = [];
      cdp.on("LayerTree.layerTreeDidChange", (e: { layers?: { width: number; height: number }[] }) => { if (e.layers) layers = e.layers; });
      /* ⚠️ ENABLED AFTER THE PAGE LOADS: enabled before, no event ever arrives in this Chromium. */
      await cdp.send("DOM.enable"); await cdp.send("LayerTree.enable");
      await centre(page, L.frame); await rest(page, L.frame);
      await page.evaluate(() => window.scrollBy(0, 1)); await page.waitForTimeout(600);
      const day = await page.evaluate((f) => document.querySelector<HTMLElement>(`${f} [data-hc="front"] [data-hc="day"]`)?.dataset.n, L.frame);
      console.log(`PERF-1 ${L.name}`, JSON.stringify({ layers: layers.length, day }));
      expect(layers.length, "the layer tree was read").toBeGreaterThan(3);
      expect(day, "the story ran to its end").toBe("110");
      expect(layers.length, `composited layers ≤ ${L.maxLayers}`).toBeLessThanOrEqual(L.maxLayers);
    });

    test("PERF-2 · at load, with the row off screen, nothing in the frame is animating", async ({ context }) => {
      const page = await open(context, L.frame);
      await page.waitForTimeout(1500);
      const r = await page.evaluate((f) => ({ top: document.querySelector(f)!.getBoundingClientRect().top, vh: innerHeight }), L.frame);
      expect(r.top, "the row starts below the first screen").toBeGreaterThan(r.vh);
      const a = await inFrame(page, L.frame);
      console.log(`PERF-2 ${L.name}`, JSON.stringify({ inFrame: a.length }));
      expect(a.length).toBe(0);
      /* The positive control: once seen, the story does animate. */
      await centre(page, L.frame); await page.waitForTimeout(2500);
      const started = await page.evaluate((f) => Number(document.querySelector<HTMLElement>(`${f} [data-hc="front"] [data-hc="day"]`)?.dataset.n ?? 0), L.frame);
      expect((await inFrame(page, L.frame)).length + started > 1, "the story starts once seen").toBe(true);
    });

    test("PERF-3 · no finished animation keeps filling, and nothing loops off screen", async ({ context }) => {
      const page = await open(context, L.frame);
      await centre(page, L.frame); await page.waitForTimeout(4000);
      const playing = await inFrame(page, L.frame);
      expect(playing.length, "the positive control: the story is animating").toBeGreaterThan(0);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })); await page.waitForTimeout(500);
      const away = (await inFrame(page, L.frame)).filter((a) => a.infinite && a.state === "running");
      await centre(page, L.frame); await rest(page, L.frame);
      const atRest = await inFrame(page, L.frame);
      const filled = atRest.filter((a) => a.state === "finished" && a.fill !== "none");
      console.log(`PERF-3 ${L.name}`, JSON.stringify({ playing: playing.length, infiniteRunningAway: away.length, atRest: atRest.length, finishedFilled: filled.length }));
      expect(away.length, "no infinite animation runs with the frame out of view").toBe(0);
      expect(filled.length, "no finished animation keeps a fill").toBe(0);
    });

    if (L.name === "desk") test("PERF-4 · the pile root's box lies within the frame (±24px)", async ({ context }) => {
      const page = await open(context, L.frame);
      await page.waitForTimeout(600);
      const r = await page.evaluate((f) => {
        const a = document.querySelector(f)!.getBoundingClientRect(), b = document.querySelector(f + " .mk-qc-pile")!.getBoundingClientRect();
        return { frame: [a.left, a.top, a.right, a.bottom], root: [b.left, b.top, b.right, b.bottom] };
      }, L.frame);
      console.log("PERF-4", JSON.stringify(r));
      expect(r.root[2] - r.root[0], "the root has a box").toBeGreaterThan(100);
      expect(r.root[0], "left").toBeGreaterThanOrEqual(r.frame[0] - 24);
      expect(r.root[1], "top").toBeGreaterThanOrEqual(r.frame[1] - 24);
      expect(r.root[2], "right").toBeLessThanOrEqual(r.frame[2] + 24);
      expect(r.root[3], "bottom").toBeLessThanOrEqual(r.frame[3] + 24);
    });
  });
}
