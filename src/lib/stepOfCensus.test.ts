/**
 * Thread truth lock v1 · Part 3 — THE CENSUS. Every lookup of a step by its kind goes through `firstStepOf` /
 * `latestStepOf` (src/lib/stepOf.ts), so "which one?" is a ruling that can be read and grepped. A `.find`, `.findIndex`,
 * `.findLast`, `[...x].reverse().find`, `.filter(kind)…[0] / .pop() / .at(-1)` or `.lastIndexOf(QueryStatus.X)` that picks a
 * step by its status, activity type, event key or kind fails here. Not step lookups (Intl parts, constants, query rows,
 * packages, sample data, twin pairing by time) are named below with the reason; add one only with its reason.
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { firstStepOf, latestStepOf, firstStepIndex, latestStepIndex } from "./stepOf";

const ROOT = join(__dirname, "..", "..");
const R1 = /(?:\[\.\.\.[\w.]+\]\.reverse\(\))?\.(?:find|findIndex|findLast|findLastIndex)\(\s*\(?\s*(\w+)\b[^=\n]*=>[^;]{0,200}?(?:\b\1\.(?:data\.|derivable\.)?(?:resultingStatus|activityType|eventKey|status|type)\b|\bresultingStatus\b|\b\1\.kind\s*===\s*"(?:nudge|reply|told)")/g;
const R2 = /\.filter\(\s*\(?\s*(\w+)\b[^=\n]*=>[^;]{0,220}?(?:\b\1\.(?:data\.)?(?:resultingStatus|activityType|eventKey|status)\b|\b\1\.kind\s*===\s*"(?:nudge|reply|told)"|\.has\(\1\.kind\))[^;]{0,200}?(?:\)\s*\[0\]|\)\.at\(-1\)|\)\.pop\(\)|\.sort\([^;]{0,120}?\)(?:\[0\]|\.pop\(\)))/g;
const R3 = /\.lastIndexOf\(\s*QueryStatus\./g;

/** file → the text a permitted match starts with, and why it is not a step lookup */
const NOT_A_STEP: { file: string; starts: string; why: string }[] = [
  { file: "src/components/onboarding/SmartImportReview.tsx", starts: ".find((q) => q.status", why: "a query row, not a step" },
  { file: "src/components/versions/v2Bits.tsx", starts: ".find((x) => x.type", why: "Intl formatToParts" },
  { file: "src/lib/qcStrip.ts", starts: ".find((x) => x.type", why: "Intl formatToParts" },
  { file: "src/lib/queryingGoals.ts", starts: ".find((x) => x.type", why: "Intl formatToParts" },
  { file: "src/lib/yourNotes.ts", starts: ".find((p) => p.type", why: "Intl formatToParts" },
  { file: "functions/src/foundingContributions.ts", starts: ".find((p) => p.type", why: "Intl formatToParts" },
  { file: "src/lib/importTimeline.ts", starts: ".findIndex((t) => t.type", why: "the STRIP_EVENT_TYPES constant" },
  { file: "src/lib/manuscriptShelf.ts", starts: ".find((c) => !c.closed && c.status", why: "count buckets" },
  { file: "src/lib/packageMetrics.ts", starts: ".find((p) => p.id === id", why: "a package, not a step" },
  { file: "src/lib/phonePages.ts", starts: ".find((x) => x.status", why: "sample data" },
  { file: "src/lib/photoImport.ts", starts: ".findIndex((p) => p.status", why: "photo pages" },
  { file: "src/lib/qc153.ts", starts: ".find((s) => s.startMs === ms", why: "matches by time, not kind" },
  { file: "src/lib/qcThread152.ts", starts: ".findIndex((x) => !!x.status", why: "inserts by stage rank" },
  { file: "src/components/Queries.tsx", starts: ".filter((x) => !x.kind && x.status && !gone.has(", why: "the last status-bearing step left, of any kind" },
  { file: "src/components/phone/qsheet/StepEditSheet.tsx", starts: ".filter((x) => !x.kind && x.status && !gone.has(", why: "the last status-bearing step left, of any kind" },
  { file: "src/components/dashboard/v58/Dash58.tsx", starts: ".find((a) => a.activityType", why: "the manuscript-added event, one per manuscript" },
  { file: "scripts/task-audit.mts", starts: "", why: "the audit pairs twins and reads both orders on purpose (read-only)" },
];

