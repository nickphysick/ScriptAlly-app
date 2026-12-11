/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v1 (4 Dec; design-refs/materials-overview-v1.html) and v2 (design-refs/materials-overview-v2.html)
 * — `/materials` on a computer: how a writer's manuscript, versions, sample, materials, packages and queries come
 * together, as one illustrated journey that assembles as the writer scrolls.
 *
 * ⚠️ EVERY FIGURE IS `selectMaterialsOverview` (lib/materialsOverview). This file draws; it derives nothing and writes
 *    nothing to the database, and remembers nothing (v3 removed the banner and its "Hide this"; the per-device
 *    `sa.materialsOverview.whyHidden.<uid>` values it left behind are no longer read or written, and not migrated).
 * ⚠️ v3 ORDER: the summary tiles → heading → 1 Your manuscript → 2 Its versions → The sample → 3 What goes with it → 4 Your
 *    packages → 5 A query (`STEPS`). The sample is a cut of the version, so it has its own unnumbered step after the
 *    versions, is never inside the package outline, and has no line of its own: ONE TRUNK runs straight down the page.
 * ⚠️ EVERY BOX IS ONE CLICK TARGET, AND NO BUTTON IS INSIDE ANOTHER. The ref nests the Comparable titles box (and the
 *    Day one query's "Log your first query") inside its parent's button; here each is a sibling button laid in the
 *    same card, its own Tab stop, and a click anywhere else on the card still opens the card's page.
 * ⚠️ DAY ONE IS PER BOX. Each box swaps from its empty state (what it is for, and a faded sample tagged "Example") to
 *    the writer's own the moment that kind of thing first exists; the page is never all-or-nothing. The Example
 *    contents are the ref's fixed text, the only words from the ref's mock data in this file.
 * ⚠️ THE LINES ARE MEASURED, NOT GUESSED: each leg sits on its column's centre, and materialsOverview.measure.ts holds
 *    every end within 1px of the box it joins and the trunk continuous between panels. Below 1100px the boxes stack and
 *    the thin lines go; the trunk stays.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { ADD_MENU, SHELVES, NEW_PARAM, LIBRARY_PATH, type ShelfKey } from "../../../lib/materialsLibrary";
import {
  compsLine, overviewLine, overviewMode, pickLine, selectMaterialsOverview,
  type LatestQuery, type MaterialsOverview, type PackageSlot, type Result, type SampleRow, type VersionSlot,
} from "../../../lib/materialsOverview";
import { StatusDot } from "../../StatusDot";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { ArtSlot, type ArtSlotName } from "../../todo/ArtSlot";
import { WorkspaceNavyHeader } from "../../shell/WorkspaceNavyHeader";
import "./materialsOverview.css";

/* ══ words (the ref's, verbatim) ══════════════════════════════════════════════════════════════════════════════ */
export const MO_TITLE = "Materials";
export const MO_HEADING = "How everything comes together";
/** v2: the page's six steps, top to bottom — five numbered, and the sample (unnumbered, a ring on the line) after the
 *  versions, because a sample is a cut of the version you send. The navigator reads the same list. */
export const STEPS = [
  { id: "s1", n: 1, side: "l", art: "materials-step-manuscript", h: "Your manuscript", p: "The book you're querying." },
  { id: "s2", n: 2, side: "r", art: "materials-step-versions", h: "Its versions", p: "Each redraft you send out is a version, so you can see which one does best with agents." },
  { id: "ss", n: 0, side: "l", art: "materials-step-sample", h: "The sample", p: "A sample is a cut from the front of the version you're sending. Each agent asks for a different amount, so you pick it on each query." },
  { id: "s3", n: 3, side: "r", art: "materials-step-materials", h: "What goes with it", p: "Your letter, your synopsis and anything else you send alongside the sample." },
  { id: "s4", n: 4, side: "l", art: "materials-step-packages", h: "Your packages", p: "A package is a version plus the letter, synopsis and extras you send with it, saved under a name. Pick one when you log a query and it's all attached in one go. You don't have to use them." },
  { id: "s5", n: 5, side: "r", art: "materials-step-query", h: "A query", p: "One version, the sample that agent asked for, and the pieces that went with it." },
] as const satisfies readonly { id: string; n: number; side: "l" | "r"; art: ArtSlotName; h: string; p: string }[];
export type StepId = (typeof STEPS)[number]["id"];
/** v3 · stand-in drawings in the six slots until the commissioned art arrives (each slot keeps its name and its brief
 *  in ART_SLOTS, so the real drawing still drops in through the brief's `src`). `fl`: mirrored in CSS so the drawing
 *  faces its heading or content — never a flipped file. Five are the app's own images (identified by eye against the
 *  ref's embedded copies); closed_queries_on_hover was in neither the repo nor ~/Desktop / ~/Downloads, so it is the
 *  ref's own embedded copy, saved under public/images. */
export const STAND_INS: Record<StepId, { src: string; fl: boolean; file: string }> = {
  s1: { src: "/images/closed_queries_on_hover.webp", fl: false, file: "closed_queries_on_hover.png" },
  s2: { src: "/images/tier-pro.png", fl: true, file: "Pro_plan.png" },
  ss: { src: "/images/binocular-hawk.webp", fl: false, file: "the_scout_binoculars.png" },
  s3: { src: "/images/qa/quill.webp", fl: true, file: "quick_actions.png" },
  s4: { src: "/images/packages/packages-hero-boxes.png", fl: true, file: "manuscripts_header.png" },
  s5: { src: "/images/make-querying-simple.png", fl: false, file: "make_querying_simple.png" },
};
const StepArt: React.FC<{ id: StepId }> = ({ id }) => (
  <ArtSlot name={step(id).art} standIn={STAND_INS[id].src} className={`mov-art is-pic${STAND_INS[id].fl ? " is-fl" : ""}`} />
);
const step = (id: StepId) => STEPS.find((x) => x.id === id)!;
export const FIRST_VERSION_LINE = "The version you're starting with. When you redraft and send that out, add it as a new version.";
export const PACKAGE_BRACKET = "These can be saved together as a package";
/** v3 · step 5's card: its title, each row's label (in the selector's order: version, sample, package, letter,
 *  synopsis), and day one's fixed Example (the ref's words; no Package row) */
export const Q5_TITLE = "Your latest query";
export const Q5_EX_TITLE = "What a query remembers";
type Q5Kind = LatestQuery["chips"][number]["kind"];
export const Q5_LABEL: Record<Q5Kind, string> = { version: "Version", sample: "Sample", package: "Package", letter: "Letter", synopsis: "Synopsis", extra: "Also sent" };
export const Q5_EXAMPLE: readonly (readonly ["version" | "sample" | "letter" | "synopsis", string])[] = [
  ["version", "First draft"], ["sample", "First three chapters"], ["letter", "Hook-first"], ["synopsis", "One page"],
];
export const SAMPLE_NONE = "Nothing to set up here. The lengths you send will show up once you log a query.";
/** Materials overview v4: the header's "+ Add material" is the Materials page's own menu (its four add journeys) */
export const ADD_ITEMS: readonly { k: ShelfKey; label: string }[] = SHELVES.map((k) => ({ k, label: ADD_MENU[k] }));
export const addPath = (k: ShelfKey): string => `${LIBRARY_PATH}?${NEW_PARAM}=${k}`;
export const ADD_MANUSCRIPT = "+ Add your manuscript";
export const HOW_BUTTON = "How everything comes together";
export const BACK_BUTTON = "Back to what\u2019s saved";
export const howLine = (title: string): string => `How it all fits together for ${title}`;

/* where each box goes */
export const GO = {
  manuscript: "/manuscripts",
  versions: "/manuscripts/versions",
  /* Materials shelves v1 (11 Dec): the Materials page's shelves (lib/materialsLibrary shelfPath) */
  letters: "/materials/library#letters",
  comps: "/materials/library#comps",
  /* Materials overview v4 (correction 5): the synopses and supplementary shelves */
  synopsis: "/materials/library#synopses",
  extras: "/materials/library#supplementary",
  sample: "/queries",
  packages: PACKAGES_PATH,
  queries: "/queries",
} as const;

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
   v2: ONE TRUNK straight down the page (`Trunk`, between panels), and inside a panel thinner lines that fan from the
   centre to each box and gather again beneath them. A row's legs are its columns' centres in a viewBox 24 units wide
   stretched over the row (`preserveAspectRatio: none`, `vector-effect: non-scaling-stroke`), so x = (i + .5) / n of the
   row whatever its pixel width; materialsOverview.measure.ts holds every end within 1px of the box it joins. */
const Wire: React.FC<{ d: string; h: number; probe: string }> = ({ d, h, probe }) => (
  <svg className="mov-xw" style={{ height: h }} viewBox={`0 0 24 ${h}`} preserveAspectRatio="none" aria-hidden="true" data-mov-wire={probe}>
    <path d={d} />
  </svg>
);
/** the legs of a row of n boxes (one, two or three) */
export const legsOf = (n: number): number[] => Array.from({ length: Math.max(1, Math.min(3, n)) }, (_, i) => ((i + 0.5) * 24) / Math.max(1, Math.min(3, n)));
/** a fan: down the centre, a bar across the legs, each leg down to its box (the ref's `fan`) */
export const fanD = (xs: number[]): string => (xs.length === 1 ? "M12 0V44" : `M12 0V20M${xs[0]} 20H${xs[xs.length - 1]}${xs.map((x) => `M${x} 20V44`).join("")}`);
/** gathering: each leg up from its box to a bar, and one line on down the centre (the ref's `merge`) */
export const mergeD = (xs: number[]): string => (xs.length === 1 ? "M12 0V44" : `${xs.map((x) => `M${x} 0V24`).join("")}M${xs[0]} 24H${xs[xs.length - 1]}M12 24V44`);
const Trunk: React.FC<{ probe: string }> = ({ probe }) => <div className="mov-trunk" aria-hidden="true" data-mov-trunk={probe} />;

/* ══ parts ═════════════════════════════════════════════════════════════════════════════════════════════════════ */
type Ground = "white" | "stone" | "blush" | "navy";
type Tone = "stone" | "navy" | "pink" | "harb" | "gap";

/** a step: its own rounded panel; the number (or the sample's ring) on its top edge, on the trunk; a drawing beside
 *  the heading, on the step's own side (left, right, left, right, left, right down the page) */
const Panel: React.FC<{ id: StepId; ground: Ground; inText?: React.ReactNode; third?: React.ReactNode; cls?: string; children?: React.ReactNode }> =
  ({ id, ground, inText, third, cls, children }) => {
    const s = step(id);
    const art = <div className="mov-pn-art" data-mov="art"><StepArt id={id} /></div>;
    const text = (
      <div className="mov-pn-tx">
        <h3 className="mov-h mov-pn-h">{s.h}</h3>
        <p className="mov-pn-p">{s.p}</p>
        {inText}
      </div>
    );
    return (
      <section className={`mov-pn is-${ground}${cls ? ` ${cls}` : ""}`} data-mov={id} data-step={id}>
        {s.n ? <i className="mov-pn-no" aria-hidden="true">{s.n}</i> : <i className="mov-pn-dot" aria-hidden="true" />}
        <div className={`mov-pn-top is-${s.side}`}>{s.side === "l" ? <>{art}{text}{third}</> : <>{text}{art}{third}</>}</div>
        {children}
      </section>
    );
  };

const InUse: React.FC<{ band?: boolean }> = ({ band }) => <span className={band ? "mov-xc-u" : "mov-use"} data-mov="in-use">{IC.tick}In use</span>;
const Ex: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span className={`mov-ex${className ? ` ${className}` : ""}`} data-mov="example"><span className="mov-ex-t">Example</span>{children}</span>
);
const It: React.FC<{ name: string; note?: string; use?: boolean }> = ({ name, note, use }) => (
  <span className="mov-it"><b>{name}</b>{use ? <InUse /> : null}{note ? <em>{note}</em> : null}</span>
);
const Tx: React.FC<{ t: string }> = ({ t }) => (t ? <span className="mov-xc-x">{t}</span> : null);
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

