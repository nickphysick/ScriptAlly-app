/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 (9 Dec; ref design-refs/packages-synopses-v69/, the Synopses tab: `renderSyn`, `yList`, `yDetail`) — the
 * Materials page for synopses, built from the Submission packages v68/v69 parts and styles (the same root classes, so
 * pk68.css and pk67.css draw it): the heading with "+ New synopsis", "My synopses" over the Live / Retired tabs, one
 * workspace card (the list of cards beside the open synopsis), the slim heading bar (packages/v69/Pk69Slim) once the
 * heading has scrolled away, and Synopsis performance under the card.
 *
 * Every figure is lib/synopsesV1's (queriesWithPiece, countsOf, verdictOf, mostAskedForMore — Package performance's own);
 * every write is the app's existing material path (usePk26Model: addMaterial, saveMaterial, putAwayMat, bringBack).
 * No "How it works": its copy and pictures do not exist for synopses (brief G; STEP0).
 * The hawk is the Query letters page's (EXPLAINER_ART), in the place the Packages page's hawk stands (pk68.css `.pk68-hk`).
 * `?syn={id}` opens that synopsis (a retired one on the Retired tab); `?new=1` opens New.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { WorkspacePageGrid } from "../shell/WorkspacePageGrid";
import { usePk26Model } from "../packages/v26/usePk26Model";
import { usePk62 } from "../packages/v62/usePk62";
import { PK65_MARGINS } from "../packages/v65/pk65Margins";
import { Pk69Slim } from "../packages/v69/Pk69Slim";
import { Kv, Ring } from "../packages/v68/Pk68Open";
import { groupsOf } from "../packages/v68/Pk68List";
import { M62 } from "../packages/v62/Pk62Icons";
import { Pic } from "../packages/v26/icons";
import { I6 } from "../letters/v6/LettersV6";
import { AgentDisc, StagePill } from "../letters/v5/LettersV5";
import { GROUP_STAGE } from "../packages/v63/Pk63Chart";
import { STAGE_COLOURS } from "../../lib/stageColours";
import { RESULT_GROUPS, RESULT_LABEL, resultBarLabel, sortQueries, type SortKey } from "../../lib/queryLetters";
import { askedOfSent } from "../../lib/packagesV63";
import { CAME_HEADING, QUERIES_HEADING, agentsLine, repliedLine } from "../../lib/packagesV65";
import { BRING_BACK, COPY, EDIT, IN_USE, OPEN, RETIRE, RETIRED, VERDICT_GROUP } from "../../lib/packagesV68";
import { TAB_LABEL } from "../../lib/packagesV67";
import { perfContents } from "../../lib/packagesV67";
import { iconOf } from "../../lib/packagesV26";
import type { ListView } from "../../lib/packagesV64";
import { agentPrimary, agentSecondary } from "../../lib/agentDisplay";
import { dayMonth } from "../../lib/dates";
import { dayOfStored } from "../../lib/versionsV2";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { ComponentType, type Agent, type Query, type SubmissionPackage } from "../../types";
import * as Y from "../../lib/synopsesV1";
import { useScriptAllyDb } from "../../lib/db";
import { Syn1Perf } from "./Syn1Perf";
import { EXPLAINER_ART } from "../letters/QueryLettersPage";
import { Syn1Drawer, type SynDrawer } from "./Syn1Drawer";
import { MI, Shelf, ShelfCard, ShelfGrid, ShelfLink, ShelfOpen, type ShelfHost } from "../materials/library/Shelf";
import { retiredLink, synCardExtra } from "../../lib/materialsLibrary";
import "../packages/v26/pk40.generated.css";
import "../packages/v26/pk26.css";
import "../packages/v41/pk41.css";
import "../letters/queryLetters.css";
import "../letters/v5/qlv5.css";
import "../letters/v6/qlv6.css";
import "../letters/v7/qlv7.css";
import "../packages/v43/pk43.css";
import "../packages/v62/pk62.css";
import "../packages/v63/pk63.css";
import "../packages/v65/pk65.css";
import "../packages/v67/pk67.css";
import "../packages/v68/pk68.css";
import "../packages/v70/pk70.css";
import "./syn1.css";

/** Query letters' hawk (Y3, until the synopses' own artwork exists) */
export const SYN_HAWK = EXPLAINER_ART;
const tabId = (v: ListView) => `syn1-tab-${v}`;
const PANEL_ID = "syn1-panel";
const HELP_FILE = I6.file;

