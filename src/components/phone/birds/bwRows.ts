/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Birds-eye's rows from the phone's queries (moved out of BirdsWorld unchanged, Phone Birds-eye first look v1), so
 * Today's preview reads exactly the rows the full view draws: the open ones through the engine (`eyeRows`), the closed
 * ones as closed.
 */
import type { QcRow } from "../../../lib/qcSummary";
import type { V3Query } from "../../../lib/phoneV3";
import { bwRowsFromQc, type BwRow } from "../../../lib/birdsWorld";

/* desktop Birds-eye world v1: the body moved into lib/birdsWorld (`bwRowsFromQc`) unchanged, so the desktop calls it too */
export function bwRowsOf(qs: readonly V3Query[], now: number): BwRow[] {
  const open = qs.filter((x) => x.court !== "closed"), closed = qs.filter((x) => x.court === "closed");
  return bwRowsFromQc(open.map((x) => x.row as QcRow), closed.map((x) => x.row as QcRow), now);
}
