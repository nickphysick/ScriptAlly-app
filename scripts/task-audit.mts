/**
 * TASK CONSISTENCY AUDIT v1 — READ-ONLY. For one account, does every task, its desk and the query card agree?
 *
 *   npx tsx scripts/task-audit.mts                               the local emulator, the harness account
 *   ALLOW_LIVE_FIRESTORE=1 npx tsx scripts/task-audit.mts        the live dev database (scriptally-dev)
 *   … --harness                                                  sign in as the harness (SA_E2E_EMAIL / SA_E2E_PASSWORD, .env.local)
 *   … --email you@example.com                                    sign in as that account; the password is asked for on the terminal
 *   (with neither, it asks for the email and the password)
 *   … --as-before <backup.json>                                  lay a repair backup's "before" fields over the read, in memory only
 *
 * R13–R16 (Thread truth lock v1) run lib/threadTruth over every query: R13 the header and nothing hidden (I1, I2), R14 the
 *   task's cause and its desk (I3, I4), R15 order and the latest step in view (I6, I7), R16 the send desk's starting ticks
 *   are the request's materials, saved under the kind and version asked for (I8). I5 is R4.
 * R17–R21 (Asked again v1) the request picture's rules: R17 one request, one task, one feed line (I9), R18 one kind on
 *   every surface (I10), R19 no typed text shown as asked (I11), R20 the desk names only its request's materials (I12),
 *   R21 the writer changes an open request rather than saving a second (I13). R22 lists each request recorded twice (the
 *   "Tidy {Agent}'s history" task, which the engine mirror below raises as the app does).
 *
 * Prints a Markdown report to standard out: the account's email and totals, failures per rule, then every failure with
 * the query id, the agent, the two values that disagree and where each came from.
 *
 * ⚠️ IT NEVER WRITES. The only Firestore calls are getDoc / getDocs; there is no import of a write function. Prod is
 *    refused (tests/e2e/fsTarget.mjs `targetEnv`), and live dev needs ALLOW_LIVE_FIRESTORE=1, like every script here.
 * ⚠️ THE TASK LIST IS THE APP'S OWN. Tasks are not stored: `src/lib/db.tsx` derives them on every render (the "Compute
 *    Tasks" effect). That block is a React effect and cannot be imported, so `engineTasks` below MIRRORS it for every
 *    query-linked type, the materials gaps and the agent gaps, and says where. Everything after it is the app's code,
 *    imported: `assembleBoardColumns` → `trayItem` → `wsTasks` (useWsCore's list, the To-do list's rows), the desk's
 *    count (`deskCount`), the tray's figure (`trayFigure`), the derivation (`computeRecomputedFields`). Where the engine
 *    changes, change `engineTasks` with it.
 * ⚠️ Modules that import CSS or the Firebase client are loaded through a stub (below): this script makes its own app,
 *    through fsTarget, and the app's client is never initialised.
 */
import { register } from "node:module";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, doc, getDoc, getDocs } from "firebase/firestore";
import { targetEnv, harnessPassword, TARGET_PROJECT } from "../tests/e2e/fsTarget.mjs";

/* ── the stub loader: CSS and images are empty; src/lib/firebase.ts is replaced by inert exports ── */
const LOADER = `
const FB = "export const app = null; export const db = null; export const auth = null;" +
  "export const OperationType = { CREATE: 'create', UPDATE: 'update', DELETE: 'delete', LIST: 'list', GET: 'get', WRITE: 'write' };" +
  "export function handleFirestoreError(e) { throw e; }";
export async function load(url, ctx, next) {
  if (/\\.(css|png|svg|jpe?g|webp|gif)(\\?.*)?$/.test(url)) return { format: "module", source: "export default '';", shortCircuit: true };
  if (/\\/src\\/lib\\/firebase\\.ts$/.test(url)) return { format: "module", source: FB, shortCircuit: true };
  return next(url, ctx);
}`;
register(`data:text/javascript,${encodeURIComponent(LOADER)}`);

const SRC = new URL("../src/", import.meta.url).href;
const imp = (p: string) => import(SRC + p);
const T = await imp("types.ts");
const { QueryStatus, ManuscriptStatus, SubmissionStatus } = T;
const { computeRecomputedFields } = await imp("lib/recomputeFields.ts");
const { normalizeResultingStatus, getActivityTime } = await imp("lib/queryDerivation.ts");
const { replyTask, nrmnFor, awaitsAgent } = await imp("lib/taskPrecedence.ts");
const { entryDatesFor, latestFeedReplies, isAgentReplyFeed } = await imp("lib/agentReply.ts");
const { expectedFor } = await imp("lib/qcSummary.ts");
const { scheduledReminder } = await imp("lib/nudgeState.ts");
const { flagMatchesTask, isFlagSuppressing, subjectChange } = await imp("lib/taskFlags.ts");
const { agentTaskNeeds, taskSurvivesMute } = await imp("lib/todoHousekeeping.ts");
const { hasOfferDecision } = await imp("lib/offerDecision.ts");
const { queriesMissingMaterials, isBulkMaterialsGap, MATERIALS_BULK_RECORD_ID, materialsSetAside } = await imp("lib/queryMaterialsGap.ts");
const { agentPrimary } = await imp("lib/agentDisplay.ts");
const { elapsedPhrase, daysBetween } = await imp("lib/elapsed.ts");
const { MONTHS_SHORT } = await imp("lib/dates.ts");
const { contactPrefsOf } = await imp("lib/contactPrefs.ts");
const { assembleBoardColumns, boardFigures } = await imp("lib/todoColumns.ts");
const { trayItem, groupFor, SWEEP_NEED } = await imp("lib/todoTray.ts");
const { wsTasks, wsSections, breakdownOf, trayFigure } = await imp("lib/todoWs.ts");
const { sendAskMs, deskCount } = await imp("components/todo/ws/wsStartDays.ts");
const { threadAskOf } = await imp("lib/threadAsk.ts");
const { requestAskedAt } = await imp("lib/stageDates.ts");
const { matLabel } = await imp("lib/qc152Write.ts");
const { threadTruth } = await imp("lib/threadTruth.ts");
const { twicePairs, distinctOf } = await imp("lib/requestPictures.ts");
const { TWICE_TASK } = await imp("lib/requestPicture.ts");
const { TIDY_SUB, tidyTitle } = await imp("lib/requestVoice.ts");

