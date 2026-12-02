/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * THE LOG SAVE — moved out of LogJourney's commit (D1) for Query Centre v149, so the journey and the query card's
 * "+ Log a query" (D1 in the card) write one payload through one `addQuery`. How the materials were recorded is
 * frozen here and never read back from a live package (§C3).
 *
 * `logDefaults` is the journey's own opening answers once an agent is chosen: their usual reply window (8 weeks when
 * they state none), and if nothing comes back, a nudge a week after it — or "close it" where no response means no.
 */
import { sampleToMaterial } from "../sentSample";
import type { useScriptAllyDb } from "../db";
import { QueryStatus, SubmissionMethod, type Agent, type QueryMaterial } from "../../types";
import { addDays, dayIso, reminderAnchors } from "./dates";
import { writerExpectedUnknownWrite } from "../expectedDate";
import { sentPieces, summaryWith, type PackageCard } from "./packages";
import type { Materials } from "./sample";

type Db = ReturnType<typeof useScriptAllyDb>;
export type IfNo = "nudge" | "close" | "nothing";
export const IF_NO_STORED: Record<IfNo, string> = {
  nudge: "Remind me to nudge",
  close: "Mark as no response automatically",
  nothing: "Do nothing",
};

/** Materials → the query's stored `materialsWanted`, the shape the rest of the app reads. */
export function materialsToQuery(m: Materials, other: string | null = null): (string | QueryMaterial)[] {
  const out: (string | QueryMaterial)[] = [];
  if (m.ql) out.push("Query Letter");
  if (m.syn) out.push("Synopsis");
  /* v54: the one writer — a section from further in keeps where it started; an opening sample is unchanged */
  const sample = sampleToMaterial(m.s);
  if (sample) out.push(sample);
  /* Asks parity v1 — "Something else", as the agent's card stores its own: the writer's words, as one more material.
     Every reader of a query's materials (the card's pill, the Materials tab, "What went") then lists it. */
  if (other && other.trim()) out.push(other.trim());
  return out;
}

export interface PieceVersions { qlId: string | null; synId: string | null; qlVersion: string | null; synVersion: string | null; bookVersion: string | null; other: string | null }

export interface LogPlan {
  id: string;
  manuscriptId: string;
  agent: Agent;
  sent: Date;
  via: SubmissionMethod;
  /** the package chosen, or null when chosen individually */
  pkCard: PackageCard | null;
  mat: Materials;
  pieceV: PieceVersions;
  /** a package the individual send started from, with what changed (the journey's "based on"); null for none */
  basedOn: { pk: PackageCard; changes: string[] } | null;
  /** the reply date; null when the writer says it is Unknown (Log a query v1.3), which saves none */
  expect: Date | null;
  /** the writer moved the reply date off the agent's usual */
  writerExpected: boolean;
  /** Log a query · Unknown v1 — the writer chose Unknown on the Nudge step (desktop journey only; the phone and the old
   *  journey never set it). The record stamps that statement with no date, so the agent's weeks never stand in for it. */
  replyUnknown?: boolean;
  ifNo: IfNo;
  nudgeDate: Date | null;
  requery: boolean;
  /** "no response means no" as answered, when it differs from the agent's record */
  nrmnOverride: boolean | null;
}

export function logDefaults(agent: Agent, sent: Date): Pick<LogPlan, "expect" | "writerExpected" | "ifNo" | "nudgeDate" | "nrmnOverride"> {
  const wks = agent.responseTimeWeeks && agent.responseTimeWeeks > 0 ? agent.responseTimeWeeks : null;
  const expect = addDays(sent, (wks ?? 8) * 7);
  const ifNo: IfNo = agent.noResponseMeansNo ? "close" : "nudge";
  const nudgeDate = ifNo === "nudge" ? reminderAnchors(expect, [["week", "A week later", 7]])[0].d : null;
  return { expect, writerExpected: !wks, ifNo, nudgeDate, nrmnOverride: null };
}

