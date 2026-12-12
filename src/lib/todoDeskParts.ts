/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1 (design-refs/todo-journeys-v1/) — the pure half of the desks' shared parts.
 *
 * ⚠️ THE STAGE THREAD IS THE PLUMAGE'S (lib/stageColours): the line under the navy desk bar is the query's status band (the pale navy for an Offer: the desk's bar is itself navy) —
 *    the colour of the strip across the preview card's head — and the card column's ground starts at the stage's tint.
 *    An own task and a housekeeping row have no single stage: no line, the neutral ground (null here).
 */
import { STAGE_COLOURS, lightBand, statusEdge } from "./stageColours";
import { wsStage, type WsTask } from "./todoWs";

export interface ThreadColours { band: string; tint: string; edge: string }

export function stageThread(t: WsTask): ThreadColours | null {
  const s = wsStage(t);
  if (!s || !t.query) return null;
  return { band: lightBand(t.query.status), tint: STAGE_COLOURS[s].tint, edge: statusEdge(t.query.status) };
}

/** the custom properties todoJourneys.css reads for the thread; undefined where the task has none */
export function threadVars(c: ThreadColours | null): Record<"--tj-band" | "--tj-tint" | "--tj-edge", string> | undefined {
  return c ? { "--tj-band": c.band, "--tj-tint": c.tint, "--tj-edge": c.edge } : undefined;
}

/** "One step to go" / "Two steps to go" / "Three steps to go" beside a disabled filled button; null at none */
export function stepsToGo(n: number): string | null {
  if (n <= 0) return null;
  const words = ["", "One", "Two", "Three", "Four", "Five"];
  return n === 1 ? "One step to go" : `${words[n] ?? String(n)} steps to go`;
}