/* ── sign in ── */
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
/* ONE reader for every question: a second reader would lose a line the first had already buffered. The prompts go to
   standard error, so standard out carries only the report. While the password is typed, nothing is echoed. */
let muted = false, rl: ReturnType<typeof createInterface> | null = null, lines: AsyncIterator<string> | null = null;
async function ask(q: string, hidden = false): Promise<string> {
  rl ??= createInterface({ input: process.stdin, output: new Writable({ write(c, e, cb) { if (!muted) process.stderr.write(c, e as BufferEncoding); cb(); } }), terminal: !!process.stdin.isTTY });
  lines ??= rl[Symbol.asyncIterator]();
  process.stderr.write(q);
  muted = hidden;
  const r = await lines.next();
  muted = false;
  if (hidden) process.stderr.write("\n");
  return r.done ? "" : String(r.value).trim();
}
let email: string, password: string;
if (process.argv.includes("--harness")) {
  email = process.env.SA_E2E_EMAIL ?? "harness@scriptally.test";
  password = harnessPassword() ?? "";
  if (!password) throw new Error("No harness password (SA_E2E_PASSWORD in the environment or .env.local).");
} else {
  email = arg("--email") ?? process.env.SA_AUDIT_EMAIL ?? (await ask("Email: "));
  password = process.env.SA_AUDIT_PASSWORD ?? (await ask("Password (not shown): ", true));
  rl?.close();
}
const env = targetEnv();
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
}, "task-audit");
const dbId = env.VITE_FIREBASE_DATABASE_ID;
const fs = !dbId || dbId === "(default)" ? getFirestore(app) : getFirestore(app, dbId);
const { user } = await signInWithEmailAndPassword(getAuth(app), email, password);
const uid = user.uid;

/* ── read the account once (reads only) ── */
type Row = Record<string, any>;
const all = async (name: string): Promise<Row[]> => (await getDocs(collection(fs, "users", uid, name))).docs.map((d) => ({ ...d.data(), id: d.data().id ?? d.id, _docId: d.id }));
const userDoc: Row = { ...((await getDoc(doc(fs, "users", uid))).data() ?? {}), id: uid };
const [queries, agents, manuscripts, activities, userTasks, taskFlags, packages] = await Promise.all(
  ["queries", "agents", "manuscripts", "activities", "tasks", "taskFlags", "packages"].map(all));
/* --as-before <backup.json>: lay the stored fields a repair backed up (tests/e2e/recomputeAccount.mts on
   query-stage-source-v1) over what was read, IN MEMORY, to show what the audit said before that repair. Nothing is written. */
const before = arg("--as-before");
if (before) {
  const { readFileSync } = await import("node:fs");
  const b = JSON.parse(readFileSync(before, "utf8")) as { uid: string; queries: { id: string; before: Row }[] };
  if (b.uid !== uid) throw new Error(`Refusing: the backup is for ${b.uid}, signed in as ${uid}.`);
  for (const x of b.queries) { const q = queries.find((y) => y.id === x.id); if (q) for (const [k, v] of Object.entries(x.before)) { if (v == null) delete q[k]; else q[k] = v; } }
}
const logs = new Map<string, { id: string; data: Row }[]>();
for (const q of queries) {
  logs.set(q.id, (await getDocs(collection(fs, "users", uid, "queries", q._docId, "activity"))).docs.map((d) => ({ id: d.id, data: d.data() })));
}

const NOW = Date.now();
const now = new Date(NOW);
const localYMD = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const ms = (v: unknown): number | null => { if (v == null || v === "") return null; const t = getActivityTime(v); return Number.isFinite(t) && t > 0 ? t : null; };
const day = (v: unknown): string => { const t = ms(v); return t == null ? "—" : new Date(t).toISOString().slice(0, 10); };
const agentById = new Map(agents.map((a) => [a.id, a]));
const nameOf = (q: Row) => { const a = agentById.get(q.agentId); return a ? agentPrimary(a) || "(no name)" : "(no agent)"; };

