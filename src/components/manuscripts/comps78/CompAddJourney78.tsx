/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 3 (design-refs/comps-v78: `openJ()`, `drawJ()`, `.cj`) — ADD A COMP AS A JOURNEY, in Log a
 * query's frame: the page mounts it in `shell/SidePanel` (`qsp`, 540/504), with `shared/FlowHead` (the mentor and the
 * two-line typewriter heading) and the `.laq-*` classes (queries/centre/qcLogStages.css), as `QcAddAgent` does. This
 * journey adds only its own small class set (`.cj78-*`, comps78.css).
 *
 *   What → Title → Details → Why → Add → On your list.
 *
 * ⚠️ A NEW PRESENTATION OVER THE SAME FORM: `useCompForm` (CompForm.tsx) holds the fields, the rules and the draft — the
 *    title required, `yearError`, the duplicate check with "Show me", tags through `withTag` up to `MAX_TAGS`, the cover's
 *    pick, size and type rules, `detailsOf` — and its `save` hands the page the same `CompDraft` the drawer did. The page's
 *    `add()` stays the one place that writes (the cover uploaded on save, never before; the toast with Undo).
 * ⚠️ THE CARD ON "Does this look right?" AND "On your list." IS THE REAL CARD (`CompCard57`), its ring and verdict
 *    `matchComp` on the draft; read-only (`inert`).
 * ⚠️ GENRE: the app's genre search (`searchGenres`, lib/manuscriptV28, the search `GenreField` runs) over the canonical
 *    genres, and `commonGenresFor` as chips. `GenreField` itself is the manuscript's main-plus-three picker, so it is not
 *    mounted; and the drawer offers no own genre, so neither does this.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { CompMedia } from "../../../types";
import { COMP_FAMES, SETTING_KINDS, STORY_PERIODS, type CompDraft } from "../../../lib/comps";
import { FAME_WORDS, matchComp, type MatchBook } from "../../../lib/compMatch";
import { AGE_LABELS } from "../../../lib/ageCategories";
import { commonGenresFor, genreDisplay, genreLabel } from "../../../lib/genres";
import { searchGenres } from "../../../lib/manuscriptV28";
import { andList } from "../../../lib/compsShelf";
import { ready } from "../../../lib/compUsage";
import type { CompRow } from "../../../lib/compsLibrary";
import { COVER_LINE } from "../../../lib/compCover";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { FlowHead } from "../../shared/FlowHead";
import { ICON, useReducedMotion } from "../../queries/centre/QcLogStages";
import { FAME_HINT, FIELD_COPY, MAX_TAGS, MEDIA, NEEDS_BOOK, NEEDS_SCREEN, TAG_SUGGESTIONS, TypeIcon, useCompForm, type CoverChange } from "../CompForm";
import { CompCard57 } from "../comps57/CompCard57";
import type { PanelResults57 } from "../comps57/CompPanel57";
import { I57 } from "../comps57/marks57";
import {
  ADD_HEAD78, ADD_STEPS78, IF_KNOWN78, KIND_WORDS78, NEED_TITLE78, NEED_WORD78, ON_LIST78, SIX_MOST78, WHICH78,
  YEAR_LABEL78, onListLine78,
} from "./compsCopy78";
import "../../queries/centre/qcLogStages.css";
import "./comps78.css";

/** the Log a query mentor (QcLogStages' head) */
export const MENTOR78 = "/icon-192.png";
/** a comp not yet on the list has gone out with nothing */
export const EMPTY_RESULTS78: PanelResults57 = { sent: 0, more: 0, groups: { full: 0, partial: 0, waiting: 0, closed: 0 }, rows: [], letters: 0 };

export interface CompAddJourneyProps {
  /** the list, for the duplicate check: title and index */
  existing: { title: string; index: number }[];
  match: { book: MatchBook; now: number };
  /** the page's `add()`: uploads the cover, writes, toasts; true when the comp went on the list */
  onAdd: (draft: CompDraft, o: { cover?: CoverChange }) => Promise<boolean>;
  onShowExisting: (index: number) => void;
  onClose: () => void;
  /** the scrim asks the journey first */
  leaveRef?: React.MutableRefObject<(() => void) | null>;
}

