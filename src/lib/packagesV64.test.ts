/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 — the toolbar's words and the list's orders (lib/packagesV64).
 */
import { describe, expect, it } from "vitest";
import { LIST_ORDERS, NO_RETIRED, ORDER_MENU_TITLE, TOOLBAR_HEADING, listOrder, liveLabel, orderLabel, retiredLabel } from "./packagesV64";

/* a fixture where the three orders differ: built order A B C D E; C in use; E newest; B best; D and E never sent */
const P = [
  { id: "A", createdDate: "2026-01-05T00:00:00Z", f: { sent: 6, replied: 4, asked: 1 } },
  { id: "B", createdDate: "2026-02-01T00:00:00Z", f: { sent: 4, replied: 3, asked: 3 } },
  { id: "C", createdDate: "2026-01-20T00:00:00Z", f: { sent: 2, replied: 2, asked: 1 } },
  { id: "D", createdDate: "2026-01-01T00:00:00Z", f: { sent: 0, replied: 0, asked: 0 } },
  { id: "E", createdDate: "2026-03-01T00:00:00Z", f: { sent: 0, replied: 0, asked: 0 } },
];
const ids = (k: "use" | "new" | "best", inUse: string | null = "C") => listOrder(P, k, inUse, (x) => x.f).map((x) => x.id).join("");

describe("v64 list orders", () => {
  it("In use first: the package in use, then the built order", () => expect(ids("use")).toBe("CABDE"));
  it("In use first with nothing in use (the Retired list): the built order", () => expect(ids("use", null)).toBe("ABCDE"));
  it("Newest first: by created date", () => expect(ids("new")).toBe("EBCAD"));
  it("Most successful first: asked ÷ sent, nothing sent last in the built order", () => expect(ids("best")).toBe("BCADE"));
  it("the three differ on this fixture", () => expect(new Set([ids("use"), ids("new"), ids("best")]).size).toBe(3));
  it("a tie on share goes to the one sent more", () => {
    const T = [{ id: "x", createdDate: "", f: { sent: 2, replied: 2, asked: 1 } }, { id: "y", createdDate: "", f: { sent: 4, replied: 4, asked: 2 } }];
    expect(listOrder(T, "best", null, (t) => t.f).map((t) => t.id)).toEqual(["y", "x"]);
  });
  it("an unreadable date goes last in Newest first, in the built order", () => {
    const T = [{ id: "x", createdDate: "" }, { id: "y", createdDate: "2026-01-01" }, { id: "z", createdDate: "nope" }];
    expect(listOrder(T, "new", null, () => ({ sent: 0, replied: 0, asked: 0 })).map((t) => t.id)).toEqual(["y", "x", "z"]);
  });
});

describe("v64 toolbar words", () => {
  it("the brief's words", () => {
    expect(TOOLBAR_HEADING).toBe("Your packages");
    expect(liveLabel(3)).toBe("Live 3");
    expect(retiredLabel(0)).toBe("Retired 0");
    expect(NO_RETIRED).toBe("No retired packages.");
    expect(ORDER_MENU_TITLE).toBe("Order the list");
    expect(LIST_ORDERS.map((o) => o.label)).toEqual(["In use first", "Newest first", "Most successful first"]);
    expect(LIST_ORDERS[0].k).toBe("use");
    expect(orderLabel("best")).toBe("Most successful first");
  });
});
