/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Responses v16 Phase A — the list row's DOM, byte for byte, in every status and both quiet states. The snapshot was
 * written on the base (c50e05071), before the four steps moved into QcSteps170: the move may not change a character.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { QueryStatus } from "../../../types";
import { QcRow170 } from "./QcRow170";
import { row154 } from "./qc154.fixture";

const NOW = new Date(2026, 10, 8, 12).getTime();
const courtOf = (s: QueryStatus) => (s === QueryStatus.OFFER ? "offer" : /Requested|Revise/.test(s) ? "you" : /Rejected|No Response|Withdrawn|Signed/.test(s) ? "closed" : "agent");

it("QcRow170's DOM is what the base drew", () => {
  const out = Object.values(QueryStatus).flatMap((s) => [{}, { nudgedMs: NOW - 70 * 86_400_000, expectedMs: NOW - 60 * 86_400_000, pastExpected: true }].map((o) =>
    renderToStaticMarkup(<QcRow170 row={row154(s, courtOf(s) as never, o as never)} nowMs={NOW} selected={false} packageName={null} onOpen={() => {}} onAct={() => {}} />)));
  expect(out.length).toBeGreaterThan(20);
  expect(out.join("\n")).toMatchSnapshot();
});
