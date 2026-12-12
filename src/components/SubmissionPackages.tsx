/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ══ Submission packages v65 (7 Dec; ref design-refs/submission-packages-v65/) ════════════════════════════════════════
 * No page header: a visually hidden h1, then the explainer card IS the header (ExplainerCard with `aside`: How it
 *   works, + New package; no close cross — the stored dismissal key is left unread). Then "Your packages" with its
 *   "{n} live" / "{n} retired" links (always In use first) · the desk: the sticky list (Pk65List, three slots with
 *   ghosts) beside the open package as one view (Pk65Open) · "All your packages, side by side" (Pk63Chart).
 *   Day one (no package at all): the landing page (Pk65Landing mode="day-one"); no card, list or chart.
 *   How it works, once there are packages: the same landing page in place of the workspace at `?how=1`
 *   (Pk65Landing mode="how"); Back, Escape and the browser's Back return, restoring scroll and focus.
 * v66 (7 Dec; ref design-refs/submission-packages-v66/): the hawk stands outside the card on its left, flipped to face the
 *   words (the full standing drawing, `mirrored`), and the page takes the simpler type scale. Look only.
 * v67 (8 Dec; ref design-refs/submission-packages-v67/): the header card and "Your packages" with its links are gone. A
 *   plain title row on the page (Pk67Head: the hawk, the one visible h1 "Your packages", How it works as a quiet link,
 *   + New package) and Live / Retired as a tablist under it; the desk is the tabs' panel. Nothing above the list sticks.
 *   "All your packages, side by side" (the chart) became "Package performance", one sortable table (Pk67Perf).
 * v68 (8 Dec; ref design-refs/submission-packages-v68/): rebuilt clean. The heading "Submission packages" with its line
 *   and "+ New package" (Pk68Head), "My packages", the tabs row with How it works at its end; ONE workspace card holding
 *   the list as cards (Pk68List, a dashed "+ New package" card at its foot) and the open package (Pk68Open: a 96px sand
 *   header with labelled buttons, which sticks; "What's in it", "What came back" as a ring, the queries table). The hawk
 *   stands on the open package's header but is the CARD's child, so nothing inside the card moves it.
 * The root carries Query letters' classes (`ql5p ql5s ql6p ql7p`) and PK65_MARGINS (clamp(24px, 12.5vw, 160px)).
 * ══ v62 (18 Nov) below: the rules, words, drawers and deep links are still v62's ══
 * Every rule and word is lib/packagesV62's; the data is usePk62's, joined from the packages model (usePk26Model).
 *
 * ⚠️ /manuscripts/packages REDIRECTS HERE with its query string (lib/packagesRoute), so every deep link still works:
 *    `?pkg={id}` opens that package (a retired one switches the list to Retired), `?tab=builder` and `?new=1` open New package
 *    (`&version={id}` puts that version in the package it makes), `?tab=tracking` scrolls to Package performance, and
 *    `?tab=let|syn|ver` opens that piece's list on the open package when it has not been sent.
 * ⚠️ OPEN TO ALL (D7). Nothing on this page reads the plan. v65 draws no founding writer's note and no Pro tag; the
 *    note's stored flag (todoPrefs.packages.foundingNoteHidden) and lib/packagesV41's code path are left for other readers.
 * ⚠️ EVERY WORKSPACE PAGE STAYS MOUNTED: every Escape layer and overlay here is gated on `routeActive`.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { WorkspacePageGrid } from "./shell/WorkspacePageGrid";
