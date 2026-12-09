/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 — the page's words and model (lib/synopsesV1). Each lock was proved red on a planted break.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as Y from "./synopsesV1";
import { ComponentType, QueryStatus, type ManuscriptVersion, type Query, type SubmissionPackage } from "../types";
import type { PieceContext } from "./packagesV40";

const syn = (id: string, extra: Partial<ManuscriptVersion> = {}): ManuscriptVersion => ({
  id, manuscriptId: "m", userId: "u", componentType: ComponentType.SYNOPSIS, versionName: id.toUpperCase(), fileAttached: false,
  createdDate: "2026-12-01T10:00:00Z", ...extra,
}) as ManuscriptVersion;
const letter = { id: "l1", manuscriptId: "m", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: "L", fileAttached: false, createdDate: "2026-11-01" } as ManuscriptVersion;
const pkg = (id: string, synopsisVersionId: string, extra: Partial<SubmissionPackage> = {}): SubmissionPackage => ({
  id, userId: "u", manuscriptId: "m", packageName: id, status: "Active", createdDate: "2026-11-01",
  queryLetterVersionId: "l1", synopsisVersionId, samplePagesVersionId: "", ...extra,
}) as SubmissionPackage;
const q = (id: string, status: string, extra: Partial<Query> = {}): Query => ({ id, userId: "u", agentId: `a-${id}`, manuscriptId: "m", status, dateSent: "2026-12-02", ...extra }) as unknown as Query;

const S = [
  syn("s1", { contentDraft: "One two three four", createdDate: "2026-12-03T00:00:00Z" }),
  syn("s2", { contentDraft: "", createdDate: "2026-12-04T00:00:00Z" }),
  syn("s3", { contentDraft: "Old text", status: "Retired", createdDate: "2026-12-05T00:00:00Z" }),
  syn("s4", { contentType: "ref", fileName: "synopsis.docx", createdDate: "2026-12-02T00:00:00Z" }),
];
const P = [pkg("p1", "s1"), pkg("p2", "s1", { status: "Retired" }), pkg("p3", "s2")];
const Q = [
  q("q1", QueryStatus.FULL_REQUESTED, { sentHow: "individual", sentVersions: ["l1", "s1"] }),
  q("q2", QueryStatus.REJECTED, { sentHow: "package", sentPackageId: "p1", packageId: "p1", sentVersions: ["l1", "s1"] }),
  q("q3", QueryStatus.QUERIED, { sentHow: "individual", sentVersions: ["l1"] }),
  q("q4", QueryStatus.QUERIED, { packageId: "" }),
  q("q5", QueryStatus.QUERIED, { sentHow: "individual", sentVersions: ["l1", "s3"] }),
];
const ctx: PieceContext = { packages: P, materials: [...S, letter], versions: [] };
const rows = Y.synRows({ synopses: S, packages: P, queries: Q, ctx, activePackageId: "p1", rowOf: () => undefined });
const by = (id: string) => rows.find((r) => r.id === id)!;