/**
 * Materials shelves v1 (11 Dec; brief 2): with `shelf`, this page draws the Synopses SHELF of the Materials page
 * (`/materials/library`) — the live synopses' count, their cards, the open synopsis in place — through its own rows
 * (lib/synopsesV1 `synRows`), writers and slide-in, unchanged. Without it, the page is as it was (now unrouted).
 */
export const SynopsesPage: React.FC<{ active?: boolean; shelf?: ShelfHost }> = ({ active: routeActive = true, shelf }) => {
  const model = usePk26Model();
  const d = usePk62(model);
  const { activeMs, msId, msPkgs, msQueries, collectionsReady } = model;
  const location = useLocation();
  const navigate = useNavigate();

  const { versions } = useScriptAllyDb();
  const synDocs = useMemo(() => versions.filter((v) => v.manuscriptId === msId && v.componentType === ComponentType.SYNOPSIS), [versions, msId]);
  /* usePk62's own row lookup, word for word */
  const rowOf = useCallback((q: Pick<Query, "status">) => model.rowsById.get((q as Query).id), [model.rowsById]);
  const rows = useMemo(() => Y.synRows({ synopses: synDocs, packages: msPkgs, queries: msQueries, ctx: model.pieceCtx, activePackageId: activeMs?.activePackageId, rowOf }),
    [synDocs, msPkgs, msQueries, model.pieceCtx, activeMs?.activePackageId, rowOf]);
  const agentById = useMemo(() => new Map((model.agents as Agent[]).map((a) => [a.id, a])), [model.agents]);

  const [view, setView] = useState<ListView>("live");
  const [curId, setCurId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<SynDrawer | null>(null);
  const live = rows.filter((r) => !r.retired), ret = rows.filter((r) => r.retired);
  const listed = view === "ret" ? ret : live;
  /* on the Materials page nothing is open until a card is chosen */
  const cur = listed.find((r) => r.id === curId) ?? (shelf ? null : listed[0] ?? null);
  useEffect(() => { if (view === "ret" && !ret.length) setView("live"); }, [view, ret.length]);
  /* a different manuscript is a different page */
  const lastMs = useRef(msId);
  useEffect(() => { if (lastMs.current && lastMs.current !== msId) { setCurId(null); setView("live"); setDrawer(null); } lastMs.current = msId; }, [msId]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const open = (id: string, toTop = false) => {
    const r = rows.find((x) => x.id === id);
    if (!r) return;
    setView(r.retired ? "ret" : "live");
    setCurId(id);
    /* on the Materials page: the shelf unfolds and the synopsis, open in place, comes into view */
    if (shelf) {
      shelf.reveal();
      if (toTop) requestAnimationFrame(() => requestAnimationFrame(() => {
        document.getElementById("shelf-synopses")?.querySelector<HTMLElement>('[data-msh="open"]')?.scrollIntoView({ block: "start", behavior: "auto" });
      }));
      return;
    }
    if (toTop) requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLElement>('[data-syn1="mine"]')?.scrollIntoView({ block: "start", behavior: "auto" });
      rootRef.current?.querySelector<HTMLElement>(`[data-syn1-row="${id}"]`)?.focus({ preventScroll: true });
    });
  };

  /* ── deep links, read on every arrival: ?syn={id}, ?new=1 ── */
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    if (!routeActive) return;
    const q = new URLSearchParams(location.search);
    /* on the Materials page `?new=` is the page's own (it bumps `shelf.addSignal`) */
    if (!shelf && q.get("new") === "1") setDrawer({ m: "new" });
    const s = q.get("syn");
    if (s) setPending(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, routeActive]);
  useLayoutEffect(() => {
    if (!pending || !rows.some((r) => r.id === pending)) return;
    open(pending, true);
    setPending(null);
  }, [pending, rows]); // eslint-disable-line react-hooks/exhaustive-deps

  /* the Materials page's "+ Add material" and `?new=synopses` ask for a new synopsis */
  const addSignal = shelf?.addSignal ?? 0;
  useEffect(() => { if (addSignal > 0) setDrawer({ m: "new" }); }, [addSignal]);

  const rowFor = (id: string) => model.synopsesAll.find((m) => m.id === id) ?? null;
  const onCopy = async (r: Y.SynRow) => {
    const m = rowFor(r.id);
    if (!m) return;
    await model.saveMaterial(m, { name: m.name, summary: m.summary, text: m.text, compIds: null }, "new");
  };
  const onRetire = async (r: Y.SynRow) => { const m = rowFor(r.id); if (m && r.canRetire) await model.putAwayMat(m); };
  const onBringBack = async (r: Y.SynRow) => { const m = rowFor(r.id); if (m) { await model.bringBack(m); setView("live"); setCurId(r.id); } };
  const onView = (v: ListView) => { if (v !== view) { setView(v); setCurId(null); } };
  const goPackage = (p: SubmissionPackage) => navigate({ pathname: "/queries/packages", search: `?pkg=${encodeURIComponent(p.id)}` });

  const tabs: ListView[] = ret.length ? ["live", "ret"] : ["live"];
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const onTabKey = (e: React.KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key) || tabs.length < 2) return;
    e.preventDefault();
    const to = view === "live" ? "ret" : "live";
    onView(to);
    tabsRef.current?.querySelector<HTMLElement>(`#${tabId(to)}`)?.focus();
  };
  const bands = { "--ql7-blue": STAGE_COLOURS.full.bandRequested, "--ql7-sand": STAGE_COLOURS.queried.band, "--ql7-hero": STAGE_COLOURS.full.tint } as React.CSSProperties;
  const ready = !!activeMs && collectionsReady;

  /* ── Materials shelves v1: the shelf ── */
  const drawerEl = (
    <Syn1Drawer view={routeActive ? drawer : null} model={model} rows={rows} versionsOf={(id) => model.synopsesAll.find((m) => m.id === id) ?? null}
      onClose={() => setDrawer(null)} onMade={(id) => { setView("live"); setCurId(id); }} />
  );
  /* the synopsis, in place: the Synopses page's own open view (SynOpen), in its own card's frame */
  const openEl = !shelf ? null : cur && ready ? (
            <ShelfOpen k="synopses" id={cur.id} name={cur.name} onClose={() => setCurId(null)}>
              <div className="pk43 pk62 pk63 pk65 syn1 msh-syn" style={bands}>
                <div className="pk68-card msh-card1" data-syn1="card">
                  <div className="pk68-work" data-syn1="work">
                    <SynOpen r={cur} d={d} agents={agentById} rowsById={model.rowsById} activeId={activeMs?.activePackageId ?? null}
                      onEdit={() => setDrawer({ m: "edit", id: cur.id })} onCopy={() => void onCopy(cur)} onRetire={() => void onRetire(cur)}
                      onBringBack={() => void onBringBack(cur)} onPackage={goPackage} />
                  </div>
                </div>
              </div>
            </ShelfOpen>
          ) : null;
  if (shelf) {
    return (
      <>
        <Shelf k="synopses" count={ready ? live.length : null} open={shelf.open} onToggle={shelf.onToggle}>
          {/* Materials fixes v2 (A4): the grid ends with the ghost add card; with no live synopses it shows the card alone */}
          {ready ? (
            <ShelfGrid label={Y.LIST_LABEL.live} add={{ k: "synopses", onAdd: () => setDrawer({ m: "new" }) }}>
              {/* every figure is synRows': words (wordsLine), pkgs, counts.sent */}
              {live.map((r) => (
                <ShelfCard key={r.id} k="synopses" id={r.id} icon={MI.synopses} name={r.name} sub={Y.wordsLine(r.words)}
                  extra={synCardExtra(r.pkgs.length, r.counts.sent)}
                  selected={view === "live" && r.id === cur?.id} onSelect={() => (view === "live" && r.id === cur?.id ? setCurId(null) : open(r.id, true))} />
              ))}
            </ShelfGrid>
          ) : null}
          {view === "live" ? openEl : null}
          {/* the retired synopses, at the shelf's foot, opened in place; a retired one opens with its Bring back */}
          {ready && ret.length ? (
            <div className="msh-ret" data-msh="retired" data-k="synopses">
              <ShelfLink probe="retired-toggle" expanded={view === "ret"} onClick={() => { setView(view === "ret" ? "live" : "ret"); setCurId(null); }}>{retiredLink("synopses", ret.length)}</ShelfLink>
              {view === "ret" ? (
                <ShelfGrid label={Y.LIST_LABEL.ret}>
                  {ret.map((r) => (
                    <ShelfCard key={r.id} k="synopses" id={r.id} icon={MI.synopses} name={r.name} sub={Y.wordsLine(r.words)}
                      extra={synCardExtra(r.pkgs.length, r.counts.sent)}
                      selected={r.id === cur?.id} onSelect={() => (r.id === cur?.id ? setCurId(null) : open(r.id, true))} />
                  ))}
                </ShelfGrid>
              ) : null}
              {view === "ret" ? openEl : null}
            </div>
          ) : null}
        </Shelf>
        {drawerEl}
      </>
    );
  }

  return (
    <WorkspacePageGrid className="pk39-wpg" scrollLabel="Synopses" masthead={null}>
      <div ref={rootRef} className={`pk43 pk62 pk63 pk65 ql5p ql5s ql6p ql7p syn1 ${PK65_MARGINS}`} style={bands} data-syn1="page" data-pk62="page">
        <div className="pk65-ws" data-pk65="workspace">
          <Pk69Slim title={Y.PAGE_TITLE} newLabel={Y.NEW_BUTTON} onNew={() => setDrawer({ m: "new" })} />
          <header className="pk68-top" data-pk68="top" data-syn1="top">
            <h1 className="pk68-h1" data-syn1="h1">{Y.PAGE_TITLE}</h1>
            <p className="pk68-sub" data-syn1="sub">{Y.PAGE_SUB}</p>
            <button type="button" className="pk68-btn is-p is-lg" data-syn1="new" onClick={() => setDrawer({ m: "new" })}>{Y.NEW_BUTTON}</button>
          </header>
          <h2 className="pk68-h2" data-syn1="mine">{Y.MINE_HEADING}</h2>
          <div className="pk68-tr" data-syn1="tabs-row">
            <div ref={tabsRef} className="pk68-tabs" role="tablist" aria-label={Y.TABS_LABEL} onKeyDown={onTabKey}>
              {tabs.map((v) => (
                <button key={v} id={tabId(v)} type="button" role="tab" aria-selected={view === v} aria-controls={PANEL_ID} tabIndex={view === v ? 0 : -1}
                  data-syn1="tab" data-k={v} onClick={() => onView(v)}>
                  {TAB_LABEL[v]}<span>{v === "live" ? live.length : ret.length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="pk68-card" data-syn1="card" id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(view)}>
            <img className="pk68-hk" src={SYN_HAWK} alt="" data-syn1="hawk" />
            <div className="pk68-lp" data-syn1="list-pane">
              <div className="pk68-li" role="group" aria-label={Y.LIST_LABEL[view]} data-syn1="list">
                {listed.map((r) => {
                  const on = r.id === cur?.id;
                  const st = Y.cardState(r.written, r.counts.sent);
                  const g = st === "sent" ? groupsOf(r.queries, model.rowsById) : null;
                  return (
                    <button key={r.id} type="button" className="pk68-row" data-syn1-row={r.id} data-state={st} aria-pressed={on} onClick={() => open(r.id)}>
                      <span className={`pk68-ic${on ? " on" : ""}`} aria-hidden="true">{HELP_FILE}</span>
                      <span className="pk68-rt">
                        <span className="pk68-rn"><b data-syn1="card-name">{r.name}</b></span>
                        <em className="pk68-has" data-syn1="card-line">{Y.cardLine(r.words, r.pkgs.length)}</em>
                        <span className="pk68-rst">
                          {g ? (
                            <span className="pk68-mini" role="img" aria-label={resultBarLabel(g)} data-syn1="mini-bar">
                              {RESULT_GROUPS.filter((k) => g[k] > 0).map((k) => <i key={k} data-g={k} style={{ flex: g[k], background: STAGE_COLOURS[GROUP_STAGE[k]].band }} />)}
                            </span>
                          ) : null}
                          <span className={`pk68-rl${st === "sent" ? "" : st === "unwritten" ? " is-need" : " is-wait"}`} data-syn1="card-status">
                            {st === "sent" ? askedOfSent(r.counts.asked, r.counts.sent) : st === "unwritten" ? Y.NOT_WRITTEN : Y.NOT_SENT}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
                {view === "live" ? (
                  <button type="button" className="pk68-new" data-syn1="list-new" onClick={() => setDrawer({ m: "new" })}>
                    <span aria-hidden="true">+</span>{Y.NEW_BUTTON.replace(/^\+ /, "")}
                  </button>
                ) : null}
              </div>
            </div>
            <div className="pk68-work" data-syn1="work">
              {cur && ready ? (
                <SynOpen r={cur} d={d} agents={agentById} rowsById={model.rowsById} activeId={activeMs?.activePackageId ?? null}
                  onEdit={() => setDrawer({ m: "edit", id: cur.id })} onCopy={() => void onCopy(cur)} onRetire={() => void onRetire(cur)}
                  onBringBack={() => void onBringBack(cur)} onPackage={goPackage} />
              ) : null}
            </div>
          </div>
          <Syn1Perf rows={rows} rowsById={model.rowsById} agents={agentById} openId={cur?.id ?? null} onOpen={(id) => open(id, true)} />
        </div>
      </div>
      {drawerEl}
    </WorkspacePageGrid>
  );
};

/** The open synopsis (the reference's `yDetail`), in the open package's parts (pk68.css). */
const SynOpen: React.FC<{
  r: Y.SynRow;
  d: ReturnType<typeof usePk62>;
  agents: ReadonlyMap<string, Agent>;
  rowsById: Parameters<typeof groupsOf>[1];
  activeId: string | null;
  onEdit: () => void; onCopy: () => void; onRetire: () => void; onBringBack: () => void;
  onPackage: (p: SubmissionPackage) => void;
}> = ({ r, d, agents, rowsById, activeId, onEdit, onCopy, onRetire, onBringBack, onPackage }) => {
  const c = r.counts;
  const groups = useMemo(() => groupsOf(r.queries, rowsById), [r.queries, rowsById]);
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "status", d: 1 });
  const onSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, d: (s.d === 1 ? -1 : 1) } : { k, d: 1 }));
  const qs = sortQueries(r.queries, sort.k, sort.d, (q) => agentPrimary(agents.get(q.agentId)));
  const vg = r.verdict ? STAGE_COLOURS[GROUP_STAGE[VERDICT_GROUP[r.verdict.kind]]] : null;
  const paras = r.text.split(/\n\s*\n|\n/).map((s) => s.trim()).filter(Boolean);
  return (
    <article className="pk68-op" data-syn1="open" data-id={r.id} aria-labelledby={`syn1-name-${r.id}`}>
      <header className="pk68-dh" data-syn1="head">
        <div className="pk68-dh-1">
          <h2 className="pk68-name" id={`syn1-name-${r.id}`} data-syn1="name">{r.name}</h2>
          {r.retired ? <span className="pk68-badge is-r" data-syn1="retired-pill">{RETIRED}</span> : null}
        </div>
        <div className="pk68-da" data-syn1="buttons">
          {r.retired ? <button type="button" className="pk68-btn is-p" data-syn1="bring-back" onClick={onBringBack}>{BRING_BACK}</button> : (
            <>
              <button type="button" className="pk68-btn" data-syn1="edit" onClick={onEdit}>{I6.pen}{EDIT}</button>
              <button type="button" className="pk68-btn" data-syn1="copy" onClick={onCopy}><M62 k="copy" />{COPY}</button>
              {r.canRetire ? <button type="button" className="pk68-btn" data-syn1="retire" onClick={onRetire}>{I6.box}{RETIRE}</button> : null}
            </>
          )}
        </div>
      </header>

      <section className="pk68-sec" data-syn1="text-sec" aria-labelledby={`syn1-t-${r.id}`}>
        <div className="pk68-sh"><h3 id={`syn1-t-${r.id}`}>{Y.TEXT_HEADING}</h3><span data-syn1="text-line">{r.words ? Y.wordsLine(r.words) : ""}</span></div>
        {r.written ? (
          <>
            <div className="syn1-read" data-syn1="read">
              {r.fileName && !paras.length ? <p data-syn1="file">{r.fileName}</p> : paras.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            {r.locked ? (
              <p className="pk68-note" data-syn1="lock-line"><M62 k="lock" /><span>{Y.LOCK_LINE}</span>
                {r.retired ? null : <button type="button" className="pk68-a" data-syn1="lock-copy" onClick={onCopy}>{Y.LOCK_COPY}</button>}</p>
            ) : null}
          </>
        ) : (
          <div className="syn1-empty" data-syn1="empty">
            <p>{Y.EMPTY_TEXT}</p>
            {r.retired ? null : <button type="button" className="pk68-btn is-p" data-syn1="write" onClick={onEdit}>{Y.WRITE_BUTTON}</button>}
          </div>
        )}
      </section>

      <section className="pk68-sec" data-syn1="pkgs-sec" aria-labelledby={`syn1-p-${r.id}`}>
        <div className="pk68-sh"><h3 id={`syn1-p-${r.id}`}>{Y.PKGS_HEADING}</h3><span data-syn1="pkgs-line">{Y.pkgsCount(r.pkgs.length)}</span></div>
        {r.pkgs.length ? (
          <dl className="pk68-dl" data-syn1="pkgs">
            {r.pkgs.map((p) => {
              const i = d.info(p);
              return (
                <Kv key={p.id} k="pkg" icon={<Pic ic={iconOf(p)} cls="k62-pic" />} label={perfContents(i?.letter?.name ?? null, i?.version?.name ?? null)}
                  link={<button type="button" className="pk68-a" data-syn1="pkg-open" data-id={p.id} onClick={() => onPackage(p)}>{OPEN}</button>}>
                  <b data-syn1="pkg-name">{p.packageName}</b>
                  {activeId === p.id && p.status !== "Retired" ? <span className="pk68-badge" data-syn1="pkg-in-use">{IN_USE}</span> : null}
                  {p.status === "Retired" ? <span className="pk68-badge is-r" data-syn1="pkg-retired">{RETIRED}</span> : null}
                </Kv>
              );
            })}
          </dl>
        ) : <p className="pk68-none" data-syn1="no-pkgs">{Y.NO_PKGS}</p>}
      </section>

      <section className="pk68-sec" data-syn1="came" aria-labelledby={`syn1-c-${r.id}`}>
        <h3 id={`syn1-c-${r.id}`}>{CAME_HEADING}</h3>
        {c.sent ? (
          <div className="pk68-res" data-syn1="hero" data-sent={c.sent} data-more={c.asked}>
            <Ring groups={groups} sent={c.sent} asked={c.asked} />
            <div className="pk68-rm">
              <p className="pk68-hl" data-syn1="stmt"><b>{c.asked} of {c.sent}</b> asked for more</p>
              <p className="pk68-hs">{repliedLine(c.replied, c.waiting)}</p>
              {r.verdict && vg ? <span className="pk68-vd" data-syn1="verdict" data-kind={r.verdict.kind} style={{ background: vg.tint, boxShadow: `inset 0 0 0 1px ${vg.edge}` }}>{r.verdict.heading}</span> : null}
            </div>
            <ul className="pk68-lg" data-syn1="legend">
              {RESULT_GROUPS.map((g) => (
                <li key={g} className={groups[g] ? undefined : "z0"} data-g={g} data-n={groups[g]}>
                  <i style={{ background: STAGE_COLOURS[GROUP_STAGE[g]].band }} /><b>{groups[g]}</b><span>{RESULT_LABEL[g]}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : <p className="pk68-none" data-syn1="unsent">{r.written ? Y.NOT_GONE : Y.WRITE_FIRST}</p>}
      </section>

      {c.sent ? (
        <section className="pk68-sec" data-syn1="queries" aria-labelledby={`syn1-q-${r.id}`}>
          <div className="pk68-sh"><h3 id={`syn1-q-${r.id}`}>{QUERIES_HEADING}</h3><span>{agentsLine(c.sent)}</span></div>
          <div className="pk68-qt">
            <div className="pk68-qrow pk68-th">
              {([["agent", "Agent", ""], ["status", "Status", ""], ["sent", "Sent", "r"]] as const).map(([k, label, cls]) => {
                const on = sort.k === k;
                return (
                  <button key={k} type="button" className={`pk68-thb${cls ? ` ${cls}` : ""}`} data-k={k} data-on={on ? (sort.d > 0 ? "asc" : "desc") : undefined}
                    aria-label={`Sort by ${label.toLowerCase()}`} onClick={() => onSort(k)}>
                    {label}<i className={`ql6-ar${on ? " on" : ""}${on && sort.d < 0 ? " up" : ""}`} aria-hidden="true">{I6.down}</i>
                  </button>
                );
              })}
            </div>
            <div>
              {qs.map((q) => {
                const a = agents.get(q.agentId);
                const day = dayOfStored(q.dateSent);
                return (
                  <div key={q.id} className="pk68-qrow" data-syn1="qrow" data-id={q.id}>
                    <button type="button" className="pk68-ag" onClick={() => openQueryPanel(q.id, "other")}>
                      <AgentDisc agent={a} size={28} />
                      <b>{agentPrimary(a) || "An agent no longer on file"}</b>{agentSecondary(a) ? <em>{agentSecondary(a)}</em> : null}
                    </button>
                    <span className="pk68-st"><StagePill status={q.status} /></span>
                    <span className="pk68-qd">{day ? dayMonth(`${day}T12:00:00Z`) : ""}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  );
};
