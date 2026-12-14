/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do desks v1 · 1.5 (design-refs/todo-desks-v1/) — THE PREVIEW CARD'S NEXT FOOT: what comes next for this query, as the
 * desk stands. It shows the current next step on opening and follows the writer's answers live ("Send Greg your partial ·
 * 14 days" → "Reply expected · by 27 Jan"). Pure: the desk passes what it knows; nothing here reads or writes.
 * ⚠️ The real card's own foot (QcCard152 `Foot`, footer1522) reads the SAVED query and is hidden in the preview (todoWs.css);
 *    this foot stands in its place and reads the desk's answers, so it can say what logging will make true.
 */
import { sendTaskTitle } from "./requestVoice";
import type { PictureRequest } from "./requestPicture";
export type NextGlyph = "nudge" | "send" | "offer" | "close" | "clock" | "reply" | "wait";
export interface DeskNext { glyph: NextGlyph; event: string; when: string; stage: "offer" | null }

export type DeskNextIn =
  | { k: "nudge"; first: string; picked: string | null }
  | { k: "send"; first: string; noun: "partial" | "full" | "revision"; days: number | null; ready: boolean; expectedBy: string | null; request?: Pick<PictureRequest, "kind" | "more" | "mats"> | null }
  | { k: "offer"; first: string; by: string | null; ans: "yes" | "no" | "later" | null; on: string | null }
  | { k: "close"; first: string; past: string | null; act: "close" | "wait" | "replied" | null; backOn: string | null };

const poss = (f: string) => (f.endsWith("s") ? `${f}’` : `${f}’s`);
const daysWord = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function deskNext(x: DeskNextIn): DeskNext {
  switch (x.k) {
    case "nudge":
      return x.picked ? { glyph: "wait", event: `Wait for ${poss(x.first)} reply`, when: `nudged ${x.picked}`, stage: null }
        : { glyph: "nudge", event: `Nudge ${x.first}`, when: "overdue", stage: null };
    case "send":
      return x.ready ? (x.expectedBy ? { glyph: "clock", event: "Reply expected", when: `by ${x.expectedBy}`, stage: null }
        : { glyph: "wait", event: `Wait for ${poss(x.first)} reply`, when: "no date yet", stage: null })
        : { glyph: "send", event: sendTaskTitle(x.request ?? null, x.noun === "revision" ? "rr" : x.noun, x.first), when: x.days != null ? daysWord(x.days) : "", stage: null };
    case "offer":
      if (x.ans === "yes") return { glyph: "offer", event: `Signed with ${x.first}`, when: x.on ?? "", stage: "offer" };
      if (x.ans === "no") return { glyph: "close", event: "Closed: you turned it down", when: x.on ?? "", stage: "offer" };
      return { glyph: "offer", event: `Answer ${poss(x.first)} offer`, when: x.by ? `by ${x.by}` : "", stage: "offer" };
    case "close": {
      const unchanged = { glyph: "close" as const, event: "Close it, or give it longer", when: x.past ?? "", stage: null };
      const act = x.act;
      if (act === null) return unchanged;
      if (act === "close") return { glyph: "close", event: "Closed with no reply", when: "today", stage: null };
      if (act === "wait") return x.backOn ? { glyph: "clock", event: "Back on your list", when: x.backOn, stage: null } : unchanged;
      if (act === "replied") return { glyph: "reply", event: "Record the reply", when: "", stage: null };
      const unhandled: never = act;
      return unhandled;
    }
    default: {
      const unhandled: never = x;
      return unhandled;
    }
  }
}
