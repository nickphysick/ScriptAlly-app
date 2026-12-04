/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v1 (4 Dec; design-refs/materials-overview-v1.html) — `/materials` on a computer: how a writer's
 * manuscript, versions, materials, packages and queries come together, as one journey in five numbered steps.
 *
 * ⚠️ EVERY FIGURE IS `selectMaterialsOverview` (lib/materialsOverview). This file draws; it derives nothing and writes
 *    nothing to the database. The one thing it remembers is the banner's "Hide this", on this device for this writer.
 * ⚠️ EVERY BOX IS ONE CLICK TARGET, AND NO BUTTON IS INSIDE ANOTHER. The ref nests the Comparable titles box (and the
 *    Day one query box's "Log your first query") inside its parent's button; here each is a sibling button laid in the
 *    same card, its own Tab stop. The card's padding around it still goes where the card goes (`onCardClick`).
 * ⚠️ DAY ONE IS PER BOX. Each box swaps from its empty state (what it is for, and a faded sample tagged "Example") to
 *    the writer's own the moment that kind of thing first exists; the page is never all-or-nothing. The Example
 *    contents are the ref's fixed text, the only words from the ref's mock data in this file.
 * ⚠️ THE LINES ARE MEASURED, NOT GUESSED: each leg sits on its column's centre (column centres in a viewBox the width
 *    of the row), and materialsOverview.measure.ts holds every end within 1px of the box it joins. Below 1100px the boxes stack
 *    and the lines go.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, Book, BookCopy, Check, Send } from "lucide-react";
import { useScriptAllyDb } from "../../../lib/db";
import type { Agent, Query } from "../../../types";
import { buildRows } from "../../../lib/analytics";
import { scopedManuscript } from "../../../lib/manuscriptSummary";
import { dayMonth } from "../../../lib/dates";
import { PACKAGES_PATH } from "../../../lib/packagesRoute";
import { openQueryDrawer } from "../../../lib/queryActions/drawerStore";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import {
  compsLine, pickLine, sampleLead, selectMaterialsOverview, sentTitle,
  type MaterialsOverview, type PackageSlot, type Result, type SampleRow, type VersionSlot,
} from "../../../lib/materialsOverview";
import { StatusDot } from "../../StatusDot";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { ArtSlot } from "../../todo/ArtSlot";
import { WorkspaceNavyHeader } from "../../shell/WorkspaceNavyHeader";
import { useToast } from "../../toast/ToastProvider";
import "./materialsOverview.css";

/* ══ words (the ref's, verbatim) ══════════════════════════════════════════════════════════════════════════════ */
export const MO_TITLE = "Materials";
export const MO_HEADING = "How everything comes together";
export const WHY_H = "What an agent sees of your book";
export const WHY_LEAD = "An agent decides from a letter, a synopsis and a sample of your opening pages.";
export const WHY_EVERY = (title: string) => `This page keeps yours for ${title} in one place and shows how they fit together, so you always know what went out with each query.`;
export const WHY_FIRST = "Nothing's on file yet, and you can log queries without any of it. Add things as you go and this page fills in, so you always know what went out with each query.";
export const STEPS = [
  { h: "Your manuscript", p: "The book you're querying." },
  { h: "Its versions", p: "Each redraft you send out is a version, so you can see which one does best with agents." },
  { h: "What goes with it", p: "Your letter, your synopsis and anything else you send. The sample stays separate, because each agent asks for a different amount." },
  { h: "Your packages", p: "A package is a version plus the letter, synopsis and extras you send with it, saved under a name. Pick one when you log a query and it's all attached in one go. You don't have to use them." },
  { h: "A query", p: "One version, the pieces that went with it and the sample that agent asked for." },
] as const;
export const FIRST_VERSION_LINE = "The version you're starting with. When you redraft and send that out, add it as a new version.";
export const PACKAGE_BRACKET = "These can be saved together as a package";
export const ADD_ITEMS = [
  { k: "version", label: "A version" },
  { k: "letter", label: "A query letter" },
  { k: "synopsis", label: "A synopsis" },
  { k: "comp", label: "A comparable title" },
  { k: "package", label: "A package" },
] as const;

