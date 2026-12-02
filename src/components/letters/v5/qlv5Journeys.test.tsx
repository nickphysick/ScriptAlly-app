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
import { LetterCard } from "./LettersV5";
import { letterFacts } from "../../../lib/queryLetters";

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
    expect(t).toContain("How it's structured");
    expect(t).toContain("A line or two is plenty. You'll still tailor each letter to its agent.");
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

describe("the card: the In use pill is its own button, not inside the card's", () => {
  const l = L("l1", "Hook-first");
  const f = letterFacts(l, [], new Map(), new Map());
  const card = (multi: boolean) => renderToStaticMarkup(<LetterCard letter={l} facts={f} rows={new Map()} comps={0} inUse selected multi={multi} />);
  it("two or more letters: the select button closes before the pill button opens", () => {
    const h = card(true);
    const hit = h.indexOf('data-ql5="card-select"');
    const pill = h.indexOf('data-ql5="in-use"');
    expect(hit).toBeGreaterThan(-1);
    expect(pill).toBeGreaterThan(hit);
    expect(h.slice(hit, pill)).toContain("</button>");
    expect(h).toMatch(/<button type="button" class="ql5-ap-u is-live" data-ql5="in-use" aria-haspopup="dialog"/);
  });
  it("one letter: the pill is not interactive and the card does not select", () => {
    const h = card(false);
    expect(h).not.toContain('data-ql5="card-select"');
    expect(h).toMatch(/<span class="ql5-ap-u" data-ql5="in-use">/);
  });
});

describe("navy means in use and nothing else (the stylesheet)", () => {
  const css = readFileSync("src/components/letters/v5/qlv5.css", "utf8");
  const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };
  it("the open letter's bar is white", () => expect(rule(".ql5s .ql5-ob")).toMatch(/background: #fff;/));
  it("the selected card lifts with a white pointer and no navy outline", () => {
    expect(rule(".ql5s .ql5-ap.is-sel")).not.toMatch(/anthracite|navy|outline/);
    expect(rule(".ql5s .ql5-ap.is-sel::after")).toMatch(/border-top-color: #fff;/);
  });
  it("only the in-use band is navy among the card's parts", () => {
    expect(rule(".ql5s .ql5-ap.use .ql5-ap-h")).toMatch(/var\(--ql5-navy\)/);
    expect(rule(".ql5s .ql5-ap-h")).not.toMatch(/navy|anthracite/);
  });
});

describe("every write goes through an existing writer, with an Undo", () => {
  const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
  const journeys = readFileSync("src/components/letters/v5/LetterJourneys.tsx", "utf8");
  const parts = readFileSync("src/components/letters/v5/LettersV5.tsx", "utf8");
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
    expect(page).toMatch(/updateVersion\(l\.id, \{ notes:/);
    expect(page).toMatch(/updateVersion\(l\.id, \{ compIds: ids \}\)/);
    expect(page).toMatch(/updateQuery\(qid, \{ sentVersions: \[lid\] \}\)/);
    expect(page).toMatch(/contentType: "ref"/);
  });
  it("the toasts, word for word", () => {
    expect(page).toContain("`New queries now go out with ${byId(id)?.versionName ?? \"this letter\"}.`");
    expect(page).toContain("`${l.versionName} is retired. Its results stay.`");
    expect(page).toContain("`${l.versionName} is back.`");
    /* ruling 1 (2 Dec): a sent letter's recorded comps stay fixed, and the pencil says what to do instead */
    expect(page).toContain(`COMPS_FIXED = "These comps went out with your queries, so they're fixed. If you're naming different comps now, add a new letter."`);
  });
  it("a letter in use cannot be retired", () => expect(page).toMatch(/if \(!l \|\| id === use\?\.id\) return;/));
});
