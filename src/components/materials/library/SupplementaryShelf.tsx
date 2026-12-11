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
import React, { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { extrasOf } from "../../../lib/packagesV26";
import type { Manuscript } from "../../../types";
import { Shelf, type ShelfHost } from "./Shelf";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

export const SupplementaryShelf: React.FC<{ shelf: ShelfHost }> = ({ shelf }) => {
  const { manuscripts, collectionsReady } = useScriptAllyDb();
  const location = useLocation();
  const activeMs: Manuscript | null = useMemo(() => {
    let id: string | null = null;
    try { id = localStorage.getItem(ACTIVE_MS_KEY); } catch { /* private mode */ }
    return manuscripts.find((m) => m.id === id) ?? manuscripts[0] ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manuscripts, location.key]);
  const extras = useMemo(() => extrasOf(activeMs), [activeMs]);
  const ready = collectionsReady && !!activeMs;

  return <Shelf k="supplementary" count={ready ? extras.length : null} open={shelf.open} onToggle={shelf.onToggle} onAdd={null} />;
};
