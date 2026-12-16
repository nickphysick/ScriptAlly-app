/**
 * Asked again v1 · Part 2 — ONE VOICE: the only place a request, the send that answers it, or the stage a request
 * stands on is put into words. Every surface reads the request picture (lib/requestPicture) and words it here; a
 * request, send or stage line built anywhere else fails `requestVoiceCensus.test.ts`.
 *
 * | Where                      | First request                          | Asked for more                         | Changed while open                  |
 * | thread row                 | "{A} asked for a partial" / "… your full manuscript" | "{A} asked for more"     | the first's line + "Changed {date}" |
 * | materials under it         | the materials asked for                | the materials, or "{A} didn't say what" | the latest materials                |
 * | card header                | the stage name                         | the stored stage name (v1.2: no More-requested label) | the stage name           |
 * | To-do row, desk bar, Next  | "Send {A} your partial" / "… your full" | "Send {A} more" (one title everywhere) | as first                            |
 * | the send that answers it   | as built                               | "You sent {A} more"                    | as built                            |
 * | desk hawk line             | as built                               | "{A} wants to read more."              | as built                            |
 * | desk line under it         | "{A} asked for {materials} on {date}." | the same, or "{A} asked on {date} and didn't say what to send." | "{A} asked on {first}, and changed it to {materials} on {change}." |
 * | feed                       | as built                               | "{A} asked for more"                   | no new feed line                    |
 *
 * ⚠️ NO GENDERED PRONOUN FOR AN AGENT (CLAUDE.md): the brief's "He asked …" lines name the agent (their first name).
 */
import { QueryStatus } from "../types";
import { isPickedOther, matLabel, type StepMaterial } from "./stepMaterials";
import { AUTHOR_BIO, moreSampleLabel } from "./howMuchMore";
import { dayMonth, MONTHS_SHORT } from "./dates";
import type { PictureRequest, RequestKind } from "./requestPicture";

const DM = (ms: number) => dayMonth(ms);
const andList = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export { STAGE_WORDS, stageName } from "./stageWords";

/** a material in a request for more (v1.2, lib/howMuchMore): "The next 3 chapters" (no `from`), "Up to chapter 3"
 *  (`from` 1), "Pages 11 to 60" (a range) — never "First 3 chapters" */
export function requestMatLabel(m: StepMaterial, more: boolean, again?: Again | null): string {
  if (more && m.kind === "sample") return moreSampleLabel(m) ?? matLabel(m);
  /* v1.2 — on a request for more, a material that had already gone reads ", again" ("Synopsis, again") */
  if (more && again && ((m.kind === "synopsis" && again.syn) || (isAuthorBio(m) && again.bio))) return `${matLabel(m)}, again`;
  return matLabel(m);
}
/** which of the request's picks had already gone before it was asked (lib/howMuchMore `againOf` over `sentSoFar`) */
export interface Again { syn: boolean; bio: boolean }
const isAuthorBio = (m: StepMaterial): boolean => isPickedOther(m) && String(m.name).trim().toLowerCase() === AUTHOR_BIO.toLowerCase();
/** the chips under a request row: the materials; a request for more that names none says "{A} didn't say what"; a first
 *  request that names none shows none (a default is never shown as something the agent asked for) */
export function requestMatsChips(r: Pick<PictureRequest, "mats" | "more">, first: string, again?: Again | null): string[] {
  return r.mats.length ? r.mats.map((m) => requestMatLabel(m, r.more, again)) : r.more ? [`${first} didn’t say what`] : [];
}
/** v1.2 — the To-do row's second line for a request for more: "{Agent name} · Pages 11 to 60, synopsis"; just the name
 *  when the agent named nothing (a list row never says "again": the thread step does) */
export function sendRowLine(r: Pick<PictureRequest, "mats" | "more"> | null, name: string): string {
  if (!r?.more || !r.mats.length) return name;
  const what = r.mats.map((m, i) => { const l = requestMatLabel(m, true); return i ? `${l.charAt(0).toLowerCase()}${l.slice(1)}` : l; }).join(", ");
  return name ? `${name} · ${what}` : what;
}
/** materials inside a sentence: "the next 50 pages", "10 pages and a synopsis" */
export function requestMatsWords(r: Pick<PictureRequest, "mats" | "more">): string {
  return andList(r.mats.map((m) => {
    const l = requestMatLabel(m, r.more);
    return m.kind === "synopsis" && !m.name ? "a synopsis" : /^(Next|First) /.test(l) ? `the ${l.charAt(0).toLowerCase()}${l.slice(1)}` : m.kind === "letter" || m.kind === "synopsis" ? l : `${l.charAt(0).toLowerCase()}${l.slice(1)}`;
  }));
}

