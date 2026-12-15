/**
 * Asked again v1.2 (design-refs/how-much-more-v1) — HOW MUCH MORE: the one pure module behind "{Agent} asked for more".
 * Every surface that enters, words or totals a request for more reads it: the control (QcHowMuchMore), the thread step's
 * chips and quiet total, the To-do row and the send desk's panel. Nothing here reads Firebase.
 *
 * "ALREADY SENT" COMES FROM THE THREAD: the send steps' own materials (`sentSoFar`), never the query's stored fields.
 *
 * What a saved request for more means (Nick's ruling on the Step 0 stop, 16 Dec):
 *   no `from`    the next N after what was sent (all three units)
 *   `from` > 1   that range ("pages 11 to 60")
 *   `from` = 1   up to N ("up to chapter 3")
 * Same unit as what was sent: saved as the range (from = last sent + 1). A different unit, or "the next" after a section
 * or an unknown send: saved with no `from`. UNITS ARE NEVER CONVERTED: pages, words and chapters are not added up.
 *
 * Totals (the same ruling, replacing the brief's rule 5 and narrowing rule 3):
 *   words     exact from the manuscript's `wordCount`: "{A} will have 15,000 of 86,000 words"
 *   pages     the app's 250-words-a-page estimate, said "about": "{A} will have 60 of about 344 pages"; the line is drawn
 *   chapters  no total and no line: "{A} will have up to chapter 3"
 *   no wordCount: no total and no line in any unit
 *   Reaching the end becomes a full manuscript request ONLY in words. In pages, at or past the estimate, nothing converts:
 *   the panel says "That’s about the whole manuscript. …" and Log it still works.
 */
import { WORDS_PER_PAGE, type FromUnit } from "./queryActions/sample";
import { requestMaterials } from "./requestPicture";
import { byEventOrder, dropSupersededProvisional, getActivityTime, normalizeResultingStatus } from "./queryDerivation";
import { isPickedOther, type StepMaterial } from "./stepMaterials";
import { QueryStatus } from "../types";

export type HmmUnit = "pages" | "words" | "chapters";
export type HmmMode = "next" | "upto";
export const HMM_UNITS: readonly HmmUnit[] = ["pages", "words", "chapters"];
export const AUTHOR_BIO = "Author bio";

/* ── the ref's numbers (design-refs/how-much-more-v1: DEF and QUICK) ──────────────────────────────────────────────── */
/** each mode's default amount for a unit: what changing the unit resets to */
export const HMM_DEFAULT: Record<HmmMode, Record<HmmUnit, number>> = {
  next: { pages: 50, words: 5000, chapters: 3 },
  upto: { pages: 60, words: 10000, chapters: 3 },
};
/** the "Common" pills */
export const HMM_COMMON: Record<HmmMode, Record<HmmUnit, readonly number[]>> = {
  next: { pages: [20, 50, 100], words: [5000, 10000], chapters: [1, 2, 3] },
  upto: { pages: [30, 50, 100], words: [10000, 20000], chapters: [3, 5, 10] },
};

const n0 = (n: number): string => n.toLocaleString("en-GB");
const sing = (u: HmmUnit): FromUnit => (u === "pages" ? "page" : u === "words" ? "word" : "chapter");
/** "1 chapter", "50 pages", "5,000 words" */
export const amountOf = (n: number, u: HmmUnit): string => `${n0(n)} ${n === 1 ? sing(u) : u}`;
const cap = (t: string): string => (t ? t[0].toUpperCase() + t.slice(1) : t);
const isUnit = (x: unknown): x is HmmUnit => x === "pages" || x === "words" || x === "chapters";

/* ── what was sent, from the thread ───────────────────────────────────────────────────────────────────────────── */

