/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4 — what Birds-eye says about a query, beyond its bar. Both read the List's own functions
 * and fork neither:
 *   - THE WORDS ON THE BAR (`birdsWords`) are the first line of the List's Next cell (lib/nextCell172); both its lines, joined
 *     with " · ", are the tooltip's (`birdsFull`, v1.4.1).
 *   - THE CARD (`birdsCard`) is one sentence and one action, chosen by the one classifier (lib/smart172 `stand172`) with
 *     its one next date (`nextMs172`), and the Next cell's own journey where it has one.
 * ⚠️ COPY: never "overdue" or "late"; no he/she for an agent.
 */
import { QueryStatus } from "../types";
import { STAGE_NAME, type QcRow } from "./qcSummary";
import { closedMs172, nextMs172, offerMs172, stand172 } from "./smart172";
import { nextCell172, replyLead172, span172 } from "./nextCell172";
import type { Stamped } from "./queryState";
import type { DrawerMode } from "./queryActions/drawerStore";
import { stageName } from "./stageWords";

/** v1.4.1 — the bar's words: the Next cell's first line ("Nudge", "Expect reply by 29 Dec") */
export const birdsWords = (r: QcRow, nowMs: number): string => nextCell172(r, nowMs).value;
/** the whole Next cell, on one line: "Nudge · 2 wks over" */
export function birdsFull(r: QcRow, nowMs: number): string {
  const c = nextCell172(r, nowMs);
  return c.line ? `${c.value} · ${c.line}` : c.value;
}

const DAY = 86_400_000;
const sod = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const days = (a: number, b: number) => Math.round((sod(b) - sod(a)) / DAY);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "6 December", with the year when it is not this year */
export function longDay(ms: number, nowMs: number): string {
  const d = new Date(ms), y = d.getFullYear();
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${y === new Date(nowMs).getFullYear() ? "" : ` ${y}`}`;
}
/** "in 7 days", "today", "3 days ago" */
const when = (n: number): string => (n === 0 ? "today" : n > 0 ? `in ${span172(n)}` : `${span172(-n)} ago`);

export interface BirdsRun { t: string; b?: true }
export interface BirdsCard {
  k: ReturnType<typeof stand172>;
  lead: BirdsRun[];
  /** the one action: the journey it opens ("date": the agent's reply time, which moves the query's date); null: closed */
  act: { label: string; mode: DrawerMode | "date" } | null;
}
const CLOSED_AS: Partial<Record<QueryStatus, string>> = { [QueryStatus.REJECTED]: "Passed", [QueryStatus.WITHDRAWN]: "Withdrawn", [QueryStatus.NO_RESPONSE]: "Closed with no reply", [QueryStatus.SIGNED]: "Signed" };
const ITEM: Partial<Record<QueryStatus, string>> = { [QueryStatus.FULL_REQUESTED]: "full", [QueryStatus.REVISE_RESUBMIT]: "revision" };
const stageOn = (word: string, ms: number | null, nowMs: number) => (ms != null ? `${word} on ${longDay(ms, nowMs)}` : word);

export function birdsCard(r: QcRow, nowMs: number): BirdsCard {
  const k = stand172(r, nowMs), at = nextMs172(r, nowMs), left = at == null ? null : days(nowMs, at);
  const since = r.stageStartMs ?? (r.status === QueryStatus.QUERIED ? r.sentMs : null);
  const was = stageOn(r.status ? stageName(r.status, { id: r.id }) : "Queried", since, nowMs);
  const t = (s: string): BirdsRun => ({ t: s }), b = (s: string): BirdsRun => ({ t: s, b: true });
  switch (k) {
    case "req": {
      const item = ITEM[r.status as QueryStatus] ?? "partial", cap = item[0].toUpperCase() + item.slice(1);
      const lead = [t(`${stageOn(`${cap} requested`, since, nowMs)}. `)];
      return { k, act: { label: `Mark ${item} sent`, mode: "sent" },
        lead: at != null && left != null ? [...lead, b(`Send it by ${longDay(at, nowMs)}`), t(`, ${when(left)}.`)] : [...lead, b("No send-by date set"), t(".")] };
    }
    case "offer": return { k, act: { label: "Answer the offer", mode: "offer" },
      lead: [t(`${stageOn("Offer received", offerMs172(r) ?? since, nowMs)}. `), b("Answer the offer"), t(", and tell the others.")] };
    case "window": {
      /* past its date but inside the 14 days' grace: still theirs to reply, and the sentence says how far over, as the List does */
      const n = left ?? 0;
      const line = n < 0 ? null : nextCell172(r, nowMs).line;
      return { k, act: { label: "Record a response", mode: "resp" },
        /* v1.4.2: "Expect a reply by 6 December, in 4 days." — the card's own sentence, a reply with its article */
        lead: [t(`${was}. `), b(`${n < 0 ? replyLead172(-n) : "Expect a reply by"} ${longDay(at as number, nowMs)}`), t(`, ${n < 0 ? `${span172(-n)} over` : when(n)}.${line ? ` ${line[0].toUpperCase()}${line.slice(1)}.` : ""}`)] };
    }
    case "nudge": return { k, act: { label: "Log a nudge", mode: "nudge" },
      lead: at != null && left != null ? [t(`${was}. Their reply was due ${longDay(at, nowMs)}, `), b(`${span172(-left)} over`), t(".")] : [t(`${was}. `), b("Nudge due"), t(".")] };
    case "close": {
      const only = !!(r as QcRow & Stamped).policyClose;
      /* the cell's second line less its "· nudge or close", which the sentence says */
      const line = nextCell172(r, nowMs).line ?? "", how = line.includes(" · ") ? line.split(" · ")[0] : null;
      return { k, act: { label: only ? "Close it" : "Nudge or close", mode: nextCell172(r, nowMs).mode ?? "close" },
        lead: [t(`${was}. ${at == null ? (how ? `${how[0].toUpperCase()}${how.slice(1)}. ` : "") : `Their reply was due ${longDay(at, nowMs)}${how ? `, ${how}` : ""}. `}`), b("Gone quiet"), t(only ? ": close it." : ": nudge or close it.")] };
    }
    case "nodate": return { k, act: { label: "Add a reply date", mode: "date" },
      lead: [t(`${was}. `), b("No reply date set"), t(", so we can’t tell you when to nudge.")] };
    case "closed": {
      const c = closedMs172(r), word = CLOSED_AS[r.status as QueryStatus] ?? "Closed";
      const n = c != null && r.sentMs != null ? days(r.sentMs, c) : null;
      return { k, act: null, lead: [t(`${stageOn(word, c, nowMs)}${n != null ? `, after ${n} ${n === 1 ? "day" : "days"}` : ""}.`)] };
    }
    default: { const unhandled: never = k; return unhandled; }
  }
}