/** a box: a band coloured by kind over a body, one button over the whole card */
const XBox: React.FC<{ go: () => void; tone: Tone; cls?: string; probe: string; icon: React.ReactNode; name: string; n?: number | null; use?: boolean; children?: React.ReactNode }> =
  ({ go, tone, cls, probe, icon, name, n, use, children }) => (
    <div className="mov-xcell">
      <button type="button" className={`mov-xc t-${tone}${cls ? ` ${cls}` : ""}`} data-mov={probe} onClick={go}>
        <span className="mov-xc-h"><span className="mov-xc-i">{icon}</span><span className="mov-xc-n">{name}</span>{use ? <InUse band /> : null}{n != null ? <span className="mov-xc-c">{n}</span> : null}</span>
        <span className="mov-xc-b">{children}</span>
      </button>
    </div>
  );

/** a row of boxes between a fan and (optionally) a gathering */
const Row: React.FC<{ n: number; probe: string; gather?: boolean; narrow?: boolean; cls?: string; before?: React.ReactNode; after?: React.ReactNode; children: React.ReactNode }> =
  ({ n, probe, gather = true, narrow, cls, before, after, children }) => {
    const xs = legsOf(n);
    return (
      <div className={`mov-xg${narrow ? " is-narrow" : ""}${cls ? ` in-${cls}` : ""}`}>
        <Wire d={fanD(xs)} h={44} probe={`${probe}-fan`} />
        <div className={`mov-xrow c${Math.min(3, Math.max(1, n))}${cls ? ` ${cls}` : ""}`}>{before}{children}{after}</div>
        {gather ? <Wire d={mergeD(xs)} h={44} probe={`${probe}-gather`} /> : <Wire d="M12 0V44" h={44} probe={`${probe}-down`} />}
      </div>
    );
  };

