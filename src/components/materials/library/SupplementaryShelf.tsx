/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1; brief 2) — the Supplementary materials shelf: the
 * manuscript's named extras (`Manuscript.extras`, read through lib/packagesV26 `extrasOf`), which packages send by id if
 * an agent asks for more.
 *
 * ⚠️ THE MANUSCRIPT IS THE PACKAGES PAGE'S (packages/v4/usePackagesModel): the stored active id, else the first. This
 *    shelf does NOT call usePk26Model — the Synopses shelf on the same page already does, and that hook runs the
 *    one-time otherMaterials migration, which must not run twice at once.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { extrasOf } from "../../../lib/packagesV26";
import type { Agent, Manuscript, PackageExtra, Query, SubmissionPackage } from "../../../types";
import { buildRows } from "../../../lib/analytics";
import { countsOf } from "../../../lib/packagesV62";
import { EMPTY_TEXT } from "../../../lib/synopsesV1";
import {
  EDIT, SUP_DOING, SUP_FILE_KEPT, SUP_NOT_GONE, SUP_NO_PKGS, SUP_PKGS_HEADING, SUP_PKG_SENDS, SUP_TEXT_HEADING,
  supCardExtra, supCardSub, supPackages, supQueries, supWentOut,
} from "../../../lib/supplementary";
import { MI, Shelf, ShelfCard, ShelfGrid, ShelfOpen, type ShelfHost } from "./Shelf";
import { SupDrawer, type SupView } from "./SupDrawer";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

