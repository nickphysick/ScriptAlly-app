/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v12 (7 Dec; design-refs/versions-v12) — the page's new words, word for word from Nick's brief. Everything
 * else on the page keeps Versions v11's words (lib/versionsV11 `V11`).
 */

export const V12 = {
  /** the visually hidden h1 (the folder tab already names the page) */
  title: "Versions",
  explainerHeading: "Save each change to your manuscript as a version",
  explainerLine: "Then pick it when you log a query and see which ones agents ask to read more of",
  how: "How it works",
  newVersion: "+ New version",
  yours: "Your versions",
  /** the landing page (day one, and "How it works") */
  lpHead: ["Find which", "version lands."] as const,
  lpPara: "Prologue? Flashback? Straight into the action? Versions are a way of chopping and changing your opening to find what resonates with agents. Nothing wholesale – just a way to make sure your sample showcases the best of your story.",
  lpTweak: "Tweak it.",
  lpTweakLine: "Cut the prologue. Move the wedding to chapter one. Whatever you change, note it in a line, so months later you still know what was different about each version.",
  lpSave: "Save it.",
  lpSaveLine: "Give the version a name and save it. Each version is joined to the one it started from, all the way back to your original.",
  lpLands: "See what lands.",
  lpLandsLine: "Every batch of queries sits under the version that went with it, in the month you sent it. As replies come in, you can see which batches agents asked to read more of.",
  lpEnd: "Got a tweak in mind? Save it as a version.",
  firstVersion: "+ Create your first version",
  back: "Back to your versions",
} as const;

/** "{n} live" */
export const liveLine = (n: number): string => `${n} live`;
/** "{m} archived" */
export const archivedLink = (m: number): string => `${m} archived`;