const walk = (d: string): string[] => readdirSync(join(ROOT, d)).flatMap((f) => {
  const p = `${d}/${f}`;
  if (statSync(join(ROOT, p)).isDirectory()) return f === "test" || f === "node_modules" ? [] : walk(p);
  return /\.(ts|tsx|mts)$/.test(f) && !/\.(test|spec)\.|\.d\.ts$/.test(f) ? [p] : [];
});

function census(): string[] {
  const out: string[] = [];
  for (const f of [...walk("src"), ...walk("functions/src"), ...walk("scripts")]) {
    if (f === "src/lib/stepOf.ts") continue;
    const s = readFileSync(join(ROOT, f), "utf8");
    for (const re of [R1, R2, R3]) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(s))) {
        const hit = m[0].replace(/^\[\.\.\.[\w.]+\]\.reverse\(\)/, "");
        if (NOT_A_STEP.some((x) => x.file === f && hit.startsWith(x.starts))) continue;
        out.push(`${f}:${s.slice(0, m.index).split("\n").length}  ${m[0].replace(/\s+/g, " ").slice(0, 120)}`);
      }
    }
  }
  return out;
}

describe("Thread truth lock v1 · Part 3 — the step census", () => {
  it("every lookup of a step by its kind goes through firstStepOf / latestStepOf", () => {
    expect(census()).toEqual([]);
  });

  it("the census sees each written-out form (so a green census means something)", () => {
    const forms = [
      "const a = log.find((e) => e.resultingStatus === QueryStatus.OFFER);",
      "const b = [...steps].reverse().find((x) => x.status === QueryStatus.REJECTED && !x.kind);",
      "const c = feed.filter((x) => x.activityType === ActivityType.NUDGE_SENT).pop();",
      "const d = rows.filter((r) => r.status === QueryStatus.QUERIED).sort((p, q) => p.t - q.t)[0];",
      "const e = spans.findIndex((s) => s.status === e.status);",
      "const f = evs.map((e) => e.type).lastIndexOf(QueryStatus.FULL_SENT);",
      "const g = steps.find((x) => x.kind === \"told\");",
    ];
    for (const src of forms) {
      const hit = [R1, R2, R3].some((re) => { re.lastIndex = 0; return re.test(src); });
      expect(hit, src).toBe(true);
    }
  });

  it("every permitted exception still exists (a stale one would hide a new lookup in its file)", () => {
    for (const x of NOT_A_STEP.filter((y) => y.starts)) {
      const s = readFileSync(join(ROOT, x.file), "utf8");
      expect(s.includes(x.starts), `${x.file}: ${x.starts}`).toBe(true);
    }
  });

  it("the helpers: first is the arrival, latest is the step acted on, in the order given", () => {
    const t = [{ s: "Q", n: 1 }, { s: "PR", n: 2 }, { s: "PS", n: 3 }, { s: "PR", n: 4 }];
    expect(firstStepOf(t, (x) => x.s === "PR")?.n).toBe(2);
    expect(latestStepOf(t, (x) => x.s === "PR")?.n).toBe(4);
    expect(firstStepIndex(t, (x) => x.s === "PR")).toBe(1);
    expect(latestStepIndex(t, (x) => x.s === "PR")).toBe(3);
    expect(latestStepOf(t, (x) => x.s === "X")).toBeUndefined();
    expect(firstStepIndex(t, (x) => x.s === "X")).toBe(-1);
    expect(latestStepIndex([], () => true)).toBe(-1);
  });
});
