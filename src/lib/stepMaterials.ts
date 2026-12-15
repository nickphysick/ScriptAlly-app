/**
 * The materials on a step: their kinds, the sample unit physics and their chip words. Moved whole, unchanged, out of
 * lib/qc152Write (Asked again v1) so that a pure module (lib/requestVoice) can word materials without loading Firebase;
 * qc152Write re-exports every name, so no caller moved.
 */
import { UNIT_CFG } from "./agentMaterials";

/* ── the materials on a step ────────────────────────────────────────────────────────────────────────────────── */

export type MatKind = "letter" | "synopsis" | "sample" | "full" | "other";
export type SampleUnit = "chapters" | "pages" | "words";
export interface StepMaterial {
  kind: MatKind;
  /** a saved letter or synopsis's name (Pro), or null for "not in QueryHawk" */
  name?: string | null;
  /** the synopsis's length, in pages (Free), or null for any length */
  pages?: number | null;
  unit?: SampleUnit;
  n?: number;
  /** Asked again v1.2 (ruling 16 Dec) — where a sample starts, the query's v54 shape (QueryMaterial `from`/`fromUnit`).
   *  ABSENT for a sample from the opening (a send or a first request), so every earlier step reads as before. On a request
   *  for more: absent = the next N after what was sent; 1 = up to N; more than 1 = that range (lib/howMuchMore). */
  from?: number;
  fromUnit?: "chapter" | "page" | "word";
  /** the book version a sample or full was (Pro) */
  versionId?: string | null;
  text?: string;
}
/** the unit physics (§4.4): "the same control as the agent card", so its step, floor, default and ceiling are the agent
 *  card's own (`UNIT_CFG`, decision 11) — chapters step 1, pages 5, words 500; switching snaps to 3 / 10 / 5,000 */
export const UNIT: Record<SampleUnit, { step: number; min: number; def: number; max: number; label: string }> = {
  chapters: { ...UNIT_CFG.Chapters, label: "Chapters" },
  pages: { ...UNIT_CFG.Pages, label: "Pages" },
  words: { ...UNIT_CFG.Words, label: "Words" },
};
/** 16 Dec ruling — MATERIALS ARE MATERIALS: an "other" the writer PICKED (the response journey's chips: "Author bio",
 *  "Series outline", "Comp titles", "Chapter outline") carries its words as `name` too, and is a material; an "other" with
 *  only `text` is words the writer TYPED, which a request keeps as its note (rule 5) */
export const isPickedOther = (m: { kind?: unknown; name?: unknown } | null | undefined): boolean =>
  !!m && m.kind === "other" && typeof m.name === "string" && m.name.trim() !== "";
export const KIND_LABEL: Record<MatKind, string> = { letter: "Query letter", synopsis: "Synopsis", sample: "Opening sample", full: "Full manuscript", other: "Something else" };
/** a material's chip words; versions only for Pro, and never "Original" (§4.4) */
export function matLabel(m: StepMaterial, o: { free: boolean; versionName?: (id: string) => string | null; originalId?: string | null } = { free: false }): string {
  const vn = !o.free && m.versionId && m.versionId !== o.originalId ? o.versionName?.(m.versionId) ?? null : null;
  const vs = vn ? ` · ${vn}` : "";
  switch (m.kind) {
    case "letter": return !o.free && m.name ? m.name : "Query letter";
    case "synopsis": return !o.free && m.name ? m.name : m.pages ? `${m.pages}-page synopsis` : "Synopsis";
    case "sample": {
      const n = m.n ?? UNIT[m.unit ?? "chapters"].def;
      /* v1.2 — a sample from further in names where it starts ("Pages 11 to 60"); one from the opening reads as before */
      if (typeof m.from === "number" && m.from > 1) {
        const one = m.unit === "pages" ? "page" : m.unit === "words" ? "word" : "chapter";
        const f = Math.round(m.from), to = f + n - 1, g = (x: number) => x.toLocaleString("en-GB");
        const w = m.fromUnit && m.fromUnit !== one ? `${g(n)} ${n === 1 ? one : `${one}s`} from ${m.fromUnit} ${g(f)}`
          : n === 1 ? `${one[0].toUpperCase()}${one.slice(1)} ${g(f)}` : `${one[0].toUpperCase()}${one.slice(1)}s ${g(f)} to ${g(to)}`;
        return w + vs;
      }
      const w = m.unit === "pages" ? `${n} pages` : m.unit === "words" ? `${n.toLocaleString("en-GB")} words` : `First ${n} chapter${n === 1 ? "" : "s"}`;
      return w + vs;
    }
    case "full": return `Full manuscript${vs}`;
    default: return (m.text ?? "").trim() || "Something else";
  }
}
/** a stored list (maps, or the strings an older writer left) → chip words */
export function storedLabels(raw: unknown, o: Parameters<typeof matLabel>[1]): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((x) => (typeof x === "string" ? x : x && typeof x === "object" && "kind" in x ? matLabel(x as StepMaterial, o) : String((x as { label?: unknown })?.label ?? "")))
    .filter(Boolean);
}
/** the stored form: no undefined (Firestore refuses it inside a map) */
export function storeMats(ms: readonly StepMaterial[]): Record<string, unknown>[] {
  return ms.map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined && v !== null && v !== "")));
}

