/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — the measurement's four campaigns, each on a manuscript of its own, dates derived from today:
 *   one   a single query sent today · week  3 queries, none needing action · fort  7, one partial requested, one passed
 *   full  32 queries covering every pile, at least 6 gone quiet
 * A row: [name, agency, events, extra]. Events are [days ago, status]; extra.by = days from now of the reply-by /
 * send-by date (null = none); extra.nudged / extra.remind = days ago; extra.nrmn = "no reply means no".
 */
export const isoAt = (nowMs, d) => { const t = new Date(nowMs); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };
const q = (n, by, x = {}) => [[[n, "Queried"]], { by, ...x }];
const NAMES = ["Harriet Vance", "Callum Reid", "Rosalind Ashby", "Samuel Osei", "Eleanor Voss", "Daniel Orourke", "Imogen Hartley", "Sam Okonjo", "Priya Kapoor", "Theo Abara", "Ottoline Frayn", "Noah Bright", "Jonathan Marsh", "Ana Kovic", "David Reyes", "Tom Ellery", "Edda Grey", "Mira Stone", "Lucy Penrose", "Kit Marlowe", "Ines Duarte", "Felix Grant", "Martha Quill", "Rafe Lindqvist", "Bea Achterberg", "Oskar Nyman", "Clara Whitlock", "Jude Fenwick", "Nell Carver", "Ravi Menon", "Wren Salter", "Ida Crane"];
const named = (rows) => rows.map(([ev, x], i) => [NAMES[i], `${NAMES[i].split(" ")[1]} Literary`, ev, x]);
export const QLD = {
  one: named([q(0, 56)]),
  week: named([q(6, 50), q(3, 39), q(0, 84)]),
  fort: named([q(12, 44), q(10, 32), q(9, 75), [[[8, "Queried"], [1, "Partial Requested"]], { by: 13 }], q(5, 37), q(2, 40), [[[10, "Queried"], [3, "Rejected"]], {}]]),
  full: named([
    [[[95, "Queried"], [3, "Offer"]], { by: 11 }], [[[120, "Queried"], [9, "Offer"]], { by: 5 }],
    [[[56, "Queried"], [20, "Full Requested"]], { by: -6 }], [[[40, "Queried"], [11, "Partial Requested"]], { by: 3 }],
    [[[63, "Queried"], [35, "Partial Requested"]], { by: -21 }], [[[70, "Queried"], [30, "Full Requested"]], { by: 1 }], [[[50, "Queried"], [5, "Partial Requested"]], { by: null }],
    q(12, null), q(15, null), q(40, null),
    q(70, -15), q(75, -20), q(80, -27), [[[90, "Queried"], [60, "Partial Requested"], [55, "Partial Sent"]], { by: -16 }],
    q(110, -29), q(120, -40), q(130, -64), q(140, -80), q(150, -100), q(100, null), q(90, -50, { nudged: 40 }), q(70, -15, { nrmn: true }),
    q(18, 38), q(6, 50), q(50, -1), q(60, -13), q(80, -30, { nudged: 10 }), q(20, 22, { remind: 2 }),
    [[[120, "Queried"], [70, "Rejected"]], {}], [[[160, "Queried"], [110, "Partial Requested"], [104, "Partial Sent"], [60, "Rejected"]], {}], [[[140, "Queried"], [5, "Rejected"]], {}], [[[200, "Queried"], [30, "No Response"]], {}],
  ]),
};
/* Desktop Birds-eye v1.4.1 — the full campaign and one query nobody dated (no sent date, no history) */
QLD.undated = [...QLD.full, ["Otto Pell", "Pell Literary", [[0, "Queried"]], { by: null, nodates: true }]];
/* Desktop Birds-eye v1.4.2 — the same, and an offer past its answer-by date, and a query nudged twice (each nudge in the
   activity log, the last on the query too): with a 4-week quiet window its date moves 100 days ago → 42 days ago → 18 ahead */
QLD.v142 = [...QLD.undated,
  ["Marta Lind", "Lind Literary", [[100, "Queried"], [25, "Offer"]], { by: -6 }],
  ["Hugo Sand", "Sand Literary", [[130, "Queried"]], { by: -100, nudged: 10, nudges: [70, 10] }]];
export const qldMs = (k) => `qld-${k}-ms`;
export function qldFixture(uid, nowMs, only) {
  const manuscripts = [], agents = [], queries = [], log = [];
  for (const [k, rows] of Object.entries(QLD)) {
    if (only && k !== only) continue;
    manuscripts.push([qldMs(k), { id: qldMs(k), userId: uid, title: `The Salt Orchard ${k}`, status: "Querying", genre: "Literary", ageCategory: "Adult", wordCount: 92000 }]);
    rows.forEach(([name, agency, ev, x], i) => {
      const id = `qld-${k}-${i}`, agentId = `${id}-ag`;
      agents.push([agentId, { id: agentId, userId: uid, name, agency, dateAdded: isoAt(nowMs, -220), submissionStatus: "Open", noResponseMeansNo: !!x.nrmn, materialsWanted: ["Query Letter", "Synopsis"], genres: ["Literary"], mswlNotes: "Quiet, character-led fiction." }]);
      const [days, status] = ev[ev.length - 1];
      const d = { id, userId: uid, agentId, manuscriptId: qldMs(k), status, sendMethod: ["Email", "Online Form", "Query Manager"][i % 3], dateSent: isoAt(nowMs, -ev[0][0]), lastStatusChange: isoAt(nowMs, -days) };
      for (const [n, s] of ev) {
        const f = { "Partial Requested": "partialRequestedDate", "Partial Sent": "partialSentDate", "Full Requested": "fullRequestedDate", "Full Sent": "fullSentDate" }[s];
        if (f) d[f] = isoAt(nowMs, -n);
      }
      if (x.by != null) {
        if (status === "Offer") d.offerResponseDeadline = isoAt(nowMs, x.by);
        else if (/Requested/.test(status)) d.expectedSendDate = isoAt(nowMs, x.by);
        else { d.writerExpectedDate = isoAt(nowMs, x.by); d.writerExpectedSetAt = isoAt(nowMs, -days); }
      }
      if (x.nudged != null) d.lastNudgeSentDate = isoAt(nowMs, -x.nudged);
      if (x.remind != null) d.nudgeDate = isoAt(nowMs, -x.remind);
      if (x.nodates) { delete d.dateSent; delete d.lastStatusChange; queries.push([id, d]); return; }
      queries.push([id, d]);
      (x.nudges ?? []).forEach((n, j) => log.push([id, `${id}-n${j}`, { id: `${id}-n${j}`, userId: uid, queryId: id, activityType: "Nudge Sent", eventKey: "nudge_sent", date: isoAt(nowMs, -n), createdAt: isoAt(nowMs, -n) }]));
      ev.forEach(([n, s], j) => log.push([id, `${id}-e${j}`, { id: `${id}-e${j}`, userId: uid, queryId: id, type: s, resultingStatus: s, date: isoAt(nowMs, -n), createdAt: isoAt(nowMs, -n) }]));
    });
  }
  return { manuscripts, agents, queries, log };
}
