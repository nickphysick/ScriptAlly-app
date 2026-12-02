/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 — the measurement's fixture: ONE account of its own, the ref's two people with the agent's policy
 * three ways each, dates derived from today at run time. ⚠️ EACH ON A MANUSCRIPT OF ITS OWN ("Murphy’s Day Out"), so each
 * is its manuscript's only task.
 *
 *   d-every  Daniel O’Rourke, Inkwell & Stone, Full sent (asked for), replies           → nudge   (screens 01, 04, 10)
 *   d-no     the same, no reply means no                                                → nudge   (screen 02: pages they asked for are nudged, Nick 2 Dec)
 *   d-none   the same, no policy saved                                                  → nudge   (screen 03)
 *   a-no     Aisha Kapoor, The Lantern Agency, Queried, no reply means no               → close   (screens 05, 06, 09)
 *   a-every  the same, replies (past the 98-day ceiling, so it has gone quiet)          → close   (screen 07)
 *   a-none   the same, no policy saved                                                  → close   (screen 08)
 * Dry-run in src/lib/tnc1Fixture.test.ts.
 */
export const isoAt = (nowMs, d) => { const t = new Date(nowMs); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };
export const tncMs = (id) => `${id}-ms`;
/** [id, policy (true / false / null = not saved), what it must ask for] */
export const TNC_ROWS = [
  ["tnc-d-every", false, "nudge"],
  ["tnc-d-no", true, "nudge"],
  ["tnc-d-none", null, "nudge"],
  ["tnc-a-no", true, "close"],
  ["tnc-a-every", false, "close"],
  ["tnc-a-none", null, "close"],
];
export function tncFixture(uid, nowMs) {
  const agents = [], queries = [], manuscripts = [];
  for (const [id, pol] of TNC_ROWS) {
    const daniel = id.startsWith("tnc-d-");
    const agentId = `${id}-ag`;
    agents.push([agentId, {
      id: agentId, userId: uid, name: daniel ? "Daniel O’Rourke" : "Aisha Kapoor", agency: daniel ? "Inkwell & Stone" : "The Lantern Agency",
      dateAdded: isoAt(nowMs, -240), submissionStatus: "Open", responseTimeWeeks: daniel ? 12 : 7, ...(pol == null ? {} : { noResponseMeansNo: pol }),
      materialsWanted: ["Query Letter", "Synopsis"], genres: ["Literary"], mswlNotes: "Quiet, character-led literary fiction.",
    }]);
    const q = daniel
      /* the ref's Daniel: full asked for and sent 138 days ago, 12 weeks up 54 days ago; the query inside the 168-day ceiling */
      ? { id, userId: uid, agentId, manuscriptId: tncMs(id), status: "Full Sent", sendMethod: "Email", dateSent: isoAt(nowMs, -160),
        fullRequestedDate: isoAt(nowMs, -150), fullSentDate: isoAt(nowMs, -138), lastStatusChange: isoAt(nowMs, -138) }
      /* the ref's Aisha: the query 99 days ago, 7 weeks up 50 days ago */
      : { id, userId: uid, agentId, manuscriptId: tncMs(id), status: "Queried", sendMethod: "Email", dateSent: isoAt(nowMs, -99), lastStatusChange: isoAt(nowMs, -99) };
    queries.push([id, q]);
    manuscripts.push([tncMs(id), { id: tncMs(id), userId: uid, title: "Murphy’s Day Out", status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 92000 }]);
  }
  return { manuscripts, agents, queries };
}