/* where each box goes */
export const GO = {
  manuscript: "/manuscripts",
  versions: "/manuscripts/versions",
  letters: "/materials/letters",
  comps: "/manuscripts/comps",
  synopsis: "/manuscripts",
  extras: PACKAGES_PATH,
  sample: "/queries",
  packages: PACKAGES_PATH,
  queries: "/queries",
} as const;
const ADD_GO: Record<(typeof ADD_ITEMS)[number]["k"], string> = {
  version: GO.versions, letter: GO.letters, synopsis: GO.synopsis, comp: GO.comps, package: `${PACKAGES_PATH}?new=1`,
};

/** the banner's "Hide this", remembered on this device for this writer (no Firestore field) */
export const WHY_HIDDEN_KEY = (uid: string) => `sa.materialsOverview.whyHidden.${uid}`;
const readHidden = (uid: string) => { try { return localStorage.getItem(WHY_HIDDEN_KEY(uid)) === "1"; } catch { return false; } };
const writeHidden = (uid: string, on: boolean) => { try { if (on) localStorage.setItem(WHY_HIDDEN_KEY(uid), "1"); else localStorage.removeItem(WHY_HIDDEN_KEY(uid)); } catch { /* private mode */ } };

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

/* ══ icons: the nav's lucide marks and Material icons v1 ═══════════════════════════════════════════════════════ */
const IC = {
  vers: <ArrowLeftRight aria-hidden="true" />,
  comps: <BookCopy aria-hidden="true" />,
  pkg: <Book aria-hidden="true" />,
  send: <Send aria-hidden="true" />,
  tick: <Check aria-hidden="true" strokeWidth={2.6} />,
  letter: <MaterialIcon kind="letter" size={19} />,
  syn: <MaterialIcon kind="synopsis" size={19} />,
  bio: <MaterialIcon kind="bio" size={19} />,
  pages: <MaterialIcon kind="pages" size={19} />,
  chap: <MaterialIcon kind="chapters" size={19} />,
};
const unitIcon = (u: SampleRow["unit"] | undefined) => (u === "chapters" ? IC.chap : u === "words" ? <MaterialIcon kind="words" size={19} /> : IC.pages);
const partIcon = (k: string) => (k === "version" ? IC.vers : k === "letter" ? IC.letter : k === "synopsis" ? IC.syn : k === "package" ? IC.pkg : k === "extra" ? IC.bio : IC.pages);

/* ══ the lines ═════════════════════════════════════════════════════════════════════════════════════════════════
   A row's legs are its columns' centres in a viewBox `w` units wide stretched over the row (`preserveAspectRatio:
   none`, `vector-effect: non-scaling-stroke`), so x = (i + .5) / n of the row whatever its pixel width. */
const Wire: React.FC<{ d: string; h: number; w?: number; probe?: string }> = ({ d, h, w = 24, probe }) => (
  <svg className="mov-wire" style={{ height: h }} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" data-mov-wire={probe}>
    <path d={d} />
  </svg>
);
/** a fan: one trunk at `trunk`, a bar at `at` across the legs, each leg to the bottom (`down`) or the top (`up`) */
function fan(legs: number[], trunk: number, at: number, h: number, dir: "down" | "up"): string {
  if (!legs.length) return `M${trunk} 0V${h}`;
  const lo = Math.min(trunk, ...legs), hi = Math.max(trunk, ...legs);
  const bar = lo === hi ? "" : `M${lo} ${at}H${hi}`;
  return dir === "down"
    ? `M${trunk} 0V${at}${bar}${legs.map((x) => `M${x} ${at}V${h}`).join("")}`
    : `${legs.map((x) => `M${x} 0V${at}`).join("")}${bar}M${trunk} ${at}V${h}`;
}
/** step 5's lines in: each package's leg (the packages row is 3/4 of the width, so its 18-unit legs ARE 24-unit x's),
 *  the sample's straight run down at 21 (its column's centre), a bar joining them, and one trunk to the query */
const queryIn = (pkgLegs: number[]) => `${pkgLegs.map((x) => `M${x} 0V28`).join("")}M21 0V28M${Math.min(...pkgLegs)} 28H21M12 28V72`;
const centres = (filled: boolean[], w: number) => filled.flatMap((f, i) => (f ? [((i + 0.5) * w) / filled.length] : []));