/** a run of the manuscript that went: `from`..`to` counted in its own unit (1 = the opening) */
export interface SentPiece { unit: HmmUnit; from: number; to: number }
export interface SentSoFar {
  /** the full manuscript (or a resubmission) went */
  full: boolean;
  /** the samples that went, each counted in its own unit */
  pieces: SentPiece[];
  /** a sample went that cannot be placed: of no size, or counted from a point in another unit ("5,000 words from page 40") */
  odd: boolean;
  /** the latest send step that carried a synopsis / the author bio (the "I sent it again" correction opens on it) */
  synStepId: string | null;
  bioStepId: string | null;
  /** the day of the latest send (ms), or null */
  lastSendMs: number | null;
}
export const NOTHING_SENT: SentSoFar = { full: false, pieces: [], odd: false, synStepId: null, bioStepId: null, lastSendMs: null };

const SENDS = new Set<string>([QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.RESUBMITTED]);
/** a sample material → its piece (a `from` counted in the same unit; none, or 1, is the opening), or null */
export function pieceOf(m: StepMaterial): SentPiece | "odd" | null {
  if (m.kind !== "sample") return null;
  if (!isUnit(m.unit) || !m.n || !(m.n > 0)) return "odd";
  const from = typeof m.from === "number" && m.from > 1 ? Math.round(m.from) : 1;
  if (from > 1 && m.fromUnit && m.fromUnit !== sing(m.unit)) return "odd";
  return { unit: m.unit, from, to: from + Math.round(m.n) - 1 };
}

/**
 * What the agent already has, read off the thread's send steps (loose events or `{ id, data }` docs, as the request
 * picture takes them), in the thread's own order. `before`: only the steps before this step id (the thread step's quiet
 * total reads what had gone when the request was made).
 */
export function sentSoFar(thread: readonly object[], o: { before?: string | null } = {}): SentSoFar {
  const events = (thread as readonly Record<string, unknown>[]).map((e) => (e && typeof e === "object" && "data" in e && e.data && typeof e.data === "object" ? { id: e.id, ...(e.data as Record<string, unknown>) } : e));
  const kept = dropSupersededProvisional(events, (e) => ({ status: e.resultingStatus ?? e.type, provisional: e.dateProvisional === true }));
  const steps = kept
    .map((e, i) => ({ e, status: normalizeResultingStatus(e.resultingStatus) ?? normalizeResultingStatus(e.type), time: getActivityTime(e.createdAt ?? e.date), id: typeof e.id === "string" ? e.id : "", i }))
    .filter((x) => x.status !== null)
    .sort(byEventOrder);
  const out: SentSoFar = { full: false, pieces: [], odd: false, synStepId: null, bioStepId: null, lastSendMs: null };
  for (const s of steps) {
    if (o.before && s.id === o.before) break;
    if (!SENDS.has(String(s.status))) continue;
    out.lastSendMs = Number.isFinite(s.time) ? s.time : out.lastSendMs;
    if (s.status === QueryStatus.FULL_SENT || s.status === QueryStatus.RESUBMITTED) out.full = true;
    const { mats } = requestMaterials(s.e);
    for (const m of mats) {
      if (m.kind === "full") out.full = true;
      if (m.kind === "synopsis") out.synStepId = s.id || out.synStepId;
      if (isPickedOther(m) && String(m.name).trim().toLowerCase() === AUTHOR_BIO.toLowerCase()) out.bioStepId = s.id || out.bioStepId;
      const p = pieceOf(m);
      if (p === "odd") out.odd = true;
      else if (p) out.pieces.push(p);
    }
    /* typed words on a send ("Author bio" typed rather than picked) still name the bio */
    for (const m of Array.isArray(s.e.materials) ? s.e.materials : []) {
      const t = m && typeof m === "object" ? String((m as StepMaterial).text ?? "").trim().toLowerCase() : "";
      if (t === AUTHOR_BIO.toLowerCase()) out.bioStepId = s.id || out.bioStepId;
    }
  }
  return out;
}

/** the last unit sent, counted from the opening without a gap, when everything that went is one unit; else null */
export function throughOf(s: SentSoFar): { unit: HmmUnit; to: number } | null {
  if (s.odd || !s.pieces.length) return null;
  const unit = s.pieces[0].unit;
  if (s.pieces.some((p) => p.unit !== unit)) return null;
  const ps = [...s.pieces].sort((a, b) => a.from - b.from);
  if (ps[0].from !== 1) return null;
  let to = 0;
  for (const p of ps) { if (p.from > to + 1) return null; to = Math.max(to, p.to); }
  return { unit, to };
}