/* ════ THE ENGINE — MIRRORS src/lib/db.tsx "Compute Tasks periodically" (lines 1160–1544 at 1633935fe) ════ */
function engineTasks(): { derived: Row[]; active: Row[] } {
  const out: Row[] = [];
  const holding = new Map<string, number>();
  for (const a of activities) {
    if (!isAgentReplyFeed(a) || !a.queryId) continue;
    const t = new Date(a.date).getTime();
    if (Number.isNaN(t)) continue;
    const p = holding.get(a.queryId);
    if (p === undefined || t > p) holding.set(a.queryId, t);
  }
  const latestReplies = latestFeedReplies(activities);
  const todayISO = now.toISOString().slice(0, 10);
  const push = (t: Row) => out.push({ priority: "suggested", description: "", context: "", actionLabel: "", actionPath: "queries", manuscriptTitle: "", ...t });
  for (const q of queries) {
    const m = manuscripts.find((x) => x.id === q.manuscriptId);
    const agent = agents.find((a) => a.id === q.agentId);
    if (!m || !agent) continue;
    const aName = agentPrimary(agent), mTitle = m.title;
    if (q.status === QueryStatus.OFFER && !hasOfferDecision(q.id, activities)) push({ id: `task-offer-${q.id}`, priority: "urgent", title: `Offer received from ${aName}!`, manuscriptTitle: mTitle, relatedRecordId: q.id, taskType: "offer_received" });
    const offerRef = q.offerRefQueryId ? queries.find((x) => x.id === q.offerRefQueryId) : undefined;
    const liveOther = ![QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE, QueryStatus.SIGNED].includes(q.status);
    if ((q.status === QueryStatus.OFFER || q.status === QueryStatus.SIGNED) && activities.some((a) => a.queryId === q.id && a.resultingStatus === QueryStatus.OFFER && a.tellLater === true)) {
      const left = queries.filter((x) => x.offerRefQueryId === q.id && x.offerTold === false).length;
      if (left > 0) {
        const by = q.status === QueryStatus.OFFER && q.offerResponseDeadline ? new Date(String(q.offerResponseDeadline)) : null;
        const byWords = by && !Number.isNaN(by.getTime()) ? ` · answer by ${by.getDate()} ${MONTHS_SHORT[by.getMonth()]}` : "";
        push({ id: `task-offer-tell-all-${q.id}`, priority: "urgent", title: q.status === QueryStatus.SIGNED ? `Tell ${left} ${left === 1 ? "agent" : "agents"} you’ve signed with ${aName}` : `Tell ${left} ${left === 1 ? "agent" : "agents"} about ${aName}’s offer${byWords}`, manuscriptTitle: mTitle, relatedRecordId: q.id, taskType: "offer_tell_all" });
      }
    }
    if (offerRef && q.offerReply === "full" && liveOther && [QueryStatus.QUERIED, QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT, QueryStatus.FULL_REQUESTED].includes(q.status))
      push({ id: `task-offer-full-${q.id}`, priority: "urgent", title: `Send the full to ${aName}`, manuscriptTitle: mTitle, relatedRecordId: q.id, taskType: "offer_send_full" });
    if (q.status === QueryStatus.WITHDRAWN && q.withdrawTold === false && (q.closingReason === "withdrew" || q.closingReason === "accepted_offer")) {
      const signed = q.closingReason === "accepted_offer";
      push({ id: `task-${signed ? "signed" : "withdraw"}-tell-${q.id}`, title: signed ? `Tell ${aName} you've signed` : `Tell ${aName} you've withdrawn`, manuscriptTitle: mTitle, relatedRecordId: q.id, taskType: signed ? "signed_tell" : "withdraw_tell" });
    }
    if (q.agentRecheckOn && new Date(q.agentRecheckOn).getTime() <= NOW) push({ id: `task-recheck-${q.id}`, title: `Check on ${aName}`, manuscriptTitle: mTitle, relatedRecordId: q.id, taskType: "agent_recheck", actionPath: "agents" });
    if (q.status === QueryStatus.PARTIAL_REQUESTED) push({ id: `task-partial-${q.id}`, priority: "urgent", title: `${aName} requested a partial manuscript`, manuscriptTitle: mTitle, context: `Request from ${aName}`, relatedRecordId: q.id, taskType: "partial_requested" });
    if (q.status === QueryStatus.FULL_REQUESTED) push({ id: `task-full-${q.id}`, priority: "urgent", title: `Full script requested by ${aName}! 🎉`, manuscriptTitle: mTitle, context: `Request from ${aName}`, relatedRecordId: q.id, taskType: "full_requested" });
    if (q.status === QueryStatus.REVISE_RESUBMIT) push({ id: `task-rr-${q.id}`, priority: "urgent", title: `R&R Invitation from ${aName}`, manuscriptTitle: mTitle, relatedRecordId: q.id, taskType: "revise_resubmit" });
    const entry = entryDatesFor(q, null, latestReplies.get(q.id) ?? null);
    const reply = replyTask({
      status: q.status, replyDateMs: entry.replyDateMs, expectedMs: expectedFor(q, agent, latestReplies.get(q.id) ?? null).ms,
      dateSent: q.dateSent, responseDeadline: q.responseDeadline, responseTimeWeeks: agent.responseTimeWeeks, noResponseMeansNo: nrmnFor(q, agent),
      lastNudgeSentDate: q.lastNudgeSentDate, closePlan: q.closePlan,
      writerNudgeDate: entry.reminderMs != null ? new Date(entry.reminderMs).toISOString() : q.nudgeDate,
      reminderScheduled: !!scheduledReminder(userTasks, q.id, todayISO), repliedSinceMs: holding.get(q.id) ?? null, now: NOW,
    });
    if (reply === "close") {
      const silent = q.dateSent ? daysBetween(new Date(q.dateSent).getTime(), NOW) : null;
      push({ id: `task-no-res-close-${q.id}`, title: silent != null ? `No response from ${aName} for ${elapsedPhrase(silent)}. Consider closing?` : `No response from ${aName}. Consider closing?`, manuscriptTitle: mTitle, context: "Archiving recommendation", relatedRecordId: q.id, taskType: "no_response_close", reason: "no-reply" });
    } else if (reply === "nudge") {
      push({ id: `task-nudge-${q.id}`, priority: "overdue", title: `Nudge due: ${aName}`, manuscriptTitle: mTitle, context: "Follow-up needed", relatedRecordId: q.id, taskType: "nudge_overdue", reason: q.lastNudgeSentDate ? "nudge-again" : "nudge-first" });
    }
  }
  const supp = (f: Row) => isFlagSuppressing(f, NOW, subjectChange(f, activities)?.ms);
  const matAside = materialsSetAside(taskFlags, (f: Row) => { const fl = taskFlags.find((x) => x.taskType === f.taskType && x.queryId === f.queryId); return !!fl && supp(fl); });
  const gaps = queriesMissingMaterials({ queries, activities, agents, manuscripts, displayName: agentPrimary }).filter((g: Row) => !matAside.has(g.queryId));
  if (isBulkMaterialsGap(gaps.length)) push({ id: "task-materials-bulk", title: `${gaps.length} queries have no record of what you sent`, context: "Record gap", relatedRecordId: MATERIALS_BULK_RECORD_ID, taskType: "materials_unrecorded_bulk", actionPath: "todo" });
  else for (const g of gaps) push({ id: `task-materials-${g.queryId}`, title: `No record of what you sent ${g.agentName}`, manuscriptTitle: g.manuscriptTitle, context: "Record gap", relatedRecordId: g.queryId, taskType: "materials_unrecorded", actionPath: "todo" });
  for (const m of manuscripts) {
    if (m.status === ManuscriptStatus.READY_TO_QUERY && !queries.some((q) => q.manuscriptId === m.id))
      push({ id: `task-query-start-${m.id}`, priority: "overdue", title: `Start querying for '${m.title}'`, manuscriptTitle: m.title, relatedRecordId: m.id, taskType: "querying_unstarted", actionPath: "agents" });
  }
  const hkSettled = contactPrefsOf(userDoc, now).settled;
  for (const a of agents) {
    if (a.starRating === 5 && a.submissionStatus === SubmissionStatus.OPEN && !a.setAside && !queries.some((q) => q.agentId === a.id))
      push({ id: `task-dream-agent-${a.id}`, title: `Query Dream Agent: ${agentPrimary(a)}`, manuscriptTitle: manuscripts[0]?.title || "Your manuscript", relatedRecordId: a.id, taskType: "dream_agent_unqueried" });
    if (agentTaskNeeds(a, queries, hkSettled).length > 0)
      push({ id: `task-dq-${a.id}`, title: `Complete MSWL details for ${agentPrimary(a)}`, context: "Research clean-up", relatedRecordId: a.id, taskType: "data_quality_poor", actionPath: "agents" });
  }
  /* Asked again v1 — db.tsx: a request recorded twice, from the feed (lib/requestPictures twicePairs) */
  for (const [qid] of twicePairs(activities, distinctOf(taskFlags))) {
    const q = queries.find((x) => x.id === qid);
    if (!q) continue;
    const ag = agents.find((x) => x.id === q.agentId);
    push({ id: `task-twice-${qid}`, title: tidyTitle(ag ? agentPrimary(ag) : "the agent"), description: TIDY_SUB, relatedRecordId: qid, taskType: TWICE_TASK, actionLabel: "Tidy", actionPath: "queries" });
  }
  const muted = userDoc.mutedTaskRules ?? [];
  const active = out.filter((t) => {
    const flag = taskFlags.find((f) => flagMatchesTask(f, t.taskType, t.relatedRecordId));
    if (flag && supp(flag) && t.taskType !== "offer_received" && t.taskType !== "materials_unrecorded_bulk") return false;
    const ag = t.taskType === "data_quality_poor" ? agents.find((a) => a.id === t.relatedRecordId) : undefined;
    return taskSurvivesMute(t.taskType, ag, muted, queries, hkSettled);
  });
  return { derived: out, active };
}
const { derived: engineAll, active: engine } = engineTasks();