/** The pieces going out, and their versions: a package's own, or the current letter and synopsis chosen individually. */
export function pieceVersions(pkCard: PackageCard | null, mat: Materials, qlV: { id: string; versionName?: string | null } | null | undefined, synV: { id: string; versionName?: string | null } | null | undefined): PieceVersions {
  return pkCard
    ? { qlId: pkCard.qlId, synId: pkCard.synId, qlVersion: pkCard.qlVersion, synVersion: pkCard.synVersion, bookVersion: pkCard.bookVersion, other: pkCard.other }
    : { qlId: mat.ql ? qlV?.id ?? null : null, synId: mat.syn ? synV?.id ?? null : null, qlVersion: mat.ql ? qlV?.versionName ?? null : null, synVersion: mat.syn ? synV?.versionName ?? null : null, bookVersion: null, other: null };
}

export function logPayload(p: LogPlan): { payload: Record<string, unknown>; summary: string } {
  const pieces = sentPieces(p.mat, p.pieceV);
  const summary = summaryWith(pieces, p.pkCard?.name ?? null, !p.pkCard && p.basedOn && p.basedOn.changes.length ? p.basedOn.pk.name : null);
  const versionIds = [p.pieceV.qlId, p.pieceV.synId].filter((x): x is string => !!x);
  const record: Record<string, unknown> = p.pkCard
    ? { sentHow: "package", sentPackageId: p.pkCard.id, sentPackageEdition: p.pkCard.edition, sentPackageName: p.pkCard.name }
    : { sentHow: "individual", ...(p.basedOn && p.basedOn.changes.length ? { basedOnPackageId: p.basedOn.pk.id, basedOnPackageEdition: p.basedOn.pk.edition, sentChanges: p.basedOn.changes } : {}) };
  const payload: Record<string, unknown> = {
    id: p.id,
    manuscriptId: p.manuscriptId,
    agentId: p.agent.id,
    /* kept in step with sentPackageId for older readers — empty when not a package (§C3) */
    packageId: p.pkCard ? p.pkCard.id : "",
    materialsWanted: materialsToQuery(p.mat, p.pkCard ? null : p.pieceV.other),
    personalisationNotes: "",
    sendMethod: p.via,
    dateSent: dayIso(p.sent),
    ifNoResponse: IF_NO_STORED[p.ifNo],
    ...record,
    sentMaterials: summary,
    sentVersions: versionIds,
    ...(p.nudgeDate ? { nudgeDate: dayIso(p.nudgeDate) } : {}),
    /* "Close it" is the app's existing auto-close, which fires from `responseDeadline`: the writer's choice writes that
       date, and only that choice does. ⚠️ Log a query v1.3 — IN THE QUERY'S OWN WRITE. It was an `updateQuery` straight
       after `addQuery`, which returns silently when the query is not yet in the loaded list (and a query added a moment
       ago is not), so the close date was never written. `addQuery` keeps a stated `responseDeadline` on a Queried query. */
    ...(p.ifNo === "close" && p.expect ? { status: QueryStatus.QUERIED, responseDeadline: closeDateIso(p.expect) } : {}),
    ...(p.writerExpected && p.expect ? { writerExpectedDate: dayIso(p.expect), writerExpectedSetAt: new Date().toISOString() } : {}),
    /* Log a query · Unknown v1 (Nick, 24 Nov: as Record a response v2.1.1) — Unknown is the writer's statement that no reply
       date is known: the stamp with no date (lib/expectedDate `writerExpectedUnknownWrite`), which beats the agent's weeks */
    ...(p.replyUnknown && !p.expect ? { writerExpectedSetAt: writerExpectedUnknownWrite().writerExpectedSetAt } : {}),
    ...(p.requery ? { requery: true } : {}),
    ...(p.nrmnOverride != null ? { nrmnOverride: p.nrmnOverride } : {}),
  };
  return { payload, summary };
}

export async function saveLog(db: Db, p: LogPlan): Promise<void> {
  const { payload, summary } = logPayload(p);
  const res = await db.addQuery(payload as never, false, { eventKey: p.requery ? "requery_sent" : "query_sent", details: summary, stampPackage: !!p.pkCard });
  if (!res.success) throw new Error(res.error || "Couldn't log the query");
}

/**
 * ⚠️ Log a query v1.3 · THE CLOSE DATE IS THE DAY AFTER THE REPLY DATE, AT ITS START. The auto-close fires once
 * `responseDeadline` has passed; noon on the reply date closed it on the reply date itself, while every surface says
 * "Closes {the day after}". The start of the next day makes the words true: a full reply day, then it closes.
 */
export const closeDateIso = (expect: Date): string =>
  new Date(expect.getFullYear(), expect.getMonth(), expect.getDate() + 1, 0, 0, 0).toISOString();
