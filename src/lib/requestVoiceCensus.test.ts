/**
 * Asked again v1 · Part 2 — THE CENSUS: a request, send or stage line built outside the one voice (lib/requestVoice,
 * lib/stageWords) fails the build.
 *
 * It reads every non-test source file under src/, comments stripped, for on-screen words that name a request ("asked
 * for a partial", "asked for your full", "asked you to revise"), the send that answers one ("Send {A} your partial",
 * "Send your full") or a request stage ("Partial requested", "Full asked for"). The stored enum values
 * ("Partial Requested", capital R) are data, not words, and are not counted; nor is a request RATE ("3 of 10 asked for
 * more"), which counts queries and words no request.
 *
 * `ALLOW` is a RATCHET: the matches each file still holds, each group with its reason. A file may only lose them. Stage A
 * (Part 2) routed the brief's own surfaces through the voice; Stage B (Part 2b) routed the rest — every stage-name table
 * through lib/stageWords (`stageName`, the stored stage), every send and request sentence through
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
    expect(v.requestMatsChips(more, "Greg")).toEqual(["The next 50 pages"]); /* v1.2: no `from` = the next N */
    expect(v.requestMatsChips(none, "Greg")).toEqual(["Greg didn’t say what"]);
    expect(v.requestMatsChips(first, "Greg")).toEqual([]);
    expect(v.stageName("Partial Requested")).toBe("Partial requested"); /* v1.2: no "More requested" — the stored stage */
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
    expect(sw.stageName("Partial Requested", sw.STAGE_ASKED as never)).toBe("Partial asked");
  });

  /* Asked again v1.2 · Part 4 — every surface that renders a request for more reads the saved range (lib/howMuchMore) */
  it("v1.2: the thread step, the To-do row and the desk read the saved range", async () => {
    const v = await import("./requestVoice");
    const h = await import("./howMuchMore");
    const S = (await import("../types")).QueryStatus;
    const st = (id: string, status: string, d: number, extra: Record<string, unknown> = {}) =>
      ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(Date.UTC(2026, 6, d, 12)).toISOString(), ...extra } });
    const before = h.sentSoFar([st("a0", S.QUERIED, 1), st("a1", S.PARTIAL_SENT, 2, { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] })]);
    const range = { kind: "partial" as const, more: true, mats: [{ kind: "sample" as const, unit: "pages" as const, n: 50, from: 11, fromUnit: "page" as const }, { kind: "synopsis" as const }] };
    /* the thread step's chips and its quiet line */
    expect(v.requestMatsChips(range, "Greg", h.againOf(before))).toEqual(["Pages 11 to 60", "Synopsis, again"]);
    expect(v.requestMatsChips(range, "Greg")).toEqual(["Pages 11 to 60", "Synopsis"]);
    expect(h.requestInAll(range.mats, before, 86000)).toBe("60 of about 344 pages in all");
    expect(h.requestInAll(range.mats, before, null)).toBeNull();
    /* v1's wording is gone: "The next", never "Next" or "First" */
    expect(v.requestMatsChips({ ...range, mats: [{ kind: "sample", unit: "chapters", n: 3 }] }, "Greg")).toEqual(["The next 3 chapters"]);
    expect(v.requestMatsChips({ ...range, mats: [{ kind: "sample", unit: "words", n: 5000 }] }, "Greg")).toEqual(["The next 5,000 words"]);
    expect(v.requestMatsChips({ ...range, mats: [{ kind: "sample", unit: "chapters", n: 3, from: 1, fromUnit: "chapter" }] }, "Greg")).toEqual(["Up to chapter 3"]);
    /* the To-do row's second line */
    expect(v.sendRowLine(range, "Greg Lane")).toBe("Greg Lane · Pages 11 to 60, synopsis");
    expect(v.sendRowLine({ ...range, mats: [] }, "Greg Lane")).toBe("Greg Lane");
    expect(v.sendRowLine({ ...range, more: false }, "Greg Lane")).toBe("Greg Lane");
    /* the desk's panel, read back from the step */
    const ans = h.answersOfRequest(range.mats, before);
    expect(ans).toMatchObject({ mode: "next", unit: "pages", n: 50, syn: true });
    expect(h.howMuchMore({ first: "Greg", sent: before, wordCount: 86000, ...ans! }).big).toBe("Greg will have 60 of about 344 pages");
    const { HmmPanel } = await import("../components/queries/centre/QcHowMuchMore");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const React = await import("react");
    const r = h.howMuchMore({ first: "Greg", sent: before, wordCount: 86000, ...ans! });
    expect(renderToStaticMarkup(React.createElement(HmmPanel, { r, first: "Greg", once: true }))).toContain("Once sent, Greg will have 60 of about 344 pages");
  });
  it("v1.2: the send desk starts on the asked range and keeps where it starts when it saves", () => {
    const send = readFileSync("src/components/queries/centre/cjSend.tsx", "utf8");
    expect(send).toMatch(/const next = typeof samp\?\.from === "number" && samp\.from >= 1 \? samp\.from/);
    expect(send).toMatch(/n: s\.wsamp\.amt, \.\.\.wfrom, versionId/);
    const desk = readFileSync("src/components/todo/ws/WsJourneyDesks.tsx", "utf8");
    expect(desk).toMatch(/<HmmPanel [^>]*once data="desk-panel"/);
    expect(readFileSync("src/components/todo/ws/TodoWorkspace.tsx", "utf8")).toMatch(/sub=\{moreRowLine\(t\)\}/);
    expect(readFileSync("src/components/queries/centre/qcCardView.ts", "utf8")).toMatch(/requestMatsChips\(r, F1, before \? againOf\(before\) : null\)/);
  });
});