export const SupplementaryShelf: React.FC<{ shelf: ShelfHost }> = ({ shelf }) => {
  const { manuscripts, packages, queries, activities, agents, collectionsReady } = useScriptAllyDb();
  const location = useLocation();
  const activeMs: Manuscript | null = useMemo(() => {
    let id: string | null = null;
    try { id = localStorage.getItem(ACTIVE_MS_KEY); } catch { /* private mode */ }
    return manuscripts.find((m) => m.id === id) ?? manuscripts[0] ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manuscripts, location.key]);
  const extras = useMemo(() => extrasOf(activeMs), [activeMs]);
  const msPkgs = useMemo(() => packages.filter((p) => p.manuscriptId === activeMs?.id), [packages, activeMs]);
  const ready = collectionsReady && !!activeMs;
  const [selId, setSelId] = useState<string | null>(null);
  const sel = selId && extras.some((x) => x.id === selId) ? selId : null;
  const selX = sel ? extras.find((x) => x.id === sel) ?? null : null;
  /* the open one's queries and their answers: Submission packages' own rule and counts (packagesV62 countsOf) */
  const msQueries = useMemo(() => (queries as Query[]).filter((q) => q.manuscriptId === activeMs?.id), [queries, activeMs]);
  const rowsById = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const toOpen = () => requestAnimationFrame(() => requestAnimationFrame(() =>
    document.getElementById("shelf-supplementary")?.querySelector<HTMLElement>('[data-msh="open"]')?.scrollIntoView({ block: "nearest", behavior: "auto" })));
  const select = (id: string) => {
    if (id === sel) { setSelId(null); return; }
    setSelId(id);
    toOpen();
  };
  /* the add and edit panel (SupDrawer); "+ Add material" and ?new=supplementary bump the page's addSignal */
  const [drawer, setDrawer] = useState<SupView | null>(null);
  const addSignal = shelf.addSignal;
  useEffect(() => { if (addSignal > 0 && activeMs) setDrawer({ m: "new" }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [addSignal]);
  /* saving opens the item on its shelf: the shelf unfolds, the card is chosen, the open view comes into view */
  const onSaved = (id: string) => { shelf.reveal(); setSelId(id); toOpen(); };

  return (
    <>
    <Shelf k="supplementary" count={ready ? extras.length : null} open={shelf.open} onToggle={shelf.onToggle}>
      {/* Materials fixes v2 (A4): the grid ends with the ghost add card; with nothing saved it shows the card alone */}
      {ready ? (
        <ShelfGrid label="Your supplementary materials" add={{ k: "supplementary", onAdd: () => setDrawer({ m: "new" }) }}>
          {/* in the manuscript's own order; the packages are those whose extraIds hold it (lib/supplementary supPackages) */}
          {extras.map((x) => (
            <ShelfCard key={x.id} k="supplementary" id={x.id} icon={MI.supplementary} name={x.name} sub={supCardSub(x)}
              extra={supCardExtra(supPackages(x.id, msPkgs).length)}
              selected={x.id === sel} onSelect={() => select(x.id)} />
          ))}
        </ShelfGrid>
      ) : null}
      {ready && selX ? (
        <ShelfOpen k="supplementary" id={selX.id} name={selX.name} onClose={() => setSelId(null)}>
          <SupOpen x={selX} pkgs={supPackages(selX.id, msPkgs)} counts={countsOf(supQueries(selX.id, msPkgs, msQueries), (q) => rowsById.get((q as Query).id))} onEdit={() => setDrawer({ m: "edit", id: selX.id })} />
        </ShelfOpen>
      ) : null}
    </Shelf>
    {activeMs ? <SupDrawer view={drawer} ms={activeMs} extras={extras} pkgs={msPkgs} onClose={() => setDrawer(null)} onSaved={onSaved} /> : null}
    </>
  );
};

/** The open supplementary material (the reference's `desk` for `sup`): its text, the packages that send it, how it's doing. */
const SupOpen: React.FC<{
  x: PackageExtra;
  pkgs: readonly SubmissionPackage[];
  counts: { sent: number; asked: number };
  onEdit: (() => void) | null;
}> = ({ x, pkgs, counts, onEdit }) => {
  const paras = (x.text ?? "").split(/\n\s*\n|\n/).map((t) => t.trim()).filter(Boolean);
  const file = x.files?.[0]?.name ?? null;
  return (
    <section className="msh-desk" data-msh="sup-open" data-id={x.id} aria-labelledby={`msh-sup-${x.id}`}>
      <div className="msh-dh">
        <span className="msh-li" aria-hidden="true">{MI.supplementary}</span>
        <h3 className="msh-dh-n" id={`msh-sup-${x.id}`} data-msh="sup-name">{x.name}</h3>
        <span className="msh-sp" />
        {onEdit ? <button type="button" className="msh-hb" data-msh="sup-edit" onClick={onEdit}>{EDIT}</button> : null}
        <p data-msh="sup-sub">{supCardSub(x)}</p>
      </div>
      <div className="msh-dg">
        <div className="msh-dl">
          <div className="msh-pn">
            <h4>{SUP_TEXT_HEADING}</h4>
            {paras.length ? <div className="msh-syt" data-msh="sup-text">{paras.map((t, i) => <p key={i}>{t}</p>)}</div>
              : file ? <div className="msh-lf"><span className="msh-lf-i" aria-hidden="true">{MI.clip}</span><span><b>{file}</b><em>{SUP_FILE_KEPT}</em></span></div>
                : <p className="msh-none" data-msh="sup-empty">{EMPTY_TEXT}</p>}
          </div>
        </div>
        <div className="msh-dr">
          <div className="msh-pn">
            <h4>{SUP_PKGS_HEADING}</h4>
            {pkgs.length ? pkgs.map((p) => (
              <div key={p.id} className="msh-qrow" data-msh="sup-pkg" data-id={p.id}>
                <span className="msh-qi" aria-hidden="true">{MI.pkg}</span>
                <span className="msh-qn"><b>{p.packageName}</b><em>{SUP_PKG_SENDS}</em></span>
              </div>
            )) : <p className="msh-none" data-msh="sup-no-pkgs">{SUP_NO_PKGS}</p>}
          </div>
          <div className="msh-pn">
            <h4>{SUP_DOING}</h4>
            {counts.sent ? <p className="msh-fig" data-msh="sup-fig"><b>{counts.sent}</b>{supWentOut(counts.sent, counts.asked)}</p>
              : <p className="msh-none" data-msh="sup-unsent">{SUP_NOT_GONE}</p>}
          </div>
        </div>
      </div>
    </section>
  );
};