import { usePk26Model } from "./packages/v26/usePk26Model";
import { libTabFromParam } from "../lib/packagesV38";
import { STAGE_COLOURS } from "../lib/stageColours";
import { PK65_MARGINS } from "./packages/v65/pk65Margins";
import { MATERIALS_GROUND, useGroundPort } from "./shell/materialsGround";
import type { SubmissionPackage } from "../types";
import { Pk26Drawer, type DrawerView as MatView } from "./packages/v26/Pk26Drawer";
import { usePk62 } from "./packages/v62/usePk62";
import { usePk62Actions } from "./packages/v62/usePk62Actions";
import type { StepKey } from "./packages/v62/Pk62Pieces";
import { listOrder, type ListView } from "../lib/packagesV64";
import { openQueryPanel } from "../lib/queryPanelStore";
import { displayNumbers } from "../lib/versionsV11";
import { readVersions } from "../lib/bookVersions";
import type { Agent } from "../types";
import { Pk67Perf } from "./packages/v67/Pk67Perf";
import { Pk65Landing } from "./packages/v65/Pk65Landing";
import { howOn, withHow } from "../lib/packagesV65";
import { PANEL_ID, Pk68Head, tabId } from "./packages/v68/Pk68Head";
import { Pk68List } from "./packages/v68/Pk68List";
import { Pk68Open } from "./packages/v68/Pk68Open";
import { Pk69Slim } from "./packages/v69/Pk69Slim";
import { HAWK_STANDING_FULL } from "../lib/packagesV43";
import { ESC_LEVEL, useEscapeLayer } from "../lib/escapeStack";
import { Pk62Drawer, type DrawerView } from "./packages/v62/Pk62Drawer";
import { versionLine, versionOrder, letterWritten, type NewDraft } from "../lib/packagesV70";
import type { JLetter, JRow } from "./packages/v70/Pk70Journey";
/* the material drawer (a new letter, synopsis or version) is v26's, dressed by these */
import "./packages/v26/pk40.generated.css";
import "./packages/v26/pk26.css";
import "./packages/v26/pk38.generated.css";
import "./packages/v26/pk38.css";
import "./packages/v26/pk39.generated.css";
import "./packages/v26/pk39.css";
import "./packages/v26/pk391.generated.css";
import "./packages/v26/pk391.css";
import "./packages/v41/pk41.css";
import "./letters/queryLetters.css";
/* v63: Query letters' parts (the tiles, the open card, the results), as Versions loads them */
import "./letters/v5/qlv5.css";
import "./letters/v6/qlv6.css";
import "./letters/v7/qlv7.css";
import "./packages/v43/pk43.css";
import "./packages/v62/pk62.css";
import "./packages/v63/pk63.css";
import "./packages/v65/pk65.css";
import "./packages/v67/pk67.css";
import "./packages/v68/pk68.css";
import "./packages/v70/pk70.css";

