/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v12 (7 Dec) — "HOW IT WORKS" IN PLACE OF THE WORKSPACE, as a part any Materials page can take (Submission
 * packages v65 was building the same thing on its own branch, not on this line, so there was nothing shared to reuse).
 * The page draws its landing page instead of its workspace while `open` is true; this hook owns everything else:
 *
 *   · the address: opening adds `?how=1` and ONE history entry; loading the page with `?how=1` opens it directly, but
 *     only when `allowed` (Versions: at least one version) — otherwise the parameter is ignored;
 *   · leaving: `close()` (the pill), Escape (when no panel or pop-up is open: a page-level escape layer, under every
 *     drawer and pop-up) and the browser's Back all return to the workspace;
 *   · the window: on the way in the page's scroller goes to the top and focus moves to the way back (`backRef`); on the
 *     way out the scroller goes back to where it was and focus returns to the control that opened it (`howRef`).
 *     `close("none")` skips both (the page then shows what it wants, e.g. a version it has just saved).
 *
 * ⚠️ EVERY WORKSPACE PAGE STAYS MOUNTED: the parameter counts only on this page's own path, and only while `active`.
 * ⚠️ NOTHING HERE WRITES TO FIRESTORE. The only state is the address and two refs.
 */
import { useCallback, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../lib/escapeStack";

export const HOW_PARAM = "how";

/** `?how=1` on this path */
export const wantsHow = (pathname: string, search: string, path: string): boolean =>
  pathname === path && new URLSearchParams(search).get(HOW_PARAM) === "1";

export function useHowItWorks(o: {
  path: string;
  active: boolean;
  allowed: boolean;
  scroller: () => HTMLElement | null;
  howRef: React.RefObject<HTMLElement | null>;
  backRef: React.RefObject<HTMLElement | null>;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const open = o.active && o.allowed && wantsHow(location.pathname, location.search, o.path);
  /** we pushed the entry, so leaving is a step back (one entry in, one out) */
  const pushed = useRef(false);
  const savedTop = useRef<number | null>(null);
  const after = useRef<"restore" | "none">("restore");
  const was = useRef(open);

  const show = useCallback(() => {
    if (open) return;
    savedTop.current = o.scroller()?.scrollTop ?? 0;
    const p = new URLSearchParams(location.search);
    p.set(HOW_PARAM, "1");
    pushed.current = true;
    navigate({ pathname: o.path, search: `?${p}` }, { state: window.history.state?.usr ?? null });
  }, [open, o, location.search, navigate]);

  const close = useCallback((mode: "restore" | "none" = "restore") => {
    if (!open) return;
    after.current = mode;
    if (pushed.current) { pushed.current = false; navigate(-1); return; }
    const p = new URLSearchParams(location.search);
    p.delete(HOW_PARAM);
    const s = p.toString();
    navigate({ pathname: o.path, search: s ? `?${s}` : "" }, { replace: true, state: window.history.state?.usr ?? null });
  }, [open, location.search, navigate, o.path]);

  useEscapeLayer(open, () => close(), ESC_LEVEL.page);

  /* the window and focus, after the swap is in the DOM and before it paints */
  useLayoutEffect(() => {
    if (open === was.current) return;
    was.current = open;
    const sc = o.scroller();
    if (open) {
      if (sc) sc.scrollTop = 0;
      o.backRef.current?.focus({ preventScroll: true });
      return;
    }
    pushed.current = false;
    if (after.current === "restore") {
      if (sc && savedTop.current != null) sc.scrollTop = savedTop.current;
      o.howRef.current?.focus({ preventScroll: true });
    }
    after.current = "restore";
    savedTop.current = null;
  }, [open, o]);

  return { open, show, close };
}
