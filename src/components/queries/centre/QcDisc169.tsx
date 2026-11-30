/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169, Part C — a status's mark on its SOFT shade (its stage's requested shade, lib/qcard169 `softOf`: never the strip's colour, so an
 * Offer is navy on the pale navy), with the sent or received marker. The Agent, Materials and Notes tabs draw every disc
 * through it.
 */
import React from "react";
import { StatusDot } from "../../StatusDot";
import { stageOf } from "../../../lib/stageColours";
import { softInk, softOf } from "../../../lib/qcard169";

export const Disc169: React.FC<{ status: string; size: number; dir?: "in" | "out" | null; className: string; mark?: React.ReactNode; hook?: Record<string, string> }> = ({ status, size, dir, className, mark, hook }) => (
  <span className={className} data-k169="disc" data-status={status} aria-hidden="true" style={{ background: softOf(stageOf(status)), color: softInk(status) }} {...hook}>
    {mark ?? <StatusDot status={status} overrideSize={size} tone="inherit" decorative />}
    {dir ? <i className={`k169-ab ${dir}`} data-k169="marker" data-dir={dir} /> : null}
  </span>
);