/*
 * The 16 Dec ruling — A STAGE LOOKED UP BY STATUS. One query's stage, or one step's in a history, is named through
 * lib/stageWords `stageName` (the stored stage, v1.2); a stage named in general keeps the stored name.
 * This fails on any `STAGE_NAME[…]` / `STAGE_WORDS[…]` looked up by a value (a cast included) outside lib/stageWords,
 * beyond the exact count each file below holds. A constant key (`STAGE_WORDS[QueryStatus.FULL_REQUESTED]`) builds a
 * register table and is not a lookup. Not caught: a surface's own table keyed by status (`STEP_WORD[s]`).
 *   rule 2 — a stage in general: a filter, a group heading, a chart or tally category, a picker that sets a stage
 *   rule 3 — neither clearly one query nor clearly general (each says what it shows)
 */
const LOOKUP = /\b(?:STAGE_NAME|STAGE_WORDS)\b(?:\s+as\s+[^)]*\))?\s*\[(?!\s*QueryStatus\.[A-Z_]+\s*\])/g;
const LOOKUP_ALLOW: Record<string, { n: number; rule: 2 | 3; shows: string }> = {
  "src/components/Queries.tsx": { n: 1, rule: 2, shows: "the applied stage filter's chip" },
  "src/components/queries/centre/QcWorkspace.tsx": { n: 1, rule: 2, shows: "the Stage filter button, naming the stage filtered on" },
  "src/components/todo/ToDoPage.tsx": { n: 1, rule: 2, shows: "the To-do v2 board's stage facet and filter value" },
  "src/components/onboarding/v9/DeckQuestions.tsx": { n: 1, rule: 2, shows: "the import deck's stage picker" },
  "src/lib/qcCalView.ts": { n: 3, rule: 2, shows: "the calendar list's stage group headings (live and closed)" },
  "src/lib/qc150.ts": { n: 1, rule: 2, shows: "Birds-eye's stage group heading" },
  "src/lib/qcBirdsDrawer.ts": { n: 1, rule: 2, shows: "the Birds-eye drawer's stage group heading" },
  "src/lib/qcSummary.ts": { n: 2, rule: 2, shows: "the Query Centre's stage filter options and its filter sentence" },
  "src/lib/importSummary.ts": { n: 1, rule: 2, shows: "the import summary's count per stage" },
  "src/components/queries/phone/EditQueryPhone.tsx": { n: 1, rule: 2, shows: "the phone's 'add a stage' picker" },
  "src/components/letters/v5/LettersV5.tsx": { n: 1, rule: 3, shows: "a stage pill given a status only" },
  "src/components/emailImport/EmailDropPhone.tsx": { n: 2, rule: 3, shows: "a step read out of a dropped email, not yet saved (name and its tick's label)" },
  "src/components/queries/centre/QcQueryCard149.tsx": { n: 1, rule: 3, shows: "the four-step stage track, given a status only" },
  "src/components/queries/centre/PhonePreviewCard.tsx": { n: 1, rule: 3, shows: "the logging journey's preview of the stage about to be saved" },
  "src/components/queries/centre/cjReopen.tsx": { n: 1, rule: 3, shows: "the stage a closed query goes back to on reopening ('It goes back to …')" },
  "src/components/shared/agentRowParts.tsx": { n: 1, rule: 3, shows: "an agent row's stage, given a status only" },
  "src/components/todo/v2/V2Rows.tsx": { n: 1, rule: 3, shows: "a To-do v2 row's stage, given a status only" },
  "src/components/phone/pages/ResponsesPhone.tsx": { n: 1, rule: 3, shows: "the stage a reply asked for (its answer), not the query's" },
  "src/components/onboarding/ScatterSettleLoader.tsx": { n: 1, rule: 3, shows: "an import row being read, before it is a query" },
  "src/lib/importTimeline.ts": { n: 1, rule: 3, shows: "an import step's tile, given a status only" },
  "src/lib/birdsWorld.ts": { n: 1, rule: 3, shows: "the phone Birds-eye sheet's steps, worded 'Partial asked for' (a swap would read 'More asked for')" },
  "src/lib/contactBook.ts": { n: 1, rule: 3, shows: "the contact book's step word, given a status only" },
  "src/lib/qc153.ts": { n: 1, rule: 3, shows: "standWords: fed both history spans and bare statuses" },
  "src/lib/deskBirds.ts": { n: 1, rule: 3, shows: "the desk Birds-eye peek and tooltip, given a status only" },
  "src/lib/analyticsV21.ts": { n: 2, rule: 3, shows: "what an analytics row's first reply was, given statuses only" },
  "src/lib/dashTaskCard.ts": { n: 1, rule: 3, shows: "a send card's request step when the history holds no dated request" },
  "src/lib/contactRow254.ts": { n: 1, rule: 3, shows: "a contact row's one-line stage, given a status only" },
  "src/lib/deskBars.ts": { n: 1, rule: 3, shows: "a desk bar's past piece in its tooltip" },
};

