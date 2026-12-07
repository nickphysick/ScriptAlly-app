/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 Phase 1 (7 Dec; design-refs/submission-packages-v64 `.tb`) — THE TOOLBAR between the page
 * header (or the explainer card) and the workspace: "Your packages" on the left; on the right Live / Retired (it
 * replaces v63's "{n} retired package(s)" link under the list) and the list's order, a button opening Query letters'
 * small menu (`.ql6-pop`), titled "Order the list".
 *
 * ⚠️ NOTHING HERE WRITES. Both choices are page state and are not remembered between visits.
 * ⚠️ ESCAPE closes the menu through lib/escapeStack (the page's layer), never a second key listener.
 * ⚠️ NO SEARCH FIELD (the brief's baked decision; the ref draws one as an option).
 */
import React, { useEffect, useRef, useState } from "react";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import {
  LIST_ORDERS, ORDER_MENU_TITLE, TOOLBAR_HEADING, liveLabel, orderLabel, retiredLabel, type ListOrder, type ListView,
} from "../../../lib/packagesV64";
import { I6 } from "../../letters/v6/LettersV6";

export const Pk64Toolbar: React.FC<{
  live: number;
  retired: number;
  view: ListView;
  order: ListOrder;
  onView: (v: ListView) => void;
  onOrder: (k: ListOrder) => void;
}> = ({ live, retired, view, order, onView, onOrder }) => {
  const [menu, setMenu] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const close = (refocus: boolean) => { setMenu(false); if (refocus) btnRef.current?.focus(); };
  useEscapeLayer(menu, () => close(true), ESC_LEVEL.page);
  /* a click anywhere else puts the menu away */
  useEffect(() => {
    if (!menu) return undefined;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!popRef.current?.contains(t) && !btnRef.current?.contains(t)) setMenu(false);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [menu]);
  /* opening the menu puts focus on the order that is chosen */
  useEffect(() => {
    if (menu) popRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [menu]);

  return (
    <div className="pk64-tb" data-pk64="toolbar">
      <h2 className="pk64-tb-h" data-pk64="toolbar-h">{TOOLBAR_HEADING}</h2>
      <span className="pk64-sp" />
      <span className="ql7-tog pk64-lv" role="group" aria-label="Which packages" data-pk64="views">
        <button type="button" aria-pressed={view === "live"} data-v="live" onClick={() => onView("live")}>{liveLabel(live)}</button>
        <button type="button" aria-pressed={view === "ret"} data-v="ret" onClick={() => onView("ret")}>{retiredLabel(retired)}</button>
      </span>
      <span className="pk64-ow">
        <button ref={btnRef} type="button" className="pk64-ob" aria-haspopup="menu" aria-expanded={menu} data-pk64="order"
          onClick={() => setMenu((m) => !m)}>{orderLabel(order)}{I6.down}</button>
        {menu ? (
          <div ref={popRef} className="ql6-pop pk64-pop" role="menu" aria-label={ORDER_MENU_TITLE} data-pk64="order-menu">
            <p aria-hidden="true">{ORDER_MENU_TITLE}</p>
            {LIST_ORDERS.map((o) => (
              <button key={o.k} type="button" role="menuitemradio" aria-checked={order === o.k} data-k={o.k}
                onClick={() => { onOrder(o.k); close(true); }}>{o.label}</button>
            ))}
          </div>
        ) : null}
      </span>
    </div>
  );
};
