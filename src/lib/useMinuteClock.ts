/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FEED LIVE v1 — a clock that moves, for a page that stays open.
 *
 * The Dashboard held one `Date` per mount, so "Today" never rolled over at midnight and every "now"-bound derivation
 * froze at the moment the page opened. This returns the current time FLOORED TO THE MINUTE, re-read:
 *   (i)   when `signal` changes (the activities list: a write has just landed),
 *   (ii)  at each minute boundary,
 *   (iii) when the tab becomes visible again (a laptop opened the next morning).
 *
 * ⚠️ THE VALUE CHANGES AT MOST ONCE A MINUTE. It is stored as the minute's ms and the `Date` is memoised on it, so a
 * re-read inside the same minute (a burst of writes, a tab switch) sets the same number and React renders nothing.
 * Everything memoised on `now` therefore rebuilds once a minute, never once a millisecond.
 */
import { useEffect, useMemo, useState } from "react";

const MINUTE = 60_000;
export const floorMinute = (ms: number): number => Math.floor(ms / MINUTE) * MINUTE;

export function useMinuteClock(signal?: unknown): Date {
  const [minute, setMinute] = useState(() => floorMinute(Date.now()));
  /* (i) — a new activities list re-reads the clock */
  useEffect(() => { setMinute(floorMinute(Date.now())); }, [signal]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    /* (ii) — wake just after each minute boundary, then re-arm */
    const arm = () => {
      const ms = Date.now();
      timer = setTimeout(() => { setMinute(floorMinute(Date.now())); arm(); }, MINUTE - (ms % MINUTE) + 50);
    };
    arm();
    /* (iii) — back to the tab: timers may have slept */
    const onVisible = () => { if (document.visibilityState === "visible") setMinute(floorMinute(Date.now())); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { if (timer) clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return useMemo(() => new Date(minute), [minute]);
}