describe("Asked again v1 — the 16 Dec ruling: a stage looked up by status", () => {
  it("only the allowlisted general (rule 2) and listed (rule 3) sites look a stage's name up by status", () => {
    const files = execSync("git ls-files src", { encoding: "utf8" }).trim().split("\n")
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f) && !/^src\/test\//.test(f) && f !== "src/lib/stageWords.ts");
    const found: Record<string, number> = {};
    for (const f of files) {
      const n = (strip(readFileSync(f, "utf8")).match(LOOKUP) ?? []).length;
      if (n) found[f] = n;
    }
    expect(found).toEqual(Object.fromEntries(Object.entries(LOOKUP_ALLOW).map(([f, a]) => [f, a.n])));
  });
  it("the allowlist holds 13 rule-2 and 20 rule-3 sites", () => {
    const sum = (r: 2 | 3) => Object.values(LOOKUP_ALLOW).filter((a) => a.rule === r).reduce((t, a) => t + a.n, 0);
    expect([sum(2), sum(3)]).toEqual([13, 20]);
  });
  it("the pattern catches a lookup by value and a cast, and passes a constant key", () => {
    const hits = (src: string) => (src.match(LOOKUP) ?? []).length;
    expect(hits("STAGE_NAME[r.status]")).toBe(1);
    expect(hits("(STAGE_NAME as Record<string, string>)[c.status]")).toBe(1);
    expect(hits("STAGE_WORDS[s]")).toBe(1);
    expect(hits("STAGE_WORDS[QueryStatus.FULL_REQUESTED]")).toBe(0);
  });
});

