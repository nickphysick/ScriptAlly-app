/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ══ Submission packages v63 (7 Dec; ref design-refs/submission-packages-v63/) ════════════════════════════════════════
 * The page on the Query letters / Versions parts. Top to bottom:
 *   the plain Materials header (MaterialsPageHeader) · the explainer card (ExplainerCard, closed per writer per device,
 *   as Query letters' is) · the desk: "Your packages" (Pk62List) beside the open package (Pk62Open) and, once it has gone out, "What came
 *   back" (Pk62Back) · "All your packages, side by side" (Pk62Table).
 *   Day one (no package at all): the plain header, no explainer card, and v62's day-one card (Pk62DayOne).
 * The root carries Query letters' classes (`ql5p ql5s ql6p ql7p`) and MATERIALS_MARGINS, as Versions' does.
 * ══ v62 (18 Nov) below: the rules, words, drawers and deep links are still v62's ══
 * Every rule and word is lib/packagesV62's; the data is usePk62's, joined from the packages model (usePk26Model).
 *
 * ⚠️ /manuscripts/packages REDIRECTS HERE with its query string (lib/packagesRoute), so every deep link still works:
 *    `?pkg={id}` opens that package (a retired one shows the retired list), `?tab=builder` and `?new=1` open New package
 *    (`&version={id}` puts that version in the package it makes), `?tab=tracking` scrolls to the table, and
 *    `?tab=let|syn|ver` opens that piece's list on the open package when it has not been sent.
 * ⚠️ OPEN TO ALL (D7). Nothing on this page reads the plan. v63 draws no founding writer's note and no Pro tag; the
 *    note's stored flag (todoPrefs.packages.foundingNoteHidden) and lib/packagesV41's code path are left for other readers.
 * ⚠️ EVERY WORKSPACE PAGE STAYS MOUNTED: every Escape layer and overlay here is gated on `routeActive`.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { WorkspacePageGrid } from "./shell/WorkspacePageGrid";
import { usePk26Model } from "./packages/v26/usePk26Model";
import { useScriptAllyDb } from "../lib/db";
import { libTabFromParam } from "../lib/packagesV38";
import { FIRST_BUTTON, NEW_BUTTON } from "../lib/packagesV62";
import { EXPLAINER_CARD, EXPLAINER_HEADING, EXPLAINER_LINE, PAGE_TITLE, packagesHeaderLine } from "../lib/packagesV63";
import { HAWK_STANDING } from "../lib/packagesV43";
import { closeExplainer, explainerClosed } from "../lib/explainerCard";
import { STAGE_COLOURS } from "../lib/stageColours";
import { MATERIALS_MARGINS } from "./materials/materialsMargins";
import { MaterialsPageHeader } from "./materials/MaterialsPageHeader";
import { ExplainerCard } from "./materials/ExplainerCard";
import type { SubmissionPackage } from "../types";
import { Pk26Drawer, type DrawerView as MatView } from "./packages/v26/Pk26Drawer";
import { usePk62 } from "./packages/v62/usePk62";
import { usePk62Actions } from "./packages/v62/usePk62Actions";
import { Pk62List } from "./packages/v62/Pk62List";
import { Pk62Open, type StepKey } from "./packages/v62/Pk62Open";
import { Pk62Back } from "./packages/v62/Pk62Back";
import { Pk62Table } from "./packages/v62/Pk62Table";
import { Pk62DayOne, Pk62How } from "./packages/v62/Pk62Story";
import { Pk62Drawer, type DrawerView } from "./packages/v62/Pk62Drawer";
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

export const SubmissionPackages: React.FC<{ active?: boolean; onNavigate?: (tab: string, sub?: string) => void }> = ({ active: routeActive = true }) => {
  const model = usePk26Model();
  const { activeMs, live, msPkgs, msId, collectionsReady, active } = model;
  const d = usePk62(model);
  const act = usePk62Actions(model);
  const location = useLocation();
  const navigate = useNavigate();

  /* v63 — the explainer card, closed per writer per device (lib/explainerCard), as Query letters' */
  const { currentUser } = useScriptAllyDb();
  const uid = currentUser?.id ?? null;
  const [cardClosed, setCardClosed] = useState(() => explainerClosed(EXPLAINER_CARD, uid));
  useEffect(() => { setCardClosed(explainerClosed(EXPLAINER_CARD, uid)); }, [uid]);
  const closeCard = () => { closeExplainer(EXPLAINER_CARD, uid); setCardClosed(true); };

  const [curId, setCurId] = useState<string | null>(null);
  const [showRetired, setShowRetired] = useState(false);
  const [drawer, setDrawer] = useState<DrawerView | null>(null);
  const [mat, setMat] = useState<MatView | null>(null);
  const [how, setHow] = useState(false);
  /** the list a package opens with: after New package, its version list; from a deep link, that piece's */
  const [firstStep, setFirstStep] = useState<{ id: string | null; step: StepKey } | null>(null);
  /** a version from Versions' "Add to a package" (`?new=1&version=`), put into the package New package makes */
  const [withVersion, setWithVersion] = useState<string | null>(null);
  const [stamp, setStamp] = useState(false);
  useEffect(() => { if (!stamp) return undefined; const t = window.setTimeout(() => setStamp(false), 600); return () => window.clearTimeout(t); }, [stamp]);

  const retired = useMemo(() => msPkgs.filter((p) => p.status === "Retired"), [msPkgs]);
  const going = active && live.some((p) => p.id === active.id) ? active : null;
  /* the open package: the one chosen (a retired one only while the retired list shows), else the one going out, else the first */
  const current = useMemo<SubmissionPackage | null>(() => {
    const chosen = msPkgs.find((p) => p.id === curId) ?? null;
    if (chosen && (chosen.status !== "Retired" || showRetired)) return chosen;
    return going ?? live[0] ?? (showRetired ? retired[0] ?? null : null);
  }, [msPkgs, curId, showRetired, going, live, retired]);
  const ci = current ? d.info(current) : null;

  /* a different manuscript is a different page */
  const lastMs = useRef(msId);
  useEffect(() => {
    if (lastMs.current && lastMs.current !== msId) { setCurId(null); setDrawer(null); setMat(null); setShowRetired(false); setFirstStep(null); }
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
  const part = (k: string) => rootRef.current?.querySelector<HTMLElement>(`[data-pk62="${k}"]`) ?? null;
  const toDesk = (focusRow: string | null) => {
    requestAnimationFrame(() => {
      part("desk")?.scrollIntoView({ block: "start", behavior: "auto" });
      if (focusRow) rootRef.current?.querySelector<HTMLElement>(`[data-pk62-row="${focusRow}"]`)?.focus({ preventScroll: true });
    });
  };
  const open = (p: SubmissionPackage) => {
    if (p.status === "Retired") setShowRetired(true);
    if (p.id !== current?.id) setFirstStep(null);
    setCurId(p.id);
  };

  /* ── deep links, read on every arrival ── */
  const [pending, setPending] = useState<{ pkg?: string; track?: boolean; step?: StepKey } | null>(null);
  useEffect(() => {
    if (!routeActive) return;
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
      toDesk(null);
    } else if (pending.step && current) setFirstStep({ id: current.id, step: pending.step });
    if (pending.track) part("table")?.scrollIntoView({ block: "start" });
    setPending(null);
  }, [pending, msPkgs]); // eslint-disable-line react-hooks/exhaustive-deps

  const goQueries = (ids: string[]) => navigate({ pathname: "/queries", search: ids.length ? `?ids=${encodeURIComponent(ids.join(","))}` : "" });
  const goComps = () => navigate("/manuscripts/comps");
  const onChoose = async (p: SubmissionPackage) => { if (await act.useForNew(p)) { setCurId(p.id); setStamp(true); } };
  const onCopy = async (p: SubmissionPackage) => {
    const id = await act.copy(p);
    if (id) { setShowRetired(false); setCurId(id); setFirstStep(null); toDesk(null); }
  };
  const onCreate = async (x: { name: string; note: string; icon: SubmissionPackage["icon"] & string }) => {
    const id = await act.create(x);
    if (!id) return false;
    setCurId(id);
    const v = withVersion && model.versionRows.some((r) => r.id === withVersion) ? withVersion : null;
    setWithVersion(null);
    if (v) {
      const made = { id, queryLetterVersionId: "", synopsisVersionId: "", bookVersionId: "" } as SubmissionPackage;
      await model.putPiece(made, "ver", v);
      setFirstStep({ id, step: "let" });
    } else setFirstStep({ id, step: "ver" });
    toDesk(null);
    return true;
  };
  const onNewPiece = (k: StepKey) => setMat(k === "ver" ? { m: "newver", parentId: null } : { m: "newmat", kind: k });

  /* §5.7 · DAY ONE: the manuscript has no package at all (only once every collection has answered) */
  const dayOne = !!activeMs && collectionsReady && msPkgs.length === 0;
  const out = live.filter((p) => d.info(p).counts.sent > 0).length;
  const line = activeMs && collectionsReady ? packagesHeaderLine(live.length, out, activeMs.title) : null;
  const showCard = !dayOne && collectionsReady && msPkgs.length > 0 && !cardClosed;
  /* the box bands' colours, read as Query letters reads them (the Dashboard's stage colours) */
  const bands = { "--ql7-blue": STAGE_COLOURS.full.bandRequested, "--ql7-sand": STAGE_COLOURS.queried.band, "--ql7-hero": STAGE_COLOURS.full.tint } as React.CSSProperties;

  return (
    <WorkspacePageGrid className="pk39-wpg" scrollLabel="Submission packages" masthead={null}>
      <div ref={rootRef} className={`pk43 pk62 pk63 ql5p ql5s ql6p ql7p ${MATERIALS_MARGINS}${dayOne ? " k62--day1" : ""}`} style={bands}
        data-pk62="page" data-pk62-state={dayOne ? "day-one" : d.totals.sent ? "sent" : "nothing-sent"}>
        <MaterialsPageHeader title={PAGE_TITLE} line={line} attrs={{ "data-pk62": "header" }}
          primary={collectionsReady ? { label: msPkgs.length ? NEW_BUTTON : FIRST_BUTTON, onClick: () => setDrawer({ m: "new" }), probe: "new" } : null}
          secondary={!dayOne && msPkgs.length && cardClosed ? { label: "How it works", onClick: () => setHow(true), probe: "how" } : null} />
        {showCard ? (
          <ExplainerCard label="What packages are for" heading={EXPLAINER_HEADING} line={EXPLAINER_LINE}
            art={{ src: HAWK_STANDING }} onHow={() => setHow(true)} onClose={closeCard} />
        ) : null}
        {dayOne ? <Pk62DayOne /> : msPkgs.length ? (
          <>
            <div className="k62-desk" data-pk62="desk">
              <Pk62List d={d} live={live} retired={retired} showRetired={showRetired} openId={current?.id ?? null} stamp={stamp}
                onShowRetired={(on) => { setShowRetired(on); if (!on && current?.status === "Retired") setCurId(null); }}
                onOpen={(p) => open(p)} onNew={() => setDrawer({ m: "new" })} />
              <div className="k62-stack" data-pk62="work">
                <span className="k62-sr" aria-live="polite">{said}</span>
                {ci ? <>
                  <Pk62Open model={model} d={d} act={act} i={ci} onScreen={routeActive}
                    firstStep={firstStep && (firstStep.id === ci.p.id) ? firstStep.step : null}
                    onEdit={(p) => setDrawer({ m: "edit", id: p.id })} onCopy={(p) => void onCopy(p)} onNewPiece={onNewPiece}
                    onOpenMaterial={(k, id) => setMat({ m: "mat", kind: k, id })} />
                  <Pk62Back d={d} i={ci} onCopy={(p) => void onCopy(p)} onSeeQueries={goQueries} />
                </> : null}
              </div>
            </div>
            <Pk62Table d={d} pkgs={msPkgs} onOpen={(p) => { open(p); toDesk(p.id); }} />
          </>
        ) : null}
      </div>
      <Pk26Drawer model={model} view={routeActive ? mat : null} go={setMat} onSeeQueries={goQueries} onOpenComps={goComps} />
      <Pk62Drawer view={routeActive ? drawer : null} pkgOf={(id) => msPkgs.find((p) => p.id === id) ?? null} infoOf={d.info} onClose={() => setDrawer(null)}
        onCreate={onCreate} onSave={act.save} onDelete={(p) => act.remove(p, d.info(p).sent)} onRetire={act.retire} />
      <Pk62How open={routeActive && how} onClose={() => setHow(false)} />
    </WorkspacePageGrid>
  );
};

export default SubmissionPackages;
