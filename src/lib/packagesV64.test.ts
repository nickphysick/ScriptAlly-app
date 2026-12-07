/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64, as v65 leaves it — the list's one order, "In use first" (lib/packagesV64).
 * v65 retired the "Newest first" / "Most successful first" cases with the order menu (P6).
 */
import { describe, expect, it } from "vitest";
import { NO_RETIRED, listOrder } from "./packagesV64";

const P = [{ id: "A" }, { id: "B" }, { id: "C" }, { id: "D" }];
const ids = (inUse: string | null) => listOrder(P, inUse).map((x) => x.id).join("");

describe("v64 · the list's one order", () => {
  it("In use first: the package in use, then the built order", () => expect(ids("C")).toBe("CABD"));
  it("nothing in use (the retired list): the built order", () => expect(ids(null)).toBe("ABCD"));
  it("an in-use id not in this list: the built order", () => expect(ids("Z")).toBe("ABCD"));
  it("the retired list's empty line", () => expect(NO_RETIRED).toBe("No retired packages."));
});
