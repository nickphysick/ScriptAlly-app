/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "Coming up" v1 — the measurement's fixture, named by STATE with the dates derived from today at run time
 * (docs/decisions/testing-measurement.md, "the harness fixture"). Two manuscripts of its own, so nothing else on the
 * harness account reaches the card: `cu1-ms` (one query per state) and `cu1-empty` (one query with no date: the
 * card's empty state, past the first query).
 *
 * Dry-run through the real derivation in src/lib/comingUpFixture.test.ts before it is ever written.
 */
export const CU1_MS = "cu1-ms";
export const CU1_EMPTY = "cu1-empty";

const DAY = 86_400_000;
/** noon, `d` days from today (local), as the app stores dates */
const iso = (nowMs, d) => { const t = new Date(nowMs); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };

/** [id, agent name, agency, status, { field: days from today }] — built in an order none of the card's orders are */
const ROWS = [
  ["cu1-q-psent", "Ruth Penhallow", "Penhallow Literary", "Partial Sent", { dateSent: -30, partialRequestedDate: -8, partialSentDate: -4, writerExpectedDate: 38 }],
  ["cu1-q-nodate", "Odile Marchetti", "Marchetti Books", "Queried", { dateSent: -10 }],
  ["cu1-q-past", "Imogen Hartley", "Hartley Literary", "Queried", { dateSent: -63, writerExpectedDate: -7 }],
  ["cu1-q-full", "Jonathan Marsh", "The Marsh Agency", "Full Requested", { dateSent: -56, partialRequestedDate: -34, partialSentDate: -30, fullRequestedDate: -5, expectedSendDate: 16 }],
  ["cu1-q-reply", "Priya Kapoor", "Kapoor Agency", "Queried", { dateSent: -24, writerExpectedDate: 10 }],
  ["cu1-q-sendby", "Daniel O'Rourke", "Hale & Finch", "Partial Requested", { dateSent: -40, partialRequestedDate: -11, expectedSendDate: 3 }],
];
const EMPTY_ROWS = [["cu1-q-empty", "Selina Okafor", "Okafor & Webb", "Queried", { dateSent: -9 }]];

/** what the card must show for `cu1-ms`, soonest first. Dashboard "With you" + "Expected back" v1: only the replies
    the agent owes — the two send-bys are With you's; v1.1: a date passed under 14 days ago stays here, first. */
/* Expected back v2 — the caption is the window (lib/comingUp `ebCap`): the lead-in, then the bold part */
export const CU1_EXPECT = [
  /* Dashboard v1.1 — a week past its date is still Expected back's (until 14 days past it), first, hatched with the "!" */
  { id: "cu1-q-past", d: -7, pre: "Was due ", b: "7 days ago", fade: true },
  { id: "cu1-q-reply", d: 10, pre: "Next ", b: "10 days", fade: true },
  { id: "cu1-q-psent", d: 38, pre: "Next ", b: "6 weeks", fade: true },
];

/** plain documents: { manuscripts, agents, queries }, each [id, data] */
export function cu1Fixture(uid, nowMs) {
  const agents = [], queries = [];
  const add = (rows, ms) => rows.forEach(([id, name, agency, status, days], i) => {
    const agentId = `${id}-ag`;
    agents.push([agentId, { id: agentId, userId: uid, name, agency, dateAdded: iso(nowMs, -90), submissionStatus: "Open" }]);
    const q = { id, userId: uid, agentId, manuscriptId: ms, status, sendMethod: "Email" };
    for (const [k, d] of Object.entries(days)) q[k] = iso(nowMs, d);
    if (days.writerExpectedDate != null) q.writerExpectedSetAt = iso(nowMs, days.dateSent + 1);
    const last = Math.max(...Object.entries(days).filter(([k]) => k !== "writerExpectedDate" && k !== "expectedSendDate").map(([, d]) => d));
    q.lastStatusChange = iso(nowMs, last);
    queries.push([id, q]);
    void i;
  });
  add(ROWS, CU1_MS);
  add(EMPTY_ROWS, CU1_EMPTY);
  const manuscripts = [
    [CU1_MS, { id: CU1_MS, userId: uid, title: "The Salt Orchard", status: "Querying", genre: "Literary", wordCount: 92000 }],
    [CU1_EMPTY, { id: CU1_EMPTY, userId: uid, title: "A Quiet Month", status: "Querying", genre: "Literary", wordCount: 80000 }],
  ];
  return { manuscripts, agents, queries };
}
