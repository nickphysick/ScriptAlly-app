/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do workspace v2 · B (design-refs/todo-workspace-v2, screens 05–07) — THE ADD DRAWER. One drawer, two forms, on the
 * built slide-in shell (shell/HalfDrawer: from the right, the page dimmed behind it, Esc / ✕ / a click on the dim
 * closes it, focus in on open and back to the opener on close, Tab kept inside, no slide under reduced motion).
 *
 *   Task form ("Add a task"): the words (80), "When's it due?" Today (to begin with) or Another day (the built date
 *   picker, DatePick: today onwards), "Notes (optional)"; foot: "Make it a note instead" and "Add task".
 *   Note form ("Make a note"): the words (80), "More (optional)", the line about notes; foot: "Make it a task instead"
 *   and "Make note".
 *
 * The draft is the page's (TodoWorkspace holds it), so closing without adding keeps what was typed until the writer
 * leaves the page, and Undo can reopen the drawer on the same form with the words back. The swap keeps both boxes.
 * What is written, and the words said after, are lib/todoAddDrawer's. A failed save keeps the drawer open, the words
 * in place, and says so in the drawer.
 */
import React, { useId, useState } from "react";
import { HalfDrawer } from "../../shell/HalfDrawer";
import { DatePick, dayFromYmd } from "./WsControls";
import { ADD_TEXT_MAX, type AddDraft } from "../../../lib/todoAddDrawer";
import "./todoAddDrawer.css";

const ymdOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const ADD_DRAWER_PROBE = "tw2-add";

export function WsAddDrawer(p: {
  open: boolean;
  draft: AddDraft;
  setDraft: (d: AddDraft) => void;
  today: Date;
  onClose: () => void;
  /** writes the draft; resolves false when the save failed (the drawer stays open and says so) */
  onSubmit: () => Promise<boolean>;
}) {
  const { draft: d, setDraft } = p;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const hId = useId();
  const task = d.form === "task";
  const ready = d.text.trim().length > 0 && !busy;
  const set = (x: Partial<AddDraft>) => { setDraft({ ...d, ...x }); if (failed) setFailed(false); };
  const submit = async () => {
    if (!ready) return;
    setBusy(true); setFailed(false);
    let ok = false;
    try { ok = await p.onSubmit(); } catch { ok = false; }
    setBusy(false);
    if (!ok) setFailed(true);
  };
  const title = task ? "Add a task" : "Make a note";
  const close = () => { setFailed(false); p.onClose(); };

  return (
    <HalfDrawer probe={ADD_DRAWER_PROBE} open={p.open} onClose={close} label={title} width="min(500px, 100vw)"
      head={(
        <div className="tw2d-head" data-tw2d="head">
          <h2 id={hId} className="tw2d-h" data-tw2d="title">{title}</h2>
          <button type="button" className="tw2d-x" aria-label="Close" data-tw2d="close" onClick={close}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>
      )}
      foot={(
        <div className="tw2d-foot" data-tw2d="foot">
          <button type="button" className="tw2d-sw" data-tw2d="swap" onClick={() => set({ form: task ? "note" : "task" })}>
            {task ? "Make it a note instead" : "Make it a task instead"}
          </button>
          <button type="button" className="tw2d-go" data-tw2d="go" disabled={!ready} onClick={() => void submit()}>
            {busy ? (task ? "Adding…" : "Saving…") : task ? "Add task" : "Make note"}
          </button>
        </div>
      )}>
      <form className="tw2d-body" data-tw2d="body" data-form={d.form} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <input className="tw2d-text" data-tw2d="text" type="text" value={d.text} maxLength={ADD_TEXT_MAX} autoComplete="off"
          placeholder={task ? "What do you need to do?" : "What do you want to remember?"}
          aria-label={task ? "What do you need to do?" : "What do you want to remember?"}
          onChange={(e) => set({ text: e.target.value })}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }} />
        {task ? (
          <div className="tw2d-sec" data-tw2d="when">
            <span className="tw2d-lab" id={`${hId}-when`}>When’s it due?</span>
            <div className="tw2d-opts" role="radiogroup" aria-labelledby={`${hId}-when`}>
              <button type="button" role="radio" aria-checked={d.when === "today"} data-tw2d="today" onClick={() => set({ when: "today" })}>Today</button>
              <button type="button" role="radio" aria-checked={d.when === "day"} data-tw2d="another" onClick={() => set({ when: "day" })}>Another day</button>
            </div>
            {d.when === "day" ? (
              <div className="tw2d-cal tws-layer" data-tw2d="picker">{/* `tws-layer`: the To-do palette the built picker reads (the drawer portals to the body) */}
                {/* "Another day" starts at tomorrow ("Today" is the other choice): the picker's own "Tmrw" is tomorrow, and no past day */}
                <DatePick value={dayFromYmd(d.day)} today={p.today} dir="future" onPick={(x) => set({ day: ymdOf(x) })} />
              </div>
            ) : null}
          </div>
        ) : null}
        <label className="tw2d-sec">
          <span className="tw2d-lab">{task ? "Notes" : "More"} <em>(optional)</em></span>
          <textarea className="tw2d-ta" data-tw2d="more" data-tall={task ? undefined : ""} value={d.more}
            placeholder={task ? "Anything to remember" : "Write as much as you like"} onChange={(e) => set({ more: e.target.value })} />
        </label>
        {task ? null : <p className="tw2d-note" data-tw2d="note-line">A note has no date and is never overdue. It is pinned to your Corkboard, not added to your to-do list.</p>}
        {failed ? <p className="tw2d-fail" role="alert" data-tw2d="failed">That didn’t save. Check your connection and try again; your words are still here.</p> : null}
      </form>
    </HalfDrawer>
  );
}