/** a run, in words: "the first 10 pages", "pages 40 to 49", "chapter 4", "5,000 words from word 20,001" */
export function pieceWords(p: SentPiece): string {
  const n = p.to - p.from + 1;
  if (p.from === 1) return n === 1 ? `the first ${sing(p.unit)}` : `the first ${amountOf(n, p.unit)}`;
  if (p.unit === "words") return `${amountOf(n, "words")} from word ${n0(p.from)}`;
  return n === 1 ? `${sing(p.unit)} ${n0(p.from)}` : `${p.unit} ${n0(p.from)} to ${n0(p.to)}`;
}
/** what went, in words, or null when nothing placeable went */
export function sentWords(s: SentSoFar): string | null {
  const t = throughOf(s);
  if (t) return pieceWords({ unit: t.unit, from: 1, to: t.to });
  if (s.odd || !s.pieces.length) return null;
  const ps = s.pieces.map(pieceWords);
  return ps.length <= 1 ? ps.join("") : `${ps.slice(0, -1).join(", ")} and ${ps[ps.length - 1]}`;
}

/* ── a saved request for more, worded (the chip, the control's "This request", the To-do row) ─────────────────────── */

/** a range in a unit: "Pages 11 to 60", "Chapter 4", "Words 5,001 to 15,000" */
const rangeLabel = (u: HmmUnit, from: number, to: number): string =>
  from === to ? `${cap(sing(u))} ${n0(from)}` : `${cap(u)} ${n0(from)} to ${n0(to)}`;
/** "Up to page 60", "Up to chapter 3", "Up to 15,000 words" */
const uptoLabel = (u: HmmUnit, n: number): string => (u === "words" ? `Up to ${amountOf(n, "words")}` : `Up to ${sing(u)} ${n0(n)}`);

/**
 * A sample in a request for more, as its chip reads (the ruling's meanings): no `from` → "The next 3 chapters";
 * `from` 1 → "Up to chapter 3"; `from` > 1 → "Pages 11 to 60". Null when the material is not a sample of a size.
 */
export function moreSampleLabel(m: StepMaterial): string | null {
  if (m.kind !== "sample" || !isUnit(m.unit) || !m.n || !(m.n > 0)) return null;
  const n = Math.round(m.n);
  if (typeof m.from !== "number") return n === 1 ? `The next ${sing(m.unit)}` : `The next ${amountOf(n, m.unit)}`;
  if (m.from <= 1) return uptoLabel(m.unit, n);
  if (m.fromUnit && m.fromUnit !== sing(m.unit)) return `${amountOf(n, m.unit)} from ${m.fromUnit} ${n0(m.from)}`;
  return rangeLabel(m.unit, Math.round(m.from), Math.round(m.from) + n - 1);
}

/* ── the totals (the ruling) ──────────────────────────────────────────────────────────────────────────────────── */

/** the manuscript's length in a unit: exact in words, estimated ("about") in pages, none in chapters or with no count */
export function totalIn(u: HmmUnit, wordCount: number | null | undefined): { n: number; about: boolean } | null {
  if (!wordCount || !(wordCount > 0)) return null;
  if (u === "words") return { n: Math.round(wordCount), about: false };
  if (u === "pages") return { n: Math.max(1, Math.round(wordCount / WORDS_PER_PAGE)), about: true };
  return null;
}
/** "60 of about 344 pages", "15,000 of 86,000 words" */
const ofTotal = (end: number, u: HmmUnit, t: { n: number; about: boolean }): string => `${n0(end)} of ${t.about ? "about " : ""}${n0(t.n)} ${u}`;

/* ── the control's answer ─────────────────────────────────────────────────────────────────────────────────────── */

