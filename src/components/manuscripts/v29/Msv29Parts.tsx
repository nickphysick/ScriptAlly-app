/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscripts v29 (design-refs/manuscripts-v29/manuscripts-v29.html) — what is left of it: the navy header's right block
 * (`MsVitals`), the pen and the clipboard write. Manuscript v30 (11 Dec) replaced v29's desk — The pitch, Details and
 * Your manuscripts — with The book (v30/MsBook) and deleted the three frames here.
 *
 * ⚠️ COPY WRITES THE WRITER'S OWN WORDS, verbatim (`writeClipboard`). Nothing here writes for the writer.
 */
import React from "react";
import type { Manuscript } from "../../../types";
import { COPY_FAILED, sinceShown, mainGenre, statusWord, ageDisplay } from "../../../lib/manuscriptV29";
import { wordsOf, wordsText } from "../../../lib/manuscriptV27";
import "./msv29.css";

/* ══ icons (the ref's) ═══════════════════════════════════════════════════════════════════════════════════════════ */

export const PenIcon = () => (
  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="m11.5 3.5 3 3L6 15H3v-3z" /><path d="m10 5 3 3" /></svg>
);

/* ══ the header's right block (the ref's `.vit`) ═════════════════════════════════════════════════════════════════ */

export const MsVitals: React.FC<{ ms: Manuscript; since: string | null; onAddWords: () => void }> = ({ ms, since, onAddWords }) => {
  const w = wordsOf(ms);
  const day = sinceShown(ms, since);
  const status = statusWord(ms);
  const genre = mainGenre(ms), age = ageDisplay(ms.ageCategory);
  return (
    <div className="ms29-vit" data-ms29="vitals">
      <div className="ms29-vit-n" data-ms29="vit-words">
        {w > 0 ? <>{wordsText(w)}<small>words</small></> : (
          <button type="button" className="ms29-vit-add" data-ms29="add-words" onClick={onAddWords}>Add a word count</button>
        )}
      </div>
      <i aria-hidden="true" />
      <div className="ms29-vit-g">
        {genre ? <b data-ms29="vit-genre">{genre}</b> : null}
        {age ? <span data-ms29="vit-age">{age}</span> : null}
        <span data-ms29="vit-status"><i className="ms29-cdot" aria-hidden="true" />{day ? `${status} since ${day}` : status}</span>
      </div>
    </div>
  );
};

/** Writes the text to the clipboard; false when the browser refuses. */
export const writeClipboard = async (text: string): Promise<boolean> => {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch { return false; }
};
export { COPY_FAILED };
