/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The comp form (comps v26; ref design-refs/materials/comps-v26-add.html). ONE form for add and
 * edit, inside the comp drawer: one column in three numbered sections, labels that follow the type,
 * and a note on whether a letter can name the comp. (Comps v28: v26's third section, a preview drawn from the
 * library list's own row, is retired with the list; the v28 mock's form has no preview.)
 *
 * The drawer has a head, a scrolling body and a pinned foot, and all three read the form: the head's
 * disc shows the chosen type, the foot's buttons save. So the state is a hook (`useCompForm`) the
 * drawer calls once, and the body and the foot are two components that take it.
 *
 * ⚠️ ONLY THE TITLE IS REQUIRED, AND THE READY NOTE NEVER BLOCKS A SAVE. It says whether a query
 * letter can name the comp yet (`ready()` in lib/compUsage, the one rule); it disables nothing.
 * A year is checked for SHAPE (four digits), never for age.
 *
 * ⚠️ A DUPLICATE IS REPORTED, NEVER REFUSED: "{title} is already on your list", with Show me and
 * Add anyway. Checked when adding only.
 *
 * ⚠️ `matchAxis` STORAGE IS UNCHANGED: the tags joined with " · " (`joinTags`), split on "·".
 *
 * Keys: Enter in a single-line field saves (in the tag input it adds the tag, and saves only when
 * that input is empty); ⌘/Ctrl+Enter saves from anywhere, the note included. Escape is the drawer's,
 * through the escape stack.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { CompFame, CompMedia, CompTitle, SettingKind, StoryPeriod } from "../../types";
import { CompDraft, COMP_FAMES, SETTING_KINDS, STORY_PERIODS } from "../../lib/comps";
import { CANONICAL_GENRES, genreDisplay, normaliseStoredGenre } from "../../lib/genres";
import { AGE_LABELS, normaliseAgeCategory } from "../../lib/ageCategories";
import { FAME_WORDS, matchComp, type MatchBook } from "../../lib/compMatch";
import { Verdict46 } from "./comps46/CompCard46";
import { Cover46 } from "./comps46/marks46";
import { COVER_LINE, COVER_MAX_BYTES, COVER_NOT_IMAGE, COVER_TOO_BIG, shrinkCover } from "../../lib/compCover";

/**
 * comps v46 §5: the cover, as the form holds it until Save. "keep" is the comp's own (or none); "new" is a thumbnail
 * already shrunk in the browser and not yet uploaded; "none" is a cover the writer removed. The page uploads a new one
 * on Save, and only then: a cancelled drawer uploads nothing.
 */
export type CoverPick = { kind: "keep" } | { kind: "new"; blob: Blob; preview: string } | { kind: "none" };
/** What Save hands the page about the cover: undefined unchanged, null removed, a Blob the new thumbnail. */
export type CoverChange = Blob | null | undefined;
import { ready } from "../../lib/compUsage";
import { CompKind, kindOf } from "../../lib/compsLibrary";
import { CompExplainer } from "./comps25/CompExplainer";
import { KindIcon } from "./comps25/marks";

/** The four types, in the control's order. Stored in `CompTitle.media`; "book" is the absent default. */
export const MEDIA: { value: CompMedia; label: string }[] = [
  { value: "book", label: "Book" },
  { value: "film", label: "Film" },
  { value: "tv", label: "TV" },
  { value: "other", label: "Other" },
];

/** The second and third fields' labels and placeholders follow the type. The values typed stay. */
export const FIELD_COPY: Record<CompMedia, { who: string; whoEg: string; pub: string; pubEg: string }> = {
  book: { who: "Author", whoEg: "e.g. R. Okafor", pub: "Publisher", pubEg: "e.g. Faber" },
  film: { who: "Director", whoEg: "e.g. Tom Arden", pub: "Studio or distributor", pubEg: "e.g. Film4" },
  tv: { who: "Creator", whoEg: "e.g. Tom Arden", pub: "Network or channel", pubEg: "e.g. BBC Two" },
  other: { who: "Creator", whoEg: "e.g. Tom Arden", pub: "Publisher or platform", pubEg: "e.g. Audible" },
};

