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
 * `ALLOW` is a RATCHET: the matches each file still holds. A file may only lose them. Stage A (Part 2) routed the brief's
 * own surfaces through the voice; Stage B (Part 2b) routes the rest, and what is left here is listed in the report with
 * its reason.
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

const ALLOW: Record<string, Partial<Record<Kind, number>>> = {
  "src/components/Dashboard.tsx": {"stage":2},
  "src/components/Queries.tsx": {"stage":6},
  "src/components/RecordResponseModal.tsx": {"stage":4},
  "src/components/StatusPill.tsx": {"ask":1},
  "src/components/TimelineDot.tsx": {"stage":2},
  "src/components/dashboard/fortnightEvents.ts": {"stage":2},
  "src/components/help/HelpHome.tsx": {"stage":1},
  "src/components/manuscripts/JourneyPane.tsx": {"stage":2},
  "src/components/phone/birds/BirdsSheets.tsx": {"stage":2},
  "src/components/queries/centre/QcQueryCard149.tsx": {"ask":2},
  "src/components/queries/centre/QcSteps170.tsx": {"stage":2},
  "src/components/queryActions/journeys/CloseJourney.tsx": {"stage":2},
  "src/components/queryActions/journeys/OfferJourney.tsx": {"send":2},
  "src/components/queryActions/journeys/ResponseJourney.tsx": {"stage":4},
  "src/components/queryActions/journeys/SentJourney.tsx": {"stage":2},
  "src/components/queryActions/journeys/common.ts": {"stage":2},
  "src/components/reading-pane/QueryTimeline.tsx": {"stage":2},
  "src/components/responses/RspCarousel.tsx": {"stage":2},
  "src/components/todo/noteboardExamples.ts": {"ask":1},
  "src/components/todo/ws/WsJourneyDesks.tsx": {"ask":2},
  "src/components/todo/ws/useWsCore.ts": {"send":3},
  "src/components/todo/ws/wsFlows.tsx": {"ask":4},
  "src/components/versions/v9/V9Steps.tsx": {"ask":1},
  "src/content/help/articles.ts": {"stage":2},
  "src/lib/activityEvent.ts": {"stage":2},
  "src/lib/activityUtils.ts": {"stage":2},
  "src/lib/agentCard.ts": {"send":3},
  "src/lib/agentCardV2.ts": {"send":2},
  "src/lib/agentHistory.ts": {"ask":2},
  "src/lib/analytics.ts": {"stage":1},
  "src/lib/analyticsV24.ts": {"ask":1},
  "src/lib/birdsWorld.ts": {"ask":2,"stage":2},
  "src/lib/bookVersions.ts": {"stage":4},
  "src/lib/calendarPill.ts": {"send":3},
  "src/lib/composerChips.ts": {"stage":2},
  "src/lib/contactList.ts": {"send":3,"stage":2},
  "src/lib/contactStory255.ts": {"send":3},
  "src/lib/contactV24.ts": {"ask":2,"send":3},
  "src/lib/dashClosed.ts": {"ask":2},
  "src/lib/dashF1Feed.ts": {"ask":3,"stage":2},
  "src/lib/dashFeed.ts": {"ask":3,"send":3,"stage":2},
  "src/lib/dashList.ts": {"send":5,"stage":2},
  "src/lib/dashboardStats.ts": {"stage":2},
  "src/lib/db.tsx": {"send":1},
  "src/lib/emailImport.ts": {"ask":2},
  "src/lib/glossary.ts": {"stage":2},
  "src/lib/importTimeline.ts": {"stage":2},
  "src/lib/journeyBars.ts": {"stage":2},
  "src/lib/ledgerSentence.ts": {"ask":3},
  "src/lib/manuscriptJourney.ts": {"stage":2},
  "src/lib/nextUp.ts": {"stage":2},
  "src/lib/qc138.ts": {"stage":4},
  "src/lib/qc140.ts": {"stage":2},
  "src/lib/qc1511.ts": {"send":2},
  "src/lib/qc1512.ts": {"send":6},
  "src/lib/qc1531.ts": {"stage":2},
  "src/lib/qcBirdsEye.ts": {"send":3},
  "src/lib/qcCardStory.ts": {"stage":2},
  "src/lib/qcLogic152.ts": {"stage":2},
  "src/lib/qcRecent.ts": {"ask":2},
  "src/lib/qcThread152.ts": {"ask":2},
  "src/lib/qcTimeline.ts": {"send":2},
  "src/lib/qcard169.ts": {"ask":1},
  "src/lib/queriesPhone.ts": {"send":8},
  "src/lib/queryActions/eventKeys.ts": {"stage":2},
  "src/lib/queryActions/parking.ts": {"send":2},
  "src/lib/queryActions/respondSave.ts": {"stage":2},
  "src/lib/responseDraft.ts": {"stage":2},
  "src/lib/timelineCopy.ts": {"send":3},
  "src/lib/todoBoard.ts": {"send":3},
  "src/lib/todoBuckets.ts": {"send":2},
  "src/lib/todoCalendar.ts": {"stage":2},
  "src/lib/todoTray.ts": {"send":1},
  "src/lib/todoWs.ts": {"ask":1,"send":1},
  "src/marketing/landingCopy.ts": {"send":2},
  "src/marketing/trackCard.ts": {"ask":4,"stage":2},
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
  });
});
