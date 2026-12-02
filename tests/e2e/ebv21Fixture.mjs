/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2.1 — the measurement's fixture: ONE account of its own, six queries each 14 days past its reply date
 * (the writer's own date, so every stage has one), dates derived from today at run time. ⚠️ EACH ON A MANUSCRIPT OF ITS
 * OWN: With you shows its lead and two rows, and the lead is where "Log a nudge" sits, so each query is its manuscript's
 * only task and leads. Every other agent has a closed (passed) query on that manuscript, so nobody is "ready to query".
 *
 *   n-q    Queried,      agent no reply means no                → close, no nudge anywhere
 *   n-p    Partial sent, agent no reply means no                → nudge (To-do nudge or close v1: query stage only)
 *   n-f    Full sent,    agent no reply means no                → nudge
 *   o-no   Queried,      agent replies, query override "no"     → close (the query's own answer first)
 *   o-all  Queried,      agent no reply means no, override "replies" → the nudge
 *   c-all  Queried,      agent replies (the control)            → the nudge
 * Every agent is complete. Dry-run in src/lib/ebv21Fixture.test.ts.
 */
export const isoAt = (nowMs, d) => { const t = new Date(nowMs); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };
/** the manuscript a query is on */
export const eb21Ms = (id) => `${id}-ms`;
/** [id, agent name, agency, status, agent policy (true / false), query override (true / false / null), what it must ask for] */
export const EB21_ROWS = [
  ["eb21-n-q", "Rosalind Ashby", "Ashby & Lowe", "Queried", true, null, "close"],
  /* To-do nudge or close v1 (Nick, 2 Dec): the policy closes at query stage only; pages they asked for are nudged */
  ["eb21-n-p", "Eleanor Voss", "Voss & Hart", "Partial Sent", true, null, "nudge"],
  ["eb21-n-f", "Samuel Osei", "Blackfriars", "Full Sent", true, null, "nudge"],
  ["eb21-o-no", "Ruth Penhallow", "Penhallow Literary", "Queried", false, true, "close"],
  ["eb21-o-all", "Priya Kapoor", "Kapoor Agency", "Queried", true, false, "nudge"],
  ["eb21-c-all", "Tom Ellery", "Ellery Bright", "Queried", false, null, "nudge"],
];
export function eb21Fixture(uid, nowMs) {
  const agents = [], queries = [];
  for (const [id, name, agency, status, pol, over] of EB21_ROWS) {
    const agentId = `${id}-ag`;
    agents.push([agentId, {
      id: agentId, userId: uid, name, agency, dateAdded: isoAt(nowMs, -120), submissionStatus: "Open", responseTimeWeeks: 6, noResponseMeansNo: pol,
      materialsWanted: ["Query Letter", "Synopsis"], genres: ["Literary"], mswlNotes: "Quiet, character-led literary fiction.",
    }]);
    /* sent 45 days ago (inside the 90-day ceiling), the writer's reply-by date 14 days ago */
    const q = { id, userId: uid, agentId, manuscriptId: eb21Ms(id), status, sendMethod: "Email", dateSent: isoAt(nowMs, -45),
      writerExpectedDate: isoAt(nowMs, -14), writerExpectedSetAt: isoAt(nowMs, -30), lastStatusChange: isoAt(nowMs, -35) };
    if (status === "Partial Sent") { q.partialRequestedDate = isoAt(nowMs, -40); q.partialSentDate = isoAt(nowMs, -35); }
    if (status === "Full Sent") { q.fullRequestedDate = isoAt(nowMs, -40); q.fullSentDate = isoAt(nowMs, -35); }
    if (over != null) q.nrmnOverride = over;
    queries.push([id, q]);
  }
  /* the other agents, closed on each manuscript: no task, and not "ready to query" */
  for (const [id] of EB21_ROWS) for (const [other] of EB21_ROWS) if (other !== id) {
    const cid = `${id}--${other.replace("eb21-", "")}`;
    queries.push([cid, { id: cid, userId: uid, agentId: `${other}-ag`, manuscriptId: eb21Ms(id), status: "Rejected", sendMethod: "Email",
      dateSent: isoAt(nowMs, -80), lastStatusChange: isoAt(nowMs, -60), responseDate: isoAt(nowMs, -60) }]);
  }
  const manuscripts = EB21_ROWS.map(([id], i) => [eb21Ms(id), { id: eb21Ms(id), userId: uid, title: `The Salt Orchard ${i + 1}`, status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 92000 }]);
  return { manuscripts, agents, queries };
}