/* ════ THE TO-DO LIST — the app's own pipeline (src/components/todo/ws/useWsCore.ts lines 55–74) ════ */
const hkSettled = contactPrefsOf(userDoc, now).settled;
const { cols, hkGroups } = assembleBoardColumns({ tasks: engine, userTasks, queries, agents, manuscripts, taskFlags, activities, now: NOW, today: localYMD(NOW), mutedTaskRules: userDoc.mutedTaskRules, hkSettled });
const live = [...cols.todo, ...cols.today];
const trayDb = { queries, agents, manuscripts, userTasks, activities, packages, taskFlags, hkGroups };
const items = live.map((c: Row) => trayItem(c, trayDb, NOW));
const sweepNeed = (i: Row) => (i.sweep ? SWEEP_NEED[i.card.sweepRule ?? ""] ?? null : null);
const memberIds = (i: Row) => (groupFor(i.card, trayDb)?.members ?? []).map((m: Row) => m.agentId).filter(Boolean);
const gapsForBatch = queriesMissingMaterials({ queries, activities, agents, manuscripts, displayName: agentPrimary });
const gapMembers = (i: Row) => (i.card.taskType === "materials_unrecorded_bulk" ? gapsForBatch.map((g: Row) => ({ queryId: g.queryId, agentId: g.agentId })) : []);
const rows: Row[] = wsTasks(items, agents, sweepNeed, memberIds, NOW, gapMembers, queries);