/* ══ parts ═════════════════════════════════════════════════════════════════════════════════════════════════════ */
const Step: React.FC<{ n: number }> = ({ n }) => (
  <div className="mov-st" data-mov="step" data-n={n}><i aria-hidden="true">{n}</i><h3 className="mov-h">{STEPS[n - 1].h}</h3><p>{STEPS[n - 1].p}</p></div>
);
const InUse: React.FC = () => <span className="mov-use" data-mov="in-use">{IC.tick}In use</span>;
const Ex: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span className={`mov-ex${className ? ` ${className}` : ""}`} data-mov="example"><span className="mov-ex-t">Example</span>{children}</span>
);
const It: React.FC<{ name: string; note?: string; use?: boolean }> = ({ name, note, use }) => (
  <span className="mov-it"><b>{name}</b>{use ? <InUse /> : null}{note ? <em>{note}</em> : null}</span>
);
const MARK_WORD = { more: "Asked for more", passed: "Passed", wait: "No reply yet" } as const;
const PARTIAL = new Set(["Partial Requested", "Partial Sent"]);
const markFill = (kind: keyof typeof MARK_WORD, status: string) => (kind === "wait" ? "q" : kind === "passed" ? "c" : PARTIAL.has(status) ? "p" : "f");

const Res: React.FC<{ r: Pick<Result, "more" | "sent"> & Partial<Pick<Result, "marks" | "extra">> }> = ({ r }) => (
  <span className="mov-res" data-mov="result">
    <span className="mov-res-n"><b>{r.more}</b> of {r.sent} asked for more</span>
    {r.marks && r.marks.length ? (
      <span className="mov-mk-row" data-mov="marks">
        {r.marks.map((m) => (
          <i key={m.id} className={`mov-mk st-${markFill(m.kind, m.status)}`} title={MARK_WORD[m.kind]} data-kind={m.kind}>
            <StatusDot status={m.status} overrideSize={13} decorative />
          </i>
        ))}
        {r.extra ? <span className="mov-mk-more" data-mov="marks-more">+{r.extra} more</span> : null}
      </span>
    ) : null}
  </span>
);

/** a box: one button over the whole card */
const Box: React.FC<{ go: () => void; cls?: string; probe: string; icon: React.ReactNode; name: string; n?: number | null; line?: string; children?: React.ReactNode; label?: string }> =
  ({ go, cls, probe, icon, name, n, line, children, label }) => (
    <div className="mov-cell">
      <button type="button" className={`mov-nd${cls ? ` ${cls}` : ""}`} data-mov={probe} onClick={go} aria-label={label}>
        <span className="mov-nd-h"><span className="mov-ic">{icon}</span><span className="mov-nd-n">{name}</span>{n != null ? <span className="mov-cnt">{n}</span> : null}</span>
        {line ? <span className="mov-nd-x">{line}</span> : null}
        {children}
      </button>
    </div>
  );

