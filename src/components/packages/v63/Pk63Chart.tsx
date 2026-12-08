/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 Phase 3 — the column chart's one surviving export.
 *
 * v67 (8 Dec; design-refs/submission-packages-v67): the chart ("All your packages, side by side") is gone; Package
 * performance is a table (packages/v67/Pk67Perf). What stays here is `GROUP_STAGE`, because three readers take each result
 * group's stage colour from it: the open package's bar (v65/Pk65Open), the table's bar (v67/Pk67Perf) and Query letters'
 * results (letters/v7/ResultsV7). Moving it would mean editing Query letters, which v67 does not touch.
 *
 * ⚠️ THE COLOURS ARE lib/stageColours': full → full, partial → partial, waiting → queried, closed → closed.
 */
import type { ResultGroup } from "../../../lib/queryLetters";
import type { Stage } from "../../../lib/stageColours";

/** a group's stage colour (v63's brief's mapping) */
export const GROUP_STAGE: Record<ResultGroup, Stage> = { full: "full", partial: "partial", waiting: "queried", closed: "closed" };
