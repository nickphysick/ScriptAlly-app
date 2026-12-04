/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §2, §3 and §6 (design-refs/comps-v46/comparable-titles-v46.html, `#desk`): the banner, the
 * library card (toolbar, the quiet letter reminder, the grouped cards, "Add a comp →") and, in a sticky right-hand
 * column, the Scout in its "Coming soon" state. Below 1160px the Scout drops under the library.
 *
 * ⚠️ THE TOOLBAR'S THREE MENUS ARE THE PAGE'S OWN SELECTS, as v32's were. The app's Group menu
 *    (agents/contact/ContactListControls) is typed to the Contact list's groupings and the Filter panel
 *    (shell/FilterPanel) is a rail card; neither can take these options without changing a page this build may not
 *    touch. Reported in reports/comps-v46/REPORT.md.
 * ⚠️ THE SCOUT REACHES NOTHING: its one example is drawn from `SCOUT_EXAMPLE` below, marked "Example", never addable and
 *    never stored. "Tell me when it's ready" is v30's `notifyPrefs.comps` wish, unchanged.
 * ⚠️ THE LETTER REMINDER IS ONE QUIET LINE, one letter at a time, oldest first (`unrecordedLetters` is oldest first).
 *
 * v51 (design-refs/comps-v51/, `scoutTall()`): the Scout's column previews ONE find — the example's cover (120 × 180, the
 * typed jacket: `SCOUT_EXAMPLE` has no cover image) under the same wash as a library card, its title and author · year,
 * "Shares x of y" with the meter, the first five things it shares, and "Add to my library" / "Not for me" drawn as they
 * will look. ⚠️ THOSE TWO ARE PICTURES OF BUTTONS: spans, aria-hidden, never focusable, taking no clicks. Then three
 * lines about the Scout and "Tell me when it's ready", unchanged. The column is 392 wide from 1200 up, 348 below; it is
 * pinned only while it fits, whole, under the slim header (`useScoutPin`), and never scrolls inside itself.
 */
import React from "react";
import type { CompTitle } from "../../../types";
import { matchComp, type MatchBook } from "../../../lib/compMatch";
import { GROUPS46, SORTS46, type Group46, type Group46Out, type Show46, type Sort46, showOptions, type Item46 } from "../../../lib/compsLibrary46";
import { CompCard46 } from "./CompCard46";
import { CheckBox46, Cover46, Find46, Ic46, Meter51, Wash51 } from "./marks46";

export const BANNER_HEAD = "Every title like yours, in one place";
export const BANNER_LINE = "Add the books, films and shows your manuscript sits beside. We check each one against your book, and once it has gone out in a letter you can see how it did.";
export const SCOUT_LINE46 = "Finds recent books, films and shows like yours.";
export const SCOUT_ART = "/images/contact/discover-binoculars-bird.webp";
export const WHY_LINK = "What makes a comp recommended?";

/** The Scout's one example: sample data, drawn and never stored (the ref's first suggestion). */
export const SCOUT_EXAMPLE: CompTitle = {
  title: "Harbour Lights Out", author: "Tess Cavanagh", publisher: "Sceptre", year: 2025,
  genre: "literary-fiction", ageCategory: "Adult", wordCount: 90000, period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal",
  fame: "mid", shares: { readership: true, premise: true, tone: true, themes: true },
};

/** The three lines under the Scout's preview, each with its small round icon (the ref's `scoutTall()` facts). */
const IS = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round"><circle cx="9" cy="9" r="5.2" /><path d="m13 13 3.6 3.6" /></svg>;
const IC = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m4.5 10.5 3.6 3.6 7.4-8" /></svg>;
const IP = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round"><path d="M10 4.5v11M4.5 10h11" /></svg>;
export const SCOUT_FACTS51: readonly { t: string; icon: React.ReactNode }[] = [
  { t: "Looks through books, films and TV from the last five years", icon: IS },
  { t: "Checks every find against your manuscript", icon: IC },
  { t: "You choose what joins your library", icon: IP },
];

/** The room the Scout's column must leave under itself to be pinned (the ref's `stickSide()`: top + height + 24). */
export const PIN_ROOM = 24;
/**
 * Whether the Scout's column fits, whole, in the window under the slim header (the ref's `stickSide()`): pinned when its
 * sticky top + its height + 24 is no more than the scroller's height. ⚠️ MEASURED, never a constant: the scroller's own
 * height and the column's computed `top` and height, re-read whenever either changes size.
 */
