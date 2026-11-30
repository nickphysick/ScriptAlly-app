/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — the List's two folds: Consider closing once it holds more than five, Closed always.
 */
import type { QueryStatus } from "../types";
import { isClosedStatus } from "./qcStages";
import type { QcRow } from "./qcSummary";

export type FoldKey = "close" | "closed";
export const FOLD_PAST = 5;
export const FOLD_DISCS = 5;
/** the fold's one line; Consider closing says the writer's own quiet setting */
export const foldLine = (k: FoldKey, n: number, quietWeeks: number): string =>
  k === "close" ? `${n} have gone quiet for ${quietWeeks} weeks or more` : `${n} closed`;
/** a disc takes its stage's band: a closed query's is the stage it had reached */
export const foldStatus = (r: Pick<QcRow, "status" | "history">): QueryStatus => {
  if (!isClosedStatus(r.status)) return r.status;
  const live = (r.history?.spans ?? []).filter((x) => !isClosedStatus(x.status));
  return (live.length ? live[live.length - 1].status : "Queried") as QueryStatus;
};
