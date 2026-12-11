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
import React, { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { extrasOf } from "../../../lib/packagesV26";
import type { Manuscript } from "../../../types";
import { supCardExtra, supCardSub, supPackages } from "../../../lib/supplementary";
import { MI, Shelf, ShelfCard, ShelfGrid, type ShelfHost } from "./Shelf";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

export const SupplementaryShelf: React.FC<{ shelf: ShelfHost }> = ({ shelf }) => {
  const { manuscripts, packages, collectionsReady } = useScriptAllyDb();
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

  return (
    <Shelf k="supplementary" count={ready ? extras.length : null} open={shelf.open} onToggle={shelf.onToggle} onAdd={null}>
      {ready && extras.length ? (
        <ShelfGrid label="Your supplementary materials">
          {/* in the manuscript's own order; the packages are those whose extraIds hold it (lib/supplementary supPackages) */}
          {extras.map((x) => (
            <ShelfCard key={x.id} k="supplementary" id={x.id} icon={MI.supplementary} name={x.name} sub={supCardSub(x)}
              extra={supCardExtra(supPackages(x.id, msPkgs).length)}
              selected={x.id === sel} onSelect={() => setSelId(x.id === sel ? null : x.id)} />
          ))}
        </ShelfGrid>
      ) : null}
    </Shelf>
  );
};