export const SubmissionPackages: React.FC<{ active?: boolean; onNavigate?: (tab: string, sub?: string) => void }> = ({ active: routeActive = true }) => {
  const model = usePk26Model();
  const { activeMs, live, msPkgs, msId, collectionsReady, active } = model;
  const d = usePk62(model);
  const act = usePk62Actions(model);
  const location = useLocation();
  const navigate = useNavigate();

  /* v67: no explainer card on this page. Its stored dismissal (lib/explainerCard, key "packages") is left where it is, unread. */

  const [curId, setCurId] = useState<string | null>(null);
  /* v67: the Live / Retired tab (page state, not remembered); the list is always "In use first" */
  const [view, setView] = useState<ListView>("live");
  const [drawer, setDrawer] = useState<DrawerView | null>(null);
  const [mat, setMat] = useState<MatView | null>(null);
  /** the list a package opens with: after New package, its version list; from a deep link, that piece's */
  const [firstStep, setFirstStep] = useState<{ id: string | null; step: StepKey } | null>(null);
  /** a version from Versions' "Add to a package" (`?new=1&version=`), put into the package New package makes */
  const [withVersion, setWithVersion] = useState<string | null>(null);
  const [stamp, setStamp] = useState(false);
  const versionsAll = useMemo(() => readVersions(activeMs), [activeMs]);
  const versionNums = useMemo(() => displayNumbers(versionsAll), [versionsAll]);
  const agentById = useMemo(() => new Map((model.agents as Agent[]).map((a) => [a.id, a])), [model.agents]);
  useEffect(() => { if (!stamp) return undefined; const t = window.setTimeout(() => setStamp(false), 600); return () => window.clearTimeout(t); }, [stamp]);

  const retired = useMemo(() => msPkgs.filter((p) => p.status === "Retired"), [msPkgs]);
  const going = active && live.some((p) => p.id === active.id) ? active : null;
  /* v64: the list the toolbar shows, in its order */
  const listed = useMemo(
    () => listOrder(view === "ret" ? retired : live, going?.id ?? null),
    [view, retired, live, going]);
  /* the open package: the one chosen while it is in the list showing, else that list's first (v64: the brief's
     "switching to a tab whose list does not contain the open package opens the first package in that list") */
  const current = useMemo<SubmissionPackage | null>(
    () => listed.find((p) => p.id === curId) ?? listed[0] ?? null, [listed, curId]);
  const ci = current ? d.info(current) : null;
  /* v67 · Package performance: every live package, then every retired one (R1: whichever tab is showing) */
  const perfPkgs = useMemo(() => [...live, ...retired], [live, retired]);

  /* a different manuscript is a different page */
  const lastMs = useRef(msId);
  useEffect(() => {
    if (lastMs.current && lastMs.current !== msId) { setCurId(null); setDrawer(null); setMat(null); setView("live"); setFirstStep(null); }
    lastMs.current = msId;
  }, [msId]);

  /* the right column says, politely, which package is open */
  const [said, setSaid] = useState("");
  const lastOpen = useRef<string | null>(null);
  useEffect(() => {
    const id = current?.id ?? null;
    if (lastOpen.current && id && lastOpen.current !== id) setSaid(`${current!.packageName} is open.`);
    lastOpen.current = id;
  }, [current]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  useGroundPort(rootRef);
  const part = (k: string) => rootRef.current?.querySelector<HTMLElement>(`[data-pk62="${k}"]`) ?? null;
  const toDesk = () => {
    requestAnimationFrame(() => part("desk")?.scrollIntoView({ block: "start", behavior: "auto" }));
  };
  /* v69: Package performance opens a package (live or retired) and brings "My packages" to the top of the view — just
     under the slim heading bar, which shows by then (pk68.css `scroll-margin-top` on the heading) */
  const toMine = (focusRow: string) => {
    requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLElement>('[data-pk68="mine"]')?.scrollIntoView({ block: "start", behavior: "auto" });
      rootRef.current?.querySelector<HTMLElement>(`[data-pk62-row="${focusRow}"]`)?.focus({ preventScroll: true });
    });
  };
  /* ── v65 · How it works is a page (`?how=1`), shown in place of the workspace, which stays mounted underneath ── */
  /* the page's scroller: the nearest ancestor that really scrolls. ⚠️ Not `.wpg-scroll` by class (nor portOf, which
     returns it when it exists): on this route it does not scroll — the stage above it does — so a position saved there is
     always 0 (measured, pk65.measure M8). */
  const scroller = (): HTMLElement | null => {
    let p = rootRef.current?.parentElement ?? null;
    while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
    return p;
  };
  const howAsked = howOn(location.search);
  /** where the workspace was when How it works opened, and whether this page pushed the address (so Back can pop it) */
  const howFrom = useRef<{ y: number; pushed: boolean } | null>(null);
  const backRef = useRef<HTMLButtonElement | null>(null);
  const openHow = () => {
    howFrom.current = { y: scroller()?.scrollTop ?? 0, pushed: true };
    navigate({ search: withHow(location.search, true) });
  };
  const leaveHow = () => {
    if (howFrom.current?.pushed) navigate(-1);
    else navigate({ search: withHow(location.search, false) }, { replace: true });
  };
  const open = (p: SubmissionPackage) => {
    setView(p.status === "Retired" ? "ret" : "live");
    if (p.id !== current?.id) setFirstStep(null);
    setCurId(p.id);
  };

  /* ── deep links, read on every arrival ── */
  const [pending, setPending] = useState<{ pkg?: string; track?: boolean; step?: StepKey } | null>(null);
  /* v65: opening or leaving How it works changes the address too; that is not an arrival, so the deep links are not re-read */
  const lastHow = useRef(howAsked);
  useEffect(() => {
    if (!routeActive) return;
    const toggled = lastHow.current !== howAsked;
    lastHow.current = howAsked;
    if (toggled) return;
    const q = new URLSearchParams(location.search);
    const t = q.get("tab");
    if (t === "builder" || q.get("new") === "1") { setDrawer({ m: "new" }); setWithVersion(q.get("version")); }
    if (t === "tracking") setPending({ track: true });
    const step = libTabFromParam(t);
    const pkg = q.get("pkg");
    if (pkg || step) setPending({ ...(pkg ? { pkg } : {}), ...(step ? { step } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, routeActive]);
  useLayoutEffect(() => {
    if (!pending) return;
    if (pending.pkg) {
      const p = msPkgs.find((x) => x.id === pending.pkg);
      if (!p) return;
      open(p);
      if (pending.step) setFirstStep({ id: p.id, step: pending.step });
      toDesk();
    } else if (pending.step && current) setFirstStep({ id: current.id, step: pending.step });
    /* Package performance (v67; the chart before it) draws once the packages have arrived: wait for it (this effect runs
       again when msPkgs changes). v65: and wait for every collection — the open package's queries table sits above it in
       one view, and it fills in after the packages, so a scroll taken earlier lands ~450px short (measured, pk63.measure PK63-C). */
    if (pending.track) {
      const perf = part("table");
      if (!perf || !collectionsReady) return;
      requestAnimationFrame(() => perf.scrollIntoView({ block: "start" }));
    }
    setPending(null);
  }, [pending, msPkgs, collectionsReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const goQueries = (ids: string[]) => navigate({ pathname: "/queries", search: ids.length ? `?ids=${encodeURIComponent(ids.join(","))}` : "" });
  const goComps = () => navigate("/manuscripts/comps");
  const onChoose = async (p: SubmissionPackage) => { if (await act.useForNew(p)) { setCurId(p.id); setStamp(true); } };
  const onRetire = async (p: SubmissionPackage) => { await act.retire(p); };
  /* v64: Bring back (model.restorePkg; its toast's Undo retires it again) — back to Live with the package open */
  const onBringBack = async (p: SubmissionPackage) => { await model.restorePkg(p); setView("live"); setCurId(p.id); setFirstStep(null); };
  const onView = (v: ListView) => { if (v === view) return; setView(v); setCurId(null); setFirstStep(null); };
  const goPiece = (k: "let" | "ver") => navigate(k === "ver" ? "/manuscripts/versions" : "/materials/letters");
  const onCopy = async (p: SubmissionPackage) => {
    const id = await act.copy(p);
    if (id) { setView("live"); setCurId(id); setFirstStep(null); toDesk(); }
  };
  /** v70: the version the Versions form just made from inside the journey ("Add a new version"), handed back to it */
  const [madeVersion, setMadeVersion] = useState<string | null>(null);
  /* v70: the New package journey saves everything in one write (usePk62Actions `createPackage`); on success the
     journey closes, the Live tab shows and the new package is open. `?new=1&version=` pre-picks the version. */
  const onSaveNew = async (x: NewDraft, written: boolean) => {
    const id = await act.createPackage(x, written);
    if (!id) return false;
    setWithVersion(null); setMadeVersion(null); setView("live"); setCurId(id); setFirstStep(null); toDesk();
    return true;
  };
  const jLetters = useMemo<JLetter[]>(() => d.letters.map((l) => ({ id: l.id, name: l.name, line: l.desc, written: letterWritten(model.letters.find((m) => m.id === l.id)?.text) })), [d.letters, model.letters]);
  const jVersions = useMemo<JRow[]>(() => versionOrder(model.versionRows).map((r) => {
    const w = versionsAll.find((v) => v.id === r.id)?.wordCount ?? null;
    return { id: r.id, name: r.name, line: versionLine(versionNums.get(r.id) ?? r.num, w && w > 0 ? `${w.toLocaleString("en-GB")} words` : null) };
  }), [model.versionRows, versionsAll, versionNums]);
  const jSynopses = useMemo<JRow[]>(() => d.synopses.map((x) => ({ id: x.id, name: x.name, line: x.desc })), [d.synopses]);
  const onNewPiece = (k: StepKey) => setMat(k === "ver" ? { m: "newver", parentId: null } : { m: "newmat", kind: k });

  /* §5.7 · DAY ONE: the manuscript has no package at all (only once every collection has answered) */
  const dayOne = !!activeMs && collectionsReady && msPkgs.length === 0;
  /* the last retired package brought back: the list goes back to live */
  useEffect(() => { if (view === "ret" && !retired.length) setView("live"); }, [view, retired.length]);
  /* v65 · How it works shows once there are packages; on a manuscript with none, `?how=1` is just day one */
  const how = howAsked && !dayOne && collectionsReady && msPkgs.length > 0;
  const wasHow = useRef(false);
  useLayoutEffect(() => {
    if (!routeActive || how === wasHow.current) return;
    wasHow.current = how;
    const sc = scroller();
    if (how) {
      /* arriving: from the top, focus on the way back (a shared link has no workspace position to return to) */
      if (!howFrom.current) howFrom.current = { y: 0, pushed: false };
      if (sc) sc.scrollTop = 0;
      backRef.current?.focus({ preventScroll: true });
    } else {
      /* returning: the workspace as it was (the open package is page state, kept), focus on "How it works" */
      const y = howFrom.current?.y ?? 0;
      howFrom.current = null;
      if (sc) sc.scrollTop = y;
      rootRef.current?.querySelector<HTMLElement>('[data-pk65="how"], [data-mex="how"], [data-mph="how"]')?.focus({ preventScroll: true });
    }
  }, [how, routeActive]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Escape leaves it last, after any drawer or picker (the escape stack orders them) */
  useEscapeLayer(routeActive && how, leaveHow, ESC_LEVEL.pageMode);
  const newFromHow = () => { leaveHow(); setDrawer({ m: "new" }); };

  /* the box bands' colours, read as Query letters reads them (the Dashboard's stage colours) */
  const bands = { "--ql7-blue": STAGE_COLOURS.full.bandRequested, "--ql7-sand": STAGE_COLOURS.queried.band, "--ql7-hero": STAGE_COLOURS.full.tint } as React.CSSProperties;

  return (
    <WorkspacePageGrid className="pk39-wpg" scrollLabel="Submission packages" masthead={null}>
      <div ref={rootRef} className={`pk43 pk62 pk63 pk65 ql5p ql5s ql6p ql7p ${PK65_MARGINS} ${MATERIALS_GROUND}${dayOne ? " k62--day1" : ""}`} style={bands}
        data-pk62="page" data-pk62-state={dayOne ? "day-one" : d.totals.sent ? "sent" : "nothing-sent"}>
        {/* v68: the workspace's h1 is the heading's (Pk68Head); on day one and How it works the hero's is the h1 */}
        {dayOne ? <Pk65Landing mode="day-one" onNew={() => setDrawer({ m: "new" })} /> : null}
        {how ? <Pk65Landing mode="how" onNew={newFromHow} onBack={leaveHow} backRef={backRef} /> : null}
        {!dayOne && msPkgs.length ? (
          <div className="pk65-ws" data-pk65="workspace" hidden={how}>
            {/* v69: the slim heading bar, first so it sticks for the page's whole length; it shows once the heading has gone */}
            <Pk69Slim onNew={() => setDrawer({ m: "new" })} />
            {/* v68: the heading, "My packages" and the tabs row; the workspace card is the tabs' panel */}
            <Pk68Head view={view} live={live.length} retired={retired.length} onView={onView} onHow={openHow} onNew={() => setDrawer({ m: "new" })} />
            <div className="pk68-card" data-pk62="desk" data-pk68="card" id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(view)}>
              {/* the hawk belongs to the card (decorative, not flipped: it faces the header's buttons) */}
              <img className="pk68-hk" src={HAWK_STANDING_FULL} alt="" data-pk68="hawk" />
              <Pk68List d={d} model={model} pkgs={listed} view={view} openId={current?.id ?? null} stamp={stamp}
                onOpen={(p) => open(p)} onNew={() => setDrawer({ m: "new" })} />
              <div className="pk68-work" data-pk62="work">
                <span className="k62-sr" aria-live="polite">{said}</span>
                {ci ? (
                  <Pk68Open model={model} d={d} act={act} i={ci} onScreen={routeActive && !how}
                    firstStep={firstStep && (firstStep.id === ci.p.id) ? firstStep.step : null}
                    numOf={(id) => versionNums.get(id) ?? null}
                    wordsOf={(id) => versionsAll.find((v) => v.id === id)?.wordCount ?? null}
                    agents={agentById}
                    onUse={(p) => void onChoose(p)} onBringBack={(p) => void onBringBack(p)}
                    onEdit={(p) => setDrawer({ m: "edit", id: p.id })} onCopy={(p) => void onCopy(p)} onRetire={(p) => void onRetire(p)}
                    onNewPiece={onNewPiece} onOpenMaterial={(k, id) => setMat({ m: "mat", kind: k, id })}
                    onGo={goPiece} onOpenQuery={(q) => openQueryPanel(q.id, "other")}
                    onOpenSyn={(id) => navigate({ pathname: "/materials/synopses", search: `?syn=${encodeURIComponent(id)}` })} />
                ) : null}
              </div>
            </div>
            <Pk67Perf d={d} model={model} pkgs={perfPkgs} openId={current?.id ?? null} onOpen={(p) => { open(p); toMine(p.id); }} />
          </div>
        ) : null}
      </div>
      <Pk26Drawer model={model} view={routeActive ? mat : null} go={setMat} onSeeQueries={goQueries} onOpenComps={goComps}
        onVersionMade={drawer?.m === "new" ? setMadeVersion : undefined} />
      <Pk62Drawer view={routeActive ? drawer : null} pkgOf={(id) => msPkgs.find((p) => p.id === id) ?? null} infoOf={d.info}
        onClose={() => { setDrawer(null); setWithVersion(null); setMadeVersion(null); }}
        newProps={{
          letters: jLetters, versions: jVersions, synopses: jSynopses, extras: model.extras, preVersion: withVersion,
          hidden: !!mat, madeVersion, onSave: onSaveNew, onAdd: act.addNamed,
          onNewVersion: () => setMat({ m: "newver", parentId: null }),
        }}
        onSave={act.save} onDelete={(p) => act.remove(p, d.info(p).sent)} onRetire={act.retire} />
    </WorkspacePageGrid>
  );
};

export default SubmissionPackages;