/* ════ PER QUERY: the thread (the query's `activity` log), the feed (top-level `activities`), the stored fields ════ */
const S = QueryStatus;
const REQ_OF_SENT: Record<string, string> = { [S.PARTIAL_SENT]: S.PARTIAL_REQUESTED, [S.FULL_SENT]: S.FULL_REQUESTED, [S.RESUBMITTED]: S.REVISE_RESUBMIT };
const SENT_OF_TASK: Record<string, string> = { partial_requested: S.PARTIAL_SENT, full_requested: S.FULL_SENT, revise_resubmit: S.RESUBMITTED, offer_send_full: S.FULL_SENT };
const REQ_OF_TASK: Record<string, string | null> = { partial_requested: S.PARTIAL_REQUESTED, full_requested: S.FULL_REQUESTED, revise_resubmit: S.REVISE_RESUBMIT, offer_send_full: null };
const CLOSED = new Set([S.REJECTED, S.WITHDRAWN, S.NO_RESPONSE, S.SIGNED]);
interface Ev { id: string; status: string; ms: number | null; mats: string; store: "thread" | "feed"; link?: string }
const matKey = (raw: unknown): string => (Array.isArray(raw) ? raw.filter((m) => m && typeof m === "object" && "kind" in m).map((m: Row) => matLabel(m, { free: true })).sort().join(" + ") : "");
const threadOf = (qid: string): Ev[] => (logs.get(qid) ?? []).map((d) => ({ id: d.id, status: normalizeResultingStatus(d.data.resultingStatus) ?? normalizeResultingStatus(d.data.type) ?? "", ms: ms(d.data.createdAt), mats: matKey(d.data.materials), store: "thread" as const }))
  .filter((e) => e.status).sort((a, b) => (a.ms ?? 0) - (b.ms ?? 0));
const feedOf = (qid: string): Ev[] => activities.filter((a) => a.queryId === qid && normalizeResultingStatus(a.resultingStatus))
  .map((a) => ({ id: a.id, status: normalizeResultingStatus(a.resultingStatus), ms: ms(a.date), mats: matKey(a.materials), store: "feed" as const, link: a.logEntryId }))
  .sort((a, b) => (a.ms ?? 0) - (b.ms ?? 0));
const feedLogSorted = (qid: string) => activities.filter((x) => x.queryId === qid).sort((x, y) => String(x.date).localeCompare(String(y.date)));
const last = <X,>(xs: X[], p: (x: X) => boolean) => [...xs].reverse().find(p);

interface Fail { rule: string; qid: string; who: string; a: string; b: string; note?: string }
const fails: Fail[] = [];
const fail = (rule: string, q: Row | null, a: string, b: string, note?: string) => fails.push({ rule, qid: q?.id ?? "—", who: q ? nameOf(q) : "—", a, b, note });

const openByQuery = new Map<string, Row[]>();
for (const t of engine) if (queries.some((q) => q.id === t.relatedRecordId)) openByQuery.set(t.relatedRecordId, [...(openByQuery.get(t.relatedRecordId) ?? []), t]);
const SEND = new Set(["partial_requested", "full_requested", "revise_resubmit", "offer_send_full"]);
const CHASE = new Set(["nudge_overdue", "no_response_close"]);
let noHistory = 0;

