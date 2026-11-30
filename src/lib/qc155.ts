/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query Centre v155 (design-refs/query-centre-v155.html) — day one's words, and the states that need the writer (the
 * dev-only review aid's filter). The quiet state's panel is gone: the List's calm line (lib/queryListCalm) replaced it.
 */
import type { QueryState } from "./queryState";

/** the three groups that need the writer: their presence is what ends the quiet state */
export const NEEDS_YOU_155: ReadonlySet<QueryState> = new Set<QueryState>(["offer", "materials", "nudge"]);

export const FIRST_TITLE_155 = "No queries yet";
export const FIRST_HEAD_155 = "No queries yet.";
/** the day-one body, in two runs with the Smart import link between them (overnight fixes v1: the template's link
 *  went with the template, 14 Nov) */
export const FIRST_BODY_155 = {
  lead: "Log your first query and it will appear here, with the date a reply is expected. Already keeping a tracker somewhere? ",
  importLink: "Bring it in with Smart import",
  tail: ".",
} as const;
