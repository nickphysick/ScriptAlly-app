/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — the List row's Next cell. It is worded FROM the query's pile (lib/smart172 `stand172`) and its
 * one next date, so a cell can never contradict the group its row is in (it replaces lib/next169, which read a rule of its own).
 *
 *   offer    Answer the offer      received 26 Nov            (no date in the history: Answer by 8 Dec)
 *   req      Send by 12 Dec        in 3 days / 6 days over    (no date: Send your partial, asked 3 days ago)
 *   nodate   Add a reply date      sent 15 Nov
 *   nudge    Nudge                 2 wks over
 *   close    Consider closing      9 wks over · nudge or close  ("· close it" where no reply means no)
 *   window   Expect reply by 4 Jan (a due reminder: your reminder, 26 Nov)
 *            Reply was due 26 Nov  3 days over             (past its date, inside the 14 days)
 *   closed   Closed                24 Nov
 */
import { sendNextWords } from "./requestVoice";
import { openRequestOf } from "./requestPictures";
import { QueryStatus } from "../types";
import type { QcRow } from "./qcSummary";
import { shortDate } from "./qc151";
import { nextDay } from "./qc153";
import { ACT172, closedMs172, nextMs172, offerMs172, stand172 } from "./smart172";
import { nudgeMsOf, remindedMs, type Stamped } from "./queryState";
import { rowAct } from "./qc1512";
import type { DrawerMode } from "./queryActions/drawerStore";

const DAY = 86_400_000;
const sod = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const days = (a: number, b: number) => Math.round((sod(b) - sod(a)) / DAY);
/** Birds-eye's durations (lib/birdsWorld `num`): days, and weeks from 14 days */
export const span172 = (n: number): string => (Math.round(n / 7) >= 2 && n >= 14 ? `${Math.round(n / 7)} wks` : `${n} ${n === 1 ? "day" : "days"}`);

/** waiting on the agent: how its date is introduced — before it and on it, or past it but not yet nudge due (Birds-eye v1.4.1).
 *  Desktop Birds-eye v1.4.2: "Expect reply by" (was "They reply by"), on the List, Birds-eye and the Responses card alike */
export const replyLead172 = (over: number): string => (over > 0 ? "Reply was due" : "Expect reply by");

export interface NextCell172 { value: string; line: string | null; you: boolean; mode: DrawerMode | null }

export function nextCell172(r: QcRow, nowMs: number): NextCell172 {
  const s = stand172(r, nowMs);
  const you = (ACT172 as readonly string[]).includes(s);
  const at = nextMs172(r, nowMs);
  const over = at == null ? null : days(at, nowMs);
  const cell = (value: string, line: string | null, mode: DrawerMode | null = null): NextCell172 => ({ value, line, you, mode });
  switch (s) {
    case "closed": { const t = closedMs172(r); return cell("Closed", t != null ? shortDate(t, nowMs) : null); }
    case "offer": {
      const t = offerMs172(r);
      return t != null ? cell("Answer the offer", `received ${shortDate(t, nowMs)}`, "offer")
        : cell(r.expectedMs != null ? `Answer by ${nextDay(r.expectedMs, nowMs)}` : "Answer the offer", null, "offer");
    }
    case "req": {
      if (at != null && over != null) return cell(`Send by ${nextDay(at, nowMs)}`, over > 0 ? `${span172(over)} over` : over === 0 ? "today" : `in ${span172(-over)}`, "sent");
      const from = r.stageStartMs ?? (r.history?.spans ?? []).map((x) => x.startMs).filter(Number.isFinite).sort((a, b) => b - a)[0] ?? null;
      const n = from == null ? null : Math.max(0, days(from, nowMs));
      /* Asked again v1 — the voice's words for the open request (lib/requestVoice): "Send more pages" for a request for more */
      const what = sendNextWords(r.id ? openRequestOf({ id: r.id }) : null, r.status === QueryStatus.FULL_REQUESTED ? "full" : r.status === QueryStatus.REVISE_RESUBMIT ? "rr" : "partial");
      return cell(what, n == null ? null : n === 0 ? "asked today" : `asked ${span172(n)} ago`, "sent");
    }
    case "nodate": return cell("Add a reply date", r.sentMs != null ? `sent ${shortDate(r.sentMs, nowMs)}` : null);
    case "nudge": return cell("Nudge", over != null ? `${span172(over)} over` : null, "nudge");
    case "close": {
      const x = r as QcRow & Stamped;
      const what = x.policyClose ? "close it" : "nudge or close";
      const inStage = r.stageStartMs != null ? days(r.stageStartMs, nowMs) : null;
      const how = over != null ? (over > 0 ? `${span172(over)} over` : "quiet from today") : inStage != null ? `no reply in ${span172(inStage)}` : null;
      return cell("Consider closing", how ? `${how} · ${what}` : what, rowAct(r, nowMs)?.mode ?? "close");
    }
    case "window": {
      const rem = r.query ? remindedMs({ ...r, nrmn: false }, nowMs) : null;
      const nudged = r.query ? nudgeMsOf({ ...r, nrmn: false }, nowMs) : null;
      const line = rem != null ? `your reminder, ${shortDate(rem, nowMs)}` : over != null && over > 0 ? `${span172(over)} over` : nudged != null ? `nudged ${shortDate(nudged, nowMs)}` : null;
      return cell(`${replyLead172(over as number)} ${nextDay(at as number, nowMs)}`, line);
    }
    default: { const unhandled: never = s; return unhandled; }
  }
}