/** the thread row (card, panel, To-do preview, phone): who asked for what */
export function requestRowTitle(r: Pick<PictureRequest, "kind" | "more">, first: string): string {
  if (r.more) return `${first} asked for more`;
  return r.kind === "partial" ? `${first} asked for a partial` : r.kind === "full" ? `${first} asked for your full manuscript` : `${first} asked you to revise and resubmit`;
}
/** the flag beside a changed request's row */
export const changedFlag = (r: Pick<PictureRequest, "changedMs">): string | null => (r.changedMs ? `Changed ${DM(r.changedMs)}` : null);
export const RECORDED_TWICE = "Recorded twice";
/** Card replies v1 (BAKED 5) — the flag on a partial the full replaced (lib/requestPicture rule 3); the step stays */
export const replacedFlag = (r: Pick<PictureRequest, "replacedById">): string | null => (r.replacedById ? "Replaced by a later request" : null);

/** the To-do row, the desk bar and the card's "Next" */
/* Ruling (14 Dec): ONE title for a request for more, everywhere — "Send {Agent} more". What was asked for shows only where
   the query's history is loaded (the thread's chips, the desk's line under the hawk, the starting ticks), so no list
   surface needs a request's materials, and every list reads `more` off the query's stored fields (lib/requestPictures). */
export function sendTaskTitle(r: Pick<PictureRequest, "more"> | null, kind: RequestKind, first: string): string {
  if (r?.more) return `Send ${first} more`;
  return kind === "partial" ? `Send ${first} your partial` : kind === "full" ? `Send ${first} your full` : `Send ${first} your revision`;
}
/** the same, where the agent is already named beside it (the Query Centre row's Next cell): "Send your partial",
 *  "Send more" */
export function sendNextWords(r: Pick<PictureRequest, "more"> | null, kind: RequestKind): string {
  if (r?.more) return "Send more";
  return kind === "partial" ? "Send your partial" : kind === "full" ? "Send your full" : "Send your revision";
}
/** Stage B — the "the" register of the same send: "Send the partial" / "Send the full" / "Send the revision", and "Send
 *  more" for a request for more */
export function sendTheWords(r: Pick<PictureRequest, "more"> | null, kind: RequestKind): string {
  if (r?.more) return "Send more";
  return kind === "partial" ? "Send the partial" : kind === "full" ? "Send the full" : "Send the revision";
}
/** Stage B — a request's own sentence, after the agent's name or "They": " asked for a partial" / " asked for the full
 *  manuscript" / " asked you to revise and resubmit", and " asked for more" for a request for more */
export function askedTail(r: Pick<PictureRequest, "more"> | null, kind: RequestKind): string {
  if (r?.more && kind !== "rr") return " asked for more";
  return kind === "partial" ? " asked for a partial" : kind === "full" ? " asked for the full manuscript" : " asked you to revise and resubmit";
}
/** Stage B — the same, short: " asked for a partial" / " asked for the full" / " asked for more" */
export function askedTailShort(r: Pick<PictureRequest, "more"> | null, kind: RequestKind): string {
  if (r?.more && kind !== "rr") return " asked for more";
  return kind === "partial" ? " asked for a partial" : kind === "full" ? " asked for the full" : " asked you to revise and resubmit";
}
/** the desk's hawk line: null keeps the built line */
export const hawkLine = (r: Pick<PictureRequest, "more"> | null, first: string): string | null => (r?.more ? `${first} wants to read more.` : null);
/** the desk's line under the hawk: what was asked for and when. A first request that names nothing says what kind it
 *  was ("asked for a partial on 28 Jun"); a request for more that names nothing "didn't say what to send" */
