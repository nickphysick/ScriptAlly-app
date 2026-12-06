/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v9 → v11 — the day-one pictures' fixed data (first drawn for design-refs/versions-v9's example panel; v11's
 * day one draws its list, open version and batches from it). Three versions of "The Glass Orchard" and their 35 queries, copied from the ref's own seeded generator (its
 * `PRESET.every()`, run once, then renamed and re-counted as the ref's day-one block does).
 *
 * ⚠️ NEVER THE WRITER'S DATA AND NEVER FIRESTORE. Everything here is a constant; `exampleModel()` builds a manuscript,
 *    queries, agents and activities in memory and runs them through the app's own `buildRows` and `versionsModel`, so
 *    the example's columns are drawn by the real model (Original 1 of 14, Wedding first 3 of 12, Shorter first
 *    chapter 3 of 9; locked in versionsExample.test.ts).
 * ⚠️ FIXED CLOCK: `buildRows` is given the example's own "now" (EXAMPLE_NOW), never Date.now().
 * Versions v11 (6 Dec) re-dated the sent days to the v11 reference's batches (design-refs/versions-v11, the day-one
 * "See what lands." picture): Original 13 May · 28 May – 2 Jun · 11–15 Jun; Wedding first 6–10 Jul · 12–16 Aug;
 * Shorter first chapter 3–9 Oct · 28 Oct – 2 Nov. Agents, stages, replies and counts are unchanged.
 */
import { ActivityType, QueryStatus, type Activity, type Agent, type BookVersion, type Manuscript, type Query, type QueryMaterial } from "../../../types";
import { buildRows, type AnalyticsRow } from "../../../lib/analytics";
import { versionsModel, type VersionsModel } from "../../../lib/versionsV2";
import { SAMPLE_MATERIAL } from "../../../lib/sentSample";

export const EXAMPLE_TITLE = "The Glass Orchard";
export const EXAMPLE_LINE = "An example manuscript";
const MS_ID = "example-ms";
const USER = "example";
export const EXAMPLE_NOW = Date.parse("2026-12-02T12:00:00Z");

const VERSIONS: BookVersion[] = [
  { id: "ex-v1", name: "Original", kind: "initial", createdDate: "2026-05-12", num: 0, original: true, wordCount: 96000 },
  { id: "ex-v2", name: "Wedding first", kind: "revision", createdDate: "2026-07-03", num: 1, parentId: "ex-v1", wordCount: 94200,
    changes: ["Moved the wedding to chapter one", "Cut the school flashback"] },
  { id: "ex-v3", name: "Shorter first chapter", kind: "revision", createdDate: "2026-10-02", num: 2, parentId: "ex-v2", wordCount: 91600,
    changes: ["Trimmed chapter one to 2,400 words", "Wrote a new first line", "Cut the weather opening"] },
] as BookVersion[];
/** In use and selected: the newest. */
export const EXAMPLE_IN_USE = "ex-v3";

const SAMPLES: Record<string, Pick<QueryMaterial, "type" | "quantity">> = {
  "First three chapters": { type: "chapters", quantity: 3 },
  "First 50 pages": { type: "pages", quantity: 50 },
  "First 10 pages": { type: "pages", quantity: 10 },
  "First 5 pages": { type: "pages", quantity: 5 },
};

/** [version (1–3), agent, agency, stage (c passed · pr partial requested · fr full requested · q queried), sent day,
 *  days to the reply (null: none yet), the sample, then (ps a partial of 100 pages sent · fs the full sent)] */