for (const q of queries) {
  const th = threadOf(q.id), fd = feedOf(q.id);
  const derived = th.length ? computeRecomputedFields(logs.get(q.id) ?? []) : null;
  if (!derived) noHistory += 1;
  const open = openByQuery.get(q.id) ?? [];

  /* R4 — stored stage against the thread (and the dates the derivation writes) */
  if (derived && derived.status !== q.status) fail("R4", q, `stored status "${q.status}" (queries/{id}.status)`, `thread stage "${derived.status}" (computeRecomputedFields over queries/{id}/activity)`);
  if (derived) for (const f of ["partialRequestedDate", "partialSentDate", "fullRequestedDate", "fullSentDate"] as const) {
    if (day(q[f]) !== day(derived[f])) fail("R4", q, `stored ${f} ${day(q[f])}`, `thread ${f} ${day(derived[f])}`, "date");
  }

  for (const t of open) {
    /* R1 — an open send whose thread already holds the send after the request it answers */
    if (SEND.has(t.taskType)) {
      const sent = SENT_OF_TASK[t.taskType], req = REQ_OF_TASK[t.taskType];
      const r = req ? last(th, (e) => e.status === req) : undefined;
      const s = last(th, (e) => e.status === sent && (r?.ms == null || (e.ms ?? 0) >= r.ms));
      if (s) fail("R1", q, `open task ${t.taskType} (engine, from stored status "${q.status}")`, `thread: ${sent} ${day(s.ms)}${r ? ` after ${req} ${day(r.ms)}` : ""}`);
    }
    /* R2 — a task that cannot apply at the thread's stage */
    const st = derived?.status ?? q.status;
    const ok = t.taskType === "partial_requested" ? st === S.PARTIAL_REQUESTED : t.taskType === "full_requested" ? st === S.FULL_REQUESTED
      : t.taskType === "revise_resubmit" ? st === S.REVISE_RESUBMIT : t.taskType === "offer_received" ? st === S.OFFER
      : CHASE.has(t.taskType) ? awaitsAgent(st) : t.taskType === "offer_send_full" ? !CLOSED.has(st) && st !== S.FULL_SENT && st !== S.OFFER : true;
    if (!ok) fail("R2", q, `open task ${t.taskType}`, `thread stage "${st}"${derived ? "" : " (no thread: stored)"}; stored "${q.status}"`);
  }
  /* R3 — two open tasks for one query that cannot both be true */
  const kinds = open.map((t) => t.taskType);
  const sends = kinds.filter((k) => SEND.has(k)), chases = kinds.filter((k) => CHASE.has(k));
  if ((sends.length && chases.length) || chases.length > 1 || sends.length > 1 || new Set(kinds).size !== kinds.length)
    fail("R3", q, `open: ${kinds.join(" + ")}`, `one query (stored "${q.status}")`);

  /* R7 — the two stores, step by step (status-bearing steps only) */
  const used = new Set<string>();
  /* pair by id (or the feed's logEntryId), then by stage on the same day, then by stage on the nearest day */
  const near = (e: Ev) => fd.filter((x) => !used.has(x.id) && x.status === e.status).sort((a, b) => Math.abs((a.ms ?? 0) - (e.ms ?? 0)) - Math.abs((b.ms ?? 0) - (e.ms ?? 0)))[0];
  for (const e of th) {
    const f = fd.find((x) => !used.has(x.id) && (x.id === e.id || x.link === e.id))
      ?? fd.find((x) => !used.has(x.id) && x.status === e.status && day(x.ms) === day(e.ms))
      ?? (th.filter((y) => y.status === e.status).length === 1 ? near(e) : undefined);
    if (!f) { fail("R7", q, `thread: ${e.status} ${day(e.ms)} (activity/${e.id})`, "feed: missing"); continue; }
    used.add(f.id);
    if (f.status !== e.status) fail("R7", q, `thread: ${e.status} (activity/${e.id})`, `feed: ${f.status} (activities/${f.id})`, "type");
    else if (day(f.ms) !== day(e.ms)) fail("R7", q, `thread: ${e.status} ${day(e.ms)}`, `feed: ${f.status} ${day(f.ms)} (activities/${f.id})`, "date");
    else if (f.mats !== e.mats) fail("R7", q, `thread ${e.status} materials: ${e.mats || "none"}`, `feed materials: ${f.mats || "none"}`, "materials");
  }
  for (const f of fd) if (!used.has(f.id)) fail("R7", q, "thread: missing", `feed: ${f.status} ${day(f.ms)} (activities/${f.id})`);
}

/* ── per To-do row: the desk against the card ── */
const quietFacts = () => ({}) as never; // only "quiet" rows read it; R6 does not count them (see the report)
for (const t of rows) {
  const q = t.query as Row | undefined;
  if (!q || (t.kind !== "send" && t.kind !== "rr")) continue;
  const th = threadOf(q.id);
  const req = t.kind === "rr" ? S.REVISE_RESUBMIT : String(q.status) === S.FULL_REQUESTED ? S.FULL_REQUESTED : S.PARTIAL_REQUESTED;
  const feedRows = feedLogSorted(q.id);
  /* R6 — the desk's "asked" date against the thread's. The app's own reads (Thread truth lock v1): the open send desk takes
     the thread's request day first; the list's count takes it only where the query holds no request date (useThreadAsks).
     (This once called sendAskMs(q, feedRows, NOW), an older signature: scripts/ are outside the root type check.) */
  const ask = threadAskOf(logs.get(q.id) ?? [], q, agentById.get(q.agentId) ?? null);
  const deskAsk = sendAskMs(q, NOW, ask?.ms);
  const listAsk = (id: string) => (id === q.id && requestAskedAt(q) == null ? ask?.ms : undefined);
  const thLast = last(th, (e) => e.status === req), thFirst = th.find((e) => e.status === req);
  const cnt = deskCount(t, { today: new Date(now.getFullYear(), now.getMonth(), now.getDate()), nowMs: NOW, logOf: feedLogSorted, askOf: listAsk, quietFacts });
  const fig = trayFigure(t, NOW);
  if (thLast && day(deskAsk) !== day(thLast.ms))
    fail("R6", q, `desk: asked ${day(deskAsk)} · ${cnt?.days ?? "—"} days (sendAskMs over activities)`, `card thread: ${req} ${day(thFirst?.ms)}${thFirst !== thLast ? ` (latest ${day(thLast.ms)})` : ""} (queries/{id}/activity)`);
  /* both count days since the agent asked: the desk (deskCount → sendAskMs, newest feed request first) and the tray's
     figure (trayFigure → requestAskedMs, the stored date first, else the earliest feed request). A tray figure that counts
     something else ("past expected") is not compared. */
  if (cnt && fig && /^\d+$/.test(fig.n) && Number(fig.n) !== cnt.days && /waiting/.test(fig.words))
    fail("R6", q, `desk count ${cnt.days} days (deskCount)`, `tray figure ${fig.n} ${fig.words} (trayFigure / requestAskedMs)`, "days");
  /* R8 — a desk step that arrives answered while an earlier one is open: TodoWorkspace.tsx:696 ticks "When might {first}
     reply?" whenever the agent has a saved reply time, and the preview's Next foot then says "Reply expected · by
     {today + weeks}" (todoDeskNext `deskNext`, TodoWorkspace.tsx:1489) before the send is logged */
  const wk = t.agent?.responseTimeWeeks;
  if (wk && wk > 0) {
    const by = new Date(now.getFullYear(), now.getMonth(), now.getDate() + wk * 7);
    fail("R8", q, `desk step 3 "When might ${t.first} reply?" ticked (${wk} weeks, agents/{id}.responseTimeWeeks)`, `step "When did it go?" still open; preview Next: "Reply expected · by ${localYMD(by.getTime())}"`);
    /* R5 — the preview's Next names a different action (a reply) from the open task (a send) */
    fail("R5", q, `open task: ${t.title}`, `preview Next: Reply expected by ${localYMD(by.getTime())} (desk forecast, not the query)`);
  }
  /* R9 — what the desk says was asked for (cjSend requestOf: the feed's request step) against the card's (the thread's) */
  const feedReq = [...feedRows].reverse().find((x) => [S.PARTIAL_REQUESTED, S.FULL_REQUESTED, S.REVISE_RESUBMIT].includes(x.resultingStatus));
  const deskMats = matKey(feedReq?.materials), cardMats = thLast?.mats ?? "";
  if ((deskMats || cardMats) && deskMats !== cardMats) fail("R9", q, `desk asked: ${deskMats || "(none on the feed step; falls back to the query's request fields)"}`, `card request: ${cardMats || "(none on the thread step)"}`);
  const sentAfter = thLast ? th.find((e) => REQ_OF_SENT[e.status] === req && (e.ms ?? 0) >= (thLast.ms ?? 0)) : undefined;
  if (sentAfter && sentAfter.mats !== (deskMats || cardMats)) fail("R9", q, `thread sent ${day(sentAfter.ms)}: ${sentAfter.mats || "(no materials)"}`, `desk would offer to tick: ${deskMats || cardMats || "(the query's request fields)"}`, "sent");
}

