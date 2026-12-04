/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §4: a comp's details in the app's right-hand slide-out drawer (shell/HalfDrawer), as the ref's
 * `detail()` draws them: the cover and title in the navy head; the three results numbers once it has gone out; "What it
 * shares with <manuscript>" line by line; the five "only you can say" toggles, which save at once and update the score;
 * "Key checks" with the verdict and each check; "Why it compares"; "Letters that mention it". Foot: "Edit" and
 * "Add to a letter" (the one filled button).
 *
 * ⚠️ PORTALLED: every rule hangs off `.cp46-layer` (literals and `:root` tokens only).
 * ⚠️ A TOGGLE IS A WRITE (`onToggle` → the page's `commit`): it shows at once, and on a refusal the list is put back and
 *    the page says so (lib/compsWrite). The drawer stays open.
 */
import React from "react";
import type { CompShares } from "../../../types";
import type { CompRow } from "../../../lib/compsLibrary";
import { JUDGED, verdictEnd, type CompMatch, type KeyCheck, type MatchItem } from "../../../lib/compMatch";
import { READY_AT, MEDIA_WORD, compRate } from "../../../lib/compsShelf";
import type { AskedRate } from "../../../lib/compUsage";
import { HalfDrawer } from "../../shell/HalfDrawer";
import { Close30 } from "../comps30/marks30";
import { Verdict46 } from "./CompCard46";
import { Bar46, Cover46, Dots46, Ic46, Tick46 } from "./marks46";

export const DETAIL_WIDTH = "min(560px, 54vw)";

export interface DetailLetter { id: string; name: string; sent: boolean; others: string[]; rate: AskedRate }

const andList = (xs: readonly string[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const Line: React.FC<{ ok: boolean; un: boolean; label: string; text?: string; probe: string; k: string }> = ({ ok, un, label, text, probe, k }) => (
  <li data-cp={probe} data-k={k} data-ok={ok ? "1" : un ? "un" : "0"}>
    {ok ? <Tick46 /> : un ? <Dots46 /> : <Bar46 />}
    <span><b>{label}</b>{text ? <em>{text}</em> : null}</span>
  </li>
);

export const CompDetail46: React.FC<{
  row: CompRow | null;
  m: CompMatch | null;
  bookTitle: string;
  letters: DetailLetter[];
  onClose: () => void;
  onToggle: (k: keyof CompShares) => void;
  onEdit: (focus?: "note" | "details") => void;
  onAddToLetter: () => void;
}> = ({ row, m, bookTitle, letters, onClose, onToggle, onEdit, onAddToLetter }) => {
  const open = !!row && !!m;
  const c = row?.comp;
  const q = row?.queries.length ?? 0;
  const head = row && c ? (
    <div className="cp30-layer cp46-layer cp46-dh" data-cp="detail-head">
      <Cover46 url={c.coverUrl} kind={row.kind} title={c.title} author={c.author} className="is-head" />
      <div className="cp46-dhx">
        <h3 className="cp46-dtl" data-cp="detail-title">{c.title}</h3>
        <small data-cp="detail-sub">{[MEDIA_WORD[c.media ?? "book"], c.author, c.publisher, c.year ? String(c.year) : ""].filter(Boolean).join(" · ")}</small>
      </div>
      <Close30 data-cp="detail-close" onClick={onClose} />
    </div>
  ) : null;
  const foot = row ? (
    <div className="cp30-layer cp46-layer cp46-df" data-cp="detail-foot">
      <button type="button" className="cp46-btn" data-cp="detail-edit" onClick={() => onEdit()}>Edit</button>
      <button type="button" className="cp46-btn is-pri" data-cp="detail-add" onClick={onAddToLetter}>Add to a letter</button>
    </div>
  ) : undefined;

  return (
    <HalfDrawer probe="comp-detail" open={open} onClose={onClose} onDim={onClose} label={c ? c.title : "A comp"} width={DETAIL_WIDTH} head={head} foot={foot}>
      {row && m && c ? (
        <div className="cp30-layer cp46-layer cp46-db" data-cp="detail-body">
          {q ? (
            <div className="cp46-nums" data-cp="detail-nums">
              <div><b>{q}</b><span>{q === 1 ? "agent has received it" : "agents have received it"}</span></div>
              <div><b>{row.askedForMore}</b><span>asked for more</span></div>
              <div><b>{q >= READY_AT ? `${compRate(row)}%` : "–"}</b><span>{q >= READY_AT ? "of them asked for more" : "too early for a percentage"}</span></div>
            </div>
          ) : null}

          <h3 className="cp46-h3" data-cp="detail-shares-h">What it shares with {bookTitle}</h3>
          <p className="cp46-mt-n" data-cp="detail-shares"><b>Shares {m.n} of {m.of}</b></p>
          <ul className="cp46-mt" data-cp="detail-items">
            {m.items.filter((i) => i.auto).map((i: MatchItem) => (
              <Line key={i.k} k={i.k} probe="detail-item" ok={i.ok} un={!i.ok && i.empty} label={i.label} text={i.text} />
            ))}
          </ul>
          <p className="cp46-mt-q">Does it share any of these with your book? Only you can say.</p>
          <div className="cp46-jd" data-cp="detail-judged">
            {JUDGED.map((j) => {
              const on = c.shares?.[j.k] === true;
              return (
                <button key={j.k} type="button" aria-pressed={on} data-cp="judge" data-k={j.k} onClick={() => onToggle(j.k)}>
                  {on ? <Tick46 /> : <Dots46 />}{j.label}
                </button>
              );
            })}
          </div>

          <h3 className="cp46-h3" data-cp="detail-keys-h">Key checks</h3>
          <div className="cp46-kv"><Verdict46 m={m} /></div>
          <ul className="cp46-mt" data-cp="detail-keys">
            {m.keys.map((k: KeyCheck) => <Line key={k.k} k={k.k} probe="detail-key" ok={k.ok} un={k.un} label={k.label} text={k.text} />)}
          </ul>
          <p className="cp46-mt-e" data-cp="detail-end">
            {verdictEnd(m)}
            {m.status === "needs" ? <>{" "}<button type="button" className="cp46-go" data-cp="detail-fix" onClick={() => onEdit("details")}>Add details →</button></> : null}
          </p>

          <div className="cp46-why">
            <h3 className="cp46-h3">Why it compares</h3>
            {c.note?.trim()
              ? <p data-cp="detail-note">{c.note}</p>
              : <p className="cp46-gap">You haven’t said why this is like your book. <button type="button" className="cp46-go" data-cp="detail-add-note" onClick={() => onEdit("note")}>Add a note →</button></p>}
            {c.matchAxis?.trim() ? (
              <div className="cp46-tags">{c.matchAxis.split("·").map((t) => t.trim()).filter(Boolean).map((t) => <span key={t} className="cp46-tag">{t}</span>)}</div>
            ) : null}
          </div>

          <h3 className="cp46-h3">Letters that mention it</h3>
          {letters.length ? (
            <ul className="cp46-lst" data-cp="detail-letters">
              {letters.map((l) => (
                <li key={l.id} data-cp="detail-letter" data-letter={l.id}>
                  <span className="cp46-rdisc" aria-hidden="true"><Ic46 n="mail" /></span>
                  <span className="cp46-lstx"><b>{l.name}</b><span>{l.others.length ? `alongside ${andList(l.others)}` : "the only comp in this letter"}</span></span>
                  <span className="cp46-lstr">{l.sent ? <><b>{l.rate.asked} of {l.rate.sent}</b>asked for more</> : "Not sent yet"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="cp46-wait" data-cp="detail-no-letters"><p>This comp isn’t in any of your letters yet. Add it to a draft letter and its results will be kept here.</p></div>
          )}
        </div>
      ) : null}
    </HalfDrawer>
  );
};
