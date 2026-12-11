/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscripts v29 — the unit locks beside the page. Manuscript v30 (11 Dec) replaced v29's desk with The book, so its
 * B, C, D1–D2, E1 and F4 locks went with the frames (The book's are v30/msv30.test.tsx); the rules, the header and the
 * drawer stay here (design-refs/manuscripts-v29/manuscripts-v29.html). Source and
 * markup only (this repo's Vitest runs in node, no DOM): the rendered page's geometry, focus, clipboard and the
 * save → Undo round trip are tests/e2e/manuscriptsV29.measure.ts.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { renderPageSeededWith, noNavigate, setActiveManuscript } from "../../../test/pageSmoke";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { ManuscriptPage } from "../v12/ManuscriptPage";
import { writeClipboard } from "./Msv29Parts";
import {
  queryFoot, sinceShown, unquoted, splitLastWord, countWords, inverseOf, pitchChanged,
} from "../../../lib/manuscriptV29";
import { ManuscriptStatus, QueryStatus } from "../../../types";
import type { Manuscript } from "../../../types";

afterEach(() => { setActiveManuscript(null); vi.unstubAllGlobals(); });
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").trim();

const SYN = "On the morning of his father’s funeral, MURPHY (41) takes the urn from the undertaker’s and drives for the Dublin ferry. His father asked, once and only to him, to be scattered off the Welsh coast where he worked as a young man. The family plot in Kildare has been paid for; his sister ORLA (44) has organised everything, and nobody else believes the request was ever made.\n\nMurphy misses the first sailing after his car is clamped. Stuck in the port, he meets DES, a retired lorry driver who knew his father under a different name.";
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

const FULL = (over: Partial<Manuscript> = {}): Manuscript => ({
  id: "m1", userId: "smoke-user", title: "Murphy’s Day Out", genre: "Literary mystery", subGenres: ["Book club", "Crime"],
  ageCategory: "Adult", wordCount: 84000, status: ManuscriptStatus.QUERYING, statusChangedDate: "2026-03-10T00:00:00.000Z",
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea before his sister finds out he took them.",
  elevatorPitch: "It’s a road trip with an urn.", synopsis: SYN, createdDate: "2026-01-01T00:00:00.000Z",
  ...over,
} as Manuscript);
const NEW = (): Manuscript => ({
  id: "m1", userId: "smoke-user", title: "Murphy’s Day Out", genre: "Literary mystery", subGenres: [], ageCategory: "Adult",
  wordCount: 0, status: ManuscriptStatus.DRAFTING, createdDate: "2026-01-01T00:00:00.000Z",
} as unknown as Manuscript);
const Q = (n: number, first = "2026-03-10T09:00:00.000Z") => Array.from({ length: n }, (_, i) => ({
  id: `q${i}`, userId: "smoke-user", manuscriptId: "m1", agentId: "a1", packageId: "", status: QueryStatus.QUERIED,
  dateSent: i === 0 ? first : "2026-04-01T00:00:00.000Z", personalisationNotes: "", materialsWanted: [],
}));
const render = (ms: Manuscript, queries: unknown[] = []) => {
  setActiveManuscript("m1");
  return renderPageSeededWith(<ManuscriptPage onNavigate={noNavigate} />, "/manuscripts", { manuscripts: [ms], queries });
};
const part = (html: string, probe: string) => {
  const i = html.indexOf(`data-ms29="${probe}"`);
  expect(i, `${probe} is on the page`).toBeGreaterThan(-1);
  return html.slice(html.lastIndexOf("<", i));
};

/* ══ the rules ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

describe("R — the pure rules", () => {
  it("R2 the queries foot: many, one, none", () => {
    expect(queryFoot(14)).toEqual({ n: 14, text: "queries sent for this book", link: "See them" });
    expect(queryFoot(1)).toEqual({ n: 1, text: "query sent for this book", link: "See them" });
    expect(queryFoot(0)).toEqual({ n: null, text: "No queries sent for this book yet.", link: "Log a query" });
  });
  it("R3 since only when Querying and a date exists", () => {
    expect(sinceShown(FULL(), "2026-03-10T09:00:00Z")).toBe("10 Mar 2026");
    expect(sinceShown(FULL(), "2026-03-10T09:00:00Z", true)).toBe("10 March 2026");
    expect(sinceShown(FULL(), null)).toBeNull();
    expect(sinceShown(FULL({ status: ManuscriptStatus.SHELVED }), "2024-02-01")).toBeNull();
    expect(sinceShown(FULL({ shelved: true } as Partial<Manuscript>), "2024-02-01")).toBeNull();
    expect(sinceShown(FULL({ status: ManuscriptStatus.DRAFTING }), "2024-02-01")).toBeNull();
  });
  it("R4 the logline's own quote marks are dropped from the display only; the last word carries the mark", () => {
    expect(unquoted("“Already quoted.”")).toBe("Already quoted.");
    expect(unquoted("\"Straight quotes\"")).toBe("Straight quotes");
    expect(unquoted("Murphy’s day.")).toBe("Murphy’s day.");
    expect(unquoted("“”")).toBe("“”");
    expect(splitLastWord("  A ferry skipper races the tide. ")).toEqual({ head: "A ferry skipper races the ", last: "tide." });
    expect(countWords(" a  b\n\nc ")).toBe(3);
    expect(countWords("")).toBe(0);
  });
  it("R5 the inverse puts back exactly what the save changed — deleteField() for a field that was absent", () => {
    const before = FULL({ elevatorPitch: undefined });
    delete (before as unknown as Record<string, unknown>).elevatorPitch;
    const inv = inverseOf(before, {
      title: before.title, genre: before.genre, subGenres: ["Book club", "Crime"], ageCategory: "Adult", wordCount: 90000,
      logline: before.logline, status: ManuscriptStatus.REVISING, elevatorPitch: "Now written.",
    });
    expect(Object.keys(inv).sort()).toEqual(["elevatorPitch", "status", "statusChangedDate", "wordCount"]);
    expect(inv.wordCount).toBe(84000);
    expect(inv.status).toBe(ManuscriptStatus.QUERYING);
    expect(inv.statusChangedDate).toBe("2026-03-10T00:00:00.000Z");
    expect((inv.elevatorPitch as { isEqual?: unknown }).isEqual).toBeTypeOf("function");
    expect(inverseOf(before, { title: before.title, wordCount: 84000 })).toEqual({});
    /* a key the rules require is never deleted (legacy data without one): the Undo would be denied whole */
    const legacy = { ...before } as unknown as Record<string, unknown>;
    delete legacy.logline;
    expect(inverseOf(legacy as unknown as Manuscript, { logline: "", wordCount: 90000 })).toEqual({ wordCount: 84000 });
    expect(pitchChanged(before, { logline: before.logline, elevatorPitch: "Now written." })).toEqual(["elevatorPitch"]);
  });
  it("R6 Copy writes the stored text verbatim; a refused write reports false", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await writeClipboard("“Mine.”")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("“Mine.”");
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => { throw new Error("denied"); } } });
    expect(await writeClipboard("x")).toBe(false);
    vi.stubGlobal("navigator", {});
    expect(await writeClipboard("x")).toBe(false);
  });
});