export const MAX_TAGS = 6;
export const TAG_SUGGESTIONS = ["Tone", "Setting", "Premise", "Voice", "Readers", "Structure", "Time period"];

export const NEEDS_BOOK = "A letter can only name it once it has a publisher and year. You can still save it without.";
export const NEEDS_SCREEN = "A letter can only name it once it has a year. You can still save it without.";
export const READY_LINE = "Ready to log in a query letter.";

/** A year field's shape: four digits, 1000–2100. Empty is fine — the year is optional. */
export function yearError(raw: string): string | null {
  const y = raw.trim();
  if (!y) return null;
  return /^\d{4}$/.test(y) && +y >= 1000 && +y <= 2100 ? null : "Use four digits, like 2021.";
}

/** Tags are stored joined with " · " in `matchAxis` — the separator `compFacets` splits on. */
export const joinTags = (tags: string[]): string => tags.map((t) => t.trim()).filter(Boolean).join(" · ");
export const splitTags = (axis?: string): string[] => (axis ?? "").split("·").map((t) => t.trim()).filter(Boolean);

/** One more tag: trimmed, commas dropped, no duplicate (ignoring case), at most six. */
export function withTag(tags: readonly string[], raw: string): string[] {
  const t = raw.replace(/,/g, "").trim();
  if (!t || tags.length >= MAX_TAGS || tags.some((x) => x.toLowerCase() === t.toLowerCase())) return [...tags];
  return [...tags, t];
}

export type ReadyState = "idle" | "needs" | "ready";
/** The note's state: `ready()` decides ready; before a title is typed it is quiet. */
export function readyState(d: Pick<CompTitle, "title" | "year" | "media" | "publisher">): ReadyState {
  if (ready(d)) return "ready";
  return d.title.trim() ? "needs" : "idle";
}

/* comps v46: the details matched against the manuscript, held as the selects' and inputs' strings ("" = not chosen) */
interface Fields {
  title: string; who: string; pub: string; year: string; media: CompMedia; tags: string[]; tagText: string; note: string;
  genre: string; age: string; words: string; period: string; country: string; kind: string; fame: string;
}
const fieldsOf = (c?: CompTitle): Fields => ({
  title: c?.title ?? "", who: c?.author ?? "", pub: c?.publisher ?? "", year: c?.year != null ? String(c.year) : "",
  media: c?.media ?? "book", tags: splitTags(c?.matchAxis).slice(0, MAX_TAGS), tagText: "", note: c?.note ?? "",
  genre: c?.genre?.trim() ? normaliseStoredGenre(c.genre.trim()) : "", age: c?.ageCategory ? (normaliseAgeCategory(c.ageCategory) ?? c.ageCategory) : "",
  words: c?.wordCount ? String(c.wordCount) : "", period: c?.period ?? "", country: c?.settingCountry ?? "", kind: c?.settingKind ?? "", fame: c?.fame ?? "",
});

