/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters — the two small helpers that outlived the v2 letter desk (Query letters v5 retired the desk and its line
 * icons): `fmtDay` and `plural`, still read by lib/searchSources.ts. Behaviour unchanged.
 */
import { dayMonth, formatDate } from "../../lib/dates";

export const fmtDay = (iso: string | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.getFullYear() === new Date().getFullYear() ? dayMonth(d) : formatDate(d, { day: "numeric", month: "short", year: "numeric" });
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
