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
 * ⚠️ THE LINES ARE MEASURED, NOT GUESSED: each leg sits on its column's centre. materialsOverview.measure.ts held every
 *    end within 1px of the box it joins and the trunk continuous between panels until Overview v5.1 (12 Dec) deleted it
 *    with the retired tiles it also read; recover it from git history before changing the lines. Below 1100px the boxes stack and
 *    the thin lines go; the trunk stays.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, Book, BookCopy, Check, ChevronRight, Library, Plus, Send } from "lucide-react";
import { useScriptAllyDb } from "../../../lib/db";
import type { Agent, Query } from "../../../types";
import { buildRows } from "../../../lib/analytics";
import { scopedManuscript } from "../../../lib/manuscriptSummary";
import { dayMonth } from "../../../lib/dates";
import { PACKAGES_PATH } from "../../../lib/packagesRoute";
import { openQueryDrawer } from "../../../lib/queryActions/drawerStore";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { ADD_MENU, SHELVES, NEW_PARAM, LIBRARY_PATH, type ShelfKey } from "../../../lib/materialsLibrary";
import { queriesForIds } from "../../../lib/queriesFilterParam";
import {
  compsLine, overviewLine, overviewMode, pickLine, selectMaterialsOverview, selectRunning,
  NONE_IN_USE, askedSentence, rankItems, ratePct, type RankBy, type RankItem, type RankKind, type Running, type Strip,
  type LatestQuery, type MaterialsOverview, type PackageSlot, type Result, type SampleRow, type VersionSlot,
} from "../../../lib/materialsOverview";
import { StatusDot } from "../../StatusDot";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { ArtSlot, type ArtSlotName } from "../../todo/ArtSlot";
import { WorkspaceNavyHeader } from "../../shell/WorkspaceNavyHeader";
import { SlimFooter } from "../../shell/SlimFooter";
import { PK65_MARGINS } from "../../packages/v65/pk65Margins";
import { MATERIALS_GROUND, useGroundPort } from "../../shell/materialsGround";
import { wordsOf, wordsText } from "../../../lib/manuscriptV27";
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
  /* v4 (brief 3 §2.3): the ref's words */
  { id: "s3", n: 3, side: "r", art: "materials-step-materials", h: "What goes with it", p: "Your query letter and the comparable titles it mentions, a synopsis, and anything else an agent asks for, like an author bio or a chapter outline." },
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
/** v4 · the one dashed outline round steps 1 to 3: its label, on its bottom edge (was v2's bracket round step 3) */
export const PACKAGE_BRACKET = "Your pick of each is saved together as a package";
/** v4 · the sample's tag: it sits inside the outline but is never saved in a package */
export const SAMPLE_OUT = "Goes with the query, not the package";
/** v4 · the two-into-one between Packages and A query */
export const MERGE_IN = ["A package", "The sample they asked for"] as const;
export const MERGE_CAP = "sent to one agent as a query";
export const START_HERE = "Start here";
/** v4 · each step's adds, shown on day one once there is a manuscript; each opens the journey already built for it */
export const ADD_LABEL = {
  version: "Add a version", letter: "Add a query letter", comp: "Add a comparable title", synopsis: "Add a synopsis",
  supplementary: "Add supplementary material", package: "Create a package", query: "Log a query",
} as const;
export type AddKey = keyof typeof ADD_LABEL;
export const STEP_ADDS: Partial<Record<StepId, readonly AddKey[]>> = {
  s2: ["version"], s3: ["letter", "comp", "synopsis", "supplementary"], s4: ["package"], s5: ["query"],
};
export const PACKAGE_GATE = "A package needs a version and a query letter to put in it.";
export const TILE_DIM = "Once your manuscript is in";
/** v3 · step 5's card: its title, each row's label (in the selector's order: version, sample, package, letter,
 *  synopsis), and day one's fixed Example (the ref's words; no Package row) */
export const Q5_TITLE = "Your latest query";
export const Q5_EX_TITLE = "What a query remembers";
/** v4 (brief 3 §2.2): material type first in every sub-container, the writer's name for it beneath */
export const Q5_TYPE = "Query";
type Q5Kind = LatestQuery["chips"][number]["kind"];
export const Q5_LABEL: Record<Q5Kind, string> = { version: "Version", sample: "Sample", package: "Package", letter: "Letter", synopsis: "Synopsis", extra: "Also sent" };
export const Q5_EXAMPLE: readonly (readonly ["version" | "sample" | "letter" | "synopsis", string])[] = [
  ["version", "First draft"], ["sample", "First three chapters"], ["letter", "Hook-first"], ["synopsis", "One page"],
];
export const SAMPLE_NONE = "Nothing to add here. You choose the sample when you log a query.";
/** Materials overview v4: the header's "+ Add material" is the Materials page's own menu (its four add journeys) */
export const ADD_ITEMS: readonly { k: ShelfKey; label: string }[] = SHELVES.map((k) => ({ k, label: ADD_MENU[k] }));
export const addPath = (k: ShelfKey): string => `${LIBRARY_PATH}?${NEW_PARAM}=${k}`;
export const ADD_MANUSCRIPT = "+ Add your manuscript";
export const HOW_BUTTON = "How everything comes together";
export const BACK_BUTTON = "Back to what\u2019s saved";
/** Materials fixes v2 (A5): the How view's line names no book either */
export const HOW_LINE = "How it all fits together";
/** A6: a count of nought, and what a screen reader hears for it (v5: the list's dash) */
export const NONE_MARK = "\u2013";
export const NONE_LABEL = "none yet";

