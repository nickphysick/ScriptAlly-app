/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68 (8 Dec; design-refs/submission-packages-v68 `renderNew`, the `.z-` rules) — the page's new
 * words, word for word from the brief. Every count, verdict and sentence is still lib/packagesV62–V67's.
 */
import type { ResultGroup } from "./queryLetters";
import type { Verdict } from "./packagesV62";

/** the h1 is v63's PAGE_TITLE ("Submission packages"); this is the line under it */
export const PAGE_SUB = "Organise your materials into packages, attach them to queries and track their performance";
/** the workspace's heading, in the format of "Package performance" */
export const MINE_HEADING = "My packages";

/** the open package's header buttons (labels, not round icons) */
export const EDIT = "Edit";
export const COPY = "Make a copy";
export const RETIRE = "Retire";
export const USE_FOR_NEW = "Use for new queries";
export const BRING_BACK = "Bring back";
export const IN_USE = "In use";
export const RETIRED = "Retired";

/** "What's in it": one row per part */
export const IN_IT_HEADING = "What’s in it";
export const SAMPLE_LABEL = "Sample taken from";
export const LETTER_LABEL = "Query letter";
export const ASKS_LABEL = "If an agent asks";
export const COPIED_LABEL = "Copied from";
export const OPEN = "Open";
export const CHANGE = "Change";

/** a list card's state: a bar and "{asked} of {sent} asked for more", or a dot and a phrase */
export type CardState = "sent" | "unsent" | "needs";
export const cardState = (finished: boolean, sent: number): CardState => (!finished ? "needs" : sent > 0 ? "sent" : "unsent");

/** a verdict's chip takes the colour of the result group it reads like (the reference's `zVerd`); colours are STAGE_COLOURS' */
export const VERDICT_GROUP: Record<Verdict["kind"], ResultGroup> = { good: "full", some: "partial", wait: "waiting", fix: "closed" };