/** motion only when the writer has not asked for less, and the browser can tell us what is in view */
const motionOn = () => typeof IntersectionObserver !== "undefined" && !(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
/** a count: its final number in the markup; sent `mov-count`, it shows 0 at once and runs up from zero after `delay`
 *  over COUNT_MS, easing out (v3.1: 450ms). Step 5's count starts 120ms after its panel; the tiles' run at once (v3).
 *  The listener is a LAYOUT effect so the page's own layout effect can reach it before the first paint (the tiles
 *  never flash their final number). */
export const COUNT_MS = 450;
const CountUp: React.FC<{ to: number; delay?: number; className?: string }> = ({ to, delay = 120, className }) => {
  const ref = useRef<HTMLElement>(null);
  const [v, setV] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0, timer = 0;
    const run = () => {
      cancelAnimationFrame(raf); clearTimeout(timer);
      setV(0);
      timer = window.setTimeout(() => {
        let t0 = 0;
        const tick = (t: number) => { if (!t0) t0 = t; const k = Math.min(1, (t - t0) / COUNT_MS); setV(k < 1 ? Math.round(to * (1 - Math.pow(1 - k, 3))) : null); if (k < 1) raf = requestAnimationFrame(tick); };
        raf = requestAnimationFrame(tick);
      }, delay);
    };
    el.addEventListener("mov-count", run);
    return () => { el.removeEventListener("mov-count", run); cancelAnimationFrame(raf); clearTimeout(timer); setV(null); };
  }, [to, delay]);
  return <b ref={ref} className={className} data-count={to}>{v ?? to}</b>;
};

/* ══ v3 · the summary tiles: icon, count and name, nothing else ═════════════════════════════════════════════════
   Five tiles; Query letters is the wide one and holds Comparable titles as an inset (a subset of the letters, never a
   tile of its own). The slim bar names all six. Every count is the selector's own figure for that page's things. */
