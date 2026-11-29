/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "With you" + "Expected back" v1 — the measurement's fixture, named by STATE with the dates derived from today
 * at run time (docs/decisions/testing-measurement.md, "the harness fixture").
 *
 * ⚠️ FOUR ACCOUNTS OF ITS OWN, ONE PER STATE, never the harness account: With you's housekeeping and "ready to query"
 *    rows read the whole contact list (every manuscript), so on the harness account its own agents would fill the card
 *    and neither empty state could be reached. Each account has one manuscript; every agent is complete (a reply
 *    time, materials, genres, a wishlist, an agency, open), so housekeeping has nothing to raise, and every agent has a
 *    query on the book, so nobody is "ready to query". What is left in With you is exactly the fixture's tasks.
 *
 *   week     "A normal week": two send-bys, two past-date nudges, one close, seven reply-by dates ahead (so the "more"
 *            line shows), and one query a week past its reply date that raises no task yet (the nudge waits 14 days
 *            past the agent's window: NUDGE_GRACE_DAYS) — in neither card, as the code stands.
 *   you0     "Nothing with you": two replies ahead.
 *   back0    "Nothing expected": one send-by, one reply beyond six weeks.
 *   both0    nothing in either: one reply beyond six weeks.
 *
 * Dry-run through the real derivation in src/lib/withYouFixture.test.ts before it is ever written.
 */
const DAY = 86_400_000;
/** noon, `d` days from today (local), as the app stores dates */
export const isoAt = (nowMs, d) => { const t = new Date(nowMs); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };

export const WY1_STATES = ["week", "you0", "back0", "both0"];
export const wy1Ms = (state) => `wy1-${state}-ms`;
export const wy1Email = (state) => `wy1-${state}@scriptally.test`;

/** [id, agent name, agency, status, reply weeks, { field: days from today }] */
const ROWS = {
  week: [
    ["wy1-q-preq", "Daniel O'Rourke", "Hale & Finch", "Partial Requested", 8, { dateSent: -40, partialRequestedDate: -11, expectedSendDate: 3 }],
    ["wy1-q-freq", "Jonathan Marsh", "The Marsh Agency", "Full Requested", 8, { dateSent: -56, partialRequestedDate: -34, partialSentDate: -30, fullRequestedDate: -5, expectedSendDate: 16 }],
    ["wy1-q-past1", "Imogen Hartley", "Hartley Literary", "Queried", 6, { dateSent: -63 }],
    ["wy1-q-past2", "Felix Amari", "Amari Books", "Queried", 4, { dateSent: -48 }],
    ["wy1-q-close", "Grace Tolland", "Tolland & Rye", "Queried", 4, { dateSent: -100 }],
    ["wy1-q-gap", "Mira Castell", "Castell House", "Queried", 6, { dateSent: -49 }],
    ["wy1-q-r02", "Rosalind Ashby", "Ashby & Lowe", "Queried", 12, { dateSent: -36, writerExpectedDate: 2 }],
    ["wy1-q-r06", "Eleanor Voss", "Voss & Hart", "Full Sent", 12, { dateSent: -60, fullRequestedDate: -38, fullSentDate: -31, writerExpectedDate: 6 }],
    ["wy1-q-r10", "Samuel Osei", "Blackfriars", "Partial Sent", 12, { dateSent: -44, partialRequestedDate: -12, partialSentDate: -10, writerExpectedDate: 10 }],
    ["wy1-q-r15", "Priya Kapoor", "Kapoor Agency", "Queried", 12, { dateSent: -24, writerExpectedDate: 15 }],
    ["wy1-q-r22", "Ruth Penhallow", "Penhallow Literary", "Partial Sent", 12, { dateSent: -30, partialRequestedDate: -8, partialSentDate: -4, writerExpectedDate: 22 }],
    ["wy1-q-r30", "Tom Ellery", "Ellery Bright", "Queried", 12, { dateSent: -18, writerExpectedDate: 30 }],
    ["wy1-q-r38", "Nadia Brook", "Brook & Vale", "Queried", 12, { dateSent: -12, writerExpectedDate: 38 }],
  ],
  you0: [
    ["wy1-q-y06", "Priya Kapoor", "Kapoor Agency", "Queried", 12, { dateSent: -24, writerExpectedDate: 6 }],
    ["wy1-q-y20", "Tom Ellery", "Ellery Bright", "Partial Sent", 12, { dateSent: -30, partialRequestedDate: -9, partialSentDate: -5, writerExpectedDate: 20 }],
  ],
  back0: [
    ["wy1-q-b03", "Daniel O'Rourke", "Hale & Finch", "Partial Requested", 8, { dateSent: -40, partialRequestedDate: -11, expectedSendDate: 3 }],
    ["wy1-q-b60", "Nadia Brook", "Brook & Vale", "Queried", 16, { dateSent: -10, writerExpectedDate: 60 }],
  ],
  both0: [
    ["wy1-q-n60", "Nadia Brook", "Brook & Vale", "Queried", 16, { dateSent: -10, writerExpectedDate: 60 }],
  ],
};

/** what each state must show. `you`: the query ids With you holds (its count); `back`: Expected back's rows in order
    (days ahead), `total` its count, `more` the "N more" line's [n, days ahead of the sixth] */
export const WY1_EXPECT = {
  week: { you: ["wy1-q-close", "wy1-q-freq", "wy1-q-past1", "wy1-q-past2", "wy1-q-preq"], back: [["wy1-q-r02", 2], ["wy1-q-r06", 6], ["wy1-q-r10", 10], ["wy1-q-r15", 15], ["wy1-q-r22", 22]], total: 7, more: [2, 30], neither: ["wy1-q-gap"] },
  you0: { you: [], back: [["wy1-q-y06", 6], ["wy1-q-y20", 20]], total: 2, more: null, neither: [], next: ["Priya Kapoor", "in 6 days"] },
  back0: { you: ["wy1-q-b03"], back: [], total: 0, more: null, neither: ["wy1-q-b60"] },
  both0: { you: [], back: [], total: 0, more: null, neither: ["wy1-q-n60"], next: null },
};
/** the past-date and send-by queries: never an Expected back row */
export const WY1_NEVER_BACK = ["wy1-q-preq", "wy1-q-freq", "wy1-q-past1", "wy1-q-past2", "wy1-q-close", "wy1-q-gap", "wy1-q-b03"];

/** plain documents for one state's account: { manuscripts, agents, queries }, each [id, data] */
export function wy1Fixture(state, uid, nowMs) {
  const ms = wy1Ms(state), agents = [], queries = [];
  for (const [id, name, agency, status, weeks, days] of ROWS[state]) {
    const agentId = `${id}-ag`;
    agents.push([agentId, {
      id: agentId, userId: uid, name, agency, dateAdded: isoAt(nowMs, -120), submissionStatus: "Open", responseTimeWeeks: weeks,
      materialsWanted: ["Query Letter", "Synopsis"], genres: ["Literary"], mswlNotes: "Quiet, character-led literary fiction.",
    }]);
    const q = { id, userId: uid, agentId, manuscriptId: ms, status, sendMethod: "Email" };
    for (const [k, d] of Object.entries(days)) q[k] = isoAt(nowMs, d);
    if (days.writerExpectedDate != null) q.writerExpectedSetAt = isoAt(nowMs, days.dateSent + 1);
    const last = Math.max(...Object.entries(days).filter(([k]) => k !== "writerExpectedDate" && k !== "expectedSendDate").map(([, d]) => d));
    q.lastStatusChange = isoAt(nowMs, last);
    queries.push([id, q]);
  }
  const manuscripts = [[ms, { id: ms, userId: uid, title: "The Salt Orchard", status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 92000 }]];
  return { manuscripts, agents, queries };
}
void DAY;