/** A words field's number: digits only ("90,000" and "about 90000" read as 90000); 0 or none is not filled in. */
export const wordsOf = (raw: string): number | undefined => {
  const n = parseInt(raw.replace(/\D/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/**
 * The matching details as a draft's fields (comps v46). Every key is named, `undefined` when not filled in, so an edit
 * clears what the writer emptied. Age category and length are a book's only: a film or TV comp saves neither.
 * `shares` and the cover are not form fields here: they ride from the comp being edited.
 */
export function detailsOf(f: Fields, initial?: CompTitle): Pick<CompDraft, "genre" | "ageCategory" | "wordCount" | "period" | "settingCountry" | "settingKind" | "fame" | "shares" | "coverUrl"> {
  const book = f.media === "book";
  return {
    genre: f.genre || undefined,
    ageCategory: book ? f.age || undefined : undefined,
    wordCount: book ? wordsOf(f.words) : undefined,
    period: (STORY_PERIODS as readonly string[]).includes(f.period) ? (f.period as StoryPeriod) : undefined,
    settingCountry: f.country.trim() || undefined,
    settingKind: (SETTING_KINDS as readonly string[]).includes(f.kind) ? (f.kind as SettingKind) : undefined,
    fame: (COMP_FAMES as readonly string[]).includes(f.fame) ? (f.fame as CompFame) : undefined,
    shares: initial?.shares,
    coverUrl: book ? initial?.coverUrl : undefined,
  };
}

export interface CompFormApi {
  mode: "add" | "edit";
  f: Fields;
  set: (patch: Partial<Fields>) => void;
  kind: CompKind;
  /** the comp as it would be saved now (the ready note reads it) */
  draft: CompTitle;
  state: ReadyState;
  hasTitle: boolean;
  yearErr: string | null;
  dupe: { title: string; index: number } | null;
  /** the explainer card is open (add mode only) */
  explain: boolean;
  setExplain: (on: boolean) => void;
  addTag: (raw: string) => void;
  removeTag: (i: number) => void;
  /** save; `again` keeps the drawer open and clears the form (add only) */
  save: (o?: { again?: boolean; force?: boolean }) => void;
  onShowExisting: (index: number) => void;
  titleRef: React.RefObject<HTMLInputElement | null>;
  yearRef: React.RefObject<HTMLInputElement | null>;
  noteRef: React.RefObject<HTMLTextAreaElement | null>;
  tagRef: React.RefObject<HTMLInputElement | null>;
  /** comps v46: the first of the matching details (the genre), focused by "Add details →" */
  detailsRef: React.RefObject<HTMLSelectElement | null>;
  /** comps v46 §5: the cover as it stands in the form, the URL it shows, and its last problem */
  cover: CoverPick;
  coverShown: string | null;
  coverErr: string | null;
  pickCover: (file: File) => Promise<void>;
  removeCover: () => void;
}

export interface CompFormOptions {
  /** changes whenever the drawer opens on a different thing: the form starts again from `initial` */
  resetKey: string;
  mode: "add" | "edit";
  initial?: CompTitle;
  focusNote?: boolean;
  /** comps v46: open on the matching details ("Add details →") */
  focusDetails?: boolean;
  /** the list, for the duplicate check (add only): title and index */
  existing: { title: string; index: number }[];
  /** the writer has no comps on this manuscript yet: the explainer opens */
  first: boolean;
  onSave: (draft: CompDraft, o: { again: boolean; cover?: CoverChange }) => void;
  onShowExisting: (index: number) => void;
  /** after "Add and add another": the drawer scrolls its body back to the top */
  onCleared?: () => void;
}

/** The explainer starts open only for an ADD by a writer with no comps on this manuscript yet. */
export const startsOpen = (o: Pick<CompFormOptions, "mode" | "first">): boolean => o.mode === "add" && o.first;

export function useCompForm(o: CompFormOptions): CompFormApi {
  const [seed, setSeed] = useState(o.resetKey);
  const [f, setF] = useState<Fields>(() => fieldsOf(o.initial));
  const [yearErr, setYearErr] = useState<string | null>(null);
  const [dupe, setDupe] = useState<{ title: string; index: number } | null>(null);
  const [explain, setExplain] = useState(startsOpen(o));
  const [focusTick, setFocusTick] = useState(0);
  const [cover, setCover] = useState<CoverPick>({ kind: "keep" });
  const [coverErr, setCoverErr] = useState<string | null>(null);
  /* the drawer opened on something else: start again. Set during render, so no frame shows the old comp's fields. */
  if (seed !== o.resetKey) {
    setSeed(o.resetKey);
    setF(fieldsOf(o.initial));
    setCover({ kind: "keep" });
    setCoverErr(null);
    setYearErr(null);
    setDupe(null);
    setExplain(startsOpen(o));
    setFocusTick((n) => n + 1);
  }
  const titleRef = useRef<HTMLInputElement | null>(null);
  const yearRef = useRef<HTMLInputElement | null>(null);
  const noteRef = useRef<HTMLTextAreaElement | null>(null);
  const tagRef = useRef<HTMLInputElement | null>(null);
  const detailsRef = useRef<HTMLSelectElement | null>(null);

  const focusNote = !!o.focusNote;
  const focusDetails = !!o.focusDetails;
  useEffect(() => {
    /* a frame later: the drawer's body is mounted by then */
    const id = requestAnimationFrame(() => {
      const el = focusDetails ? detailsRef.current : focusNote ? noteRef.current : titleRef.current;
      el?.focus({ preventScroll: !(focusNote || focusDetails) });
    });
    return () => cancelAnimationFrame(id);
  }, [focusTick, focusNote, focusDetails]);

  const set = useCallback((patch: Partial<Fields>) => {
    setF((x) => ({ ...x, ...patch }));
    if ("title" in patch) setDupe(null);
    if ("year" in patch) setYearErr(null);
  }, []);

  /* a new thumbnail's preview is an object URL: let it go when it is replaced or the form moves on */
  const preview = cover.kind === "new" ? cover.preview : null;
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pickCover = async (file: File) => {
    setCoverErr(null);
    try {
      const blob = await shrinkCover(file);
      if (blob.size >= COVER_MAX_BYTES) { setCoverErr(COVER_TOO_BIG); return; }
      setCover({ kind: "new", blob, preview: URL.createObjectURL(blob) });
    } catch {
      setCoverErr(COVER_NOT_IMAGE);
    }
  };
  const removeCover = () => { setCoverErr(null); setCover({ kind: "none" }); };
  const keptUrl = o.mode === "edit" ? o.initial?.coverUrl ?? null : null;
  const coverShown = cover.kind === "new" ? cover.preview : cover.kind === "none" ? null : keptUrl;
  const coverChange: CoverChange = cover.kind === "new" ? cover.blob : cover.kind === "none" && keptUrl ? null : undefined;

  const y = f.year.trim();
  const draft: CompTitle = {
    title: f.title, author: f.who.trim() || undefined, publisher: f.pub.trim() || undefined,
    year: /^\d{4}$/.test(y) ? +y : undefined, media: f.media,
    matchAxis: joinTags(f.tags) || undefined, note: f.note.trim() || undefined,
    ...detailsOf(f, o.initial),
    /* the live line and the head read the cover as it will be */
    ...(f.media === "book" ? { coverUrl: coverShown ?? undefined } : {}),
  };

  const save = (opt: { again?: boolean; force?: boolean } = {}) => {
    const t = f.title.trim();
    if (!t) { titleRef.current?.focus(); return; }
    const ye = yearError(f.year);
    if (ye) { setYearErr(ye); yearRef.current?.focus(); return; }
    if (o.mode === "add" && !opt.force) {
      const hit = o.existing.find((x) => x.title.trim().toLowerCase() === t.toLowerCase());
      if (hit) { setDupe(hit); return; }
    }
    const tags = f.tagText.trim() ? withTag(f.tags, f.tagText) : f.tags;
    const again = o.mode === "add" && !!opt.again;
    o.onSave({
      title: t, author: f.who.trim() || undefined, publisher: f.pub.trim() || undefined, year: y ? +y : undefined,
      media: f.media, matchAxis: joinTags(tags) || undefined, note: f.note.trim() || undefined,
      ...detailsOf(f, o.mode === "edit" ? o.initial : undefined),
      /* a removed cover leaves the draft with none; a new one is uploaded by the page and its URL put in then */
      ...(cover.kind === "none" ? { coverUrl: undefined } : {}),
    }, { again, cover: f.media === "book" ? coverChange : keptUrl ? null : undefined });
    if (again) {
      /* the drawer stays open for the next one: every field empty, the type back on Book, the explainer folded */
      setF(fieldsOf(undefined));
      setYearErr(null);
      setDupe(null);
      setExplain(false);
      setCover({ kind: "keep" });
      setCoverErr(null);
      setFocusTick((n) => n + 1);
      o.onCleared?.();
    }
  };

  return {
    mode: o.mode, f, set, kind: kindOf(draft), draft, state: readyState(draft), hasTitle: !!f.title.trim(), yearErr, dupe,
    explain, setExplain,
    addTag: (raw) => setF((x) => ({ ...x, tags: withTag(x.tags, raw), tagText: "" })),
    removeTag: (i) => setF((x) => ({ ...x, tags: x.tags.filter((_, j) => j !== i) })),
    save, onShowExisting: o.onShowExisting, titleRef, yearRef, noteRef, tagRef, detailsRef,
    cover, coverShown, coverErr, pickCover, removeCover,
  };
}

/* ══ the body ═════════════════════════════════════════════════════════════════════════════════ */

const OtherIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 2.8l2.2 4.5 4.9.7-3.6 3.5.9 4.9-4.4-2.3-4.4 2.3.9-4.9L2.9 8l4.9-.7z" />
  </svg>
);
/** The type's mark: the list's own icon for a book, a film and TV; a star for Other (the list draws Other as film). */
export const TypeIcon: React.FC<{ media: CompMedia }> = ({ media }) => (media === "other" ? <OtherIcon /> : <KindIcon kind={media} />);

const SectionHead: React.FC<{ n: number; title: string; tag?: string }> = ({ n, title, tag }) => (
  <p className="cf-sech" data-cf="section-head"><span className="cf-n" aria-hidden="true">{n}</span><span>{title}</span>{tag && <em>{tag}</em>}</p>
);

/* ══ comps v46: the details we match against the manuscript ════════════════════════════════════ */

export const DETAILS_HEAD = "Details we match against your manuscript";
export const WORDS_HINT = "A rough figure is fine. 300 pages is about 90,000 words.";
export const FAME_HINT = "The best comps did well but aren’t the biggest books around. Agents see those in a lot of letters.";
const GENRE_CHOICES = [...CANONICAL_GENRES].sort((a, b) => a.label.localeCompare(b.label, "en-GB"));

/** comps v46 §5: the cover field (books only): the thumbnail or (v51) the typed jacket, "Choose a picture", "Remove it". */
export const CoverField: React.FC<{ form: CompFormApi }> = ({ form }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="cf-fld cf-cover" data-cf="cover">
      <span id="cpv-l-cover">Cover</span>
      <div className="cf-cvup">
        <Cover46 url={form.coverShown} kind="book" title={form.draft.title} author={form.draft.author} className="is-form" />
        <div className="cf-cvx">
          <span className="cf-cvb">
            <button type="button" className="cv-ghost" data-cf="cover-choose" aria-describedby="cpv-cover-line" onClick={() => fileRef.current?.click()}>Choose a picture</button>
            {form.coverShown ? <button type="button" className="cf-cvrm" data-cf="cover-remove" onClick={form.removeCover}>Remove it</button> : null}
          </span>
          <input ref={fileRef} type="file" accept="image/*" hidden data-cf="cover-file" aria-labelledby="cpv-l-cover"
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void form.pickCover(file); }} />
          <small className="cf-hint" id="cpv-cover-line">{COVER_LINE}</small>
          {form.coverErr ? <p className="cf-err" data-cf="cover-err" role="alert">{form.coverErr}</p> : null}
        </div>
      </div>
    </div>
  );
};

