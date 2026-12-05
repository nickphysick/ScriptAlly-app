/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ArtSlot — ONE component, six named slots (board-optimise pack, Phase 3; ref
 * design-refs/art-slots.html).
 *
 * ⚠️ WHERE ART GOES, AND WHERE IT DOES NOT. Two homes are REJECTED with reasons, and the
 * rejections are as load-bearing as the slots:
 *  · NOT in page headers — a permanent illustration is seen five hundred times and read once; it
 *    pushes the work down the page on every visit, and the headers already carry meaning.
 *  · NOT per card — kind is already the pastille band and the family colour; a second signal in
 *    the same place competes rather than reinforces, and sixteen drawings on one screen is a
 *    sticker album, not a desk.
 * Art belongs where the interface has NOTHING TO SAY (an empty column, a fresh page, a cleared
 * desk) or SOMETHING TO MARK (a flow completed, a week reviewed). Both rejections are asserted in
 * artSlots.test.tsx — a rule with no tripwire is a comment.
 *
 * ⚠️ THE PLACEHOLDER SHIPS NOW SO NOTHING SHIFTS LATER. Each slot declares a fixed RATIO from the
 * brief, so the space the illustration will occupy is already reserved: when the asset lands, the
 * artwork replaces the placeholder inside the same box and no layout moves. And a MISSING ASSET
 * DEGRADES TO THE CAPTION — never a broken image — because an `img` whose src 404s is worse than
 * no art at all, and the caption is the piece of it that carries meaning anyway.
 */
import React, { useState } from "react";
import "./artSlot.css";

export type ArtSlotName =
  | "desk-clear"        // Today: nothing committed ∧ nothing urgent ∧ bench exhausted — the hero
  | "noteboard-empty"   // the Noteboard's first run
  | "corkboard-header"  // the Corkboard's header panel (Corkboard v1) — the drawing is not supplied yet
  | "done-empty"        // the Done column before the first tick today (must read at 260px)
  | "dock-seal"         // 600ms flourish as a flow completes, before the card animates to Done
  | "first-run-board"   // the To-do list before the first query — "not yet", not "well done"
  | "seize-the-day"     // Today's plan card — the ONE slot with a real asset committed
  | "agent-unknown"     // Query Centre: the agent context panel with nothing on file to report
  | "no-quick-picks"    // Query Centre stage 1: no unqueried contacts to suggest
  | "pane-unselected"   // Query Centre: the reading pane before a query is chosen
  | "package-mark"      // the submission-package group's mark — ONE mark for every package
  | "dash-mentor-standing"   // Dashboard first visit v1: the Mentor beside the top tip
  | "dash-courier-letter"    // Dashboard first visit v1: the set-up card's "Yes" path
  | "dash-scout-binoculars"  // Dashboard first visit v1: the set-up card's "Not yet" path
  | "dash-mentor-pointing"   // Dashboard feed v1: the Mentor and the chick, pointing, in the Top tip's header
  /* Workspace headers v1 (14 Nov): the navy header's drawing on six more workspace pages (the Corkboard reuses
     "corkboard-header") — placeholders until the cut-outs arrive */
  | "responses-header" | "analytics-header" | "discover-header" | "comps-header" | "versions-header" | "manuscripts-header"
  /* Materials overview v1 (4 Dec): the Overview's navy header — a placeholder (v3 removed the banner and its slot) */
  | "materials-header"
  /* Materials overview v2 (4 Dec): a drawing beside every step's heading, alternating left and right — placeholders */
  | "materials-step-manuscript" | "materials-step-versions" | "materials-step-sample"
  | "materials-step-materials" | "materials-step-packages" | "materials-step-query"
  /* Versions v8 (5 Dec): the Making changes card and the two sections under the columns — placeholders */
  | "versions-making-changes" | "versions-connect" | "versions-went-out";

interface SlotBrief {
  /** The illustrator's brief, one line — rendered as the placeholder's own caption. */
  caption: string;
  /** Intrinsic size from the brief. The BOX is ratio-locked to this, never to a fixed height. */
  w: number;
  h: number;
  /** The asset path, once it exists. Absent = placeholder only (every slot, today). */
  src?: string;
  /** Alt text for the day the asset lands — descriptive, never "illustration". */
  alt: string;
}