/* ══ the page ══════════════════════════════════════════════════════════════════════════════════════════════════ */
export const MaterialsOverviewPage: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const db = useScriptAllyDb();
  const { manuscripts, versions, packages, queries, agents, activities, collectionsReady, currentUser } = db;
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);
  const msQueries = useMemo(() => (ms ? (queries as Query[]).filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const rows = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const o: MaterialsOverview = useMemo(
    () => selectMaterialsOverview({ ms, queries: msQueries, materials: versions, packages, agents: agents as Agent[], rows }),
    [ms, msQueries, versions, packages, agents, rows],
  );
  const loading = !collectionsReady;
  const go = (path: string) => () => navigate(path);

  /* the banner */
  const uid = currentUser?.id ?? "";
  const [hidden, setHidden] = useState(() => readHidden(uid));
  useEffect(() => { setHidden(readHidden(uid)); }, [uid]);
  const hide = () => {
    writeHidden(uid, true); setHidden(true);
    showToast({ message: "Hidden for good.", undo: () => { writeHidden(uid, false); setHidden(false); } });
  };

  /* the Add menu */
  const [addOpen, setAddOpen] = useState(false);
  const addBtn = useRef<HTMLButtonElement>(null);
  const addMenu = useRef<HTMLDivElement>(null);
  useEscapeLayer(addOpen && active, () => { setAddOpen(false); addBtn.current?.focus(); }, ESC_LEVEL.page);
  useEffect(() => {
    if (!addOpen) return undefined;
    const off = (e: PointerEvent) => { const t = e.target as Node; if (!addMenu.current?.contains(t) && !addBtn.current?.contains(t)) setAddOpen(false); };
    document.addEventListener("pointerdown", off);
    addMenu.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => document.removeEventListener("pointerdown", off);
  }, [addOpen]);
  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = [...(addMenu.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  };

  /* the steps fade up once as they come into view (none under reduced motion) */
  const infRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = infRef.current;
    if (!box || loading || typeof IntersectionObserver === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    box.classList.add("is-anim");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
    box.querySelectorAll(".mov-rv").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [loading]);

  /* which boxes are on day one (each on its own) */
  const firstLetters = !o.letters.any;
  const noSyn = o.synopses.count === 0;
  const noExtras = o.extras.count === 0;
  const noSample = o.samples.distinct === 0;
  const noPkgs = o.packages.slots.length === 0;
  const noQueries = o.queries.sent === 0;
  const nothingYet = firstLetters && noSyn && noExtras && noPkgs && noQueries;
  const state = loading ? "loading" : nothingYet ? "day-one" : "everyday";

  /* ── 1 · the manuscript ── */
  const m = o.manuscript;
  const msBox = m ? (
    <div className="mov-cell">
      <button type="button" className="mov-nd mov-msn" data-mov="manuscript" onClick={go(GO.manuscript)}>
        <span className="mov-tp" aria-hidden="true"><b>{m.title}</b><i /><i /></span>
        <span className="mov-msn-t">
          <span className="mov-nd-n">{m.title}</span>
          {m.facts.length ? <span className="mov-facts">{m.facts.map((f) => <span key={f}>{f}</span>)}</span> : null}
          {m.logline ? <span className="mov-nd-x">“{m.logline}”</span> : null}
        </span>
      </button>
    </div>
  ) : null;

  /* ── 2 · versions ── */
  const vSlots = o.versions.slots;
  const oneFresh = o.versions.count === 1 && vSlots[1]?.kind === "one" && vSlots[1].result.sent === 0;
  const vBox = (s: VersionSlot, i: number) => {
    if (!s) return <span key={i} className="mov-cell" />;
    if (s.kind === "stack") {
      return <Box key={i} go={go(GO.versions)} cls="is-stk" probe="version-stack" icon={IC.vers} name={s.title} line={s.line}><Res r={s.result} /></Box>;
    }
    if (oneFresh) {
      return (
        <Box key={i} go={go(GO.versions)} probe="version" icon={IC.vers} name={s.name} line={FIRST_VERSION_LINE}>
          <span className="mov-mk-row mov-gh-m" aria-hidden="true"><i /><i /><i /><i /><i /></span>{s.inUse ? <InUse /> : null}
        </Box>
      );
    }
    return <Box key={i} go={go(GO.versions)} probe="version" icon={IC.vers} name={s.name} line={s.line}><Res r={s.result} />{s.inUse ? <InUse /> : null}</Box>;
  };
  const noVersions = o.versions.count === 0;
  const vFilled = noVersions ? [false, true, false] : vSlots.map((s) => !!s);

  /* ── 3 · what goes with it ── */
  const pick = pickLine(o.letters.unpicked);
  const compsBox = (
    <button type="button" className={`mov-cin${o.comps.count === 0 ? " is-none" : ""}`} data-mov="comps" onClick={go(GO.comps)}>
      <span className="mov-cin-h">{IC.comps}<b>Comparable titles</b>{o.comps.count ? <i>{o.comps.count}</i> : null}</span>
      <span className="mov-cin-x">{compsLine(o.comps)}</span>
    </button>
  );
  /* the letters card: its own button over the card, and the comps box a sibling inside it */
  const lettersCard = (
    <div className="mov-cell">
      <div className={`mov-nd mov-card${firstLetters ? " is-first" : ""}`} data-mov="letters-card"
        onClick={(e) => { if (e.target === e.currentTarget) navigate(GO.letters); }}>
        {firstLetters ? <span className="mov-start" data-mov="start-here">Start here</span> : null}
        <button type="button" className="mov-card-b" data-mov="letters" onClick={go(GO.letters)}>
          <span className="mov-nd-h"><span className="mov-ic">{IC.letter}</span><span className="mov-nd-n">Query letters</span>{firstLetters ? null : <span className="mov-cnt">{o.letters.count}</span>}</span>
          {firstLetters ? (<>
            <span className="mov-nd-x">Keep track of each letter you send and how it does with agents.</span>
            <Ex><span className="mov-its"><It name="Hook-first" note="24 sent" /><It name="Comps-forward" note="3 sent" /></span></Ex>
            <span className="mov-btn2">Add a letter</span>
          </>) : (<>
            <span className="mov-its" data-mov="letter-rows">
              {o.letters.rows.map((r) => <It key={r.id} name={r.name} note={r.note} use={r.inUse} />)}
              {o.letters.more ? <It name={`and ${o.letters.more} more`} /> : null}
            </span>
            {pick ? <span className="mov-flag" data-mov="pick">{pick}</span> : null}
          </>)}
        </button>
        {compsBox}
      </div>
    </div>
  );
  const synBox = noSyn ? (
    <Box go={go(GO.synopsis)} cls="is-gap" probe="synopsis" icon={IC.syn} name="Synopsis" line="Your synopsis, in each length agents ask for.">
      <Ex><span className="mov-its"><It name="One page" /><It name="Two pages" /></span></Ex><span className="mov-go">Add a synopsis</span>
    </Box>
  ) : (
    <Box go={go(GO.synopsis)} probe="synopsis" icon={IC.syn} name="Synopsis" n={o.synopses.count}>
      <span className="mov-its">{o.synopses.rows.map((r) => <It key={r.id} name={r.name} note={r.note} />)}{o.synopses.more ? <It name={`and ${o.synopses.more} more`} /> : null}</span>
      <span className="mov-shts" aria-hidden="true"><i /><i /></span>
    </Box>
  );
  const extrasBox = noExtras ? (
    <Box go={go(GO.extras)} cls="is-gap" probe="extras" icon={IC.bio} name="Also sends" line="Anything else an agent asks for. Nothing here yet.">
      <span className="mov-egs"><span>{IC.bio}Author bio</span><span>{IC.syn}Series outline</span><span>{IC.chap}Chapter breakdown</span></span><span className="mov-go">Add one</span>
    </Box>
  ) : (
    <Box go={go(GO.extras)} probe="extras" icon={IC.bio} name="Also sends" n={o.extras.count}>
      <span className="mov-its">{o.extras.rows.map((r) => <It key={r.id} name={r.name} note={r.note} />)}</span>
    </Box>
  );
  const sampleBox = noSample ? (
    <Box go={go(GO.sample)} cls="is-smp" probe="sample" icon={IC.pages} name="Sample" line="Picked on each query, to match what that agent asks for. Nothing to set up here.">
      <Ex><span className="mov-lens"><span>{IC.chap}First three chapters</span><span>{IC.pages}First 50 pages</span></span></Ex>
    </Box>
  ) : (
    <Box go={go(GO.sample)} cls="is-smp" probe="sample" icon={IC.pages} name="Sample" line={sampleLead(o.samples.distinct)}>
      <span className="mov-lens" data-mov="sample-rows">
        {o.samples.rows.map((r) => <span key={r.key}>{unitIcon(r.unit)}{r.label}<em>{r.n}</em></span>)}
        {o.samples.more ? <span className="mov-mor2" data-mov="sample-more">and {o.samples.more} more lengths</span> : null}
      </span>
      {o.samples.example ? (
        <span className="mov-eg" data-mov="sample-eg"><span className="mov-qi">{o.samples.example.initials}</span><span>{o.samples.example.agent} asked for the <b>{o.samples.example.sample}</b></span></span>
      ) : null}
    </Box>
  );

  /* ── 4 · packages ── */
  const pSlots = o.packages.slots;
  const pn = Math.max(1, pSlots.length);
  const pBox = (s: PackageSlot) => s.kind === "stack" ? (
    <Box key={s.ids.join()} go={go(GO.packages)} cls="is-stk" probe="package-stack" icon={IC.pkg} name={s.title} line={s.line}><Res r={s.result} /></Box>
  ) : (
    <Box key={s.id} go={go(GO.packages)} probe="package" icon={IC.pkg} name={s.name}>
      {s.parts.length ? <span className="mov-lens mov-pcs">{s.parts.map((p, i) => <span key={i}>{partIcon(p.kind)}{p.name}</span>)}</span> : null}
      <Res r={s.result} />{s.inUse ? <InUse /> : null}
    </Box>
  );

  /* ── 5 · the query ── */
  const lq = o.queries.latest;
  const queryCard = noQueries ? (
    <div className="mov-cell">
      <div className="mov-nd mov-card is-qry" data-mov="query-card" onClick={(e) => { if (e.target === e.currentTarget) navigate(GO.queries); }}>
        <button type="button" className="mov-card-b" data-mov="query" onClick={go(GO.queries)}>
          <span className="mov-nd-h"><span className="mov-ic">{IC.send}</span><span className="mov-nd-n">No queries yet</span></span>
          <span className="mov-nd-x">When you log one, it remembers the version, the pieces and the sample that went with it.</span>
          <span className="mov-lq is-ex" data-mov="example"><span className="mov-ex-t">Example</span>
            <span className="mov-lq-h"><span className="mov-qi">MO</span><span><b>Marcus Okafor</b><em>Bell &amp; Okafor</em></span></span>
            <span className="mov-lq-c"><span>{IC.vers}First draft</span><span>{IC.letter}Hook-first</span><span>{IC.syn}One-page synopsis</span><span className="s">{IC.chap}First three chapters</span></span>
          </span>
        </button>
        <button type="button" className="mov-btnc" data-mov="log-first" onClick={() => openQueryDrawer({ mode: "log", ...(ms ? { manuscriptId: ms.id } : {}) })}>Log your first query</button>
      </div>
    </div>
  ) : (
    <Box go={go(GO.queries)} cls="is-qry" probe="query" icon={IC.send} name={sentTitle(o.queries.sent)} line="Each one remembers what went with it. Your latest:">
      {lq ? (
        <span className="mov-lq" data-mov="latest">
          <span className="mov-lq-h"><span className="mov-qi">{lq.initials}</span><span><b>{lq.agent}</b><em>{[lq.agency, lq.day ? `queried ${dayMonth(`${lq.day}T12:00:00`)}` : ""].filter(Boolean).join(" · ")}</em></span></span>
          {lq.chips.length ? <span className="mov-lq-c">{lq.chips.map((c, i) => <span key={i} className={c.kind === "sample" ? "s" : undefined}>{c.kind === "sample" ? unitIcon(c.unit) : partIcon(c.kind)}{c.name}</span>)}</span> : null}
        </span>
      ) : null}
    </Box>
  );

  /* the lines' legs: versions (3 columns), the four boxes of step 3, packages (n of 3/4), and the sample's column */
  const vLegs = centres(vFilled, 24);
  const pLegs = centres(Array.from({ length: pn }, () => true), 18);

  return (
    <div className="mov" data-mov="page" data-mov-state={state}>
      <WorkspaceNavyHeader page="materials" art="materials-header" loading={loading} wrap
        title={<span data-mov="title">{MO_TITLE}</span>}
        forLine={ms ? { lead: "for", text: <span data-mov="for" title={ms.title}>{ms.title}</span> } : null}
        actions={
          <div className="mov-addw">
            <button ref={addBtn} type="button" className="qc1531-b qc1531-b--n" data-mov="add" aria-haspopup="menu" aria-expanded={addOpen} disabled={loading}
              onClick={() => setAddOpen((v) => !v)}>+ Add material</button>
            {addOpen ? (
              <div ref={addMenu} className="mov-pick" role="menu" aria-label="Add material" data-mov="add-menu" onKeyDown={onMenuKey}>
                {ADD_ITEMS.map((it) => (
                  <button key={it.k} type="button" role="menuitem" data-mov="add-item" data-k={it.k}
                    onClick={() => { setAddOpen(false); navigate(ADD_GO[it.k]); }}>
                    {it.k === "version" ? IC.vers : it.k === "letter" ? IC.letter : it.k === "synopsis" ? IC.syn : it.k === "comp" ? IC.comps : IC.pkg}<b>{it.label}</b>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        }
        bar={null} />

      {loading ? <Skeleton /> : (<>
        {!hidden ? (
          <div className="mov-why" data-mov="why">
            <ArtSlot name="materials-guide" className="mov-why-art" />
            <div className="mov-why-t">
              <h2 className="mov-h">{WHY_H}</h2>
              <p>{WHY_LEAD} {nothingYet ? WHY_FIRST : WHY_EVERY(ms?.title ?? "your book")}</p>
            </div>
            <button type="button" className="mov-lnk" data-mov="hide" onClick={hide}>Hide this</button>
          </div>
        ) : null}

        <div ref={infRef} className="mov-inf" data-mov="card">
          <h2 className="mov-h mov-inf-h">{MO_HEADING}</h2>

          <section className="mov-rv" data-mov="s1">
            <Step n={1} />
            <Wire d="M12 0V32" h={32} probe="1-down" />
            <div className="mov-tb mov-t1">{msBox}</div>
          </section>

          <section className="mov-rv" data-mov="s2">
            <Wire d="M12 0V64" h={64} probe="2-in" />
            <Step n={2} />
            <Wire d={fan(vLegs, 12, 20, 44, "down")} h={44} probe="2-fan" />
            <div className="mov-tb mov-t2">
              {noVersions ? (<>
                <span className="mov-cell" />
                <Box go={go(GO.versions)} cls="is-gap" probe="version" icon={IC.vers} name="No versions yet" line="Each redraft you send out is a version." />
                <span className="mov-cell" />
              </>) : vSlots.map(vBox)}
            </div>
          </section>

          <section className="mov-rv" data-mov="s3">
            <Wire d={fan(vLegs, 12, 28, 72, "up")} h={72} probe="3-in" />
            <Step n={3} />
            <Wire d={fan([3, 9, 15, 21], 12, 20, 50, "down")} h={50} probe="3-fan" />
            <div className="mov-tb mov-t3">
              <span className="mov-brk" aria-hidden="true" data-mov="bracket" />
              {lettersCard}{synBox}{extrasBox}{sampleBox}
              <span className="mov-brk-t" data-mov="bracket-label">{IC.pkg}{PACKAGE_BRACKET}</span>
            </div>
          </section>

          <section className="mov-rv mov-s4" data-mov="s4">
            <div className="mov-s4l">
              <Wire d="M9 0V64" h={64} w={18} probe="4-in" />
              <Step n={4} />
              <Wire d={fan(pLegs, 9, 20, 44, "down")} h={44} w={18} probe="4-fan" />
              <div className={`mov-pk3 n${pn}`}>
                {noPkgs ? (
                  <Box go={go(GO.packages)} cls="is-gap" probe="package" icon={IC.pkg} name="No packages yet" line="Once you have a letter and a synopsis, you can save them with a version as a package.">
                    <Ex><span className="mov-lens mov-pcs"><span>{IC.vers}First draft</span><span>{IC.letter}Hook-first</span><span>{IC.syn}One-page synopsis</span></span></Ex>
                  </Box>
                ) : pSlots.map(pBox)}
              </div>
            </div>
            <span className="mov-pass" aria-hidden="true" data-mov="pass" />
          </section>

          <section className="mov-rv" data-mov="s5">
            <Wire d={queryIn(pLegs)} h={72} probe="5-in" />
            <Step n={5} />
            <Wire d="M12 0V32" h={32} probe="5-down" />
            <div className="mov-tb mov-t1">{queryCard}</div>
          </section>
        </div>
      </>)}
    </div>
  );
};

/** loading: the same layout in skeleton boxes, no spinner */
const Skeleton: React.FC = () => (
  <div className="mov-inf is-sk" data-mov="skeleton" aria-busy="true" aria-label="Loading your materials">
    <i className="mov-sk mov-sk--h" />
    {[1, 3, 4, 1].map((n, r) => (
      <div key={r} className={`mov-tb mov-sk-row n${n}`}>{Array.from({ length: n }, (_, i) => <span key={i} className="mov-cell"><span className="mov-sk mov-sk--box" /></span>)}</div>
    ))}
  </div>
);