export const TILES = [
  { k: "versions", n: "Versions", s: "Versions", go: GO.versions },
  { k: "letters", n: "Query letters", s: "Letters", go: GO.letters },
  { k: "comps", n: "Comparable titles", s: "Comps", go: GO.comps },
  { k: "synopsis", n: "Synopsis", s: "Synopsis", go: GO.synopsis },
  /* Materials shelves v1 (Nick's correction 3): one name — "Supplementary" on the Overview (was "Also sends") */
  { k: "extras", n: "Supplementary", s: "Supplementary", go: GO.extras },
  { k: "packages", n: "Packages", s: "Packages", go: GO.packages },
] as const;
export type TileKey = (typeof TILES)[number]["k"];
export const TILE_NONE = "None yet";
export const tileCounts = (o: MaterialsOverview): Record<TileKey, number> => ({
  versions: o.versions.count, letters: o.letters.count, comps: o.comps.count,
  synopsis: o.synopses.count, extras: o.extras.count, packages: o.packages.count,
});
const tileIcon = (k: TileKey, size: number): React.ReactNode => {
  switch (k) {
    case "versions": return <ArrowLeftRight aria-hidden="true" />;
    case "comps": return <BookCopy aria-hidden="true" />;
    case "packages": return <Book aria-hidden="true" />;
    case "letters": return <MaterialIcon kind="letter" size={size} />;
    case "synopsis": return <MaterialIcon kind="synopsis" size={size} />;
    case "extras": return <MaterialIcon kind="bio" size={size} />;
    default: { const unhandled: never = k; return unhandled; }
  }
};
const tileOf = (k: TileKey) => TILES.find((t) => t.k === k)!;
/** a tile's three things: the icon, the count (or "None yet") and the name */
const TileIn: React.FC<{ k: TileKey; c: number; small?: boolean }> = ({ k, c, small }) => (<>
  <span className="mov-ot-r">
    <span className="mov-ot-i">{tileIcon(k, small ? 28 : 44)}</span>
    {c === 0 ? <span className="mov-ot-zn">{TILE_NONE}</span> : <CountUp to={c} delay={0} className="mov-ot-c" />}
  </span>
  <span className="mov-ot-n">{tileOf(k).n}</span>
</>);
const Tiles = React.forwardRef<HTMLDivElement, { c: Record<TileKey, number>; go: (path: string) => () => void; nav: (path: string) => void }>(
  ({ c, go, nav }, ref) => (
    <div ref={ref} className="mov-ov" data-mov="tiles">
      {(["versions", "letters", "synopsis", "extras", "packages"] as const).map((k) => k === "letters" ? (
        <div key={k} className={`mov-ot is-wd${c.letters === 0 ? " is-z" : ""}`} data-mov="tile-letters-wrap"
          onClick={(e) => { if (!(e.target as Element).closest("button")) nav(GO.letters); }}>
          <button type="button" className="mov-ot-main" data-mov="tile-letters" onClick={go(GO.letters)}><TileIn k="letters" c={c.letters} /></button>
          <button type="button" className={`mov-ot-in${c.comps === 0 ? " is-z" : ""}`} data-mov="tile-comps" onClick={go(GO.comps)}><TileIn k="comps" c={c.comps} small /></button>
        </div>
      ) : (
        <button key={k} type="button" className={`mov-ot${c[k] === 0 ? " is-z" : ""}`} data-mov={`tile-${k}`} onClick={go(tileOf(k).go)}><TileIn k={k} c={c[k]} /></button>
      ))}
    </div>
  ));
Tiles.displayName = "Tiles";
/** the slim bar: once the tiles have scrolled out of view, the six counts in a dark pill at the top centre */
const SlimBar: React.FC<{ c: Record<TileKey, number>; on: boolean; go: (path: string) => () => void }> = ({ c, on, go }) => (
  <div className="mov-sbw">
    <nav className={`mov-sbar${on ? " is-on" : ""}`} aria-label="What you have on file" aria-hidden={on ? undefined : true} data-mov="slimbar">
      {TILES.map((t) => (
        <button key={t.k} type="button" tabIndex={on ? undefined : -1} className={c[t.k] === 0 ? "is-none" : undefined} data-mov={`bar-${t.k}`} onClick={go(t.go)}>
          {tileIcon(t.k, 16)}<b>{c[t.k]}</b><span>{t.s}</span>
        </button>
      ))}
    </nav>
  </div>
);
/** the nearest ancestor that scrolls (the app's stage), or null for the window */
const scrollerOf = (el: HTMLElement): HTMLElement | null => {
  let sc: HTMLElement | null = el.parentElement;
  while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
  return sc;
};

/** Phase 4 · the step navigator: a fixed column of markers down the right edge — 1, 2, the sample's ring, 3, 4, 5. The
 *  step in view is marked; each names its step on hover and focus; click (or Enter) scrolls to it. Hidden from 1100px
 *  down (CSS). Every marker is a 26×26 button, the ring included — its 14px ring is drawn inside. */
const JourneyNav: React.FC<{ on: StepId | null; go: (id: StepId) => void }> = ({ on, go }) => (
  <nav className="mov-jnav" aria-label="Steps on this page" data-mov="jnav">
    {STEPS.map((st) => (
      <button key={st.id} type="button" className={`${st.n ? "" : "is-ring"}${on === st.id ? " on" : ""}`.trim() || undefined} aria-current={on === st.id ? "step" : undefined} data-to={st.id} onClick={() => go(st.id)}>
        <i aria-hidden="true">{st.n || ""}</i><span>{st.h}</span>
      </button>
    ))}
  </nav>
);

