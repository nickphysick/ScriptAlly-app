/**
 * Asked again v1.2 · Part 1 — NO "MORE REQUESTED". A query's stage is always named by its stored stage: after a send, a
 * request for more reads "Partial requested" ("Full requested" when a full went). The thread keeps its own words
 * ("{Agent} asked for more", lib/requestVoice); only the stage label changed.
 *
 * Two locks: the one label (`stageName`) returns the stored name for every request stage in every register; and no
 * source file outside the tests carries the words "More requested" as a string the page could render.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { QueryStatus } from "../types";
import { stageName, STAGE_WORDS, STAGE_REQ, STAGE_ASKED, STAGE_ASKED_FOR, STAGE_REQ_DOT } from "./stageWords";
import * as stageWords from "./stageWords";

const S = QueryStatus;
const ROOT = path.resolve(__dirname, "..");
function sources(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) sources(p, out);
    else if (/\.(tsx?|css)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}
/* the words as something a page could show: a string or template literal, or JSX text */
const RENDERED = /(["'`])More requested\b[^"'`\n]*\1|>\s*More requested\s*</i;

describe("Asked again v1.2 · Part 1 — a request's stage is its stored stage", () => {
  it("Greg's history: the request after the partial went is \"Partial requested\", as the first was", () => {
    const h = [S.QUERIED, S.PARTIAL_REQUESTED, S.PARTIAL_SENT, S.PARTIAL_REQUESTED];
    expect(h.map((s) => stageName(s))).toEqual(["Queried", "Partial requested", "Partial sent", "Partial requested"]);
  });
  it("a full asked for after the full went (or a resubmission) is \"Full requested\"", () => {
    expect(stageName(S.FULL_REQUESTED)).toBe("Full requested");
  });
  it("every register names the request stages by its own stored words", () => {
    for (const words of [STAGE_REQ, STAGE_ASKED, STAGE_ASKED_FOR, STAGE_REQ_DOT]) {
      for (const s of [S.PARTIAL_REQUESTED, S.FULL_REQUESTED] as const) expect(stageName(s, { ...STAGE_WORDS, ...words })).toBe(words[s]);
    }
  });
  it("the label takes no query and no history, and stageWords exports nothing for \"more\"", () => {
    expect(stageName.length).toBeLessThanOrEqual(1); /* status, then an optional register */
    expect(Object.keys(stageWords).filter((k) => /more/i.test(k))).toEqual([]);
  });
  it("no surface renders \"More requested\" (any string, template or JSX text in src/, tests aside)", () => {
    const hits = sources(ROOT).filter((f) => RENDERED.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(ROOT, f));
    expect(hits).toEqual([]);
  });
});
