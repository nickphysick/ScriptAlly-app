/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5, Phase D — the letter each query went with, as a file kept BY NAME ONLY (`Query.sentLetterFile`).
 * Locks: the field's rule (create, the update allowlist and the update's own group, all at 256), the one writer
 * (`updateQuery`) with an Undo, the chooser's file kinds, the popover's words, and the open letter's rows and count line.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { ComponentType, QueryStatus, type ManuscriptVersion, type Query } from "../../../types";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { OpenLetter } from "./LettersV5";
import { letterFacts, resolveLetters } from "../../../lib/queryLetters";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").trim();
const rules = readFileSync("firestore.rules", "utf8");
const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");

describe("the rule: a file name, optional, at most 256", () => {
  it("isValidQuery names it", () => expect(rules).toContain("&& (data.get('sentLetterFile', null) == null || (data.sentLetterFile is string && data.sentLetterFile.size() <= 256));"));
  it("the update allowlist carries it (hasOnly denies an unlisted key silently)", () => {
    const allow = rules.slice(rules.indexOf("match /queries/{queryId}"), rules.indexOf("isValidQueryUpdate(incoming()", rules.indexOf("match /queries/{queryId}")));
    expect(allow).toContain("'sentLetterFile',");
  });
  it("the update checks it in its own group", () => {
    expect(rules).toContain("&& (!changed.hasAny(['sentLetterFile']) || (true");
    expect(rules).toContain("&& (!('sentLetterFile' in written) || ((data.sentLetterFile is string && data.sentLetterFile.size() <= 256) || data.get('sentLetterFile', null) == null))));");
  });
  it("the type says what it is", () => expect(readFileSync("src/types.ts", "utf8")).toMatch(/sentLetterFile\?: string;/));
});

describe("one writer, with an Undo; no upload", () => {
  it("attach, replace and remove write sentLetterFile through updateQuery", () => {
    expect(page).toMatch(/updateQuery\(q\.id, \{ sentLetterFile: name \}\)/);
    expect(page).toMatch(/updateQuery\(q\.id, \{ sentLetterFile: deleteField\(\)/);
    expect(page).toMatch(/updateQuery\(q\.id, \{ sentLetterFile: before \?\? \(deleteField\(\)/);
  });
  it("nothing reads the file's contents or uploads it", () => expect(page).not.toMatch(/\.text\(\)|uploadBytes|getStorage|FileReader/));
  it("the chooser's file kinds", () => expect(page).toContain('LETTER_FILE_ACCEPT = ".doc,.docx,.pdf,.txt,.rtf,.odt,.pages"'));
  it("the words", () => {
    expect(page).toContain("`Noted: ${firstOf(q)} got ${name}.`");
    expect(page).toContain("`Removed ${had}.`");
    expect(page).toContain("The letter {firstOf(pop.q)} got.");
    expect(page).toContain("QueryHawk keeps the file's name so you know which one went. The file itself stays where it is.");
    expect(page).toMatch(/>\{I\.swap\}Replace it</);
    expect(page).toMatch(/>\{I\.bin\}Remove it</);
  });
});

describe("the open letter's rows: the chip, or the way to attach one", () => {
  const L = { id: "l1", manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: "Hook-first", fileAttached: false, createdDate: "2026-01-01" } as ManuscriptVersion;
  const Q = (id: string, d: string, file?: string) => ({ id, manuscriptId: "m1", userId: "u", agentId: "a1", status: QueryStatus.QUERIED, dateSent: d, sentVersions: ["l1"], ...(file ? { sentLetterFile: file } : {}) }) as Query;
  const render = (qs: Query[]) => {
    const f = letterFacts(L, qs, resolveLetters("m1", qs, [L], []), new Map());
    return renderToStaticMarkup(<OpenLetter letter={L} facts={f} agents={[{ id: "a1", userId: "u", name: "Clara Whitcombe", agency: "Hale & Rowe" } as never]} named={[]}
      inUse solo={false} fileOf={(q) => q.sentLetterFile ?? null} structured={null} compsSection={null} />);
  };
  it("a kept file shows its name; a row without one offers to attach", () => {
    const h = render([Q("q1", "2026-02-01", "Whitcombe_query.pdf"), Q("q2", "2026-02-02")]);
    expect(h).toMatch(/data-ql5="file"[^>]*>.*Whitcombe_query\.pdf/);
    expect(text(h)).toContain("+ Attach the letter you sent");
    expect(text(h)).toContain("1 of 2 has the letter you sent attached");
  });
  it("six rows at most, then See all", () => {
    const qs = Array.from({ length: 8 }, (_, i) => Q(`q${i}`, `2026-02-0${i + 1}`, i < 2 ? `f${i}.docx` : undefined));
    const t = text(render(qs));
    expect((render(qs).match(/data-ql5="row"/g) ?? []).length).toBe(6);
    expect(t).toContain("See all 8 in the Query Centre");
  });
});