type Step = 1 | 2 | 3 | 4 | 5;

export const CompAddJourney78: React.FC<CompAddJourneyProps> = (p) => {
  const [round, setRound] = useState(0);
  const [step, setStep] = useState<Step>(1);
  const [dir, setDir] = useState<"in" | "back">("in");
  const [kindPicked, setKindPicked] = useState(false);
  const [forced, setForced] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [coverName, setCoverName] = useState("");
  const [gq, setGq] = useState("");
  const [ghi, setGhi] = useState(0);
  const [tagText, setTagText] = useState("");
  const reduce = useReducedMotion();
  const sbRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useCompForm({
    resetKey: `add78-${round}`, mode: "add", existing: p.existing,
    onSave: (draft, o) => {
      setBusy(true);
      void p.onAdd(draft, { cover: o.cover }).then((ok) => { setBusy(false); if (ok) { setDone(true); setLeaveAsk(false); } });
    },
    onShowExisting: p.onShowExisting,
  });
  const { f, set } = form;
  const media: CompMedia = f.media;
  const book = media === "book";
  const copy = FIELD_COPY[media];
  const m = useMemo(() => matchComp(form.draft, p.match.book, p.match.now), [form.draft, p.match]);

  /* ── moving ── */
  const go = (n: Step) => { setErr(""); setLeaveAsk(false); setDir(n < step ? "back" : "in"); setStep(n); if (sbRef.current) sbRef.current.scrollTop = 0; };
  const next = () => {
    if (step === 2) {
      const why = form.check({ force: forced });
      if (why === "title") { setErr(NEED_TITLE78); return; }
      if (why) return; /* the year's own message, or the duplicate's block, shows in the body */
    }
    if (step < 5) go((step + 1) as Step);
  };
  const pickKind = (k: CompMedia) => { set({ media: k }); setKindPicked(true); go(2); };
  const again = () => { setRound((r) => r + 1); setStep(1); setDir("in"); setKindPicked(false); setForced(false); setDone(false); setErr(""); setCoverName(""); setGq(""); setTagText(""); };

  /* ── focus as each screen arrives: the first field, else the first choice ── */
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const root = sbRef.current;
      const el = root?.querySelector<HTMLElement>("input:not([type=file]), .laq-big > button, button");
      el?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [step, done, round]);

  /* ── leaving: nothing entered closes at once; something typed asks first ── */
  const typed = !done && (kindPicked || !!(f.title.trim() || f.who.trim() || f.pub.trim() || f.year.trim() || f.country.trim() || f.words.trim()
    || f.genre || f.age || f.period || f.kind || f.fame || f.tags.length || form.cover.kind === "new"));
  const leave = () => { if (typed) setLeaveAsk(true); else p.onClose(); };
  if (p.leaveRef) p.leaveRef.current = leave;
  useEscapeLayer(true, () => {
    if (gq) { setGq(""); return; }
    if (leaveAsk) { setLeaveAsk(false); return; }
    leave();
  }, ESC_LEVEL.journey);

  /* ── the head and the track ── */
  const vals = [kindPicked ? KIND_WORDS78[media].label : "", f.title.trim(), "", "", ""];
  const track = (
    <ol className="laq-trk" data-cp="add-track" aria-label="Adding a comp, step by step">
      {ADD_STEPS78.map((label, i) => {
        const n = (i + 1) as Step;
        const d = done || n < step;
        const now = !done && n === step;
        const cls = `laq-s${d ? " is-d" : now ? " is-n" : ""}`;
        const inner = <><span className="laq-nd" aria-hidden="true">{d ? I57.check : n}</span><span className="laq-l">{label}{d && vals[i] ? <b data-cp="add-step-value">{vals[i]}</b> : null}</span></>;
        return (
          <li key={label} className={`laq-si${d ? " is-done" : ""}`}>
            {d && !done
              ? <button type="button" className={cls} data-cp="add-step" data-k={n} data-state="done" aria-label={`${label}${vals[i] ? `: ${vals[i]}` : ""}. Change it`} onClick={() => go(n)}>{inner}</button>
              : <span className={cls} data-cp="add-step" data-k={n} data-state={now ? "now" : d ? "done" : "todo"} aria-current={now ? "step" : undefined}>{inner}</span>}
          </li>
        );
      })}
    </ol>
  );
  const top = (
    <div className="laq-top" data-laq="top">
      <FlowHead title={<>{ADD_HEAD78[0]}<span className="is-c br">{ADD_HEAD78[1]}</span></>}
        mark={<img className="flh-m" src={MENTOR78} alt="" width={48} height={48} />}
        onClose={() => (done ? p.onClose() : leave())} data={{ "data-cp": "add-head" }} closeData={{ "data-cp": "add-close" }} />
      {track}
    </div>
  );

  /* ── parts ── */
  const chips = <T extends string>(k: string, list: readonly T[], on: (v: T) => boolean, press: (v: T) => void, word: (v: T) => string = (v) => v) => (
    <div className="cj78-ch" role="group" data-cp={`add-${k}`}>
      {list.map((v) => (
        <button key={v} type="button" className={`laq-chip${on(v) ? " is-on" : ""}`} aria-pressed={on(v)} data-v={v} onClick={() => press(v)}>{word(v)}</button>
      ))}
    </div>
  );
  const fl = (k: string, label: string, value: string, ph: string, onChange: (v: string) => void, o: { opt?: boolean; ref?: React.Ref<HTMLInputElement>; inputMode?: "numeric"; max?: number; invalid?: boolean; describedBy?: string } = {}) => (
    <label className="laq-fl" data-cp={`add-fl-${k}`}>
      <span>{label}{o.opt ? <i>{IF_KNOWN78}</i> : null}</span>
      <input ref={o.ref} type="text" value={value} placeholder={ph} autoComplete="off" inputMode={o.inputMode} maxLength={o.max} data-cp={`add-${k}`}
        aria-invalid={o.invalid || undefined} aria-describedby={o.describedBy}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); next(); } }} />
    </label>
  );
  const card = () => {
    const row: CompRow = {
      key: "add78-preview", index: -1, comp: form.draft, kind: form.kind, ready: ready(form.draft), where: "none",
      letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null,
    };
    return (
      <div className="cj78-pvw cp57" data-cp="add-preview" inert aria-hidden="true">
        <CompCard57 row={row} m={m} current={false} hideCurrentPill results={EMPTY_RESULTS78} onOpen={() => undefined} />
      </div>
    );
  };

  /* ── the steps ── */
  const step1 = () => (
    <>
      <h2 className="laq-qh">What is it?</h2>
      <p className="laq-qs">Most comps are books. A film or a show works too.</p>
      <div className="laq-big" role="group" aria-label="What is it?" data-cp="add-kinds">
        {MEDIA.map((o) => {
          const w = KIND_WORDS78[o.value];
          return (
            <button key={o.value} type="button" className={kindPicked && media === o.value ? "is-on" : undefined} data-cp="add-kind" data-v={o.value} onClick={() => pickKind(o.value)}>
              <span className="laq-g"><TypeIcon media={o.value} /></span>
              <span className="laq-tx"><b>{w.label}</b>{w.sub ? <span>{w.sub}</span> : null}</span>
              <span className="laq-ar" aria-hidden="true">{ICON.arrow}</span>
            </button>
          );
        })}
      </div>
    </>
  );
  const step2 = () => (
    <>
      <h2 className="laq-qh" data-cp="add-which">{WHICH78[media]}</h2>
      <p className="laq-qs">The title is enough to start. Add the rest now or later.</p>
      {fl("title", "Title", f.title, "e.g. The Tidewater Line", (v) => { set({ title: v }); setForced(false); }, { ref: form.titleRef })}
      {form.dupe ? (
        <div className="cj78-dupe" data-cp="add-dupe" role="alert">
          <span><b>{form.dupe.title}</b> is already on your list.</span>
          <button type="button" className="laq-lnk" data-cp="add-dupe-show" onClick={() => form.onShowExisting(form.dupe!.index)}>Show me</button>
          <button type="button" className="laq-lnk" data-cp="add-dupe-anyway" onClick={() => { setForced(true); form.clearDupe(); go(3); }}>Add anyway</button>
        </div>
      ) : null}
      {fl("who", copy.who, f.who, copy.whoEg, (v) => set({ who: v }), { opt: true })}
      <div className="cj78-2">
        {fl("pub", copy.pub, f.pub, copy.pubEg, (v) => set({ pub: v }), { opt: true })}
        {fl("year", YEAR_LABEL78, f.year, "e.g. 2023", (v) => set({ year: v.replace(/\D/g, "").slice(0, 4) }),
          { opt: true, ref: form.yearRef, inputMode: "numeric", max: 4, invalid: !!form.yearErr, describedBy: form.yearErr ? "cj78-err-year" : undefined })}
      </div>
      {form.yearErr ? <p className="cj78-ferr" id="cj78-err-year" data-cp="add-err-year">{form.yearErr}</p> : null}
      <p className="laq-info" data-cp="add-needs">{book ? NEEDS_BOOK : NEEDS_SCREEN}</p>
    </>
  );
  const hits = gq.trim() ? searchGenres(gq, [], 6) : [];
  const gActive = Math.min(ghi, Math.max(0, hits.length - 1));
  const pickGenre = (id: string) => { set({ genre: f.genre === id ? "" : id }); setGq(""); setGhi(0); };
  const ageWord = (book && f.age ? f.age : "Adult");
  const step3 = () => (
    <>
      <h2 className="laq-qh">What’s it like?</h2>
      <p className="laq-qs">These are the details we match against your manuscript. Leave any you’re not sure of.</p>
      {book ? <div className="cj78-g"><b id="cj78-l-age">Age category</b>{chips("age", AGE_LABELS, (v) => f.age === v, (v) => set({ age: f.age === v ? "" : v }))}</div> : null}
      <div className="cj78-g" data-cp="add-genre">
        <b id="cj78-l-genre">Genre</b>
        {f.genre ? (
          <div className="cj78-gp">
            <span className="laq-chip is-on" data-cp="add-genre-chosen">{genreDisplay(f.genre)}</span>
            <button type="button" className="laq-lnk" data-cp="add-genre-change" onClick={() => set({ genre: "" })}>Change</button>
          </div>
        ) : (
          <>
            <div className="cj78-gs">
              <label className="laq-srch">
                {ICON.search}
                <input type="text" role="combobox" aria-expanded={hits.length > 0} aria-controls="cj78-gl" aria-autocomplete="list"
                  aria-activedescendant={hits.length ? `cj78-g-${gActive}` : undefined} aria-label="Search genres" placeholder="Search genres"
                  autoComplete="off" value={gq} data-cp="add-genre-q"
                  onChange={(e) => { setGq(e.target.value); setGhi(0); }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") { e.preventDefault(); setGhi(Math.min(hits.length - 1, gActive + 1)); }
                    else if (e.key === "ArrowUp") { e.preventDefault(); setGhi(Math.max(0, gActive - 1)); }
                    else if (e.key === "Enter") { e.preventDefault(); const h = hits[gActive]; if (h) pickGenre(h.id); }
                  }} />
              </label>
              {hits.length ? (
                <div className="cj78-gl" id="cj78-gl" role="listbox" aria-label="Genres" data-cp="add-genre-list">
                  {hits.map((h, i) => {
                    const k = h.label.toLowerCase().indexOf(gq.trim().toLowerCase());
                    return (
                      <button key={h.id} id={`cj78-g-${i}`} type="button" role="option" aria-selected={i === gActive} className={i === gActive ? "is-hi" : undefined}
                        data-cp="add-genre-hit" data-v={h.id} onMouseDown={(e) => e.preventDefault()} onClick={() => pickGenre(h.id)}>
                        {k >= 0 ? <>{h.label.slice(0, k)}<b>{h.label.slice(k, k + gq.trim().length)}</b>{h.label.slice(k + gq.trim().length)}</> : h.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
            <p className="cj78-cm">Common for {ageWord.toLowerCase()} books</p>
            {chips("genre-common", commonGenresFor(ageWord), (v) => f.genre === v, pickGenre, (v) => genreLabel(v))}
          </>
        )}
      </div>
      <div className="cj78-g"><b>Period</b>{chips("period", STORY_PERIODS, (v) => f.period === v, (v) => set({ period: f.period === v ? "" : v }))}</div>
      <div className="cj78-g"><b>Setting</b>{chips("setting", SETTING_KINDS, (v) => f.kind === v, (v) => set({ kind: f.kind === v ? "" : v }))}</div>
      <div className="cj78-2">
        {fl("country", "Country it’s set in", f.country, "e.g. Scotland", (v) => set({ country: v }), { max: 80 })}
        {book ? fl("words", "About how many words?", f.words, "e.g. 90,000", (v) => set({ words: v }), { inputMode: "numeric" }) : null}
      </div>
      <div className="cj78-g">
        <b>How well known is it?</b>
        {chips("fame", COMP_FAMES, (v) => f.fame === v, (v) => set({ fame: f.fame === v ? "" : v }), (v) => FAME_WORDS[v])}
        <p className="cj78-hint" data-cp="add-fame-line">{FAME_HINT}</p>
      </div>
    </>
  );
  const tagList = [...TAG_SUGGESTIONS, ...f.tags.filter((t) => !TAG_SUGGESTIONS.some((s) => s.toLowerCase() === t.toLowerCase()))];
  const tagOn = (t: string) => f.tags.some((x) => x.toLowerCase() === t.toLowerCase());
  const toggleTag = (t: string) => {
    setErr("");
    const i = f.tags.findIndex((x) => x.toLowerCase() === t.toLowerCase());
    if (i >= 0) form.removeTag(i);
    else if (f.tags.length >= MAX_TAGS) setErr(SIX_MOST78);
    else form.addTag(t);
  };
  const addOwnTag = () => {
    setErr("");
    const t = tagText.replace(/,/g, "").trim();
    if (!t) return;
    if (f.tags.length >= MAX_TAGS && !tagOn(t)) { setErr(SIX_MOST78); return; }
    form.addTag(t);
    setTagText("");
  };
  const step4 = () => (
    <>
      <h2 className="laq-qh">Why is it like yours?</h2>
      <p className="laq-qs">Pick what the two share, or write your own. Up to six.</p>
      {chips("tags", tagList, tagOn, toggleTag)}
      <div className="cj78-add">
        <label className="laq-srch">
          <input type="text" aria-label="Something else they share" placeholder="Something else they share" autoComplete="off" value={tagText} data-cp="add-tag-text"
            onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addOwnTag(); } }} />
        </label>
        <button type="button" className="laq-btn is-xs" data-cp="add-tag-add" onClick={addOwnTag}>Add</button>
      </div>
      {book ? (
        <div className="cj78-g cj78-cv" data-cp="add-cover">
          <b id="cj78-l-cover">A photo of the cover<i>if you have one</i></b>
          {form.coverShown ? (
            <div className="cj78-up is-on" data-cp="add-cover-on">
              <img src={form.coverShown} alt="" />
              <span>{coverName || "Cover photo"}</span>
              <button type="button" className="laq-lnk" data-cp="add-cover-remove" onClick={() => { form.removeCover(); setCoverName(""); }}>Remove</button>
            </div>
          ) : (
            <button type="button" className="cj78-up" data-cp="add-cover-pick" aria-describedby="cj78-cover-line" onClick={() => fileRef.current?.click()}>{I57.plus}<span>Add a photo</span></button>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden aria-labelledby="cj78-l-cover" data-cp="add-cover-file"
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) { setCoverName(file.name); void form.pickCover(file); } }} />
          <p className="cj78-hint" id="cj78-cover-line">{COVER_LINE}</p>
          {form.coverErr ? <p className="cj78-ferr" role="alert" data-cp="add-cover-err">{form.coverErr}</p> : null}
        </div>
      ) : null}
    </>
  );
  const needs = m.status === "needs" ? m.un.map((k) => NEED_WORD78[k.k as keyof typeof NEED_WORD78]).filter(Boolean) : [];
  const rows: [string, string, Step][] = [
    ["What", KIND_WORDS78[media].label, 1],
    [`${copy.who} and year`, [f.who.trim(), f.pub.trim(), f.year.trim()].filter(Boolean).join(" · ") || "Not added", 2],
    ["Details", [f.genre ? genreDisplay(f.genre) : "", book ? f.age : "", f.period, f.kind, f.country.trim()].filter(Boolean).join(" · ") || "Not added", 3],
    ["Why it’s like yours", f.tags.join(" · ") || "Not added", 4],
  ];
  const step5 = () => (
    <>
      <h2 className="laq-qh">Does this look right?</h2>
      <p className="laq-qs">This is how it will sit on your list.</p>
      {card()}
      <dl className="cj78-rv" data-cp="add-review">
        {rows.map(([dt, dd, n]) => (
          <div key={dt}>
            <dt>{dt}</dt><dd data-cp="add-review-v">{dd}</dd>
            <button type="button" className="laq-lnk" data-cp="add-review-change" data-k={n} aria-label={`Change ${dt.toLowerCase()}`} onClick={() => go(n)}>Change</button>
          </div>
        ))}
      </dl>
      {needs.length ? <p className="laq-info" data-cp="add-review-needs">{`It needs its ${andList(needs)} before we can check it. You can add those later.`}</p> : null}
    </>
  );

  /* ── the added screen ── */
  if (done) {
    const line = onListLine78(f.title.trim());
    return (
      <div className="laq cj78" data-cp="add-journey" data-step="done">
        <div className="laq-in">
          {top}
          <div ref={sbRef} className="laq-sb laq-yayb" data-cp="add-body">
            <div className="laq-yay" data-cp="add-done">
              <span className="cj78-tick" aria-hidden="true">{I57.check}</span>
              <h2 className="laq-yh" data-cp="add-done-head">{ON_LIST78}</h2>
              <p className="laq-yl" data-cp="add-done-line"><b>{line.title}</b>{line.rest}</p>
              {card()}
            </div>
          </div>
          <div className="laq-cf cj78-f" data-cp="add-foot">
            <button type="button" className="laq-lnk" data-cp="add-again" onClick={again}>Add another</button>
            <span className="laq-sp" />
            <button type="button" className="laq-btn" data-cp="add-done-btn" onClick={p.onClose}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  const body = step === 1 ? step1() : step === 2 ? step2() : step === 3 ? step3() : step === 4 ? step4() : step5();
  const foot = step === 1 ? (
    <button type="button" className="laq-lnk" data-cp="add-cancel" onClick={leave}>Cancel</button>
  ) : (
    <>
      <button type="button" className="laq-lnk" data-cp="add-back" onClick={() => go((step - 1) as Step)}>Back</button>
      <span className="cj78-err" role="alert" data-cp="add-err">{err}</span>
      <span className="laq-sp" />
      {step === 3 || step === 4 ? <button type="button" className="laq-lnk" data-cp="add-skip" onClick={next}>Skip</button> : null}
      {step < 5
        ? <button type="button" className="laq-btn" data-cp="add-next" onClick={next}>Continue</button>
        : <button type="button" className="laq-btn" data-cp="add-save" disabled={busy} aria-busy={busy || undefined} onClick={() => form.save({ force: forced })}>Add to my list</button>}
    </>
  );
  const leaveFoot = (
    <>
      <span className="laq-lv" role="alertdialog" aria-label="Leave without saving?"><b>Leave without saving?</b> {f.title.trim() ? `${f.title.trim()} hasn’t` : "It hasn’t"} been added yet.</span>
      <span className="laq-sp" />
      <button type="button" className="laq-lnk" data-cp="add-leave-keep" autoFocus onClick={() => setLeaveAsk(false)}>Keep going</button>
      <button type="button" className="laq-btn" data-cp="add-leave-go" onClick={p.onClose}>Leave</button>
    </>
  );
  return (
    <div className="laq cj78" data-cp="add-journey" data-step={step}>
      <div className="laq-in">
        {top}
        <div ref={sbRef} key={`${round}-${step}`} className={`laq-sb${reduce ? "" : ` is-${dir}`}`} data-cp="add-body">{body}</div>
        <div className={`laq-cf cj78-f${leaveAsk ? " is-leave" : ""}`} data-cp="add-foot">{leaveAsk ? leaveFoot : foot}</div>
      </div>
    </div>
  );
};
