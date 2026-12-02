/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5, Phase E — the in-app writing is gone and stays gone: the desk (LetterEditor, WriteRail, the day-one
 * textarea, Upload a file, the guard bar and beforeunload, Copy the text, "Show what changed", the sent-letter text lock),
 * letterDiff, and the desk-only helpers. queryLetters.css stays: Submission packages imports it.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(f) ? [p] : [];
});

describe("v5: the letter desk is retired", () => {
  it("its files are gone", () => {
    for (const f of ["src/components/letters/LetterDesk.tsx", "src/lib/letterDiff.ts"]) expect(existsSync(f), f).toBe(false);
  });
  it("nothing in src/ names its parts", () => {
    const files = walk("src").filter((f) => !f.endsWith("qlv5Retired.test.ts"));
    expect(files.length).toBeGreaterThan(500);
    const hits = files.filter((f) => /\b(LetterEditor|WriteRail|LetterDesk|letterDiff|bracketGaps|packageLetterDiffers|changedLine|openingParas)\b/.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });
  it("the page has no writing, upload, copy or leave-the-tab guard", () => {
    const page = ["src/components/letters/QueryLettersPage.tsx", "src/components/letters/v5/LettersV5.tsx", "src/components/letters/v5/LetterJourneys.tsx"].map((f) => readFileSync(f, "utf8")).join("\n");
    expect(page).not.toMatch(/beforeunload|clipboard|contentDraft\s*[:=]|Upload a file|Copy the text|Show what changed|SENT_LOCKED/);
  });
  it("letterBits keeps only what search reads", () => {
    const bits = readFileSync("src/components/letters/letterBits.tsx", "utf8");
    expect(bits).toMatch(/export const fmtDay/);
    expect(bits).toMatch(/export const plural/);
    expect([...bits.matchAll(/^export /gm)]).toHaveLength(2);
  });
  it("queryLetters.css stays, because Submission packages imports it", () => {
    expect(readFileSync("src/components/SubmissionPackages.tsx", "utf8")).toContain('import "./letters/queryLetters.css"');
    expect(readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8")).not.toContain("queryLetters.css");
  });
});