/** The block under "Why it compares": the live line, then the seven fields (age and words for a book only). */
export const CompDetailsBlock: React.FC<{ form: CompFormApi; match?: { book: MatchBook; now: number } }> = ({ form, match }) => {
  const { f, set } = form;
  const book = f.media === "book";
  const m = match ? matchComp(form.draft, match.book, match.now) : null;
  /* a stored genre outside the list (an older label) still shows as chosen */
  const genreKnown = !f.genre || GENRE_CHOICES.some((g) => g.id === f.genre);
  const ageKnown = !f.age || AGE_LABELS.includes(f.age);
  return (
    <section className="cf-sec cf-det" data-cf="section" data-section="details">
      <h3 className="cf-deth" data-cf="details-head">{DETAILS_HEAD}</h3>
      {m ? (
        <div className="cf-live" data-cf="live" aria-live="polite">
          <b data-cf="live-n">{`Shares ${m.n} of ${m.of} so far`}</b><Verdict46 m={m} />
        </div>
      ) : null}
      <label className="cf-fld" htmlFor="cpv-f-genre">
        <span>Genre</span>
        <select id="cpv-f-genre" ref={form.detailsRef} value={f.genre} onChange={(e) => set({ genre: e.target.value })}>
          <option value="">Choose</option>
          {!genreKnown ? <option value={f.genre}>{genreDisplay(f.genre)}</option> : null}
          {GENRE_CHOICES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
      </label>
      {book ? (
        <>
          <label className="cf-fld" htmlFor="cpv-f-age" data-cf="book-only">
            <span>Age category</span>
            <select id="cpv-f-age" value={f.age} onChange={(e) => set({ age: e.target.value })}>
              <option value="">Choose</option>
              {!ageKnown ? <option value={f.age}>{f.age}</option> : null}
              {AGE_LABELS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label className="cf-fld" htmlFor="cpv-f-words" data-cf="book-only">
            <span>About how many words?</span>
            <input id="cpv-f-words" inputMode="numeric" autoComplete="off" value={f.words} onChange={(e) => set({ words: e.target.value })} />
            <small className="cf-hint">{WORDS_HINT}</small>
          </label>
        </>
      ) : null}
      <label className="cf-fld" htmlFor="cpv-f-period">
        <span>Period</span>
        <select id="cpv-f-period" value={f.period} onChange={(e) => set({ period: e.target.value })}>
          <option value="">Choose</option>
          {STORY_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <div className="cf-pair">
        <label className="cf-fld" htmlFor="cpv-f-country">
          <span>Country it’s set in</span>
          <input id="cpv-f-country" autoComplete="off" maxLength={80} value={f.country} onChange={(e) => set({ country: e.target.value })} />
        </label>
        <label className="cf-fld" htmlFor="cpv-f-kind">
          <span>Kind of place</span>
          <select id="cpv-f-kind" value={f.kind} onChange={(e) => set({ kind: e.target.value })}>
            <option value="">Choose</option>
            {SETTING_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
      </div>
      <label className="cf-fld" htmlFor="cpv-f-fame">
        <span>How well known is it?</span>
        <select id="cpv-f-fame" value={f.fame} onChange={(e) => set({ fame: e.target.value })}>
          <option value="">Choose</option>
          {COMP_FAMES.map((k) => <option key={k} value={k}>{FAME_WORDS[k]}</option>)}
        </select>
        <small className="cf-hint">{FAME_HINT}</small>
      </label>
    </section>
  );
};

export const CompFormBody: React.FC<{
  form: CompFormApi;
  first: boolean;
  /** comps v46: the manuscript the live line matches against (absent: no live line) */
  match?: { book: MatchBook; now: number };
}> = ({ form, first, match }) => {
  const { f, set, state } = form;
  const copy = FIELD_COPY[f.media];
  const enterSaves = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); form.save(); }
  };
  /* arrow keys move between the types, as a radio group's do */
  const typeKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = MEDIA[(i + d + MEDIA.length) % MEDIA.length];
    set({ media: next.value });
    (e.currentTarget.parentElement?.querySelector(`[data-media="${next.value}"]`) as HTMLElement | null)?.focus();
  };
  const left = TAG_SUGGESTIONS.filter((s) => !f.tags.some((t) => t.toLowerCase() === s.toLowerCase()));
  const full = f.tags.length >= MAX_TAGS;

  return (
    <form
      className="cv-layer cf-body cf" data-cf="form" data-mode={form.mode} noValidate
      onSubmit={(e) => { e.preventDefault(); form.save(); }}
      onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); form.save(); } }}
    >
      {form.mode === "add" && <CompExplainer open={form.explain} first={first} onToggle={form.setExplain} />}

      <section className="cf-sec" data-cf="section" data-section="what">
        <SectionHead n={1} title="What is it?" tag="Only the title is needed now" />
        <div className="cf-type" role="radiogroup" aria-label="Type" data-cf="type">
          {MEDIA.map((m, i) => (
            <button key={m.value} type="button" role="radio" aria-checked={f.media === m.value} tabIndex={f.media === m.value ? 0 : -1}
              data-media={m.value} onClick={() => set({ media: m.value })} onKeyDown={(e) => typeKey(e, i)}>
              <TypeIcon media={m.value} />{m.label}
            </button>
          ))}
        </div>

        <label className="cf-fld" htmlFor="cpv-f-title">
          <span>Title <b className="cf-req" aria-hidden="true">*</b></span>
          <input id="cpv-f-title" className="cf-big" ref={form.titleRef} value={f.title} autoComplete="off" aria-required="true" placeholder="e.g. The Tidewater Line"
            onChange={(e) => set({ title: e.target.value })} onKeyDown={enterSaves} />
        </label>
        {form.dupe && (
          <div className="cf-dupe" data-cf="dupe" role="alert">
            <span><b>{form.dupe.title}</b> is already on your list.</span>
            <button type="button" onClick={() => form.onShowExisting(form.dupe!.index)}>Show me</button>
            <button type="button" onClick={() => form.save({ force: true })}>Add anyway</button>
          </div>
        )}
        <label className="cf-fld" htmlFor="cpv-f-author">
          <span data-cf="label-who">{copy.who}</span>
          <input id="cpv-f-author" value={f.who} autoComplete="off" placeholder={copy.whoEg} onChange={(e) => set({ who: e.target.value })} onKeyDown={enterSaves} />
        </label>
        <div className="cf-pair">
          <label className="cf-fld" htmlFor="cpv-f-pub">
            <span data-cf="label-pub">{copy.pub}</span>
            <input id="cpv-f-pub" value={f.pub} autoComplete="off" placeholder={copy.pubEg} onChange={(e) => set({ pub: e.target.value })} onKeyDown={enterSaves} />
          </label>
          <label className={`cf-fld${form.yearErr ? " is-err" : ""}`} htmlFor="cpv-f-year">
            <span>Year</span>
            <input id="cpv-f-year" ref={form.yearRef} value={f.year} inputMode="numeric" maxLength={4} autoComplete="off"
              aria-invalid={form.yearErr ? true : undefined} aria-describedby={form.yearErr ? "cpv-err-year" : undefined}
              onChange={(e) => set({ year: e.target.value.replace(/\D/g, "").slice(0, 4) })} onKeyDown={enterSaves} />
          </label>
        </div>
        {form.yearErr && <p className="cf-err" id="cpv-err-year" data-cf="err-year">{form.yearErr}</p>}

        <div className={`cf-ready is-${state}`} data-cf="ready" data-state={state} role="status">
          <i aria-hidden="true">{state === "ready" ? "✓" : state === "needs" ? "!" : "·"}</i>
          <span>{state === "ready" ? READY_LINE : f.media === "book" ? NEEDS_BOOK : NEEDS_SCREEN}</span>
        </div>
      </section>

      <section className="cf-sec" data-cf="section" data-section="why">
        <SectionHead n={2} title="Why it compares" tag="Optional" />
        <div className="cf-fld">
          <span id="cpv-l-why">What it shares with your book</span>
          <div className="cf-tagbox" data-cf="tagbox" onClick={() => form.tagRef.current?.focus()}>
            {f.tags.map((t, i) => (
              <span key={`${t}-${i}`} className="cf-tg" data-cf="tag">
                {t}<button type="button" aria-label={`Remove ${t}`} onClick={(e) => { e.stopPropagation(); form.removeTag(i); }}>✕</button>
              </span>
            ))}
            <input
              id="cpv-f-tag" ref={form.tagRef} aria-labelledby="cpv-l-why" value={f.tagText} autoComplete="off"
              placeholder={full ? "Six is the most" : "Type a word and press Enter"} disabled={full && !f.tagText}
              onChange={(e) => set({ tagText: e.target.value })}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === ",") && !e.metaKey && !e.ctrlKey && f.tagText.trim()) {
                  e.preventDefault(); e.stopPropagation(); form.addTag(f.tagText);
                } else if (e.key === ",") {
                  e.preventDefault();
                } else if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
                  e.preventDefault(); form.save();
                } else if (e.key === "Backspace" && !f.tagText && f.tags.length) {
                  form.removeTag(f.tags.length - 1);
                }
              }}
            />
          </div>
        </div>
        {left.length > 0 && (
          <div className="cf-sugg" data-cf="suggestions">
            <span>Try</span>
            {left.map((s) => <button key={s} type="button" data-cf="suggestion" disabled={full} onClick={() => form.addTag(s)}>{s}</button>)}
          </div>
        )}
        <label className="cf-fld" htmlFor="cpv-f-note">
          <span>In your own words</span>
          <textarea id="cpv-f-note" ref={form.noteRef} rows={3} value={f.note}
            placeholder="What makes it like your book?"
            onChange={(e) => set({ note: e.target.value })} />
          <small className="cf-hint" data-cf="note-hint">Just for you. Agents don&rsquo;t see this.</small>
        </label>
      </section>

      {f.media === "book" ? <CoverField form={form} /> : null}
      <CompDetailsBlock form={form} match={match} />

    </form>
  );
};

