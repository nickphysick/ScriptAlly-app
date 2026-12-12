/**
 * Tasks overview v1 · Part D — "THOUGHT OF SOMETHING ELSE?" (design-refs/tasks-overview-v1 `.tadd`).
 *
 * A white card at the foot of the To-do list page, drawn only where it fits whole (TodoWorkspace decides; see
 * `thoughtFits`). One field, "What do you need to do?", and "Add to my list".
 *
 *   · With words in the field the button fills navy and a choice appears: "A task" (the default) or "Just a note".
 *   · A task is ALWAYS dated: a date button starts at Today and opens the built date picker (DatePick), today onwards.
 *     It is written through `addUserTask` with that `dueDate`.
 *   · A note carries no date (the date button goes) and its button reads "Keep as a note". It is written through the
 *     Corkboard's own create (TodoNoteboardPage: `addUserTask({ text })`, no date), so it is pinned to the Corkboard
 *     and never counts as a to-do.
 *   · Enter adds; Esc clears. "{n} left" from 20 short of the limit (TEXT_MAX: the reference's 80 — the app has no
 *     limit of its own on a task's words; the rules cap at 16384).
 *   · After adding: the field clears and keeps the cursor, back to "A task" and Today; the line reads what happened,
 *     with Undo. Undo is the built undo of a create (`deleteUserTask`) and puts the words, the choice and the date back.
 *   · An empty press writes nothing: the field shakes once, takes a rust edge, and the line says so.
 *
 * ⚠️ No create here ever carries `colour` (the create rule), and nothing writes outside addUserTask/deleteUserTask.
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { AnchoredPanel } from "../AnchoredPanel";
import { DatePick, dayFromYmd } from "./WsControls";
import { formatDate } from "../../../lib/dates";

export const TEXT_MAX = 80;
/** "{n} left" shows from this many characters short of the limit */
export const NEAR_LEFT = 20;
export type ThoughtKind = "task" | "note";
/** the clear the card needs above it (from the workspace) and below it (to the window's foot) */
export const THOUGHT_ABOVE = 48;
export const THOUGHT_BELOW = 32;
/** whether the card fits whole: the room between the workspace's foot and the window's, against its own height */
export function thoughtFits(room: number, cardH: number): boolean {
  return cardH > 0 && room >= THOUGHT_ABOVE + cardH + THOUGHT_BELOW;
}

const ymdOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** the date button's word for a day: Today, Tomorrow, or "Wed 16 Dec" */
export function thoughtDay(ymd: string, todayYmd: string, today: Date): string {
  if (ymd === todayYmd) return "Today";
  if (ymd === ymdOf(addDays(today, 1))) return "Tomorrow";
  const d = dayFromYmd(ymd);
  return formatDate(d, { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

type Said =
  | { kind: "added"; what: ThoughtKind; text: string; day: string; undo: () => Promise<void> }
  | { kind: "back"; what: ThoughtKind }
  | { kind: "empty" };

const CAL = <svg className="tws-tdi" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></svg>;
/** the stamp of a thing added (To-do workspace v2: the add drawer's confirmation wears it too) */
export const STAMP = <span className="tws-stamp" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 2.8L12.5 5" /></svg></span>;

export function WsThought(p: {
  today: Date; todayYmd: string;
  /** writes a dated task; resolves to its id */
  onTask: (text: string, dueDate: string) => Promise<string | undefined>;
  /** writes a dateless note (the Corkboard's create); resolves to its id */
  onNote: (text: string) => Promise<string | undefined>;
  /** the built undo of a create */
  onUndo: (id: string) => Promise<void>;
  /** after a write: the page marks where it went (the Your tasks pile, or the Corkboard tab) */
  onAdded: (what: ThoughtKind) => void;
}) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<ThoughtKind>("task");
  const [due, setDue] = useState(p.todayYmd);
  const [cal, setCal] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);
  const [bad, setBad] = useState(0);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const dateBtn = useRef<HTMLButtonElement>(null);
  const has = text.trim().length > 0;
  const hId = useId();
  /* a day kept past midnight is still today's choice only if it is not yet past */
  useEffect(() => { if (due < p.todayYmd) setDue(p.todayYmd); }, [p.todayYmd, due]);

  const reset = () => { setText(""); setKind("task"); setDue(p.todayYmd); setCal(false); };
  const add = async () => {
    if (busy) return;
    const words = text.trim();
    if (!words) {
      setBad((n) => n + 1); setSaid({ kind: "empty" }); input.current?.focus();
      return;
    }
    const what = kind, day = due;
    setBusy(true);
    let id: string | undefined;
    try { id = what === "note" ? await p.onNote(words) : await p.onTask(words, day); } catch { id = undefined; }
    setBusy(false);
    if (!id) return;
    reset(); setBad(0); input.current?.focus();
    p.onAdded(what);
    const madeId = id;
    setSaid({
      kind: "added", what, text: words, day: thoughtDay(day, p.todayYmd, p.today),
      undo: async () => {
        await p.onUndo(madeId);
        setText(words); setKind(what); setDue(day);
        setSaid({ kind: "back", what });
        input.current?.focus();
      },
    });
  };

  const left = TEXT_MAX - text.length;
  const line = (() => {
    if (!said) return null;
    if (said.kind === "empty") return <span data-tws="thought-said">Type the task first, then add it.</span>;
    if (said.kind === "back") return <span data-tws="thought-said">{said.what === "note" ? "Taken back off your Corkboard." : "Taken back off your list."}</span>;
    const forDay = /^To/.test(said.day) ? said.day.toLowerCase() : said.day;
    return (
      <>
        {STAMP}
        <span data-tws="thought-said">
          <b>{said.text}</b>{said.what === "note" ? " is pinned to your Corkboard." : ` is in Your tasks, for ${forDay}.`}
          <button type="button" data-tws="thought-undo" onClick={() => void said.undo()}>Undo</button>
        </span>
      </>
    );
  })();

  return (
    <section className="tws-tadd" data-tws="thought" data-has={has ? "" : undefined} data-note={kind === "note" ? "" : undefined} aria-labelledby={hId}>
      <div className="tws-thead">
        <h3 id={hId}>Thought of something else?</h3>
        <p>Add it to your list now.</p>
      </div>
      <form className="tws-tform" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <span className="tws-tfield" data-bad={bad ? "" : undefined} key={`f${bad}`}>
          <input ref={input} type="text" value={text} maxLength={TEXT_MAX} placeholder="What do you need to do?" aria-label="Add something to your list" autoComplete="off"
            data-tws="thought-input"
            onChange={(e) => { setText(e.target.value); if (said?.kind === "empty") setSaid(null); if (bad) setBad(0); }}
            onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); reset(); setSaid(null); setBad(0); } }} />
          {left <= NEAR_LEFT ? <span className="tws-tcnt" data-near={left <= 5 ? "" : undefined} data-tws="thought-left">{left} left</span> : null}
        </span>
        {has ? (
          <span className="tws-kind" role="group" aria-label="What is it?">
            <button type="button" data-kind="task" aria-pressed={kind === "task"} onClick={() => { setKind("task"); input.current?.focus(); }}>A task</button>
            <button type="button" data-kind="note" aria-pressed={kind === "note"} onClick={() => { setKind("note"); setCal(false); input.current?.focus(); }}>Just a note</button>
          </span>
        ) : null}
        {has && kind === "task" ? (
          <button type="button" ref={dateBtn} className="tws-dchipb" data-set={due !== p.todayYmd ? "" : undefined} data-tws="thought-date"
            aria-haspopup="dialog" aria-expanded={cal} onClick={() => setCal((o) => !o)}>
            {CAL}{thoughtDay(due, p.todayYmd, p.today)}
          </button>
        ) : null}
        <button type="submit" className="tws-tgo" data-tws="thought-go" disabled={busy}>{kind === "note" && has ? "Keep as a note" : "Add to my list"}</button>
      </form>
      <div className="tws-tstat" aria-live="polite" data-tws="thought-line">{line}</div>
      {cal && dateBtn.current ? (
        <AnchoredPanel anchor={dateBtn.current} ariaLabel="Pick a day" variant="panel" onClose={(back) => { setCal(false); if (back) dateBtn.current?.focus(); }}>
          <div className="tws-tcal">
            <DatePick value={dayFromYmd(due)} today={addDays(p.today, -1)} dir="future" onPick={(d) => { setDue(ymdOf(d)); setCal(false); input.current?.focus(); }} />
          </div>
        </AnchoredPanel>
      ) : null}
    </section>
  );
}
