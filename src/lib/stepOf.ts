/**
 * Thread truth lock v1 · Part 3 — THE ONLY WAY TO FIND A STEP BY ITS KIND.
 *
 * A thread can hold the same kind of step more than once: an agent asks for a partial, you send it, the agent asks again.
 * "Which one?" is a ruling, not an accident of `.find` against `.reverse().find`, so every lookup of a step by its kind
 * (a status, an activity type, a step kind) names its ruling by calling one of these two:
 *   firstStepOf  — the arrival: the root (Queried), when the agent first answered, an import's spine date;
 *   latestStepOf — the step the app is acting on: the standing request, offer, pass or send.
 * Both read the list in the order it is given; the caller orders it (byEventOrder for a thread).
 * `src/lib/stepOfCensus.test.ts` fails the build on a by-kind lookup written any other way.
 */

/** the earliest step of `xs` (in the order given) that is of the kind `isKind` names */
export function firstStepOf<T>(xs: readonly T[], isKind: (x: T) => boolean): T | undefined {
  for (const x of xs) if (isKind(x)) return x;
  return undefined;
}

/** the latest step of `xs` (in the order given) that is of the kind `isKind` names */
export function latestStepOf<T>(xs: readonly T[], isKind: (x: T) => boolean): T | undefined {
  for (let i = xs.length - 1; i >= 0; i--) if (isKind(xs[i])) return xs[i];
  return undefined;
}

/** firstStepOf's position, or -1 */
export function firstStepIndex<T>(xs: readonly T[], isKind: (x: T) => boolean): number {
  for (let i = 0; i < xs.length; i++) if (isKind(xs[i])) return i;
  return -1;
}

/** latestStepOf's position, or -1 */
export function latestStepIndex<T>(xs: readonly T[], isKind: (x: T) => boolean): number {
  for (let i = xs.length - 1; i >= 0; i--) if (isKind(xs[i])) return i;
  return -1;
}
