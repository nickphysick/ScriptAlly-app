/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do housekeeping v1 (design-refs/todo-housekeeping-v1/) — the two housekeeping desks' pure half: what an agent's saved
 * asks pre-fill, how what went differs from them, the words, and the two values the saves write.
 *
 * ⚠️ TWO VALUES, TWO ENCODERS, NEITHER NEW. A query's is `answerToMaterials` (the batch's own), with "something else" as the
 *    structured Other item the app already stores (lib/queryDraft). An agent's is `asksToStored`, the encoder the agent's
 *    materials have always been written through.
 * ⚠️ THE ASKS ONLY PRE-FILL. Nothing here changes an answer because the asks differ from it.
 */
import type { Agent, QueryMaterial } from "../types";
import { OTHER_JOIN, classifyMaterial } from "./agentMaterials";
import { asksToStored } from "./qcAsks167";
import { blankSample, capFirst, sampleName, sameSample } from "./queryActions/sample";
import { answerFromAsks, answerToMaterials, asksOf, emptyAnswer, hasAnswer, type Asks, type BatchAnswer } from "./todoBatch54";

/** a batch answer with the desk's "something else" line */
export interface HouseAnswer extends BatchAnswer { x?: string }
export const blankHouse = (): HouseAnswer => ({ ...emptyAnswer(), x: "" });
export const houseAny = (a: HouseAnswer): boolean => hasAnswer(a) || !!(a.x ?? "").trim();

/** what the asks card lists: the three the desk ticks, and anything else the agent's card holds, in its own words */
export interface HouseAsks extends Asks { other: string[] }
export function houseAsks(agent: Agent | null | undefined): HouseAsks | null {
  const stored = (agent?.materialsWanted ?? []) as readonly unknown[];
  const other = stored.filter((x): x is string => typeof x === "string" && !!x.trim())
    .filter((x) => { const p = classifyMaterial(x).pill; return p === null || p === "Author bio" || p === "Full manuscript"; })
    .flatMap((x) => x.split(OTHER_JOIN)).map((x) => x.trim()).filter(Boolean);
  const three = asksOf(agent);
  if (!three && !other.length) return null;
  return { ...(three ?? { ql: false, syn: false, asksSample: false, sample: null }), other };
}

export const houseAnswer = (asks: HouseAsks | null): HouseAnswer => ({ ...answerFromAsks(asks), x: asks ? asks.other.join(OTHER_JOIN) : "" });

const short = (a: BatchAnswer): string => sampleName(a.s).replace(/^first /, "");
/** "query letter", "synopsis", "10 pages" and the free line, in that order */
export function houseParts(a: HouseAnswer): string[] {
  return [a.ql ? "query letter" : "", a.syn ? "synopsis" : "", a.samp ? short(a) : "", (a.x ?? "").trim()].filter(Boolean);
}
const andJoin = (p: readonly string[]): string => (p.length > 1 ? `${p.slice(0, -1).join(", ")} and ${p[p.length - 1]}` : p[0] ?? "");
/** the card's paperclip line: "query letter, synopsis and 10 pages" */
export const clipWords = (a: HouseAnswer): string => andJoin(houseParts(a));
/** beside "Same as Tom’s": "Query letter, synopsis, 10 pages" */
export const sameWords = (a: HouseAnswer): string => capFirst(houseParts(a).join(", "));

/** how what's ticked differs from the asks, in the desk's words; empty where it doesn't (or nothing is saved) */
export function houseDiffs(asks: HouseAsks | null, a: HouseAnswer): string[] {
  if (!asks) return [];
  const out: string[] = [];
  const one = (asked: boolean, on: boolean, word: string) => {
    if (asked && !on) out.push(`no ${word}`);
    if (!asked && on) out.push(`a ${word} they don’t ask for`);
  };
  one(asks.ql, a.ql, "query letter");
  one(asks.syn, a.syn, "synopsis");
  one(asks.asksSample, a.samp, "sample");
  if (asks.sample && a.samp && !sameSample(asks.sample, a.s)) out.push(`${sampleName(a.s)}, not ${sampleName(asks.sample)}`);
  const x = (a.x ?? "").split(OTHER_JOIN).map((y) => y.trim()).filter(Boolean);
  const has = (list: readonly string[], y: string) => list.some((z) => z.toLowerCase() === y.toLowerCase());
  for (const y of asks.other) if (!has(x, y)) out.push(`no ${y.toLowerCase()}`);
  for (const y of x) if (!has(asks.other, y)) out.push(`${y.toLowerCase()}, which they don’t ask for`);
  return out;
}

/** the query's `materialsWanted` */
export function houseToQuery(a: HouseAnswer): (string | QueryMaterial)[] {
  const x = (a.x ?? "").trim();
  return [...answerToMaterials(a), ...(x ? [{ material: "Other", type: "other", quantity: x } as QueryMaterial] : [])];
}

/** the agent's `materialsWanted`, through the agent's own encoder */
export function houseToAgent(a: HouseAnswer): string[] {
  const x = (a.x ?? "").trim();
  return asksToStored({ ql: a.ql, syn: a.syn, synPages: "", sample: a.samp, sampleRow: null, edited: a.samp ? { ...blankSample(), ...a.s } : null, moreSamples: [],
    other: !!x, picks: [], free: x, kept: [] });
}

const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number): string => NUM[n] ?? String(n);
/** the success screens' lines */
export const fillDone = (n: number): { line: string; sub: string } => ({
  line: n === 1 ? "That query now says what you sent." : `All ${n} queries now say what you sent.`,
  /* ⚠️ THE REAL COUNT: "Fill in what you sent" is ONE row under Housekeeping however many queries it holds */
  sub: "One fewer thing under Housekeeping.",
});
export const asksDone = (n: number): string => (n === 1 ? "That agent now says what materials they ask for." : `Those ${word(n)} agents now say what materials they ask for.`);