export interface HmmInput {
  /** the agent, named (never a pronoun) */
  first: string;
  sent: SentSoFar;
  /** the manuscript's word count (the only length stored) */
  wordCount: number | null | undefined;
  mode: HmmMode;
  unit: HmmUnit;
  /** the typed amount; 0 = none */
  n: number;
  /** "{A} also asked for" */
  bio: boolean;
  syn: boolean;
  other: boolean;
  otherText: string;
}
export type HmmState = "ok" | "less" | "full" | "aboutWhole" | "resend" | "none" | "keeps" | "hasFull";
export interface HmmLine { total: number; sent: number; end: number }
export interface HmmResult {
  state: HmmState;
  /** the panel's one line, and the quiet line under it */
  big: string;
  sub: string | null;
  /** the line of the manuscript: already sent, then this request, then the rest (pages and words with a total only) */
  line: HmmLine | null;
  /** the key under the line */
  key: { sent: string; ask: string | null } | null;
  /** "Plus: …" */
  plus: string[];
  /** the amount asked, as its chip reads ("Pages 11 to 60"), or null */
  ask: string | null;
  /** what is saved on the request step, in order (the amount, then what else was asked for) */
  mats: StepMaterial[];
  /** logged through the existing full-request path (rule 3, words only) */
  asFull: boolean;
  /** Log it is off (rule 2) */
  blocked: boolean;
  /** "Log it", or "I sent it again" (rule 6) */
  button: "Log it" | "I sent it again";
  /** the send step the correction opens on (rule 6) */
  resendStepId: string | null;
  /** the thread step's quiet total ("60 of about 344 pages in all"), when rules 1 to 3 give one */
  inAll: string | null;
}

/** "{A} also asked for": each pick saved as the step's material; the typed words are text (a note, rule 5) */
export function extrasMats(i: Pick<HmmInput, "bio" | "syn" | "other" | "otherText">): StepMaterial[] {
  const m: StepMaterial[] = [];
  if (i.bio) m.push({ kind: "other", name: AUTHOR_BIO, text: AUTHOR_BIO });
  if (i.syn) m.push({ kind: "synopsis" });
  const t = i.otherText.trim();
  if (i.other && t) m.push({ kind: "other", text: t.slice(0, 80) });
  return m;
}
/** which of the picks went before on this query ("again") */
export const againOf = (s: SentSoFar): { bio: boolean; syn: boolean } => ({ bio: !!s.bioStepId, syn: !!s.synStepId });