export function useScoutPin(): [React.RefCallback<HTMLDivElement>, boolean] {
  const [pinned, setPinned] = React.useState(true);
  const ro = React.useRef<ResizeObserver | null>(null);
  const ref = React.useCallback((side: HTMLDivElement | null) => {
    ro.current?.disconnect();
    ro.current = null;
    if (!side) return;
    const port = (side.closest(".wpg-scroll") as HTMLElement | null) ?? document.documentElement;
    const measure = () => {
      const top = parseFloat(getComputedStyle(side).top) || 0;
      const fits = top + side.offsetHeight + PIN_ROOM <= port.clientHeight;
      setPinned((was) => (was === fits ? was : fits));
    };
    ro.current = new ResizeObserver(measure);
    ro.current.observe(side);
    ro.current.observe(port);
    measure();
  }, []);
  return [ref, pinned];
}

export const reminderLine = (queries: number): string =>
  ` went out with ${queries === 1 ? "1 query" : `${queries} queries`}. Tell us which comps it mentioned and they’ll count towards your results.`;

export interface DeskNotice { letterId: string; name: string; queries: number }

export const CompsDesk46: React.FC<{
  items: readonly Item46[];
  groups: Group46Out[];
  /** how many the filter shows (the count reads "Showing x of y" when it is not all) */
  shownCount: number;
  show: Show46;
  group: Group46;
  sort: Sort46;
  find: string;
  findRef: React.Ref<HTMLInputElement>;
  notice: DeskNotice | null;
  openPills: ReadonlySet<string>;
  canAdd: boolean;
  book: MatchBook;
  now: number;
  scoutAsked: boolean;
  onShow: (s: Show46) => void;
  onGroup: (g: Group46) => void;
  onSort: (s: Sort46) => void;
  onFind: (q: string) => void;
  onClear: () => void;
  onTogglePills: (key: string) => void;
  onOpen: (key: string) => void;
  onFix: (key: string) => void;
  onWhy: () => void;
  onAdd: () => void;
  onChooseComps: (letterId: string) => void;
  onLater: (letterId: string) => void;
  onScout: () => void;
}> = (p) => {
  const total = p.items.length;
  const opts = showOptions(p.items);
  const example = matchComp(SCOUT_EXAMPLE, p.book, p.now);
  const [sideRef, pinned] = useScoutPin();
  return (
    <div className="cp46-lib" data-cp="desk">
      <div className="cp46-main">
        <div className="cp46-rc cp46-pban" data-cp="banner">
          <div className="cp46-rc-in">
            <div className="cp46-slot cp46-pban-art" aria-hidden="true" data-cp="banner-art" />
            <div className="cp46-pban-tx">
              <h2 className="cp46-pbanh">{BANNER_HEAD}</h2>
              <p>{BANNER_LINE}</p>
            </div>
          </div>
        </div>

        <section className="cp46-rc cp46-libc" aria-label="Your comparable titles" data-cp="library">
          <div className="cp46-rc-in">
            <div className="cp46-lbar" data-cp="toolbar">
              <label className="cp46-find">
                <Find46 />
                <input ref={p.findRef} type="text" placeholder="Find a comp" aria-label="Find a comp" autoComplete="off" data-cp="find"
                  value={p.find} onChange={(e) => p.onFind(e.target.value)} />
              </label>
              <select aria-label="Show" data-cp="show" value={p.show} onChange={(e) => p.onShow(e.target.value as Show46)}>
                {opts.map((o) => <option key={o.key} value={o.key}>{`${o.label} ${o.n}`}</option>)}
              </select>
              <select aria-label="Grouped by" data-cp="group" value={p.group} onChange={(e) => p.onGroup(e.target.value as Group46)}>
                {GROUPS46.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
              </select>
              <select aria-label="Sorted by" data-cp="sort" value={p.sort} onChange={(e) => p.onSort(e.target.value as Sort46)}>
                {SORTS46.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <span className="cp46-lbar-c" data-cp="count" aria-live="polite">{p.shownCount === total ? "" : `Showing ${p.shownCount} of ${total}`}</span>
            </div>

            {p.notice ? (
              <div className="cp46-nline" data-cp="reminder" data-letter={p.notice.letterId}>
                <span className="cp46-rdisc" aria-hidden="true"><Ic46 n="mail" /></span>
                <p><b>{p.notice.name}</b>{reminderLine(p.notice.queries)}</p>
                <button type="button" className="cp46-go" data-cp="reminder-go" data-cx-key="reminder-go" onClick={() => p.onChooseComps(p.notice!.letterId)}>Choose its comps →</button>
                <button type="button" className="cp46-nlx" data-cp="reminder-later" onClick={() => p.onLater(p.notice!.letterId)}>Later</button>
              </div>
            ) : null}

            {p.shownCount === 0 ? (
              <div className="cp46-lbody is-flat"><p className="cp46-none" data-cp="no-match">Nothing matches. <button type="button" className="cp46-go" data-cp="clear" onClick={p.onClear}>Show all</button></p></div>
            ) : (
              <div className={`cp46-lbody${p.groups[0]?.heading ? "" : " is-flat"}`} data-cp="groups">
                {p.groups.map((g) => (
                  <React.Fragment key={g.key}>
                    {g.heading ? (
                      <h3 className="cp46-gh" data-cp="group-head" data-group={g.key}>
                        {g.heading}<span data-cp="group-n">{g.items.length}</span>
                        {g.key === "rec" && p.group === "rec" ? <button type="button" className="cp46-go cp46-gh-l" data-cp="why" data-cx-key="why" onClick={p.onWhy}>{WHY_LINK}</button> : null}
                      </h3>
                    ) : null}
                    <div className="cp46-tiles" data-cp="tiles" data-group={g.key}>
                      {g.items.map((i) => (
                        <CompCard46 key={i.row.key} row={i.row} m={i.m} current={i.current} hideCurrentPill={p.group === "used"}
                          pillsOpen={p.openPills.has(i.row.key)} onTogglePills={() => p.onTogglePills(i.row.key)}
                          onOpen={() => p.onOpen(i.row.key)} onFix={() => p.onFix(i.row.key)} />
                      ))}
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}
            <p className="cp46-lfoot"><button type="button" className="cp46-go" data-cp="add-foot" data-cx-key="add-foot" disabled={!p.canAdd} onClick={p.onAdd}>Add a comp →</button></p>
          </div>
        </section>
      </div>

      <div className="cp46-side" data-cp="side" ref={sideRef} data-pin={pinned ? "1" : "0"}>
        <aside className="cp46-rc cp46-scout" aria-label="The Scout" data-cp="scout">
          <div className="cp46-rc-in">
            <div className="cp46-sch">
              <h2 className="cp46-scth">The Scout</h2>
              <span className="cp46-pill" data-cp="scout-soon">Coming soon</span>
              <img className="cp46-perch" alt="" src={SCOUT_ART} width={118} height={118} />
            </div>
            <div className="cp46-sd">
              <p className="cp46-sd-l">{SCOUT_LINE46}</p>
              <div className="cp51-spv" data-cp="scout-example">
                <Wash51 url={SCOUT_EXAMPLE.coverUrl} kind="book" title={SCOUT_EXAMPLE.title} author={SCOUT_EXAMPLE.author} />
                <span className="cp46-pill is-small cp51-spv-ex" data-cp="scout-example-pill">Example</span>
                <div className="cp51-spv-fan">
                  <Cover46 url={SCOUT_EXAMPLE.coverUrl} kind="book" title={SCOUT_EXAMPLE.title} author={SCOUT_EXAMPLE.author} className="is-scout" />
                </div>
                <b className="cp51-spv-t" data-cp="scout-example-title">{SCOUT_EXAMPLE.title}</b>
                <em className="cp51-spv-by" data-cp="scout-example-by">{`${SCOUT_EXAMPLE.author} · ${SCOUT_EXAMPLE.year}`}</em>
                <div className="cp51-spv-s" data-cp="scout-shares"><span>Shares <b data-cp="shares-n">{example.n} of {example.of}</b></span><Meter51 items={example.items} /></div>
                <span className="cp46-chips cp51-spv-chips" data-cp="scout-pills">
                  {example.items.filter((i) => i.ok).slice(0, 5).map((i) => <span key={i.k} className="cp46-chip" data-cp="scout-pill" data-k={i.k}><CheckBox46 />{i.label}</span>)}
                </span>
                {/* ⚠️ PICTURES OF BUTTONS, NOT BUTTONS: spans, aria-hidden, unreachable by Tab, take no clicks */}
                <div className="cp51-spv-act" aria-hidden="true" data-cp="scout-acts">
                  <span className="cp51-sw-add">Add to my library</span><span className="cp51-sw-no">Not for me</span>
                </div>
              </div>
              <ul className="cp51-sf" data-cp="scout-facts">
                {SCOUT_FACTS51.map((f) => <li key={f.t}><span className="cp51-sf-i" aria-hidden="true">{f.icon}</span><span>{f.t}</span></li>)}
              </ul>
              <button type="button" className="cp46-btn is-wide" data-cp="scout-btn" aria-pressed={p.scoutAsked} onClick={p.onScout}>
                {p.scoutAsked ? "We’ll let you know" : "Tell me when it’s ready"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