/* ══ the foot ═════════════════════════════════════════════════════════════════════════════════ */

export const CompFormFoot: React.FC<{
  form: CompFormApi;
  onCancel: () => void;
  /** edit only */
  onRemove?: () => void;
  /** why Remove is not offered, or null when it is */
  removeBlocked?: string | null;
}> = ({ form, onCancel, onRemove, removeBlocked }) => (
  <div className="cv-layer cf-foot" data-cf="foot">
    <span data-cf="foot-line">{form.mode === "edit" && removeBlocked ? removeBlocked : !form.hasTitle ? "" : form.state === "ready" ? "Ready for a letter." : "Fill in the rest any time."}</span>
    <span className="cf-bt">
      {form.mode === "edit" && (
        <button type="button" className="cf-remove" data-cf="remove" disabled={!!removeBlocked} title={removeBlocked ?? undefined} onClick={onRemove}>Remove</button>
      )}
      <button type="button" className="cv-ghost" data-cf="cancel" onClick={onCancel}>Cancel</button>
      {form.mode === "add" && (
        <button type="button" className="cv-ghost" data-cf="again" disabled={!form.hasTitle} onClick={() => form.save({ again: true })}>Add and add another</button>
      )}
      <button type="button" className="cv-pillbtn" data-cf="save" disabled={!form.hasTitle} onClick={() => form.save()}>
        {form.mode === "edit" ? "Save changes" : "Add comp"}
      </button>
    </span>
  </div>
);