/* ══ Materials overview v5 · the list ("Everything on file"), the ranked sidebar and the blush line. The ref's words
   (design-refs/materials-overview-v5). v5 removed the manuscript container and its tiles, the in-use card, Most used,
   Not in use and the missing card, and their words with them. ══ */
export const LIST_TITLE = "Everything on file";
export const IN_USE = "In use";
/** day one, a row with something saved (the ref's word) */
export const SAVED = "Saved";
export const COMPS_LINE = "Mentioned in your letters";
/** a row with nothing saved: its add, as the line beneath */
export const ADD_LINE = {
  version: "+ Add a version", letter: "+ Add a query letter", comp: "+ Add a comparable title", synopsis: "+ Add a synopsis",
  supplementary: "+ Add supplementary material", package: "+ Create a package",
} as const;
/* the ranked sidebar (Phase 2) */
export const RANK_TABS: readonly { by: RankBy; label: string }[] = [{ by: "sent", label: "Most sent" }, { by: "rate", label: "Response rate" }];
export const RATE_LINE = "The share of queries where the agent asked for more. Materials sent with fewer than five queries are left out.";
export const RATE_NONE = "Nothing has gone out with five queries yet.";
/** Most sent with nothing to rank (not in the ref, which never shows it): says what the list counts */
export const SENT_NONE = "Nothing you’ve saved has gone out with a query yet.";
/** the type, in small text on every row (the ref's TT map) */
export const RANK_TYPE: Record<RankKind, string> = {
  version: "Version", letter: "Query letter", comp: "Comparable title", synopsis: "Synopsis", supplementary: "Supplementary", package: "Package",
};
/* the blush line (Phase 3): the old missing card's count — a query with no letter, no version or no sample */
export const blushLine = (n: number): [string, string] =>
  [`${n} ${n === 1 ? "query" : "queries"}`, ` ${n === 1 ? "isn\u2019t" : "aren\u2019t"} linked to a saved letter, version or sample.`];
export const SEE_THESE = "See these queries";
/** the Query Centre's chip for the missing queries (`queriesForIds`' `from`) */
export const MISSING_CHIP = "With materials missing";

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
/** the journey's panels and trunks, at either depth (v4: steps 1 to 3 are inside the outline) */
const PANELS = ":scope > .mov-pn, :scope > .mov-pw > .mov-pn";
const PARTS = `${PANELS}, :scope > .mov-trunk, :scope > .mov-pw > .mov-trunk`;
/** one step's panel: the id goes on EVERY alternative of PANELS (appended to the list it would bind only the last,
 *  and the first, `:scope > .mov-pn`, would match step 4 for any id) */
export const panelOf = (id: string): string => PANELS.split(",").map((x) => `${x.trim()}[data-mov="${id}"]`).join(", ");
/** the gap above a step's number circle after a jump from the navigator (v3.1's slim bar's top gap, 12px) */
const STEP_GAP = 12;