/**
 * ⚠️ A BRIEF IS FOR THE ILLUSTRATOR, NEVER FOR THE READER (tasks-viewport fixes, 7 Aug). These
 * captions used to render as body text under every placeholder, so a writer met "An empty letter
 * tray, a pen laid down." as though it were something the app was telling them. They live HERE
 * and in code comments only; the placeholder shows the slot's name in mono and nothing else.
 *
 * ⚠️ THE BRIEFS, VERBATIM FROM THE REF. This record is the illustrator's handover and the
 * component's contract at once: change a ratio here and the reserved space changes everywhere the
 * slot appears, which is exactly the coupling you want.
 */
export const ART_SLOTS: Record<ArtSlotName, SlotBrief> = {
  "desk-clear": {
    caption: "The hero — the writer’s desk at rest: manuscript squared, lamp off, teacup done.",
    w: 520, h: 300,
    alt: "A writer’s desk at rest — the manuscript squared, the lamp off, the teacup finished",
  },
  "noteboard-empty": {
    caption: "A corkboard with one blank card and a pin.",
    w: 380, h: 200,
    alt: "A corkboard with a single blank card pinned to it",
  },
  /* The Corkboard's header panel (ref design-refs/corkboard-v4, `.pn-art`: 250 × 136). BRIEF: the Courier
     pinning a note to a board. It sits on the navy panel, so the drawing wants a light line or its own
     ground. ⚠️ A PLACEHOLDER UNTIL NICK SUPPLIES IT — the box is the ref's, so nothing moves when it lands. */
  "corkboard-header": {
    caption: "The Courier pinning a note to a board.",
    w: 250, h: 136,
    alt: "The Courier pinning a note to a corkboard",
  },
  "done-empty": {
    caption: "An empty letter tray, a pen laid down.",
    w: 240, h: 150,
    alt: "An empty letter tray with a pen laid down beside it",
  },
  "dock-seal": {
    caption: "The completion stamp — a wax seal struck as the flow finishes.",
    w: 120, h: 120,
    alt: "A wax seal, freshly struck",
  },
  "first-run-board": {
    caption: "An empty desk waiting to be used — before the first query.",
    w: 460, h: 260,
    alt: "An empty writing desk, waiting to be used",
  },
  /* ⚠️ THE ONLY SLOT WITH A REAL ASSET (tasks-viewport P2). It arrived embedded in
     today-redesign.html as base64; it is committed at public/todo-seize-the-day.png and read by
     path like any other. The `src` is what takes this slot off the placeholder path — every
     other brief still renders its caption, and the degrade route is shared, so a 404 here lands
     back on the caption rather than a broken-image glyph. */
  "seize-the-day": {
    caption: "The plan-your-day mark, on the card that opens the pass over Up next.",
    w: 100, h: 100,
    src: "/todo-seize-the-day.png",
    alt: "A mark for planning the day ahead",
  },
  /* Query Centre · stage 2's right column when the agent record is a name and nothing else.
     BRIEF: a closed reference book on a desk, seen from above, with the reader's chair empty —
     the record exists but has not been filled in yet. Quiet, no question mark, no shrug: this is
     an invitation to go and find out, not a fault being reported. */
  /* Query Centre · stage 1's right column when there is nobody to suggest — either the contact
     list is empty or every agent on it has been queried. BRIEF: an open address book with its
     ribbon marker laid flat across a blank spread. Not a shrug and not an error: both states
     are ordinary, and one of them (you have queried everyone) is an achievement. */
  "no-quick-picks": {
    caption: "An open address book, its ribbon across a blank page",
    w: 220, h: 150,
    alt: "An open address book with a ribbon marker on a blank page",
  },
  "agent-unknown": {
    caption: "A closed reference book, waiting to be opened",
    w: 220, h: 150,
    alt: "A closed reference book on an empty desk",
  },
  /* Query Centre · the reading pane before anything is selected (ref 176). BRIEF: a letter rack or
     pigeonholes seen straight on, several letters filed and none drawn out — the correspondence is
     all there, waiting for one to be picked up. Calm and ordinary: nothing is missing and nothing
     has gone wrong, the reader simply has not chosen yet.
     ⚠️ 210×150 IS THE REF'S OWN BOX. The caption's position is fixed by it, so the watercolour can
     drop into the same space later with no layout change — which is the whole reason this ships as
     a placeholder rather than as blank space. */
  /* The submission-package group, in the send and on the Packages page (refs 177/178). BRIEF: a
     small stack of papers squared up and tied with a ribbon — a set prepared in advance, ready to
     go out. It is a TEMPLATE mark, so it must not read as a sent letter or an envelope: nothing in
     flight, nothing addressed.
     ⚠️ ONE MARK FOR EVERY PACKAGE, never one per package. A package is a template the writer built,
     not a brand — a mark per package would make "which package" a visual identity and turn a list
     of three into three logos. */
  "package-mark": {
    caption: "A squared-up stack of papers tied with a ribbon",
    w: 40, h: 40,
    alt: "A small stack of prepared papers, tied",
  },
  /* DASHBOARD FIRST VISIT v1 (ref design-refs/dashboard-first-visit-v1/). The three drawings the pre-query
     dashboard is waiting for — ⚠️ PLACEHOLDERS UNTIL NICK SUPPLIES THEM; each box is the ref's, so nothing moves
     when they land. Never an image already on the page (the chart's Mentor, the Closed card's Archivist). */
  "dash-mentor-standing": {
    caption: "The Mentor, standing, beside the top tip.",
    w: 110, h: 140,
    alt: "The Mentor hawk, standing",
  },
  "dash-courier-letter": {
    caption: "The courier hawk carrying a letter.",
    w: 140, h: 118,
    alt: "The courier hawk carrying a letter",
  },
  /* Dashboard feed v1 · the Top tip card's yellow header: the Mentor pointing, the chick beside him, standing on the
     header's bottom edge. Supplied with the pack (design-refs/dashboard-feed-v1/art/mentor-pointing.png, already
     flipped), resized to 317×260 — 2.5× the 104px it is drawn at. */
  "dash-mentor-pointing": {
    caption: "The Mentor pointing, with the chick beside him, in the Top tip's header.",
    w: 317, h: 260,
    src: "/images/dash/mentor-pointing.png?v=1",
    alt: "The Mentor hawk pointing, with a chick beside him",
  },
  /* Workspace headers v1 (14 Nov): the shared navy header's drawing (shell/WorkspaceNavyHeader), in the Query Centre
     header's art column. ⚠️ HEADER SLOTS, against this file's "NOT in page headers" — Nick's ruling for the navy
     headers (as Query letters v2.4's was), which postdates that rule. 190 × 142 (4:3), the box each drawing will fill.
     When one lands, give its brief a `src` and nothing else moves. */
  "responses-header": {
    caption: "The Responses header — the wall-building hawk, cut out, for the navy panel beside the page title.",
    w: 190, h: 142,
    alt: "The hawk building a wall of replies",
  },
  "analytics-header": {
    caption: "The Analytics header — the Archivist with his ledger, cut out, for the navy panel.",
    w: 190, h: 142,
    /* Analytics v26 §A: the Archivist enrolled at design-refs/analytics-v21/analytics-archivist.webp (same bytes) */
    src: "/images/analytics/analytics-archivist.webp?v=1",
    alt: "The Archivist hawk reading his ledger",
  },
  "discover-header": {
    caption: "The Discover header — the Scout with his binoculars, cut out, for the navy panel.",
    w: 190, h: 142,
    alt: "The Scout hawk looking through binoculars",
  },
  "comps-header": {
    caption: "The Comparable titles header — the Archivist carrying books, cut out, for the navy panel.",
    w: 190, h: 142,
    alt: "The Archivist hawk carrying a stack of books",
  },
  "materials-header": {
    caption: "The Materials overview header — a hawk laying out a letter, a synopsis and pages, cut out, for the navy panel.",
    w: 190, h: 142,
    alt: "A hawk laying out a query letter, a synopsis and a sample of pages",
  },
  /* Materials overview v2: the six step drawings (design-refs/materials-overview-v2.html, its `.artx` boxes: 300 × 225,
     the sample's 320 × 240). The briefs are the build prompt's, verbatim. */
  "materials-step-manuscript": {
    caption: "The Scribe at the desk with the finished manuscript, pages squared up and tied with string",
    w: 300, h: 225,
    alt: "The Scribe hawk at a desk with a finished manuscript tied with string",
  },
  "materials-step-versions": {
    caption: "The Archivist setting three bound drafts side by side, a ribbon marking the newest",
    w: 300, h: 225,
    alt: "The Archivist hawk setting out three bound drafts, a ribbon in the newest",
  },
  "materials-step-sample": {
    caption: "A hawk pulling a few pages from the front of a book",
    w: 320, h: 240,
    alt: "A hawk pulling a few pages from the front of a book",
  },
  "materials-step-materials": {
    caption: "The Scribe laying a letter, a synopsis and a card out on the desk",
    w: 300, h: 225,
    alt: "The Scribe hawk laying out a letter, a synopsis and a card on a desk",
  },
  "materials-step-packages": {
    caption: "The Archivist tying a bundle with string and writing its label",
    w: 300, h: 225,
    alt: "The Archivist hawk tying a bundle with string and writing its label",
  },
  "materials-step-query": {
    caption: "The Courier lifting off with the envelope in its talons",
    w: 300, h: 225,
    alt: "The Courier hawk lifting off with an envelope in its talons",
  },
  /* Versions v8 (5 Dec, design-refs/versions-v8): placeholders until the drawings arrive */
  "versions-making-changes": {
    caption: "The Scribe at a writing desk",
    w: 232, h: 120,
    alt: "The Scribe hawk at a writing desk",
  },
  "versions-connect": {
    caption: "A hawk perched on a branching tree",
    w: 168, h: 112,
    alt: "A hawk perched on a branching tree",
  },
  "versions-went-out": {
    caption: "The Courier setting off with a satchel",
    w: 168, h: 112,
    alt: "The Courier hawk setting off with a satchel",
  },
  "versions-header": {
    caption: "The Versions header — the Scribe writing in his book, cut out, for the navy panel.",
    w: 190, h: 142,
    alt: "The Scribe hawk writing in a book",
  },
  "manuscripts-header": {
    caption: "The Manuscripts header — the Scribe with his quill, cut out, for the navy panel.",
    w: 190, h: 142,
    alt: "The Scribe hawk holding a quill",
  },
  "dash-scout-binoculars": {
    caption: "The scout hawk with binoculars.",
    w: 140, h: 118,
    alt: "The scout hawk looking through binoculars",
  },
  "pane-unselected": {
    caption: "A letter rack, filed and waiting for one to be drawn out",
    w: 210, h: 150,
    alt: "A rack of filed letters, none drawn out",
  },
};