/* R5 (the other way) — the saved card's court says the writer owes a step, and the list has no task for it */
for (const q of queries) {
  const th = threadOf(q.id);
  const st = th.length ? computeRecomputedFields(logs.get(q.id) ?? []).status : q.status;
  const owes = st === S.PARTIAL_REQUESTED || st === S.FULL_REQUESTED || st === S.REVISE_RESUBMIT || st === S.OFFER;
  const has = rows.some((t) => t.query?.id === q.id);
  const engineHas = (openByQuery.get(q.id) ?? []).length > 0;
  if (owes && !has) fail("R5", q, `thread stage "${st}" needs the writer`, `no To-do row${engineHas ? " (the engine has one; the board dropped it)" : (engineAll.some((t) => t.relatedRecordId === q.id) ? " (snoozed, set aside or muted)" : "")}`);
}

/* R12 — one agent, two rows the list shows side by side that cannot both be true (a send and a nudge, across queries) */
const byAgent = new Map<string, Row[]>();
for (const t of rows) if (t.agent?.id && ["send", "rr", "nudge", "quiet"].includes(t.kind)) byAgent.set(t.agent.id, [...(byAgent.get(t.agent.id) ?? []), t]);
for (const [, ts] of byAgent) {
  const k = new Set(ts.map((t) => (t.kind === "rr" ? "send" : t.kind)));
  if (ts.length > 1 && (k.size > 1 || ts.length > k.size)) fail("R12", ts[0].query ?? null, ts.map((t) => `"${t.title}" (${t.query?.id ?? "—"}, stored ${t.query?.status ?? "—"})`).join(" + "), `one agent (agents/${ts[0].agent.id})`);
}