describe("synopsesV1 — the words, word for word", () => {
  it("the frame, the list, the open synopsis", () => {
    expect([Y.PAGE_TITLE, Y.PAGE_SUB, Y.NEW_BUTTON, Y.MINE_HEADING]).toEqual(["Synopses", "Write and keep your synopses, add them to packages and see which gets replies", "+ New synopsis", "My synopses"]);
    expect([Y.cardLine(412, 1), Y.cardLine(null, 0), Y.cardLine(1200, 3)]).toEqual(["412 words · In 1 package", "No text yet · Not in a package", "1,200 words · In 3 packages"]);
    expect([Y.NOT_SENT, Y.NOT_WRITTEN]).toEqual(["Not sent yet", "Not written yet"]);
    expect([Y.TEXT_HEADING, Y.EMPTY_TEXT, Y.WRITE_BUTTON]).toEqual(["The synopsis", "Nothing’s written here yet. Write it in, or paste it from wherever you keep it.", "Write the synopsis"]);
    expect([Y.LOCK_LINE, Y.LOCK_COPY]).toEqual(["It’s gone out, so the text stays as it was sent.", "Make a copy to change it"]);
    expect([Y.PKGS_HEADING, Y.pkgsCount(1), Y.pkgsCount(2), Y.NO_PKGS]).toEqual(["Packages that send it", "1 package", "2 packages", "It isn’t in a package yet. Choose it when you make or change one."]);
    expect([Y.NOT_GONE, Y.WRITE_FIRST]).toEqual(["It hasn’t gone out with a query yet. Tick it when you log one and the replies will show here.", "Write it first. Once it’s gone out with a query, the replies will show here."]);
  });
  it("performance, New and Edit", () => {
    expect([Y.PERF_HEADING, Y.perfLine(7, 2), Y.PERF_FIRST_COLUMN]).toEqual(["Synopsis performance", "7 queries sent with a synopsis, 2 asked for more", "Synopsis"]);
    expect([Y.NEW_T1, Y.NEW_T2, Y.editT1(" One-page "), Y.EDIT_T2]).toEqual(["A new synopsis.", "Let’s get it down.", "One-page.", "Your synopsis."]);
    expect([Y.NAME_LABEL, Y.NAME_PLACEHOLDER, Y.CONTENT_LABEL, Y.CONTENT_HINT]).toEqual(["Name this synopsis", "e.g. One-page synopsis", "Content", "Write it here, or paste it in."]);
    expect([Y.sendsLine(["Standard UK"]), Y.sendsLine(["A", "B"])]).toEqual(["Standard UK sends this synopsis.", "2 packages send this synopsis: A, B."]);
  });
  it("no From version and no Edited date anywhere in the words (false premises, STEP0)", () => {
    const src = readFileSync("src/lib/synopsesV1.ts", "utf8").split("/* ── the frame ── */")[1];
    expect(src).not.toMatch(/From \$\{|"From |Edited /);
  });
});

describe("synopsesV1 — a synopsis's queries are only those it went with", () => {
  it("sentVersions first (any package or none), across packages; nothing for queries that named no synopsis", () => {
    expect(by("s1").queries.map((x) => x.id)).toEqual(["q1", "q2"]);
    expect(by("s2").queries).toEqual([]);
    expect(by("s3").queries.map((x) => x.id)).toEqual(["q5"]);
    expect(rows.flatMap((r) => r.queries.map((x) => x.id))).not.toContain("q3");
    expect(rows.flatMap((r) => r.queries.map((x) => x.id))).not.toContain("q4");
  });
  it("counts and the verdict are Package performance's (countsOf / verdictOf)", () => {
    expect(by("s1").counts).toMatchObject({ sent: 2, asked: 1, replied: 2 });
    expect(by("s1").verdict?.kind).toBe("wait");
    expect(by("s2").verdict).toBeNull();
    const src = readFileSync("src/lib/synopsesV1.ts", "utf8");
    expect(src).toContain("const queries = queriesWithPiece(i.queries, \"syn\", v.id, i.ctx);");
    expect(src).toContain("const counts = queries.length ? countsOf(queries, i.rowOf) : NO_COUNTS;");
    expect(src).toContain("verdict: verdictOf(counts, retired)");
  });
});

describe("synopsesV1 — the rows", () => {
  it("live newest first, then retired; words, written, a file's name", () => {
    expect(rows.map((r) => r.id)).toEqual(["s2", "s1", "s4", "s3"]);
    expect([by("s1").words, by("s2").words, by("s1").written, by("s2").written]).toEqual([4, null, true, false]);
    expect([by("s4").fileName, by("s4").written]).toEqual(["synopsis.docx", true]);
  });
  it("packages that send it: live first, retired after", () => {
    expect(by("s1").pkgs.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(by("s3").pkgs).toEqual([]);
  });
  it("the lock after sending is the store's (isVersionSent)", () => {
    expect([by("s1").locked, by("s2").locked, by("s3").locked]).toEqual([true, false, true]);
    expect(readFileSync("src/lib/synopsesV1.ts", "utf8")).toContain("locked: isVersionSent(v.id, i.queries, i.packages as SubmissionPackage[])");
  });
  it("Retire is hidden while a package in use sends it", () => {
    expect(by("s1").canRetire).toBe(false);
    expect(by("s2").canRetire).toBe(true);
    const none = Y.synRows({ synopses: S, packages: P, queries: Q, ctx, activePackageId: "p3", rowOf: () => undefined });
    expect(none.find((r) => r.id === "s1")!.canRetire).toBe(true);
    expect(none.find((r) => r.id === "s2")!.canRetire).toBe(false);
    expect(by("s3").canRetire, "a retired one is brought back, not retired").toBe(false);
  });
  it("the card's state", () => {
    expect([Y.cardState(true, 2), Y.cardState(true, 0), Y.cardState(false, 0)]).toEqual(["sent", "unsent", "unwritten"]);
  });
});

describe("synopsesV1 — Synopsis performance", () => {
  it("shown from two synopses gone out; the leader is mostAskedForMore's; the totals", () => {
    expect(Y.perfShown(rows)).toBe(true);
    expect(Y.perfShown(rows.filter((r) => r.id !== "s3"))).toBe(false);
    expect(Y.leaderOf(rows)).toBe("s1");
    expect(Y.perfTotals(rows)).toEqual({ sent: 3, asked: 1 });
  });
});