export function howMuchMore(i: HmmInput): HmmResult {
  const A = i.first;
  const again = againOf(i.sent);
  const plus = [
    ...(i.bio ? [again.bio ? `${AUTHOR_BIO} again` : AUTHOR_BIO] : []),
    ...(i.syn ? [again.syn ? "synopsis again" : "synopsis"] : []),
    ...(i.other ? [i.otherText.trim() || "Something else"] : []),
  ];
  const extras = extrasMats(i);
  const base: HmmResult = { state: "ok", big: "", sub: null, line: null, key: null, plus, ask: null, mats: extras, asFull: false, blocked: false, button: "Log it", resendStepId: null, inAll: null };
  const n = Number.isFinite(i.n) && i.n > 0 ? Math.round(i.n) : 0;
  const sw = sentWords(i.sent);

  /* rule 6 — only things already sent, and no amount: no new step; record the send as sent again */
  const onlyAgain = (i.bio || i.syn) && !i.other && (!i.bio || again.bio) && (!i.syn || again.syn);
  const resend = (): HmmResult => {
    const what = [i.syn ? "your synopsis" : null, i.bio ? "your author bio" : null].filter(Boolean).join(" and ");
    return { ...base, state: "resend", big: `${A} already has ${what}`, sub: "Record it as sent again instead. No new request.", plus: [], mats: [], button: "I sent it again",
      resendStepId: (i.syn ? i.sent.synStepId : null) ?? i.sent.bioStepId };
  };

  /* rule 8 — the full manuscript went: no amount, only the "also asked for" picks */
  if (i.sent.full) {
    if (onlyAgain) return resend();
    return { ...base, state: "hasFull", big: `${A} has the whole manuscript`, sub: null };
  }
  if (!n) {
    if (onlyAgain) return resend();
    /* rule 7 — nothing picked: logged as "{A} didn't say what" */
    if (!extras.length) return { ...base, state: "none", big: "Nothing picked yet", sub: `Logged as “${A} didn’t say what”.`, plus: i.other ? plus : [] };
    return { ...base, state: "keeps", big: "No more of the manuscript", sub: sw ? `${A} keeps ${sw}.` : null };
  }

  const u = i.unit;
  const total = totalIn(u, i.wordCount);
  const thru = throughOf(i.sent);
  const same = thru && thru.unit === u ? thru.to : null;

  /* the amount, saved and worded */
  const save = (m: StepMaterial, ask: string, extra: Partial<HmmResult>): HmmResult => ({ ...base, ask, mats: [m, ...extras], ...extra });
  /* reaching the end (rule 3, narrowed): words convert to a full request; pages say "about" and still log the range */
  const reaches = (end: number) => !!total && end >= total.n;
  const full = (): HmmResult => ({ ...base, state: "full", big: `${A} will have the whole manuscript`, sub: "So this is logged as a full manuscript request.", ask: null,
    mats: [{ kind: "full" }, ...extras], asFull: true });
  const aboutWhole = { big: "That’s about the whole manuscript.", sub: `If ${A} asked for all of it, choose the full manuscript option.` };

  if (same != null) {
    /* rules 1 and 2 — the same unit as what went, from the opening: saved as the range after it */
    const end = i.mode === "next" ? same + n : n;
    if (i.mode === "upto" && n <= same) {
      const has = u === "words" ? `the first ${amountOf(same, "words")}` : `up to ${sing(u)} ${n0(same)}`;
      const pick = u === "words" ? "Pick a larger number." : `Pick a later ${sing(u)}.`;
      return { ...base, state: "less", big: `${A} already has ${has}. ${pick}`, sub: null, mats: [], blocked: true, plus };
    }
    const m: StepMaterial = { kind: "sample", unit: u, n: end - same, from: same + 1, fromUnit: sing(u) };
    const ask = moreSampleLabel(m)!;
    if (u === "words" && reaches(end)) return full();
    const line = total ? { total: total.n, sent: Math.min(same, total.n), end: Math.min(end, total.n) } : null;
    const key = line ? { sent: rangeLabel(u, 1, same).replace(/^./, (c) => c.toLowerCase()), ask: ask.replace(/^./, (c) => c.toLowerCase()) } : null;
    const inAll = total ? `${ofTotal(end, u, total)} in all` : null;
    if (u === "pages" && reaches(end)) return save(m, ask, { state: "aboutWhole", ...aboutWhole, line, key, inAll });
    const big = u === "chapters" ? `${A} will have up to chapter ${n0(end)}` : total ? `${A} will have ${ofTotal(end, u, total)}` : `${A} will have ${amountOf(end, u)}`;
    return save(m, ask, { big, sub: u === "chapters" ? `This request: ${ask.replace(/^./, (c) => c.toLowerCase())}.` : null, line, key, inAll });
  }

  /* rule 4 — a different unit, a section further in, or a send that cannot be placed: never converted, no line */
  if (i.mode === "next") {
    const m: StepMaterial = { kind: "sample", unit: u, n };
    const sentUnits = new Set(i.sent.pieces.map((p) => p.unit));
    const other = sentUnits.size === 1 && !sentUnits.has(u) ? [...sentUnits][0] : null;
    return save(m, moreSampleLabel(m)!, {
      big: sw ? `${A} will have ${sw}, then ${amountOf(n, u)}` : `${A} asked for the next ${amountOf(n, u)}`,
      sub: other ? `${cap(other)} and ${u} can’t be added up. “Up to” gives a single total.` : null,
    });
  }
  const m: StepMaterial = { kind: "sample", unit: u, n, from: 1, fromUnit: sing(u) };
  if (u === "words" && reaches(n)) return full();
  const sub = sw ? `Already sent: ${sw}.` : null;
  if (u === "pages" && reaches(n)) return save(m, moreSampleLabel(m)!, { state: "aboutWhole", ...aboutWhole });
  const big = u === "chapters" ? `${A} will have up to chapter ${n0(n)}`
    : u === "pages" ? `${A} will have up to page ${n0(n)}${total ? ` of about ${n0(total.n)}` : ""}`
    : total ? `${A} will have ${ofTotal(n, "words", total)}` : `${A} will have up to ${amountOf(n, "words")}`;
  return save(m, moreSampleLabel(m)!, { big, sub });
}