/* R11 — one agent as two records that differ only by case or spacing */
const norm = (s: unknown) => String(s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
const byName = new Map<string, Row[]>();
for (const a of agents) { const n = norm(a.name); if (n) byName.set(n, [...(byName.get(n) ?? []), a]); }
for (const [, as] of byName) if (as.length > 1) {
  fail("R11", null, as.map((a) => `"${a.name}" (agents/${a.id}, ${rows.filter((t) => t.agent?.id === a.id).length} rows)`).join(" + "), "one name, more than one record (case and spacing ignored)");
}

/* R13–R16 — THE THREAD TRUTH LOCK (lib/threadTruth, Thread truth lock v1): what the card draws, what the header says and
   what the task asks, by the app's own functions. I5 (stored against the thread) is R4 above, so it is not repeated. */
const TRUTH_RULE: Record<string, string> = { I1: "R13", I2: "R13", I3: "R14", I4: "R14", I6: "R15", I7: "R15", I8: "R16",
  /* Asked again v1 */ I9: "R17", I10: "R18", I11: "R19", I12: "R20", I13: "R21" };
for (const q of queries) {
  const d = threadTruth({ log: logs.get(q.id) ?? [], stored: q, agent: agentById.get(q.agentId) ?? null, feed: activities.filter((a) => a.queryId === q.id), nowMs: NOW });
  for (const x of d) if (TRUTH_RULE[x.inv]) fail(TRUTH_RULE[x.inv], q, x.a, x.b, `${x.inv} ${x.what}`);
}

/* R22 — a request recorded twice (informational: the app raises "Tidy {Agent}'s history" for each) */
for (const [qid, pair] of twicePairs(activities, distinctOf(taskFlags))) {
  const q = queries.find((x: Row) => x.id === qid) ?? null;
  fail("R22", q, `${pair.kind} request ${pair.keepId} · ${new Date(pair.ms).toISOString().slice(0, 10)}`, `recorded again as ${pair.dupId}`, "Tidy task raised");
}

/* R10 — the counts. What each is meant to count (Part A of the report): */
const sections = wsSections(rows, "category");
const pileSum = sections.reduce((n: number, s: Row) => n + s.tasks.length, 0);
const bd = breakdownOf(sections);
const counts = { listRows: rows.length, piles: pileSum, breakdownSum: bd.wait + bd.nudge + bd.quiet + bd.house, engineActive: engine.length, boardCards: live.length };
if (counts.piles !== counts.listRows) fail("R10", null, `list rows ${counts.listRows} (wsTasks)`, `sum of the piles ${counts.piles} (wsSections "category")`);
if (counts.breakdownSum + rows.filter((t) => t.group === "yours").length !== counts.listRows) fail("R10", null, `list rows ${counts.listRows}`, `Overview breakdown wait+nudge+quiet+house ${counts.breakdownSum} + yours ${rows.filter((t) => t.group === "yours").length}`);
/* the side menu badge counts BOARD CARDS (boardFigures, ShellSidebar.tsx:73): a sweep is one card where the list has a row
   per agent, and the materials cards are several cards where the list has one batch row. Anything else is unexplained. */
const MATS = new Set(["materials_unrecorded", "materials_unrecorded_bulk"]);
const sweepCards = items.filter((i: Row) => i.sweep && sweepNeed(i)).length, sweepRows = rows.filter((t) => t.item.sweep && t.need).length;
const matCards = items.filter((i: Row) => MATS.has(i.card.taskType ?? "")).length, matRows = rows.filter((t) => t.kind === "batch" || MATS.has(t.item.card.taskType ?? "")).length;
const restCards = live.length - sweepCards - matCards, restRows = rows.length - sweepRows - matRows;
const badge = boardFigures(cols).cards;
if (restCards !== restRows) fail("R10", null, `side menu badge ${badge} board cards (${restCards} once sweeps and materials are set aside)`, `To-do rows ${rows.length} (${restRows} once sweeps and materials are set aside)`, "badge");

/* ════ THE REPORT ════ */
const RULES: [string, string][] = [
  ["R1", "task against thread"], ["R2", "task against stage"], ["R3", "two tasks, one query"], ["R4", "stored stage against thread"],
  ["R5", "next action against task"], ["R6", "dates"], ["R7", "the two stores"], ["R8", "answered steps"], ["R9", "materials"],
  ["R10", "counts"], ["R11", "agents"], ["R12", "one agent, two rows (added)"],
  ["R13", "thread truth: header and nothing hidden (I1, I2)"], ["R14", "thread truth: the task's cause and its desk (I3, I4)"], ["R15", "thread truth: order and latest in view (I6, I7)"], ["R16", "thread truth: the send desk starts on what was asked (I8)"],
  ["R17", "requests: one task, one feed line (I9)"], ["R18", "requests: one kind everywhere (I10)"], ["R19", "requests: no typed text as asked (I11)"],
  ["R20", "requests: the desk names only its request (I12)"], ["R21", "requests: the writer changes an open request (I13)"], ["R22", "requests: recorded twice (Tidy task)"],
];
const hit = new Set(fails.filter((f) => f.qid !== "—").map((f) => f.qid));
const p = (s = "") => console.log(s);
p(`# Task consistency audit — ${email}`);
p();
if (before) p(`- ⚠️ Stored query fields overlaid IN MEMORY from ${before} (the state before that repair); nothing was written`);
p(`- Target: ${TARGET_PROJECT}${dbId ? ` (database ${dbId})` : ""} · read at ${now.toISOString()} · uid ${uid}`);
p(`- ${queries.length} queries (${noHistory} with no stage step in their thread) · ${agents.length} agents · ${activities.length} feed rows · ${[...logs.values()].reduce((n, l) => n + l.length, 0)} thread rows`);
p(`- Tasks: engine ${engineAll.length} derived, ${engine.length} after snoozes and mutes · board ${live.length} cards · To-do list ${rows.length} rows (piles ${pileSum}: ${sections.map((s: Row) => `${s.name} ${s.tasks.length}`).join(", ")})`);
p(`- Counts: side menu badge ${badge} (board cards: sweeps as one, each materials card) · "To do" tab ${rows.length} + set-up steps still open (not read here) · desk bar "of n" = the filtered rows, ${rows.length} unfiltered · Overview header ${rows.length}`);
p(`- Queries with a failure: ${hit.size} · clean: ${queries.length - hit.size}`);
p();
p("| Rule | Failures | Queries |");
p("|---|---|---|");
for (const [r, n] of RULES) { const f = fails.filter((x) => x.rule === r); p(`| ${r} ${n} | ${f.length} | ${new Set(f.filter((x) => x.qid !== "—").map((x) => x.qid)).size} |`); }
p();
for (const [r, n] of RULES) {
  const f = fails.filter((x) => x.rule === r);
  if (!f.length) continue;
  p(`## ${r} · ${n} (${f.length})`);
  p();
  for (const x of f) p(`- \`${x.qid}\` · ${x.who}${x.note ? ` · ${x.note}` : ""} — ${x.a} ≠ ${x.b}`);
  p();
}
p("## To-do list rows");
p();
for (const t of rows) p(`- ${t.kind} · ${t.title}${t.query ? ` · \`${t.query.id}\` stored "${t.query.status}"` : ""}`);
process.exit(0);
