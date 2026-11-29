/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2 — the measurement's fixture: ONE account of its own, two manuscripts (Expected back shows five rows
 * at most and the brief names nine reply dates), dates derived from today at run time.
 *
 *   A  eb2-a-ms  reply dates today, +1, +6, +13, +14                       (Expected back: all five)
 *   B  eb2-b-ms  reply dates -10, -1, +18, +36 (Expected back: all four), and two queries 14 days past their reply date:
 *               one whose agent says no reply means no (With you / To-do / the Query Centre: close), one whose agent
 *               replies to everyone (still the nudge)
 * Every manuscript carries all three policies: Agent.noResponseMeansNo true ("no"), false ("all"), absent ("un").
 * Every agent is complete (a reply time, materials, genres, a wishlist, an agency, open) and queried, so With you holds
 * the fixture's tasks alone (the With you fixture's rule). Dry-run in src/lib/ebv2Fixture.test.ts.
 */
const DAY = 86_400_000;
export const isoAt = (nowMs, d) => { const t = new Date(nowMs); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };
export const EB2_MS = { A: "eb2-a-ms", B: "eb2-b-ms" };
/** [id, ms, agent name, agency, policy, { writerExpectedDate } or { replyAt }] */
export const EB2_ROWS = [
  ["eb2-a-p00", "A", "Rosalind Ashby", "Ashby & Lowe", "no", { writer: 0 }],
  ["eb2-a-p01", "A", "Eleanor Voss", "Voss & Hart", "all", { writer: 1 }],
  ["eb2-a-p06", "A", "Samuel Osei", "Blackfriars", "un", { writer: 6 }],
  ["eb2-a-p13", "A", "Ruth Penhallow", "Penhallow Literary", "no", { writer: 13 }],
  ["eb2-a-p14", "A", "Priya Kapoor", "Kapoor Agency", "all", { writer: 14 }],
  ["eb2-b-m10", "B", "Tom Ellery", "Ellery Bright", "un", { writer: -10 }],
  ["eb2-b-m01", "B", "Nadia Brook", "Brook & Vale", "no", { writer: -1 }],
  ["eb2-b-p18", "B", "Felix Amari", "Amari Books", "all", { writer: 18 }],
  ["eb2-b-p36", "B", "Mira Castell", "Castell House", "un", { writer: 36 }],
  ["eb2-b-no14", "B", "Grace Tolland", "Tolland & Rye", "no", { replyAt: -14 }],
  ["eb2-b-all14", "B", "Imogen Hartley", "Hartley Literary", "all", { replyAt: -14 }],
];
/** Expected back's rows per manuscript, soonest first: [id, days, caption lead-in, caption bold, policy] */
export const EB2_EXPECT = {
  A: [["eb2-a-p00", 0, "", "Today", "no"], ["eb2-a-p01", 1, "", "Tomorrow", "all"], ["eb2-a-p06", 6, "Next ", "6 days", "un"],
    ["eb2-a-p13", 13, "Next ", "13 days", "no"], ["eb2-a-p14", 14, "Next ", "2 weeks", "all"]],
  B: [["eb2-b-m10", -10, "Was due ", "10 days ago", "un"], ["eb2-b-m01", -1, "Was due ", "yesterday", "no"],
    ["eb2-b-p18", 18, "Next ", "3 weeks", "all"], ["eb2-b-p36", 36, "Next ", "6 weeks", "un"]],
};
/** the two queries 14 days past: what each must be asked for */
export const EB2_PAST = { close: "eb2-b-no14", nudge: "eb2-b-all14" };
const WEEKS = 6;
export function eb2Fixture(uid, nowMs) {
  const agents = [], queries = [];
  for (const [id, m, name, agency, pol, when] of EB2_ROWS) {
    const agentId = `${id}-ag`;
    agents.push([agentId, {
      id: agentId, userId: uid, name, agency, dateAdded: isoAt(nowMs, -120), submissionStatus: "Open", responseTimeWeeks: WEEKS,
      materialsWanted: ["Query Letter", "Synopsis"], genres: ["Literary"], mswlNotes: "Quiet, character-led literary fiction.",
      ...(pol === "no" ? { noResponseMeansNo: true } : pol === "all" ? { noResponseMeansNo: false } : {}),
    }]);
    const q = { id, userId: uid, agentId, manuscriptId: EB2_MS[m], status: "Queried", sendMethod: "Email" };
    if (when.replyAt != null) {
      /* to the minute: the agent's reply-by date (dateSent + the window) is `replyAt` days from now, less a minute */
      const sent = new Date(nowMs + when.replyAt * DAY - WEEKS * 7 * DAY - 60_000).toISOString();
      q.dateSent = sent; q.lastStatusChange = sent;
    } else {
      /* the writer's own date; the agent's window (sent 30 days ago + 6 weeks) is later still, and the writer's wins */
      q.dateSent = isoAt(nowMs, -30); q.lastStatusChange = q.dateSent;
      q.writerExpectedDate = isoAt(nowMs, when.writer); q.writerExpectedSetAt = isoAt(nowMs, -29);
    }
    queries.push([id, q]);
  }
  const manuscripts = [
    [EB2_MS.A, { id: EB2_MS.A, userId: uid, title: "The Salt Orchard", status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 92000 }],
    [EB2_MS.B, { id: EB2_MS.B, userId: uid, title: "Winter Tides", status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 88000 }],
  ];
  return { manuscripts, agents, queries };
}