/**
 * Switching "The next" / "Up to" keeps the same ask in the same unit as what went (50 becomes 60 when 10 pages were
 * sent); anything else resets to the mode's default. Changing the unit always resets to that unit's default.
 */
export function switchMode(cur: { mode: HmmMode; unit: HmmUnit; n: number }, to: HmmMode, sent: SentSoFar): number {
  if (to === cur.mode) return cur.n;
  const thru = throughOf(sent);
  if (thru && thru.unit === cur.unit && cur.n > 0) return to === "upto" ? cur.n + thru.to : Math.max(cur.n - thru.to, 0);
  return HMM_DEFAULT[to][cur.unit];
}

/**
 * The thread step's quiet total for a saved request for more: "60 of about 344 pages in all", when the request's own
 * sample continues what had gone in the same unit (rules 1 to 3); null otherwise. `sent` is what had gone before it.
 */
export function requestInAll(mats: readonly StepMaterial[], sent: SentSoFar, wordCount: number | null | undefined): string | null {
  const m = mats.find((x) => x.kind === "sample");
  if (!m || !isUnit(m.unit) || !m.n) return null;
  const t = totalIn(m.unit, wordCount);
  if (!t) return null;
  const thru = throughOf(sent);
  const from = typeof m.from === "number" ? m.from : thru && thru.unit === m.unit ? thru.to + 1 : null;
  if (from == null) return null;
  if (from > 1 && !(thru && thru.unit === m.unit && from <= thru.to + 1)) return null;
  if (m.fromUnit && m.fromUnit !== sing(m.unit)) return null;
  return `${ofTotal(Math.max(from, 1) + Math.round(m.n) - 1, m.unit, t)} in all`;
}

/**
 * v1.2 · Part 4 — A SAVED REQUEST FOR MORE, READ BACK INTO THE CONTROL'S ANSWERS: the To-do desk draws the same panel
 * ("Once sent, {A} will have …") from the request step's own materials. Read back through `howMuchMore` and kept only when
 * it gives the same sample (a range that no longer follows what went, or a sample the control never writes, draws none).
 */
export function answersOfRequest(mats: readonly StepMaterial[], sent: SentSoFar): Pick<HmmInput, "mode" | "unit" | "n" | "bio" | "syn" | "other" | "otherText"> | null {
  const smp = mats.find((m) => m.kind === "sample");
  const bio = mats.some((m) => isPickedOther(m) && String(m.name).trim().toLowerCase() === AUTHOR_BIO.toLowerCase());
  const typed = mats.find((m) => m.kind === "other" && !isPickedOther(m) && String(m.text ?? "").trim());
  const extras = { bio, syn: mats.some((m) => m.kind === "synopsis"), other: !!typed, otherText: typed ? String(typed.text).trim() : "" };
  if (!smp) return mats.some((m) => m.kind === "full") ? null : { mode: "next", unit: "pages", n: 0, ...extras };
  if (!isUnit(smp.unit) || !smp.n) return null;
  const thru = throughOf(sent);
  const from = typeof smp.from === "number" ? smp.from : null;
  const a = from == null ? { mode: "next" as const, unit: smp.unit, n: smp.n }
    : from === 1 ? { mode: "upto" as const, unit: smp.unit, n: smp.n }
    : thru && thru.unit === smp.unit && from === thru.to + 1 ? { mode: "next" as const, unit: smp.unit, n: smp.n } : null;
  if (!a) return null;
  const back = howMuchMore({ first: "", sent, wordCount: null, ...a, ...extras }).mats.find((m) => m.kind === "sample");
  const same = !!back && back.unit === smp.unit && back.n === smp.n && (back.from ?? null) === from;
  return same || (from == null && thru && thru.unit === smp.unit) ? { ...a, ...extras } : null;
}
