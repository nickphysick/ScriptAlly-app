/**
 * Asked again v1 · Part 2 — THE CENSUS: a request, send or stage line built outside the one voice (lib/requestVoice,
 * lib/stageWords) fails the build.
 *
 * It reads every non-test source file under src/, comments stripped, for on-screen words that name a request ("asked
 * for a partial", "asked for your full", "asked you to revise"), the send that answers one ("Send {A} your partial",
 * "Send your full") or a request stage ("Partial requested", "Full asked for", "More requested"). The stored enum values
 * ("Partial Requested", capital R) are data, not words, and are not counted; nor is a request RATE ("3 of 10 asked for
 * more"), which counts queries and words no request.
 *
 * `ALLOW` is a RATCHET: the matches each file still holds, each group with its reason. A file may only lose them. Stage A
 * (Part 2) routed the brief's own surfaces through the voice; Stage B (Part 2b) routed the rest — every stage-name table
 * through lib/stageWords (`stageName`, which says "More requested"), every send and request sentence through
 * lib/requestVoice.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {}, app: {}, handleFirestoreError: () => {}, OperationType: {} }));
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

type Kind = "ask" | "send" | "stage";
const PAT: [Kind, RegExp][] = [
  ["ask", /asked (?:for|you to) (?:a partial|the partial|your full|the full|revise)/g],
  ["send", /Send (?:\$\{[^}]+\} )?(?:your|the) (?:partial|full|revision)\b/g],
  ["stage", /["'`](?:Partial|Full) (?:requested|asked(?: for)?|req\.)["'`]|["'`]More requested["'`]/g],
];
const VOICE = /^src\/lib\/(requestVoice|stageWords)\.ts$/;
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

/* What Stage B (Part 2b) did not route, each with its reason. Nothing else may word a request, a send or a stage. */
const ALLOW: Record<string, Partial<Record<Kind, number>>> = {
  /* THE RESPONSE PICKERS and the words they save: Part 3 rebuilds these choices (asked for the full manuscript, asked
     for more; no partial once a partial is sent), so they are changed there, not swapped here */
  "src/components/Queries.tsx": { stage: 2 },
  "src/components/RecordResponseModal.tsx": { stage: 4 },
  "src/components/queries/centre/QcQueryCard149.tsx": { ask: 2 },
  "src/components/queryActions/journeys/ResponseJourney.tsx": { stage: 4 },
  "src/components/todo/ws/wsFlows.tsx": { ask: 2 },
  "src/lib/composerChips.ts": { stage: 2 },
  "src/lib/queryActions/respondSave.ts": { stage: 2 },
  "src/lib/responseDraft.ts": { stage: 2 },
  /* DATA, NOT WORDS: a parser from a stored label to its stage, and a type union with its value */
  "src/components/TimelineDot.tsx": { stage: 2 },
  "src/lib/bookVersions.ts": { stage: 4 },
  /* PRODUCT COPY ABOUT A STAGE, NOT ABOUT A QUERY: help, the glossary, a sample note, the marketing site's mock card */
  "src/components/help/HelpHome.tsx": { stage: 1 },
  "src/content/help/articles.ts": { stage: 2 },
  "src/lib/glossary.ts": { stage: 2 },
  "src/components/todo/noteboardExamples.ts": { ask: 1 },
  "src/marketing/landingCopy.ts": { send: 2 },
  "src/marketing/trackCard.ts": { ask: 4, stage: 2 },
  /* WORDED DIFFERENTLY FROM THE VOICE: routing them would change their copy, which a mechanical swap may not do */
  "src/components/todo/ws/WsJourneyDesks.tsx": { ask: 1 }, /* "asked you to revise and send it again." */
  "src/lib/contactV24.ts": { ask: 2 }, /* "asked for the partial." / "asked for the full." */
  "src/lib/emailImport.ts": { ask: 2 }, /* "The agent has asked for the full — …" */
  "src/lib/qc1511.ts": { send: 2 }, /* "Send {name} the full" */
  "src/lib/qcBirdsEye.ts": { send: 3 }, /* "Send {name} the partial {when}." */
  "src/lib/todoBuckets.ts": { send: 2 }, /* "Send your full manuscript" */
  "src/lib/analyticsV24.ts": { ask: 1 }, /* a dated fact in prose: "They asked for the full on {date} and offered …" */
  /* A COUNT, NOT A REQUEST: Versions' aria label counts replies of each kind */
  "src/components/versions/v9/V9Steps.tsx": { ask: 1 },
};