/* ══ icons: the nav's lucide marks and Material icons v1 ═══════════════════════════════════════════════════════ */
const IC = {
  vers: <ArrowLeftRight aria-hidden="true" />,
  comps: <BookCopy aria-hidden="true" />,
  pkg: <Book aria-hidden="true" />,
  send: <Send aria-hidden="true" />,
  tick: <Check aria-hidden="true" strokeWidth={2.6} />,
  plus: <Plus aria-hidden="true" strokeWidth={2.4} />,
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
   row whatever its pixel width (the 1px measurement of every end was materialsOverview.measure.ts, deleted 12 Dec). */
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
/** v4 · two into one (the ref's `merge`): the labels side by side, a curve from each to the centre, the caption, and a
 *  point down to the next step. It takes the trunk's place between Packages and A query. */
const Merge: React.FC<{ labels: readonly { icon: React.ReactNode; t: string }[]; cap: string; probe: string }> = ({ labels, cap, probe }) => (
  <div className="mov-mg" data-mov={probe} style={{ "--n": labels.length } as React.CSSProperties}>
    <div className="mov-mg-l">{labels.map((l) => <span key={l.t}>{l.icon}{l.t}</span>)}</div>
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      {labels.map((_, i) => { const x = ((i + 0.5) / labels.length) * 100; return <path key={i} d={`M${x} 0C${x} 26 50 12 50 40`} />; })}
    </svg>
    <p className="mov-mg-c">{cap}</p>
    <i className="mov-mg-a" aria-hidden="true" />
  </div>
);

/* ══ parts ═════════════════════════════════════════════════════════════════════════════════════════════════════ */
type Ground = "white" | "stone" | "blush" | "navy";
type Tone = "stone" | "navy" | "pink" | "harb" | "gap";

/** a step: its own rounded panel; the number (or the sample's ring) on its top edge, on the trunk; a drawing beside
 *  the heading, on the step's own side (left, right, left, right, left, right down the page) */
const Panel: React.FC<{ id: StepId; ground: Ground; inText?: React.ReactNode; tag?: React.ReactNode; third?: React.ReactNode; cls?: string; children?: React.ReactNode }> =
  ({ id, ground, inText, tag, third, cls, children }) => {
    const s = step(id);
    const art = <div className="mov-pn-art" data-mov="art"><StepArt id={id} /></div>;
    const text = (
      <div className="mov-pn-tx">
        <h3 className="mov-h mov-pn-h">{s.h}</h3>
        {tag ? <p className="mov-pn-tags">{tag}</p> : null}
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

/** a box: a band coloured by kind over a body, one button over the whole card. v4: the band names the TYPE (`type`,
 *  "Version", "Package"…) in the larger face; the writer's name for it (`name`) is the body's first line */
const XBox: React.FC<{ go: () => void; tone: Tone; cls?: string; probe: string; icon: React.ReactNode; type: string; name?: string; n?: number | null; use?: boolean; children?: React.ReactNode }> =
  ({ go, tone, cls, probe, icon, type, name, n, use, children }) => (
    <div className="mov-xcell">
      <button type="button" className={`mov-xc t-${tone}${cls ? ` ${cls}` : ""}`} data-mov={probe} onClick={go}>
        <span className="mov-xc-h"><span className="mov-xc-i">{icon}</span><span className="mov-xc-n" data-mov="type">{type}</span>{use ? <InUse band /> : null}{n != null ? <span className="mov-xc-c">{n}</span> : null}</span>
        <span className="mov-xc-b">{name ? <b className="mov-xc-nm" data-mov="name">{name}</b> : null}{children}</span>
      </button>
    </div>
  );
/** "Query letter" / "Query letters" by how many */
const typeOf = (one: string, n: number, many = `${one}s`) => (n > 1 ? many : one);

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

/* ══ v5 · the list: "Everything on file" ═══════════════════════════════════════════════════════════════════════════
   Seven rows as a tree (Versions under Manuscript, Comparable titles under Query letters), each ONE button: the type's
   icon, its name, one line beneath, the count in typewriter (a dash for nought; none on Manuscript) and a chevron. The
   ref's `.omn.ml-g.ct-d` and `.om` (materialsOverview.css § v5). Every count is the selector's own figure for that page's
   things (v3's tile counts), every line the selector's in-use reader (v4's strips). */
export type ListKey = "manuscript" | "versions" | "letters" | "comps" | "synopsis" | "extras" | "packages";
type ListAdd = keyof typeof ADD_LINE;
export const LIST_ROWS: readonly { k: ListKey; name: string; sub: boolean; go: string; add: ListAdd | null }[] = [
  { k: "manuscript", name: "Manuscript", sub: false, go: GO.manuscript, add: null },
  { k: "versions", name: "Versions", sub: true, go: GO.versions, add: "version" },
  { k: "letters", name: "Query letters", sub: false, go: GO.letters, add: "letter" },
  { k: "comps", name: "Comparable titles", sub: true, go: GO.comps, add: "comp" },
  { k: "synopsis", name: "Synopses", sub: false, go: GO.synopsis, add: "synopsis" },
  { k: "extras", name: "Supplementary materials", sub: false, go: GO.extras, add: "supplementary" },
  { k: "packages", name: "Submission packages", sub: false, go: GO.packages, add: "package" },
];
/** the app's own icons for each kind: the nav's Manuscript (`Library`, AppShell), and the Overview's own for the rest */
const listIcon = (k: ListKey): React.ReactNode => {
  switch (k) {
    case "manuscript": return <Library aria-hidden="true" />;
    case "versions": return <ArrowLeftRight aria-hidden="true" />;
    case "letters": return <MaterialIcon kind="letter" size={21} />;
    case "comps": return <BookCopy aria-hidden="true" />;
    case "synopsis": return <MaterialIcon kind="synopsis" size={21} />;
    case "extras": return <MaterialIcon kind="bio" size={21} />;
    case "packages": return <Book aria-hidden="true" />;
    default: { const unhandled: never = k; return unhandled; }
  }
};
/** each row's count (Manuscript has none) */
export const listCounts = (o: MaterialsOverview): Record<Exclude<ListKey, "manuscript">, number> => ({
  versions: o.versions.count, letters: o.letters.count, comps: o.comps.count,
  synopsis: o.synopses.count, extras: o.extras.count, packages: o.packages.count,
});
/** a row's line: In use and the name, or None in use (day one: Saved, the ref's word) */
const useLine = (st: Strip, dayOne: boolean): React.ReactNode =>
  dayOne ? SAVED : "use" in st ? <><i data-mov="in-use">{IN_USE}</i>{st.use}</> : NONE_IN_USE;
export interface ListRowView { k: ListKey; line: React.ReactNode; n: number | null; dim: boolean; act: (() => void) | null }
const EverythingOnFile = React.forwardRef<HTMLElement, { rows: readonly ListRowView[] }>(({ rows }, ref) => (
  <nav ref={ref} className="omn" aria-label="Materials pages" data-mov="list">
    <header className="omn-h"><b data-mov="list-title">{LIST_TITLE}</b></header>
    {rows.map((r) => {
      const def = LIST_ROWS.find((x) => x.k === r.k)!;
      return (
        <button key={r.k} type="button" className={`om${def.sub ? " sub" : ""}${r.dim ? " dim" : ""}`} data-mov="row" data-k={r.k}
          disabled={r.dim || !r.act} onClick={r.act ?? undefined}>
          <span className="om-i">{listIcon(r.k)}</span>
          <span className="om-m"><b>{def.name}</b><span data-mov="row-line">{r.line}</span></span>
          {r.n === null ? null : r.n === 0
            ? <span className="om-n z" data-mov="row-n" aria-label={NONE_LABEL}>{NONE_MARK}</span>
            : <span className="om-n" data-mov="row-n">{r.n}</span>}
          <span className="om-c" aria-hidden="true"><ChevronRight /></span>
        </button>
      );
    })}
  </nav>
));
EverythingOnFile.displayName = "EverythingOnFile";

/* ══ v5 Phase 2 · the ranked sidebar (the ref's `.os`, square-cornered as `.cx-d .os`) ══════════════════════════════
   Most sent / Response rate, a sentence, then up to six rows: rank, the type's tinted icon, the type, the item's name,
   the value. The order is `rankItems` (lib/materialsOverview); each row opens the list row's place for its type. */
export const RANK_ROW: Record<RankKind, ListKey> = { version: "versions", letter: "letters", comp: "comps", synopsis: "synopsis", supplementary: "extras", package: "packages" };
const Ranked: React.FC<{ by: RankBy; setBy: (b: RankBy) => void; items: readonly RankItem[]; sentLine: string; go: (path: string) => () => void }> = ({ by, setBy, items, sentLine, go }) => {
  const rows = rankItems(items, by);
  return (
    <aside className="os" aria-label="Ranked materials" data-mov="side" data-by={by}>
      <div className="os-sw" role="group" aria-label="Rank by">
        {RANK_TABS.map((t) => <button key={t.by} type="button" aria-pressed={by === t.by} data-mov="rank-by" data-by={t.by} onClick={() => setBy(t.by)}>{t.label}</button>)}
      </div>
      <p className="os-p" data-mov="rank-line">{by === "sent" ? sentLine : RATE_LINE}</p>
      {rows.length ? (
        <ol className="os-l">
          {rows.map((r, i) => {
            const k = RANK_ROW[r.kind];
            return (
              <li key={`${r.kind}:${r.id}`}>
                <button type="button" data-mov="rank-row" data-kind={r.kind} data-n={r.n} onClick={go(LIST_ROWS.find((x) => x.k === k)!.go)}>
                  <span className="os-r">{i + 1}</span>
                  <span className="os-i" data-t={r.kind}>{listIcon(k)}</span>
                  <span className="os-m"><small>{RANK_TYPE[r.kind]}</small><b>{r.name}</b></span>
                  {by === "sent"
                    ? <span className="os-v"><b>{r.n}</b><small>{r.n === 1 ? "query" : "queries"}</small></span>
                    : <span className="os-v"><b>{ratePct(r)}%</b><small>{askedSentence({ more: r.more, sent: r.n })}</small></span>}
                </button>
              </li>
            );
          })}
        </ol>
      ) : <p className="os-none" data-mov="rank-none">{by === "sent" ? SENT_NONE : RATE_NONE}</p>}
    </aside>
  );
};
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
  /** open up and running on "How everything comes together" (the render tests' way into the journey with a writer's
   *  own things in it; the app never passes it) */
  startHow?: boolean;
}> = ({ active = true, onNavigate, startHow = false }) => {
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
  /* v4 Phase 3: what is in use, Most used, Not in use, the missing counts (lib/materialsOverview `selectRunning`) */
  const run: Running = useMemo(
    () => selectRunning({ ms, queries: msQueries, materials: versions, packages, agents: agents as Agent[], rows, now: Date.now() }),
    [ms, msQueries, versions, packages, agents, rows],
  );
  /* v4: which state shows (day one until the manuscript's first logged query), and up and running's "How everything
     comes together", which opens the journey with the writer's own things in it */
  const mode = overviewMode(ms, queries as Query[]);
  const [how, setHow] = useState(startHow);
  useEffect(() => { if (!active) setHow(false); }, [active]);
  const howView = how && mode === "running";
  /* the view changes in place: start it at the top of the page */
  const rootRef = useRef<HTMLDivElement>(null);
  useGroundPort(rootRef);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !active) return;
    const sc = scrollerOf(el);
    (sc ?? window).scrollTo({ top: 0 });
  }, [howView]); // eslint-disable-line react-hooks/exhaustive-deps

  /* v5 · the sidebar's ranking: Most sent each time the page is opened (never stored) */
  const [rankBy, setRankBy] = useState<RankBy>("sent");
  useEffect(() => { if (!active) setRankBy("sent"); }, [active]);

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
    /* v4: steps 1 to 3 sit inside the outline (`.mov-pw`), so the parts are the journey's panels and trunks at either
       depth, in document order — the same parts, played the same way, as before */
    const parts = [...box.querySelectorAll<HTMLElement>(PARTS)];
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
      if (!pn || !parts.includes(pn as HTMLElement) || pn.classList.contains("is-in")) return;
      /* the panel, and every trunk and panel above it, at once */
      for (const p of parts) { if (p.compareDocumentPosition(pn) & Node.DOCUMENT_POSITION_FOLLOWING || p === pn) { play(p, true); io.unobserve(p); } }
    };
    box.addEventListener("focusin", onFocus);
    return () => { io.disconnect(); box.removeEventListener("focusin", onFocus); box.classList.remove("is-anim"); };
  }, [loading, active, mode, how]);

  /* ── v3 · `tilesGone` is true once the WHOLE top block (v5: the list; v3–v4 the tiles) has scrolled above the stage's
     top edge; until then the step navigator stays hidden (`is-top`). Read off the scroll itself (no observer needed).
     With no list (up and running's journey view) the navigator shows at once. */
  const tilesRef = useRef<HTMLElement>(null);
  const [tilesGone, setTilesGone] = useState(false);
  useEffect(() => {
    const el = tilesRef.current;
    if (loading || !active) return undefined;
    if (!el) { setTilesGone(true); return undefined; }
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
  }, [loading, active, mode, how]);

  /* ── Phase 4 · which step is in view: the panel crossing the middle tenth of the viewport */
  const [navOn, setNavOn] = useState<StepId | null>(null);
  useEffect(() => {
    const box = jrRef.current;
    if (!box || loading || !active || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setNavOn((e.target as HTMLElement).dataset.mov as StepId); }), { rootMargin: "-45% 0px -45% 0px" });
    box.querySelectorAll(PANELS).forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [loading, active, mode, how]);
  /* ⚠️ NOT scrollIntoView: a panel that has not played yet still carries its rise (a translateY), and scrollIntoView
     aims at the transformed box — the step then lands too high once it plays. Aim at the laid-out box instead (the
     transform's y taken back off).
     v3.1: the jump aims the step's number circle (which sits above the panel's top edge) at the top of the stage, with
     a gap above it. v4 removed the slim bar, so nothing else has to be cleared. The circle's offset is read from layout
     (offsetTop), never from its rect, which is mid-stamp. */
  const goStep = (id: StepId) => {
    const pn = jrRef.current?.querySelector<HTMLElement>(panelOf(id));
    if (!pn) return;
    const sc = scrollerOf(pn);
    const tf = getComputedStyle(pn).transform;
    const ty = tf && tf !== "none" ? new DOMMatrixReadOnly(tf).m42 : 0;
    const no = pn.querySelector<HTMLElement>(".mov-pn-no, .mov-pn-dot");
    let noTop = 0;
    for (let e: HTMLElement | null = no; e && e !== pn; e = e.offsetParent as HTMLElement | null) noTop += e.offsetTop;
    const clear = STEP_GAP;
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
  /* v4: the page's state is the brief's two (`overviewMode`); the journey's boxes still swap per box, as before */
  const state = loading ? "loading" : mode;
  /* v4 · each step's adds: on day one, once there is a manuscript (never in up and running's "How everything comes
     together", which shows what is saved). Each opens the journey already built for it. */
  const showAdds = !!ms && mode === "day-one";
  const runAdd = (k: AddKey) => {
    switch (k) {
      case "version": navigate(`${GO.versions}?new=1`); return;
      case "letter": navigate(addPath("letters")); return;
      case "comp": navigate(addPath("comps")); return;
      case "synopsis": navigate(addPath("synopses")); return;
      case "supplementary": navigate(addPath("supplementary")); return;
      case "package": navigate(`${PACKAGES_PATH}?new=1`); return;
      case "query": openQueryDrawer({ mode: "log", ...(ms ? { manuscriptId: ms.id } : {}) }); return;
      default: { const unhandled: never = k; return unhandled; }
    }
  };
  const addBtns = (ks: readonly AddKey[]) => (
    <span className="mov-adds" data-mov="adds">
      {ks.map((k) => <button key={k} type="button" className="mov-add" data-mov="add-step" data-k={k} onClick={() => runAdd(k)}>{IC.plus}{ADD_LABEL[k]}</button>)}
    </span>
  );
  /* "A package needs a version and a query letter to put in it." until both exist (live ones) */
  const pkgGate = o.versions.count === 0 || o.letters.count === 0;
  const stepAdds = (id: StepId) => (showAdds && STEP_ADDS[id] ? (<>
    {addBtns(STEP_ADDS[id]!)}
    {id === "s4" && pkgGate ? <span className="mov-gate" data-mov="package-gate">{PACKAGE_GATE}</span> : null}
  </>) : null);
  /* ── v5 · the list's rows. A row with nothing saved shows its add and opens that type's add journey (`runAdd`), in
     either state; with no manuscript every row but Manuscript is dimmed and opens nothing. ── */
  const counts = listCounts(o);
  const dayOne = mode === "day-one";
  const stripOf: Record<Exclude<ListKey, "manuscript" | "comps">, Strip> = {
    versions: run.strip.versions, letters: run.strip.letters, synopsis: run.strip.synopsis, extras: run.strip.extras, packages: run.strip.packages,
  };
  const listRows: ListRowView[] = LIST_ROWS.map((def): ListRowView => {
    if (def.k === "manuscript") {
      if (!ms) return { k: def.k, line: <u>{ADD_MANUSCRIPT}</u>, n: null, dim: false, act: () => onNavigate?.("manuscripts", "Add a manuscript") };
      const w = wordsOf(ms);
      return { k: def.k, line: w > 0 ? `${ms.title} \u00b7 ${wordsText(w)} words` : ms.title, n: null, dim: false, act: go(def.go) };
    }
    if (!ms) return { k: def.k, line: TILE_DIM, n: counts[def.k], dim: true, act: null };
    const n = counts[def.k];
    if (n === 0 && def.add) { const a = def.add; return { k: def.k, line: <u>{ADD_LINE[a]}</u>, n, dim: false, act: () => runAdd(a) }; }
    const line = def.k === "comps" ? COMPS_LINE : useLine(stripOf[def.k], dayOne);
    return { k: def.k, line, n, dim: false, act: go(def.go) };
  });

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
      return <XBox key={i} go={go(GO.versions)} tone="stone" cls="is-stk" probe="version-stack" icon={IC.vers} type="Versions" name={s.title}><Tx t={s.line} /><Res r={s.result} /></XBox>;
    }
    if (oneFresh) {
      return (
        <XBox key={i} go={go(GO.versions)} tone={s.inUse ? "navy" : "stone"} probe="version" icon={IC.vers} type="Version" name={s.name} use={s.inUse}>
          <Tx t={FIRST_VERSION_LINE} /><span className="mov-mk-row mov-gh-m" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </XBox>
      );
    }
    return <XBox key={i} go={go(GO.versions)} tone={s.inUse ? "navy" : "stone"} probe="version" icon={IC.vers} type="Version" name={s.name} use={s.inUse}><Tx t={s.line} /><Res r={s.result} /></XBox>;
  };
  const noVersions = o.versions.count === 0;

  /* ── the sample: a cut of the version ── */
  const cut = (icon: React.ReactNode, name: string, n: number | undefined, i: number) => (
    <span className="mov-cut" key={name} style={{ "--i": i } as React.CSSProperties}>{icon}{name}{n != null ? <em>{n}</em> : null}</span>
  );
  const sampleBody = noSample ? (<>
    <b className="mov-cuts-t" data-mov="type">Sample</b>
    <div className="mov-cuts is-ex" data-mov="example"><span className="mov-ex-t">Example</span>
      {cut(IC.chap, "First three chapters", undefined, 0)}{cut(IC.pages, "First 50 pages", undefined, 1)}{cut(<MaterialIcon kind="words" size={19} />, "First 10,000 words", undefined, 2)}
    </div>
    <p className="mov-smp-n" data-mov="sample-none">{SAMPLE_NONE}</p>
  </>) : (<>
    <b className="mov-cuts-t" data-mov="type">{typeOf("Sample", o.samples.distinct)}</b>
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
      <div className={`mov-xc mov-card t-${firstLetters ? "gap" : "pink"}`} data-mov="letters-card"
        onClick={(e) => { if (!(e.target as Element).closest("button")) navigate(GO.letters); }}>
        <button type="button" className="mov-card-b" data-mov="letters" onClick={go(GO.letters)}>
          <span className="mov-xc-h"><span className="mov-xc-i">{IC.letter}</span><span className="mov-xc-n" data-mov="type">{typeOf("Query letter", o.letters.count)}</span>{firstLetters ? null : <span className="mov-xc-c">{o.letters.count}</span>}</span>
          <span className="mov-xc-b">
            {firstLetters ? (<>
              <Tx t="Keep track of each letter you send and how it does with agents." />
              <Ex><span className="mov-its"><It name="Hook-first" note="24 sent" /><It name="Comps-forward" note="3 sent" /></span></Ex>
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
    <XBox go={go(GO.synopsis)} tone="gap" probe="synopsis" icon={IC.syn} type="Synopsis">
      <Tx t="Your synopsis, in each length agents ask for." />
      <Ex><span className="mov-its"><It name="One page" /><It name="Two pages" /></span></Ex>
    </XBox>
  ) : (
    <XBox go={go(GO.synopsis)} tone="pink" probe="synopsis" icon={IC.syn} type={typeOf("Synopsis", o.synopses.count, "Synopses")} n={o.synopses.count}>
      <span className="mov-its">{o.synopses.rows.map((r) => <It key={r.id} name={r.name} note={r.note} />)}{o.synopses.more ? <It name={`and ${o.synopses.more} more`} /> : null}</span>
      <span className="mov-shts" aria-hidden="true"><i /><i /></span>
    </XBox>
  );
  const extrasBox = noExtras ? (
    <XBox go={go(GO.extras)} tone="gap" probe="extras" icon={IC.bio} type="Supplementary materials">
      <Tx t="Anything else an agent asks for. Nothing here yet." />
      <span className="mov-egs"><span>{IC.bio}Author bio</span><span>{IC.syn}Series outline</span><span>{IC.chap}Chapter breakdown</span></span>
    </XBox>
  ) : (
    <XBox go={go(GO.extras)} tone="pink" probe="extras" icon={IC.bio} type="Supplementary materials" n={o.extras.count}>
      <span className="mov-its">{o.extras.rows.map((r) => <It key={r.id} name={r.name} note={r.note} />)}</span>
    </XBox>
  );

  /* ── 4 · packages ── */
  const pSlots = o.packages.slots;
  const pBox = (s: PackageSlot) => s.kind === "stack" ? (
    <XBox key={s.ids.join()} go={go(GO.packages)} tone="harb" cls="is-stk" probe="package-stack" icon={IC.pkg} type="Packages" name={s.title}><Tx t={s.line} /><Res r={s.result} /></XBox>
  ) : (
    <XBox key={s.id} go={go(GO.packages)} tone="harb" probe="package" icon={IC.pkg} type="Package" name={s.name} use={s.inUse}>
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
        <span className="mov-q5-k">{noQueries ? Q5_EX_TITLE : Q5_TITLE}</span>
        <span className="mov-q5-t" data-mov="type">{Q5_TYPE}</span>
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
          {/* v4: on day one the step's add, "Log a query" (only once there is a manuscript, as every add); with queries, the
              button that opens them, as before */}
          {noQueries
            ? (showAdds ? <button type="button" className="mov-btnc" data-mov="add-step" data-k="query" onClick={() => runAdd("query")}>{IC.plus}{ADD_LABEL.query}</button> : null)
            : <button type="button" className="mov-btnc" data-mov="open-queries" onClick={go(GO.queries)}>Open your queries</button>}
        </div>
        {q5Card}
      </div>
    </section>
  );

  const vN = noVersions ? 1 : vSlots.length;
  const pN = noPkgs ? 1 : pSlots.length;

  return (
    <div ref={rootRef} className={`mov ${PK65_MARGINS} ${MATERIALS_GROUND}${tilesGone ? "" : " is-top"}`} data-mov="page" data-mov-state={state} data-mov-how={howView ? "1" : undefined}>
      <WorkspaceNavyHeader page="materials" art="materials-header" loading={loading} wrap
        title={<span data-mov="title">{MO_TITLE}</span>}
        forLine={{ text: <span data-mov="for">{ms && how && mode === "running" ? HOW_LINE : overviewLine(ms?.title)}</span> }}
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
        {/* v5: the list, on day one at the full width and up and running with the sidebar beside it (Phase 2); not in
            "How everything comes together" (the ref's). It replaces v4's manuscript container, its tiles and cards. */}
        {howView ? null : (
          <div className={`mov5${dayOne ? " is-one" : ""}`} data-mov="v5">
            <EverythingOnFile ref={tilesRef} rows={listRows} />
            {dayOne ? null : <Ranked by={rankBy} setBy={setRankBy} items={run.items} sentLine={run.sent.line} go={go} />}
          </div>
        )}

        {/* up and running shows what is saved and in use; "How everything comes together" swaps the journey in */}
        {/* v5 Phase 3: one blush line under the list and the sidebar, up and running only, and only above nought */}
        {mode === "running" && !howView && run.missing && run.missing.ids.length ? (() => {
          const [n, rest] = blushLine(run.missing.ids.length);
          return (
            <div className="onote" data-mov="blush">
              <span><b data-mov="blush-n">{n}</b>{rest}</span>
              <button type="button" className="b2" data-mov="see-these" onClick={go(queriesForIds(run.missing.ids, MISSING_CHIP))}>{SEE_THESE}</button>
            </div>
          );
        })() : null}

        {mode === "running" && !howView ? null : (
        <div ref={jrRef} className="mov-jr" data-mov="card">
          <h2 className="mov-h mov-jr-h">{MO_HEADING}</h2>
          {active ? <JourneyNav on={navOn} go={goStep} /> : null}

          {/* v4 (§2.4): ONE dashed outline round steps 1 to 3 — what a package is picked from — labelled on its bottom
              edge, the trunk below it running on to Packages. The sample is inside it, tagged as never in a package. */}
          <div className="mov-pw" data-mov="outline">
            {/* v3: one row — the drawing, the heading, the manuscript card (`third`, in the top row). v4 (§2.7): "Start
                here" only here, and only with no manuscript, with the app's Add a manuscript door */}
            <Panel id="s1" ground="white" cls={`is-one${ms ? "" : " is-start"}`} third={msHero}
              tag={ms ? null : <span className="mov-start" data-mov="start-here">{START_HERE}</span>}
              inText={ms ? null : <span className="mov-adds"><button type="button" className="mov-add is-p" data-mov="add-ms-step" onClick={() => onNavigate?.("manuscripts", "Add a manuscript")}>{ADD_MANUSCRIPT}</button></span>}>
              <Wire d="M12 0V44" h={44} probe="1-down" />
            </Panel>
            <Trunk probe="1-2" />

            <Panel id="s2" ground="stone" inText={stepAdds("s2")}>
              <Row n={vN} probe="2">
                {noVersions ? (
                  <XBox go={go(GO.versions)} tone="gap" probe="version" icon={IC.vers} type="Version" name="No versions yet"><Tx t="Each redraft you send out is a version." /></XBox>
                ) : vSlots.map(vBox)}
              </Row>
            </Panel>
            <Trunk probe="2-s" />

            <Panel id="ss" ground="blush" tag={<span className="mov-out" data-mov="sample-out">{SAMPLE_OUT}</span>} inText={sampleBody} />
            <Trunk probe="s-3" />

            <Panel id="s3" ground="white" inText={stepAdds("s3")}>
              <Row n={3} probe="3" gather={false}>
                {lettersCard}{synBox}{extrasBox}
              </Row>
            </Panel>
            <p className="mov-pw-t" data-mov="outline-label">{IC.pkg}{PACKAGE_BRACKET}</p>
          </div>
          <Trunk probe="3-4" />

          <Panel id="s4" ground="stone" inText={stepAdds("s4")}>
            <Row n={pN} probe="4" narrow={pN === 2}>
              {noPkgs ? (
                <XBox go={go(GO.packages)} tone="gap" probe="package" icon={IC.pkg} type="Package" name="No packages yet">
                  <Tx t="Once you have a version and a query letter, you can save them together as a package." />
                  <Ex><span className="mov-lens mov-pcs"><span>{IC.vers}First draft</span><span>{IC.letter}Hook-first</span><span>{IC.syn}One-page synopsis</span></span></Ex>
                </XBox>
              ) : pSlots.map(pBox)}
            </Row>
          </Panel>
          {/* v4 (§2.5): two into one — the package and the sample, sent to one agent as a query */}
          <Merge probe="merge" labels={[{ icon: IC.pkg, t: MERGE_IN[0] }, { icon: IC.chap, t: MERGE_IN[1] }]} cap={MERGE_CAP} />

          {queryPanel}
        </div>
        )}
      </>)}
      {/* Materials margins v1: the slim footer every Materials page shows, last in the page's column (AppFooter until then) */}
      {loading ? null : <SlimFooter onNavigate={(t, sub) => onNavigate?.(t, sub)} />}
    </div>
  );
};

/** loading: the tile row at its final height (the tiles' own boxes, the count and name held by blank lines), then the
 *  same panels in skeleton, no spinner */
const Skeleton: React.FC = () => (<>
  <div className="mov5 is-one" data-mov="list-skeleton" aria-hidden="true">
    <div className="omn is-sk">
      <div className="omn-h"><b>&nbsp;</b></div>
      {LIST_ROWS.map((r) => (
        <span key={r.k} className={`om${r.sub ? " sub" : ""}`}><i className="om-i mov-sk" /><span className="om-m"><b>&nbsp;</b><span>&nbsp;</span></span><span /><span /></span>
      ))}
    </div>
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
