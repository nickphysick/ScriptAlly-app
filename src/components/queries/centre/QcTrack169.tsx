/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169, Part B — the slide-in card's track: the same four steps as the grid card's (lib/qc153 `slipTrack`), the
 * current one a white capsule holding its mark, the status's own name and the sent or received marker. The hooks are
 * Track153's, so the card's motion and its readers find the current step where they always did.
 */
import React from "react";
import { StatusDot } from "../../StatusDot";
import { QueryStatus } from "../../../types";
import type { SlipTrack } from "../../../lib/qc153";
import { markerOf } from "../../../lib/qcard169";

const STEP = [QueryStatus.QUERIED, QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.OFFER] as const;
const TITLE = ["Queried", "Partial", "Full", "Offer"] as const;

export const Track169: React.FC<{ t: SlipTrack; status: QueryStatus; name: string; quiet?: boolean }> = ({ t, status, name, quiet }) => {
  const dir = markerOf(status);
  return (
    <span className="k169-trk" data-qc153="track" data-dir={t.dir}>
      {t.nodes.map((n, i) => {
        const back = n !== "cur" && (n !== "reached" || t.ended) ? " fut" : "";
        return (
          <React.Fragment key={i}>
            {i ? <i className={`k169-l${t.links[i - 1] === "skip" ? " skip" : t.links[i - 1] === "fut" || t.ended ? " fut" : ""}`} data-qc153="link" data-state={t.links[i - 1]} aria-hidden="true" /> : null}
            {n === "cur" ? (
              <span className="k169-n cur" data-qc153="node" data-k169="capsule" data-state={n} title={TITLE[i]}>
                <StatusDot status={status} overrideSize={20} tone="inherit" decorative />
                <span className="k169-tg" data-qc152="band-word">{name}</span>
                {/* v169.1 — gone quiet: three z's after the name, shown while the pointer is over the card */}
                {quiet ? <span className="k169-zz" data-k169="zz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span> : null}
                {dir ? <i className={`k169-ab ${dir}`} data-k169="marker" data-dir={dir} aria-hidden="true" /> : null}
              </span>
            ) : (
              <span className={`k169-n${back}`} data-qc153="node" data-state={n} title={TITLE[i]}>
                <StatusDot status={STEP[i]} overrideSize={16} tone="inherit" reached={i !== 3} decorative />
              </span>
            )}
          </React.Fragment>
        );
      })}
    </span>
  );
};