export function deskAskLine(r: Pick<PictureRequest, "kind" | "mats" | "more" | "askedMs" | "changedMs">, first: string): string {
  const what = requestMatsWords(r) || (r.more ? "" : r.kind === "partial" ? "a partial" : r.kind === "full" ? "your full manuscript" : "");
  if (r.kind === "rr" && !r.mats.length) return `${first} asked you to revise and send it again on ${DM(r.askedMs)}.`;
  if (r.changedMs) return what ? `${first} asked on ${DM(r.askedMs)}, and changed it to ${what} on ${DM(r.changedMs)}.` : `${first} asked on ${DM(r.askedMs)}, and changed it on ${DM(r.changedMs)}.`;
  return what ? `${first} asked for ${what} on ${DM(r.askedMs)}.` : `${first} asked on ${DM(r.askedMs)} and didn’t say what to send.`;
}
/** the feed: a request for more has its own words; a change makes no new line (null) */
export function feedRequestLine(r: Pick<PictureRequest, "more" | "kind">, first: string, isChange: boolean): string | null {
  if (isChange) return null;
  return requestRowTitle(r, first);
}
/** a send that answers a request for more: "You sent {A} more"; null keeps the built line */
export function moreSentTitle(answered: Pick<PictureRequest, "more"> | null, first: string): string | null {
  if (!answered?.more) return null;
  return `You sent ${first} more`;
}
/** the "asked for" tick label on the send desk: nothing asked → "Tick what you send" */
export const tickLabel = (r: Pick<PictureRequest, "mats"> | null): string => (r && !r.mats.length ? TICK_WHAT_YOU_SEND : "Tick what went");
/** the respond step's notice while a request of that kind is open (Part 3 rule 4) */
export const stillOpenTitle = (r: Pick<PictureRequest, "askedMs">, first: string): string => `${first}’s request from ${DM(r.askedMs)} is still open`;
/** the Housekeeping item for a request recorded twice (Part 5 rule 2) */
export const tidyTitle = (first: string): string => `Tidy ${first}’s history`;
export const TIDY_SUB = "One request is recorded twice";
export const tidyDeskLine = (first: string, ms: number): string => `${first}’s request on ${DM(ms)} is recorded twice.`;

/** Part 3 rules 2–3 — the picker's "didn't say" choice (exclusive of every material) and its note box's placeholder.
 *  Named, never a pronoun (Nick, 14 Dec); without a name to hand, the plain form. */
export const didntSay = (first?: string | null): string => (first?.trim() ? `${first.trim()} didn’t say` : "Didn’t say");
export const DIDNT_SAY = didntSay();
export const notePlaceholder = (first?: string | null): string => `Anything ${first?.trim() || "they"} said (optional)`;
export const NOTE_PLACEHOLDER = notePlaceholder();

/** Part 3 rule 4 — logging a request of a kind already open: the picker's label (it starts on the request's current
 *  materials, and saving changes the open request, rule 2); the notice is `stillOpenTitle` */
export const changeAskLabel = (first: string): string => `Change what ${first} asked for`;
/** the Record a response journey's request tiles (lib/queryActions/respondStages `replyKindWords`): after a send, the
 *  partial tile is a request for more (rule A); with a request open, that request's tile changes it (rule C) */
export const askedMoreTile = (first: string): { t: string; s: string } => ({ t: "Asked for more", s: `More pages, or something ${first} hasn’t seen yet` });
export const changeAskTile = (first: string): { t: string; s: string } => ({ t: changeAskLabel(first), s: "The open request changes and keeps its first date" });

/** Part 4 — the send desk: a first partial naming no size ("Choose pages"); a request for more naming nothing */
export const CHOOSE_PAGES = "Choose pages";
export const TICK_WHAT_YOU_SEND = "Tick what you send";

/* ── Part 4 rule 4 — sending again is a correction to the send, never a step ── */
export const SENT_AGAIN = { label: "I sent it again", sub: "It didn’t arrive the first time", today: "Today", other: "Another day" } as const;
const SENT_AGAIN_HEAD = /^Sent again\. First sent (\d{1,2}) ([A-Z][a-z]{2}) (\d{4})\.\s*/;
/** the first send's day a corrected send's note carries, or null */
export function sentAgainFirstMs(note: unknown): number | null {
  const m = typeof note === "string" ? SENT_AGAIN_HEAD.exec(note) : null;
  if (!m) return null;
  const mon = (MONTHS_SHORT as readonly string[]).indexOf(m[2]);
  return mon < 0 ? null : new Date(Number(m[3]), mon, Number(m[1]), 12).getTime();
}
/** the send's note after "I sent it again": "Sent again. First sent {date}." ahead of any note (once, the first send's day) */
export function sentAgainNote(firstMs: number, note: unknown): string {
  const d = new Date(firstMs);
  const rest = (typeof note === "string" ? note : "").replace(SENT_AGAIN_HEAD, "");
  return `Sent again. First sent ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}.${rest ? ` ${rest}` : ""}`;
}
/** the Tidy desk's two answers (Part 5 rule 2) */
export const TIDY_KEEP = "Keep one";
export const TIDY_DISTINCT = "They were two different requests";
