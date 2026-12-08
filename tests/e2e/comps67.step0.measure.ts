/**
 * Comparable titles v67 — Step 0: Query letters, Versions and Submission packages shot BEFORE the build
 * (reports/comps-v67/step0/), the subject of R12 (comps67.measure.ts shoots them again after and compares pixel for pixel).
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps67.step0.measure.ts`. Writes nothing to the database.
 */
import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { seed } from "./comps46Lib";
import { prepShots, shootPage, SHOT_PAGES, SHOT_SIZES } from "./comps67Shots";

const DIR = process.env.CP67_SHOT_DIR || "reports/comps-v67/step0";
test.describe.configure({ mode: "serial" });
/* the same fixture R12 shoots over: v46's seed (its manuscript is the active one) */
test.beforeAll(() => { seed(); });
for (const vp of SHOT_SIZES) {
  test(`CP67 step 0 shots at ${vp.width}`, async ({ page }) => {
    test.setTimeout(240_000);
    mkdirSync(DIR, { recursive: true });
    await prepShots(page);
    for (const p of SHOT_PAGES) {
      const s = await shootPage(page, p, vp);
      expect(s, `${p.name} rendered at ${vp.width}`).not.toBeNull();
      writeFileSync(`${DIR}/${p.name}-${vp.width}-top.png`, s!.top);
      writeFileSync(`${DIR}/${p.name}-${vp.width}-foot.png`, s!.foot);
    }
  });
}
