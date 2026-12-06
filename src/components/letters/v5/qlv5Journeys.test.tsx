/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5, Phase C — locks on the journeys and the writes. This repo's tests read source and static markup (no
 * DOM), so the interactive behaviour is measured on the built page (tests/e2e/queryLettersV5.measure.ts); these hold
 * what markup and source can: the journeys' words and fields, the In use pill outside the card's button, navy kept to
 * "in use", and every write going through an existing writer with an Undo.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { ComponentType, QueryStatus, type ManuscriptVersion, type Query } from "../../../types";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { NewLetterPanel, PickPanel } from "./LetterJourneys";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
const L = (id: string, name: string, x: Partial<ManuscriptVersion> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: name, fileAttached: false, createdDate: "2026-03-01", ...x }) as ManuscriptVersion;
const Q = (id: string, x: Partial<Query> = {}) => ({ id, manuscriptId: "m1", userId: "u", agentId: "a1", status: QueryStatus.QUERIED, dateSent: "2026-10-03T00:00:00.000Z", ...x }) as Query;
const noop = () => undefined;
const nl = (first: boolean) => renderToStaticMarkup(
  <NewLetterPanel first={first} names={["Hook-first"]} comps={[{ key: "c1", title: "Elizabeth Is Missing" }]}
    onSave={async () => null} onUndo={async () => undefined} renderCard={() => null} firstNote={() => null} inUseAfter={() => false}
    onAgain={noop} onClose={noop} onDone={noop} />,
);

describe("New letter: the reference's heading, fields and footer", () => {
  it("the heading and the three questions, word for word", () => {
    const t = text(nl(false));
    expect(t).toContain("A new letter. How's this one structured?");
    expect(t).toContain("What do you call it?");
    /* v6: the free text became an ordered list (`includes`) */
    expect(t).toContain("What does it include?");
    expect(t).toContain("List the parts in the order they appear. You can change this later.");
    expect(t).not.toContain("How it's structured");
    expect(t).toContain("Comps it names");
    expect(t).toContain("Elizabeth Is Missing");
    expect(t).toContain("From your comparable titles.");
    expect(t).toContain("Use it for new queries Log a query will pick it for you. You can still choose another each time.");
  });
  it("the Archivist in the navy head", () => expect(nl(false)).toContain('src="/images/archivist-head.png"'));
  it("Cancel on the left, Save letter on the right, disabled until it has a name", () => {
    const h = nl(false);
    expect(h).toMatch(/data-ql5j="cancel"[^>]*>Cancel<\/button><span class="laq-sp"><\/span><button type="button" class="laq-btn" data-ql5j="save" disabled="">Save letter</);
  });
  it("the first letter has no toggle (it is in use automatically)", () => {
    expect(nl(true)).not.toContain('data-ql5j="use"');
    expect(nl(false)).toContain('data-ql5j="use"');
  });
  it("no letter text is asked for", () => expect(text(nl(false))).not.toMatch(/Paste|letter text|Upload/i));
});

describe("Pick them: one row per unpicked query, the live letters as chips", () => {
  const h = renderToStaticMarkup(
    <PickPanel queries={[Q("q1"), Q("q2", { status: QueryStatus.PARTIAL_REQUESTED })]} agents={[{ id: "a1", userId: "u", name: "Saoirse Achebe", agency: "Greenhouse Literary" } as never]}
      letters={[L("l1", "Hook-first"), L("l2", "Comps-forward")]} onSave={async () => true} onUndo={async () => undefined} onClose={noop} />,
  );
  const t = text(h);
  it("the heading", () => expect(t).toContain("2 queries, no letter yet. Which one went with each?"));
  it("each row: name, agency · Queried d MMM, the status pill", () => {
    expect(t).toContain("Saoirse Achebe Greenhouse Literary · Queried 3 Oct Queried");
    expect(t).toContain("Partial requested");
  });
  it("a chip per live letter on each row, none chosen", () => {
    expect((h.match(/data-ql5j="chip"/g) ?? []).length).toBe(4);
    expect(h).not.toContain('aria-pressed="true"');
  });
  it("Save is disabled at 0", () => expect(h).toMatch(/data-ql5j="save" disabled="">Save</));
});

/* Query letters v6 (6 Dec) retired "the card: the In use pill is its own button" and "navy means in use and nothing else":
   the card row is gone, and v6's list makes navy mean SELECTED (the pill means in use). Their successors are
   ../v6/qlv6Desk.test.tsx ("the list: navy means selected, the pill means in use"). */

describe("every write goes through an existing writer, with an Undo", () => {
  const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
  const journeys = readFileSync("src/components/letters/v5/LetterJourneys.tsx", "utf8");
  const parts = readFileSync("src/components/letters/v6/LettersV6.tsx", "utf8");
  it("no direct Firestore calls and no confirm dialogs", () => {
    for (const s of [page, journeys, parts]) {
      expect(s).not.toMatch(/\b(updateDoc|setDoc|addDoc|deleteDoc|writeBatch)\(/);
      expect(s).not.toMatch(/showConfirm|window\.confirm/);
    }
  });
  it("nothing writes letter text", () => {
    for (const s of [page, journeys, parts]) expect(s).not.toMatch(/contentDraft\s*[:=]|wordCount\s*:/);
  });
  it("each action names its writer", () => {
    expect(page).toMatch(/updateManuscriptQuiet\(ms\.id, \{ inUseLetterId: id \}\)/);
    expect(page).toMatch(/await archiveVersion\(id\)/);
    expect(page).toMatch(/await restoreVersion\(id\)/);
    expect(page).toMatch(/updateVersion\(selLetter\.id, includesWrite\(\[\.\.\.includes, v\]\)\)/);
    expect(page).toMatch(/updateVersion\(l\.id, \{ compIds: \(had \?\? \[\]\)\.filter\(\(x\) => x !== id\) \}\)/);
    expect(page).toMatch(/updateVersion\(l\.id, letterFileWrite\(file\.name, new Date\(\)\)\)/);
    expect(page).toMatch(/updateVersion\(l\.id, \{ versionName: next\.slice\(0, 256\) \}\)/);
    expect(page).toMatch(/updateQuery\(qid, \{ sentVersions: \[lid\] \}\)/);
    expect(page).toMatch(/contentType: "ref"/);
    /* the old "How it's structured" text is never written from this page */
    expect(page).not.toMatch(/\{ notes:/);
  });
  it("the toasts, word for word", () => {
    expect(page).toContain("`New queries now go out with ${byId(id)?.versionName ?? \"this letter\"}.`");
    expect(page).toContain("`${l.versionName} retired. You can bring it back at any time.`");
    expect(page).toContain("`${l.versionName} is back.`");
    expect(page).toContain("`Removed from ${l.versionName}.`");
    expect(page).toContain("`${title} removed from ${l.versionName}.`");
    expect(page).toContain('before.letterFile ? "Letter file replaced." : `Letter attached to ${l.versionName}.`');
    expect(page).toContain("`${had.letterFile} removed.`");
    expect(page).toContain("`Renamed to ${next}.`");
  });
  it("a letter in use cannot be retired", () => expect(page).toMatch(/if \(!l \|\| id === use\?\.id\) return;/));
});
