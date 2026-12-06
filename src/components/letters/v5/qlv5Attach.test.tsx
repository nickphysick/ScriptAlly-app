/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5, Phase D — the letter each query went with, as a file kept BY NAME ONLY (`Query.sentLetterFile`).
 * Locks: the field's rule (create, the update allowlist and the update's own group, all at 256), the one writer
 * (`updateQuery`) with an Undo, the chooser's file kinds, the popover's words, and the open letter's rows and count line.
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());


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

/* Query letters v6 (6 Dec) retired "the open letter's rows" with the open letter itself. The rows are now the desk's
   queries table (../v6/qlv6Results.test.tsx). */