/* ══ Everyday ════════════════════════════════════════════════════════════════════════════════════════════════════ */

describe("Everyday — all three written, a long synopsis, further genres, Querying since 10 Mar, 14 queries", () => {
  const html = render(FULL(), Q(14));
  it("A1 the header has ONE button, Edit details, with the pen; Edit and View summary are gone", () => {
    /* Manuscript v30: the switch follows the header now, so the header ends where the switch starts */
    const hd = html.slice(html.indexOf('data-wsnh="header"'), html.indexOf('data-ms30="switch"'));
    const btns = [...hd.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => text(m[1]));
    expect(btns).toEqual(["Edit details"]);
    expect(hd).toMatch(/data-ms29="edit-details"[^>]*><svg/);
    expect(text(html)).not.toMatch(/View summary/);
    expect(html).not.toContain('data-ms27="full"');
  });
  it("A2 the vitals: 84,000 words, the genre, the age, Querying since 10 Mar 2026", () => {
    const v = part(html, "vitals");
    expect(text(v.slice(0, v.indexOf("</div></div>") + 12))).toBe("84,000 words Literary mystery Adult Querying since 10 Mar 2026");
  });
  it("D3 the retired parts are gone: the book view, the logline strip, the foot and its tiles", () => {
    for (const p of ['data-ms27="book"', 'data-ms27="logline"', 'data-ms28="foot"', 'data-ms28="tile-versions"', "ms27-bx"]) expect(html).not.toContain(p);
    expect(text(html)).not.toMatch(/Multiple manuscripts|Open Versions|Open Submission packages/);
    for (const f of ["v27/BookView.tsx", "v28/MsFoot.tsx", "v28/QuotedLine.tsx"]) expect(existsSync(join(__dirname, "..", f)), f).toBe(false);
  });
});

/* ══ Just added ══════════════════════════════════════════════════════════════════════════════════════════════════ */

describe("Just added — none written, no word count, Drafting, no queries", () => {
  const html = render(NEW());
  it("A3 Add a word count replaces the numeral; the status is Drafting with no since", () => {
    expect(html).toMatch(/data-ms29="add-words"[^>]*>Add a word count<\/button>/);
    expect(text(part(html, "vit-status").slice(0, 200))).toMatch(/^Drafting\b/);
    expect(text(html)).not.toMatch(/since/);
  });
});

/* ══ the drawer's three additions (source: the behaviour is measured in the e2e harness) ═════════════════════════ */

describe("F — the drawer: Undo, the word-count entry, the flash", () => {
  const drawer = readFileSync(join(__dirname, "..", "v28", "MsEditDrawer.tsx"), "utf8");
  const page = readFileSync(join(__dirname, "..", "v12", "ManuscriptPage.tsx"), "utf8");
  it("F1 the saved toast carries Undo with the undone message; a no-op save offers none", () => {
    expect(drawer).toContain("showToast({ message: SAVED, undo: () => undo(inverse), undoneMessage: UNDONE })");
    expect(drawer).toContain("if (undo && Object.keys(inverse).length)");
  });
  it("F2 Undo never goes back through the narrating write, and deletes the feed row the save made", () => {
    const u = page.slice(page.indexOf("const undo = async"), page.indexOf("const copy = async"));
    expect(u).toContain("updateManuscriptQuiet(msId, fields");
    expect(u).not.toMatch(/\bupdateManuscript\(/);
    expect(u).toContain("deleteActivity(id)");
  });
  it("F3 Add a word count opens the drawer on the word count input", () => {
    expect(page).toContain('onAddWords={() => openEdit("wordCount")}');
    expect(drawer).toContain('field === "wordCount" ? "#ms21-f-words"');
  });
});