export interface ArtSlotProps {
  name: ArtSlotName;
  /** Cap the rendered width (the Done vignette must read at 260px inside its column). */
  maxWidth?: number;
  className?: string;
  /** A stand-in drawing shown until the slot's own `src` exists (Materials overview v3). It is decorative (empty
   *  alt, hidden from assistive tech): it is not the briefed drawing, so the brief's alt would describe something
   *  that is not there. The moment the brief gains a `src`, that wins and this is ignored — the real art drops in
   *  with no change at the call site. */
  standIn?: string;
}

export const ArtSlot: React.FC<ArtSlotProps> = ({ name, maxWidth, className, standIn }) => {
  const brief = ART_SLOTS[name];
  /* ⚠️ THE DEGRADE PATH. `src` is absent for every slot today, and when one lands a 404 or a
     decode failure flips this — either way the caption renders alone. A broken-image glyph in an
     empty state would be the app looking broken exactly where it is trying to be gracious. */
  const [failed, setFailed] = useState(false);
  const src = brief.src ?? standIn;
  const showArt = !!src && !failed;
  /* ⚠️ THE BOX IS ALWAYS EXPLICIT. `maxWidth` caps the slot; without one the brief's own width is
     the box. Both dimensions are computed here so the rendered element carries real numbers
     rather than inheriting whatever the parent happens to offer. */
  const boxW = maxWidth ?? brief.w;
  const boxH = Math.round((brief.h / brief.w) * boxW);

  return (
    <figure
      className={`art art--${name}${className ? ` ${className}` : ""}`}
      style={maxWidth ? { maxWidth } : undefined}
      data-art={name}
      data-art-stand-in={!brief.src && standIn ? "" : undefined}
    >
      {/* ⚠️ THE SLOT ALWAYS SIZES ITS OWN OUTPUT (7 Aug fix). The asset used to render at its
          natural size, unbounded, and spilled out of the card behind the page content. A slot
          DECLARES a box and the artwork lives inside it — `object-fit: contain` so it is never
          distorted, `max-width/height: 100%` so it can never exceed the box, `display: block` so
          it is not sitting on a text baseline. NEVER a background-image (unmeasurable, and it
          takes the alt text with it) and never a bare <img>. */}
      {showArt ? (
        <img
          className="art-img art-real"
          src={src}
          alt={brief.src ? brief.alt : ""}
          aria-hidden={brief.src ? undefined : true}
          width={boxW}
          height={boxH}
          style={{ width: boxW, height: boxH }}
          onError={() => setFailed(true)}
        />
      ) : (
        /* The ratio box reserves exactly the room the artwork will take, so nothing shifts when
           it lands. Its only content is the slot's NAME, in mono — see the brief note above. */
        <div className="art-box" style={{ paddingTop: `${(brief.h / brief.w) * 100}%` }}>
          <span className="art-ph" aria-hidden>
            <span className="art-phk">ART · {name.toUpperCase()}</span>
          </span>
        </div>
      )}
    </figure>
  );
};