/* ══ the page ══════════════════════════════════════════════════════════════════════════════════════════════════ */
export const MaterialsOverviewPage: React.FC<{
  active?: boolean;
  /** the app's navigation, for "+ Add your manuscript" (App.tsx's "Add a manuscript" door) */
  onNavigate?: (tab: string, subPageName?: string) => void;
}> = ({ active = true, onNavigate }) => {
  const db = useScriptAllyDb();
  const { manuscripts, versions, packages, queries, agents, activities, collectionsReady } = db;
  const location = useLocation();
  const navigate = useNavigate();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);
  const msQueries = useMemo(() => (ms ? (queries as Query[]).filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const rows = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const o: MaterialsOverview = useMemo(
    () => selectMaterialsOverview({ ms, queries: msQueries, materials: versions, packages, agents: agents as Agent[], rows }),
    [ms, msQueries, versions, packages, agents, rows],
  );
  /* v3.1: `materialsReady` — every read this page draws from has delivered (never set by db's 6s safety net, whose empty
     arrays drew Day one over a real account mid-load). Both must hold; absent (test contexts), `collectionsReady` alone. */
  const loading = !collectionsReady || db.materialsReady === false;
  const go = (path: string) => () => navigate(path);
  /* v4: which state shows (day one until the manuscript's first logged query), and up and running's "How everything
     comes together", which opens the journey with the writer's own things in it */
  const mode = overviewMode(ms, queries as Query[]);
  const [how, setHow] = useState(false);
  useEffect(() => { if (!active) setHow(false); }, [active]);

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

  /* ── Phase 3 · the page assembles as you scroll. Each trunk and panel plays ONCE, the first time it comes into view on
     this visit (re-armed each time the page becomes the active one). The final state is the markup's own: with reduced
     motion, or with no IntersectionObserver, nothing is ever hidden, and the count shows its final number. Keyboard
     focus moving into a panel that has not played reveals it at once (`is-now`: no transitions). */
  const jrRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = jrRef.current;
    if (!box || loading || !active || !motionOn()) return undefined;
    box.classList.add("is-anim");
    const parts = [...box.querySelectorAll<HTMLElement>(":scope > .mov-pn, :scope > .mov-trunk")];
    parts.forEach((p) => p.classList.remove("is-in", "is-now"));
    const play = (el: Element, now = false) => {
      if (el.classList.contains("is-in")) return;
      el.classList.add("is-in");
      if (now) el.classList.add("is-now");
      else el.querySelector("[data-count]")?.dispatchEvent(new CustomEvent("mov-count"));
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } }), { rootMargin: "0px", threshold: 0.04 }); /* v3.1: a panel starts as its top edge enters the viewport */
    parts.forEach((p) => io.observe(p));
    const onFocus = (e: FocusEvent) => {
      const pn = (e.target as Element).closest?.(".mov-pn");
      if (!pn || pn.parentElement !== box || pn.classList.contains("is-in")) return;
      /* the panel, and every trunk and panel above it, at once */
      for (const p of parts) { if (p.compareDocumentPosition(pn) & Node.DOCUMENT_POSITION_FOLLOWING || p === pn) { play(p, true); io.unobserve(p); } }
    };
    box.addEventListener("focusin", onFocus);
    return () => { io.disconnect(); box.removeEventListener("focusin", onFocus); box.classList.remove("is-anim"); };
  }, [loading, active]);

  /* ── v3 · the tiles. `tilesGone` is true once the WHOLE tile row has scrolled above the stage's top edge: the slim
     bar shows only then. Read off the scroll itself (no observer needed), so it holds with no IntersectionObserver. */
  const tilesRef = useRef<HTMLDivElement>(null);
  const [tilesGone, setTilesGone] = useState(false);
  useEffect(() => {
    const el = tilesRef.current;
    if (!el || loading || !active) return undefined;
    let raf = 0;
    const check = () => {
      raf = 0;
      const sc = scrollerOf(el);
      const top = sc ? sc.getBoundingClientRect().top : 0;
      setTilesGone(el.getBoundingClientRect().bottom <= top);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    document.addEventListener("scroll", on, { capture: true, passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("scroll", on, { capture: true }); window.removeEventListener("resize", on); };
  }, [loading, active]);
  /* the tiles' counts run up from zero each time the page is opened (never with reduced motion) */
  useLayoutEffect(() => {
    const el = tilesRef.current;
    if (!el || loading || !active || !motionOn()) return;
    el.querySelectorAll("[data-count]").forEach((c) => c.dispatchEvent(new CustomEvent("mov-count")));
  }, [loading, active]);

  /* ── Phase 4 · which step is in view: the panel crossing the middle tenth of the viewport */
  const [navOn, setNavOn] = useState<StepId | null>(null);
  useEffect(() => {
    const box = jrRef.current;
    if (!box || loading || !active || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setNavOn((e.target as HTMLElement).dataset.mov as StepId); }), { rootMargin: "-45% 0px -45% 0px" });
    box.querySelectorAll(":scope > .mov-pn").forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [loading, active]);
  /* ⚠️ NOT scrollIntoView: a panel that has not played yet still carries its rise (a translateY), and scrollIntoView
     aims at the transformed box — the step then lands too high once it plays. Aim at the laid-out box instead (the
     transform's y taken back off).
     v3.1: what must clear the slim bar is the step's number circle, which sits above the panel's top edge. So the jump
     aims the circle's top at the bar's height plus its top gap, measured from the rendered bar (the sticky row's `top`
     and the bar's own height), with that same gap again below it. Below 900px there is no bar: no bar offset, just the
     gap. The circle's offset is read from layout (offsetTop), never from its rect, which is mid-stamp. */
  const goStep = (id: StepId) => {
    const pn = jrRef.current?.querySelector<HTMLElement>(`:scope > .mov-pn[data-mov="${id}"]`);
    if (!pn) return;
    const sc = scrollerOf(pn);
    const tf = getComputedStyle(pn).transform;
    const ty = tf && tf !== "none" ? new DOMMatrixReadOnly(tf).m42 : 0;
    const no = pn.querySelector<HTMLElement>(".mov-pn-no, .mov-pn-dot");
    let noTop = 0;
    for (let e: HTMLElement | null = no; e && e !== pn; e = e.offsetParent as HTMLElement | null) noTop += e.offsetTop;
    const sbw = pn.closest(".mov")?.querySelector<HTMLElement>(".mov-sbw");
    const bar = sbw?.querySelector<HTMLElement>(".mov-sbar");
    const gap = sbw ? parseFloat(getComputedStyle(sbw).top) || 0 : 0;
    const barShown = !!sbw && !!bar && getComputedStyle(sbw).display !== "none";
    const clear = (barShown ? gap + bar!.offsetHeight : 0) + gap;
    const top = pn.getBoundingClientRect().top - ty + noTop - (sc ? sc.getBoundingClientRect().top : 0) - clear;
    (sc ?? window).scrollBy({ top, behavior: motionOn() ? "smooth" : "auto" });
  };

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
  const msHero = m ? (
    <button type="button" className="mov-ms" data-mov="manuscript" onClick={go(GO.manuscript)}>
      <span className="mov-tp3" aria-hidden="true"><b>{m.title}</b><i /><i /></span>
      <span className="mov-ms-t">
        <span className="mov-ms-n">{m.title}</span>
        {m.facts.length ? <span className="mov-facts">{m.facts.map((f) => <span key={f}>{f}</span>)}</span> : null}
        {m.logline ? <span className="mov-ms-q">“{m.logline}”</span> : null}
      </span>
    </button>
  ) : (
    <button type="button" className="mov-ms is-gap" data-mov="manuscript" onClick={go(GO.manuscript)}>
      <span className="mov-ms-t"><span className="mov-ms-n">No manuscript yet</span><span className="mov-ms-q">Add the book you're querying.</span></span>
    </button>
  );

  /* ── 2 · versions: the filled slots only, oldest on the left (v1's fold rules) ── */
  const vSlots = o.versions.slots.filter((s): s is Exclude<VersionSlot, null> => !!s);
  const oneFresh = o.versions.count === 1 && vSlots[0]?.kind === "one" && vSlots[0].result.sent === 0;
  const vBox = (s: Exclude<VersionSlot, null>, i: number) => {
    if (s.kind === "stack") {
      return <XBox key={i} go={go(GO.versions)} tone="stone" cls="is-stk" probe="version-stack" icon={IC.vers} name={s.title}><Tx t={s.line} /><Res r={s.result} /></XBox>;
    }
    if (oneFresh) {
      return (
        <XBox key={i} go={go(GO.versions)} tone={s.inUse ? "navy" : "stone"} probe="version" icon={IC.vers} name={s.name} use={s.inUse}>
          <Tx t={FIRST_VERSION_LINE} /><span className="mov-mk-row mov-gh-m" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </XBox>
      );
    }
    return <XBox key={i} go={go(GO.versions)} tone={s.inUse ? "navy" : "stone"} probe="version" icon={IC.vers} name={s.name} use={s.inUse}><Tx t={s.line} /><Res r={s.result} /></XBox>;
  };
  const noVersions = o.versions.count === 0;

  /* ── the sample: a cut of the version ── */
  const cut = (icon: React.ReactNode, name: string, n: number | undefined, i: number) => (
    <span className="mov-cut" key={name} style={{ "--i": i } as React.CSSProperties}>{icon}{name}{n != null ? <em>{n}</em> : null}</span>
  );
  const sampleBody = noSample ? (<>
    <div className="mov-cuts is-ex" data-mov="example"><span className="mov-ex-t">Example</span>
      {cut(IC.chap, "First three chapters", undefined, 0)}{cut(IC.pages, "First 50 pages", undefined, 1)}{cut(<MaterialIcon kind="words" size={19} />, "First 10,000 words", undefined, 2)}
    </div>
    <p className="mov-smp-n" data-mov="sample-none">{SAMPLE_NONE}</p>
  </>) : (<>
    <div className="mov-cuts" data-mov="sample-rows">
      {o.samples.rows.map((r, i) => cut(unitIcon(r.unit), r.label, r.n, i))}
      {o.samples.more ? <button type="button" className="mov-lnk" data-mov="sample-more" onClick={go(GO.sample)}>and {o.samples.more} more lengths</button> : null}
    </div>
    {o.samples.example ? (
      <p className="mov-smp-e" data-mov="sample-eg"><span className="mov-qi">{o.samples.example.initials}</span><span>Latest: {o.samples.example.agent} asked for the <b>{o.samples.example.sample}</b></span></p>
    ) : null}
  </>);

  /* ── 3 · what goes with it ── */
  const pick = pickLine(o.letters.unpicked);
  const compsBox = (
    <button type="button" className={`mov-cin${o.comps.count === 0 ? " is-none" : ""}`} data-mov="comps" onClick={go(GO.comps)}>
      <span className="mov-cin-h">{IC.comps}<b>Comparable titles</b>{o.comps.count ? <i>{o.comps.count}</i> : null}</span>
      <span className="mov-cin-x">{compsLine(o.comps)}</span>
    </button>
  );
  /* the letters card: its own button over the band and body, and the comps box a sibling inside it; a click anywhere
     else in the card (its padding) opens Query letters too */
  const lettersCard = (
    <div className="mov-xcell">
      <div className={`mov-xc mov-card t-${firstLetters ? "gap is-first" : "pink"}`} data-mov="letters-card"
        onClick={(e) => { if (!(e.target as Element).closest("button")) navigate(GO.letters); }}>
        {firstLetters ? <span className="mov-start" data-mov="start-here">Start here</span> : null}
        <button type="button" className="mov-card-b" data-mov="letters" onClick={go(GO.letters)}>
          <span className="mov-xc-h"><span className="mov-xc-i">{IC.letter}</span><span className="mov-xc-n">Query letters</span>{firstLetters ? null : <span className="mov-xc-c">{o.letters.count}</span>}</span>
          <span className="mov-xc-b">
            {firstLetters ? (<>
              <Tx t="Keep track of each letter you send and how it does with agents." />
              <Ex><span className="mov-its"><It name="Hook-first" note="24 sent" /><It name="Comps-forward" note="3 sent" /></span></Ex>
              <span className="mov-btn2">Add a letter</span>
            </>) : (<>
              <span className="mov-its" data-mov="letter-rows">
                {o.letters.rows.map((r) => <It key={r.id} name={r.name} note={r.note} use={r.inUse} />)}
                {o.letters.more ? <It name={`and ${o.letters.more} more`} /> : null}
              </span>
              {pick ? <span className="mov-flag" data-mov="pick">{pick}</span> : null}
            </>)}
          </span>
        </button>
        <span className="mov-xc-foot">{compsBox}</span>
      </div>
    </div>
  );
  const synBox = noSyn ? (
    <XBox go={go(GO.synopsis)} tone="gap" probe="synopsis" icon={IC.syn} name="Synopsis">
      <Tx t="Your synopsis, in each length agents ask for." />
      <Ex><span className="mov-its"><It name="One page" /><It name="Two pages" /></span></Ex><span className="mov-go">Add a synopsis</span>
    </XBox>
  ) : (
    <XBox go={go(GO.synopsis)} tone="pink" probe="synopsis" icon={IC.syn} name="Synopsis" n={o.synopses.count}>
      <span className="mov-its">{o.synopses.rows.map((r) => <It key={r.id} name={r.name} note={r.note} />)}{o.synopses.more ? <It name={`and ${o.synopses.more} more`} /> : null}</span>
      <span className="mov-shts" aria-hidden="true"><i /><i /></span>
    </XBox>
  );
  const extrasBox = noExtras ? (
    <XBox go={go(GO.extras)} tone="gap" probe="extras" icon={IC.bio} name="Supplementary">
      <Tx t="Anything else an agent asks for. Nothing here yet." />
      <span className="mov-egs"><span>{IC.bio}Author bio</span><span>{IC.syn}Series outline</span><span>{IC.chap}Chapter breakdown</span></span><span className="mov-go">Add one</span>
    </XBox>
  ) : (
    <XBox go={go(GO.extras)} tone="pink" probe="extras" icon={IC.bio} name="Supplementary" n={o.extras.count}>
      <span className="mov-its">{o.extras.rows.map((r) => <It key={r.id} name={r.name} note={r.note} />)}</span>
    </XBox>
  );

  /* ── 4 · packages ── */
  const pSlots = o.packages.slots;
  const pBox = (s: PackageSlot) => s.kind === "stack" ? (
    <XBox key={s.ids.join()} go={go(GO.packages)} tone="harb" cls="is-stk" probe="package-stack" icon={IC.pkg} name={s.title}><Tx t={s.line} /><Res r={s.result} /></XBox>
  ) : (
    <XBox key={s.id} go={go(GO.packages)} tone="harb" probe="package" icon={IC.pkg} name={s.name} use={s.inUse}>
      {s.parts.length ? <span className="mov-lens mov-pcs">{s.parts.map((p, i) => <span key={i}>{partIcon(p.kind)}{p.name}</span>)}</span> : null}
      <Res r={s.result} />
    </XBox>
  );

  /* ── 5 · the query (v3, ref v21): one row on the navy — on the left the heading, the sentence, the count and the button;
     on the right one cream card (the latest query, or on day one a faded Example) whose drawing sits inside it,
     bottom right. The card is one target: its text is a button, and a click anywhere else on it opens the same page,
     so the drawing's description never joins the button's name. */
  const lq = o.queries.latest;
  const sent = o.queries.sent;
  const s5 = step("s5");
  const q5Row = (key: string | number, kind: Q5Kind, icon: React.ReactNode, value: string, i: number) => (
    <span key={key} className={`mov-q5-r${kind === "sample" ? " s" : ""}`} data-kind={kind} style={{ "--i": i } as React.CSSProperties}>
      {icon}<i>{Q5_LABEL[kind]}</i><b>{value}</b>
    </span>
  );
  const q5Rows = noQueries
    ? Q5_EXAMPLE.map(([k, v], i) => q5Row(k, k, k === "sample" ? IC.chap : partIcon(k), v, i))
    : (lq?.chips ?? []).map((c, i) => q5Row(i, c.kind, c.kind === "sample" ? unitIcon(c.unit) : partIcon(c.kind), c.name, i));
  const q5Card = noQueries || lq ? (
    <div className={`mov-lq mov-q5-c${noQueries ? " is-ex" : ""}`} data-mov={noQueries ? "example" : "latest"}
      onClick={(e) => { if (!(e.target as Element).closest("button")) navigate(GO.queries); }}>
      {noQueries ? <span className="mov-ex-t">Example</span> : null}
      <button type="button" className="mov-q5-m" data-mov="latest-open" onClick={go(GO.queries)}>
        <span className="mov-q5-t">{noQueries ? Q5_EX_TITLE : Q5_TITLE}</span>
        {noQueries ? (
          <span className="mov-lq-h"><span className="mov-qi">MO</span><span><b>Marcus Okafor</b><em>Bell &amp; Okafor</em></span></span>
        ) : lq ? (
          <span className="mov-lq-h"><span className="mov-qi">{lq.initials}</span><span><b>{lq.agent}</b><em>{[lq.agency, lq.day ? `queried ${dayMonth(`${lq.day}T12:00:00`)}` : ""].filter(Boolean).join(" · ")}</em></span></span>
        ) : null}
        {q5Rows.length ? <span className="mov-lq-c" data-mov="latest-rows">{q5Rows}</span> : null}
      </button>
      <span className="mov-pn-art" data-mov="art"><StepArt id="s5" /></span>
    </div>
  ) : null;
  const queryPanel = (
    <section className="mov-pn is-navy is-q5" data-mov="s5" data-step="s5">
      <i className="mov-pn-no" aria-hidden="true">{s5.n}</i>
      <div className="mov-q5-g">
        <div className="mov-pn-tx mov-q5-l">
          <h3 className="mov-h mov-pn-h">{s5.h}</h3>
          <p className="mov-pn-p">{s5.p}</p>
          <p className="mov-qend-n" data-mov="query-count">
            {noQueries ? "No queries yet" : <><CountUp to={sent} /><span>{sent === 1 ? "query" : "queries"} sent</span></>}
          </p>
          {noQueries
            ? <button type="button" className="mov-btnc" data-mov="log-first" onClick={() => openQueryDrawer({ mode: "log", ...(ms ? { manuscriptId: ms.id } : {}) })}>Log your first query</button>
            : <button type="button" className="mov-btnc" data-mov="open-queries" onClick={go(GO.queries)}>Open your queries</button>}
        </div>
        {q5Card}
      </div>
    </section>
  );

  const vN = noVersions ? 1 : vSlots.length;
  const pN = noPkgs ? 1 : pSlots.length;
  const tc = tileCounts(o);

  return (
    <div className={`mov${tilesGone ? "" : " is-top"}`} data-mov="page" data-mov-state={state}>
      {loading ? null : <SlimBar c={tc} on={tilesGone} go={go} />}
      <WorkspaceNavyHeader page="materials" art="materials-header" loading={loading} wrap
        title={<span data-mov="title">{MO_TITLE}</span>}
        forLine={{ text: <span data-mov="for" title={ms?.title}>{ms && how && mode === "running" ? howLine(ms.title) : overviewLine(ms?.title)}</span> }}
        actions={!ms && !loading ? (
          <button type="button" className="qc1531-b qc1531-b--n" data-mov="add-ms" onClick={() => onNavigate?.("manuscripts", "Add a manuscript")}>{ADD_MANUSCRIPT}</button>
        ) : how && mode === "running" ? (
          <button type="button" className="qc1531-b qc1531-b--n" data-mov="back" onClick={() => setHow(false)}>{BACK_BUTTON}</button>
        ) : (<>
          <div className="mov-addw">
            <button ref={addBtn} type="button" className="qc1531-b qc1531-b--n" data-mov="add" aria-haspopup="menu" aria-expanded={addOpen} disabled={loading}
              onClick={() => setAddOpen((v) => !v)}>+ Add material</button>
            {addOpen ? (
              <div ref={addMenu} className="mov-pick" role="menu" aria-label="Add material" data-mov="add-menu" onKeyDown={onMenuKey}>
                {ADD_ITEMS.map((it) => (
                  <button key={it.k} type="button" role="menuitem" data-mov="add-item" data-k={it.k}
                    onClick={() => { setAddOpen(false); navigate(addPath(it.k)); }}>
                    {it.k === "letters" ? IC.letter : it.k === "synopses" ? IC.syn : it.k === "comps" ? IC.comps : IC.bio}<b>{it.label}</b>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {mode === "running" && !loading ? (
            <button type="button" className="qc1531-b qc1531-b--g" data-mov="how" onClick={() => setHow(true)}>{HOW_BUTTON}</button>
          ) : null}
        </>)}
        bar={null} />

      {loading ? <Skeleton /> : (<>
        <Tiles ref={tilesRef} c={tc} go={go} nav={navigate} />

        <div ref={jrRef} className="mov-jr" data-mov="card">
          <h2 className="mov-h mov-jr-h">{MO_HEADING}</h2>
          {active ? <JourneyNav on={navOn} go={goStep} /> : null}

          {/* v3: one row — the drawing, the heading, the manuscript card (`third`, in the top row) */}
          <Panel id="s1" ground="white" cls="is-one" third={msHero}>
            <Wire d="M12 0V44" h={44} probe="1-down" />
          </Panel>
          <Trunk probe="1-2" />

          <Panel id="s2" ground="stone">
            <Row n={vN} probe="2">
              {noVersions ? (
                <XBox go={go(GO.versions)} tone="gap" probe="version" icon={IC.vers} name="No versions yet"><Tx t="Each redraft you send out is a version." /></XBox>
              ) : vSlots.map(vBox)}
            </Row>
          </Panel>
          <Trunk probe="2-s" />

          <Panel id="ss" ground="blush" inText={sampleBody} />
          <Trunk probe="s-3" />

          <Panel id="s3" ground="white">
            <Row n={3} probe="3" gather={false} cls="mov-pkgo"
              before={<span className="mov-brk2" aria-hidden="true" data-mov="bracket" />}
              after={<span className="mov-brk2-t" data-mov="bracket-label">{IC.pkg}{PACKAGE_BRACKET}</span>}>
              {lettersCard}{synBox}{extrasBox}
            </Row>
          </Panel>
          <Trunk probe="3-4" />

          <Panel id="s4" ground="stone">
            <Row n={pN} probe="4" narrow={pN === 2}>
              {noPkgs ? (
                <XBox go={go(GO.packages)} tone="gap" probe="package" icon={IC.pkg} name="No packages yet">
                  <Tx t="Once you have a letter and a synopsis, you can save them with a version as a package." />
                  <Ex><span className="mov-lens mov-pcs"><span>{IC.vers}First draft</span><span>{IC.letter}Hook-first</span><span>{IC.syn}One-page synopsis</span></span></Ex>
                </XBox>
              ) : pSlots.map(pBox)}
            </Row>
          </Panel>
          <Trunk probe="4-5" />

          {queryPanel}
        </div>
      </>)}
    </div>
  );
};

/** loading: the tile row at its final height (the tiles' own boxes, the count and name held by blank lines), then the
 *  same panels in skeleton, no spinner */
const SkTile: React.FC = () => (<><span className="mov-ot-r"><i className="mov-sk mov-sk--ic" /></span><span className="mov-ot-n">&nbsp;</span></>);
const Skeleton: React.FC = () => (<>
  <div className="mov-ov is-sk" data-mov="tiles-skeleton" aria-hidden="true">
    <span className="mov-ot"><SkTile /></span>
    <span className="mov-ot is-wd"><span className="mov-ot-main"><SkTile /></span><span className="mov-ot-in"><SkTile /></span></span>
    <span className="mov-ot"><SkTile /></span><span className="mov-ot"><SkTile /></span><span className="mov-ot"><SkTile /></span>
  </div>
  <div className="mov-jr is-sk" data-mov="skeleton" aria-busy="true" aria-label="Loading your materials">
    <i className="mov-sk mov-sk--h" />
    {([["white", 1], ["stone", 3], ["blush", 0], ["white", 3], ["stone", 2], ["navy", 1]] as const).map(([g, n], r) => (
      <React.Fragment key={r}>
        {r ? <div className="mov-trunk" aria-hidden="true" /> : null}
        <div className={`mov-pn is-${g} mov-sk-pn`}>
          <i className="mov-sk mov-sk--t" />
          {n ? <div className={`mov-xrow c${n}`}>{Array.from({ length: n }, (_, i) => <span key={i} className="mov-xcell"><span className="mov-sk mov-sk--box" /></span>)}</div> : <i className="mov-sk mov-sk--cuts" />}
        </div>
      </React.Fragment>
    ))}
  </div>
</>);