type Row = [1 | 2 | 3, string, string, "c" | "pr" | "fr" | "q", string, number | null, string, "ps" | "fs" | null];
const QUERIES: Row[] = [
  [1, "Harriet Ward", "Greenway Literary", "c", "2026-05-13", 38, "First three chapters", null],
  [1, "Tom Hale", "Harbour Lane Literary", "c", "2026-05-28", 28, "First three chapters", null],
  [1, "Priya Lindqvist", "Whitlock & Rowe", "c", "2026-05-29", 32, "First three chapters", null],
  [1, "Ellis Quill", "Stone & Abbey", "c", "2026-05-29", 36, "First three chapters", null],
  [1, "Naomi Coyle", "Tideway Literary", "c", "2026-05-30", 36, "First 50 pages", null],
  [1, "Ben Jessop", "The Orchard Agency", "c", "2026-05-31", 41, "First 10 pages", null],
  [1, "Ruth Rudd", "Mercer & Quill", "pr", "2026-05-31", 36, "First three chapters", "ps"],
  [1, "Isla Nair", "Calder Agency", "c", "2026-06-01", 39, "First 50 pages", null],
  [1, "Dan Sinclair", "Finch Row", "q", "2026-06-01", null, "First three chapters", null],
  [1, "Maya Whitcombe", "Tidewater Agency", "q", "2026-06-02", null, "First 50 pages", null],
  [1, "Joss Mercer", "Farrow Agency", "q", "2026-06-02", null, "First 5 pages", null],
  [1, "Carys Briar", "Hale & Rowe", "c", "2026-06-11", 27, "First 10 pages", null],
  [1, "Owen Ingram", "Northbank Agency", "q", "2026-06-13", null, "First three chapters", null],
  [1, "Leah Penhale", "Lowe & Marsh", "q", "2026-06-15", null, "First three chapters", null],
  [2, "Kit Ashby", "Ward & Finch", "c", "2026-07-06", 21, "First 50 pages", null],
  [2, "Marcus Whitlock", "North Quay Agency", "c", "2026-07-06", 28, "First three chapters", null],
  [2, "Freya Dalgleish", "Bowen Books", "c", "2026-07-07", 28, "First 5 pages", null],
  [2, "Clara Kapoor", "Bell & Okafor", "c", "2026-07-07", 19, "First 50 pages", null],
  [2, "Rosa Abbott", "Fenwick Marsh", "pr", "2026-07-08", 17, "First three chapters", null],
  [2, "Imogen Holt", "Vale & Hart", "q", "2026-07-08", null, "First 50 pages", null],
  [2, "Tobias Orrin", "Greenway Literary", "q", "2026-07-09", null, "First three chapters", null],
  [2, "Hattie Lowe", "Harbour Lane Literary", "q", "2026-07-10", null, "First 50 pages", null],
  [2, "Gwen Grant", "Whitlock & Rowe", "c", "2026-07-10", 23, "First three chapters", null],
  [2, "Dev Farrow", "Stone & Abbey", "fr", "2026-08-12", 23, "First three chapters", "fs"],
  [2, "Anna Harlow", "Tideway Literary", "pr", "2026-08-14", 23, "First three chapters", "ps"],
  [2, "Luca Yardley", "The Orchard Agency", "q", "2026-08-16", null, "First three chapters", null],
  [3, "Nell Garrow", "Mercer & Quill", "fr", "2026-10-03", 28, "First three chapters", null],
  [3, "Rhys Noakes", "Calder Agency", "c", "2026-10-06", 14, "First 5 pages", null],
  [3, "Tess Venn", "Finch Row", "pr", "2026-10-09", 20, "First three chapters", "ps"],
  [3, "Hugo Pemberton", "Tidewater Agency", "q", "2026-10-28", null, "First three chapters", null],
  [3, "Mina Stone", "Farrow Agency", "pr", "2026-10-29", 26, "First three chapters", null],
  [3, "Seth Oyelaran", "Hale & Rowe", "q", "2026-10-30", null, "First 5 pages", null],
  [3, "Orla Vane", "Northbank Agency", "q", "2026-10-31", null, "First 10 pages", null],
  [3, "Jude Fenn", "Lowe & Marsh", "q", "2026-11-01", null, "First 5 pages", null],
  [3, "Bea Maddox", "Ward & Finch", "q", "2026-11-02", null, "First three chapters", null],
];

const dayMs = (day: string, plus = 0) => Date.parse(`${day}T12:00:00Z`) + plus * 864e5;
const iso = (ms: number) => new Date(ms).toISOString();

export interface ExampleModel { ms: Manuscript; m: VersionsModel; rows: Map<string, AnalyticsRow>; agents: Map<string, Agent> }

/** The example, built in memory; the same object every call. */
let built: ExampleModel | null = null;
export function exampleModel(): ExampleModel {
  if (built) return built;
  const ms = {
    id: MS_ID, userId: USER, title: EXAMPLE_TITLE, genre: "upmarket-fiction", ageCategory: "Adult", wordCount: 96000, logline: "",
    status: "Querying", statusChangedDate: "2026-05-12", bookVersions: VERSIONS, inUseBookVersionId: EXAMPLE_IN_USE,
  } as unknown as Manuscript;
  const agents: Agent[] = [];
  const queries: Query[] = [];
  const acts: Activity[] = [];
  const act = (qid: string, status: QueryStatus, ms0: number, type: ActivityType) =>
    acts.push({ id: `${qid}-${acts.length}`, userId: USER, queryId: qid, manuscriptId: MS_ID, activityType: type, description: "", details: "", date: iso(ms0), resultingStatus: status } as Activity);
  QUERIES.forEach(([vn, name, agency, st, day, rd, sample, then], i) => {
    const id = `ex-q${i + 1}`;
    const agentId = `ex-a${i + 1}`;
    agents.push({ id: agentId, userId: USER, name, agency, email: "", website: "" } as Agent);
    const sent = dayMs(day);
    act(id, QueryStatus.QUERIED, sent, ActivityType.QUERY_SENT);
    let status = QueryStatus.QUERIED;
    if (rd != null && st !== "q") {
      const at = dayMs(day, rd);
      status = st === "c" ? QueryStatus.REJECTED : st === "pr" ? QueryStatus.PARTIAL_REQUESTED : QueryStatus.FULL_REQUESTED;
      act(id, status, at, ActivityType.STATUS_CHANGED);
      if (then === "ps") { status = QueryStatus.PARTIAL_SENT; act(id, status, at + 3 * 864e5, ActivityType.MATERIALS_SENT); }
      if (then === "fs") { status = QueryStatus.FULL_SENT; act(id, status, at + 3 * 864e5, ActivityType.MATERIALS_SENT); }
    }
    queries.push({
      id, userId: USER, manuscriptId: MS_ID, agentId, packageId: "", status, dateSent: iso(sent), bookVersionId: `ex-v${vn}`,
      personalisationNotes: "", sendMethod: "Email",
      materialsWanted: [{ material: SAMPLE_MATERIAL, ...SAMPLES[sample] }],
      ...(then === "ps" ? { materialsRequestedType: "pages", materialsRequestedQuantity: "100" } : {}),
    } as unknown as Query);
  });
  const rows = new Map(buildRows(queries, acts, agents, EXAMPLE_NOW).map((r) => [r.id, r]));
  const m = versionsModel(ms, queries, [], [], rows);
  built = { ms, m, rows, agents: new Map(agents.map((a) => [a.id, a])) };
  return built;
}