describe("Asked again v1 — the census: one voice for requests, sends and stages", () => {
  it("no file builds a request, send or stage line outside the voice beyond what the ratchet allows", () => {
    const files = execSync("git ls-files src", { encoding: "utf8" }).trim().split("\n")
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f) && !/\/test\//.test(f) && !VOICE.test(f));
    const over: string[] = [];
    const seen: Record<string, Partial<Record<Kind, number>>> = {};
    for (const f of files) {
      const s = strip(readFileSync(f, "utf8"));
      for (const [k, re] of PAT) {
        const n = (s.match(new RegExp(re.source, "g")) ?? []).length;
        if (!n) continue;
        (seen[f] ??= {})[k] = n;
        const may = ALLOW[f]?.[k] ?? 0;
        if (n > may) over.push(`${f}: ${n} ${k} line(s), ${may} allowed — word it through lib/requestVoice`);
      }
    }
    expect(over).toEqual([]);
    /* the ratchet only tightens: an entry that no longer matches comes out */
    const stale = Object.entries(ALLOW).flatMap(([f, v]) => Object.entries(v).filter(([k, n]) => (seen[f]?.[k as Kind] ?? 0) < (n as number)).map(([k]) => `${f} ${k}`));
    expect(stale).toEqual([]);
  });

  it("the voice words every line in the Part 2 table", async () => {
    const v = await import("./requestVoice");
    const more = { kind: "partial" as const, more: true, mats: [{ kind: "sample" as const, unit: "pages" as const, n: 50 }], askedMs: Date.UTC(2026, 10, 18, 12), changedMs: null };
    const none = { ...more, mats: [] };
    const first = { kind: "partial" as const, more: false, mats: [], askedMs: Date.UTC(2026, 5, 28, 12), changedMs: null };
    const changed = { ...first, mats: [{ kind: "sample" as const, unit: "pages" as const, n: 30 }, { kind: "synopsis" as const }], changedMs: Date.UTC(2026, 6, 2, 12) };
    expect(v.requestRowTitle(first, "Greg")).toBe("Greg asked for a partial");
    expect(v.requestRowTitle({ kind: "full", more: false }, "Greg")).toBe("Greg asked for your full manuscript");
    expect(v.requestRowTitle(more, "Greg")).toBe("Greg asked for more");
    expect(v.requestMatsChips(more, "Greg")).toEqual(["Next 50 pages"]);
    expect(v.requestMatsChips(none, "Greg")).toEqual(["Greg didn’t say what"]);
    expect(v.requestMatsChips(first, "Greg")).toEqual([]);
    expect(v.stageName("Partial Requested", { open: { more: true, status: "Partial Requested" as never } })).toBe("More requested");
    expect(v.stageName("Partial Requested", { open: { more: false, status: "Partial Requested" as never } })).toBe("Partial requested");
    expect(v.sendTaskTitle(more, "partial", "Greg")).toBe("Send Greg more"); /* ruling 14 Dec: one title, never "more pages" */
    expect(v.sendTaskTitle(none, "partial", "Greg")).toBe("Send Greg more");
    expect(v.sendTaskTitle(first, "partial", "Greg")).toBe("Send Greg your partial");
    expect(v.sendTaskTitle(null, "full", "Greg")).toBe("Send Greg your full");
    expect(v.hawkLine(more, "Greg")).toBe("Greg wants to read more.");
    expect(v.hawkLine(first, "Greg")).toBeNull();
    expect(v.deskAskLine(more, "Greg")).toBe("Greg asked for the next 50 pages on 18 Nov.");
    expect(v.deskAskLine(none, "Greg")).toBe("Greg asked on 18 Nov and didn’t say what to send.");
    expect(v.deskAskLine(first, "Greg")).toBe("Greg asked for a partial on 28 Jun.");
    expect(v.deskAskLine(changed, "Greg")).toBe("Greg asked on 28 Jun, and changed it to 30 pages and a synopsis on 2 Jul.");
    expect(v.changedFlag(changed)).toBe("Changed 2 Jul");
    expect(v.moreSentTitle(more, "Greg")).toBe("You sent Greg more");
    expect(v.moreSentTitle(none, "Greg")).toBe("You sent Greg more");
    expect(v.feedRequestLine(more, "Greg", false)).toBe("Greg asked for more");
    expect(v.feedRequestLine(more, "Greg", true)).toBeNull();
    /* Stage B's forms */
    expect(["partial", "full", "rr"].map((k) => v.sendNextWords(null, k as never))).toEqual(["Send your partial", "Send your full", "Send your revision"]);
    expect(v.sendNextWords(more, "partial")).toBe("Send more");
    expect(["partial", "full", "rr"].map((k) => v.sendTheWords(null, k as never))).toEqual(["Send the partial", "Send the full", "Send the revision"]);
    expect(v.sendTheWords(more, "full")).toBe("Send more");
    expect(["partial", "full", "rr"].map((k) => v.askedTail(null, k as never))).toEqual([" asked for a partial", " asked for the full manuscript", " asked you to revise and resubmit"]);
    expect(v.askedTail(more, "partial")).toBe(" asked for more");
    expect(v.askedTailShort(null, "full")).toBe(" asked for the full");
    const sw = await import("./stageWords");
    expect([sw.STAGE_ASKED["Partial Requested" as never], sw.STAGE_ASKED_FOR["Full Requested" as never], sw.STAGE_REQ_DOT["Partial Requested" as never], sw.STAGE_REQ["Full Requested" as never]]).toEqual(["Partial asked", "Full asked for", "Partial req.", "Full req"]);
    expect(sw.stageName("Partial Requested", { open: { more: true, status: "Partial Requested" } }, sw.STAGE_ASKED as never)).toBe("More requested");
  });
});
