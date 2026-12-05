/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v9 — day one (design-refs/versions-v9, screens 09–10): under the header, a white card ("Create your first
 * version", its line, "+ New version", the Scribe's slot), v7's three step cards unchanged, then the example: "Tweak
 * it. Send it. See what lands." in the tree's hairline container, with the page's REAL columns drawing fixed example
 * data (v9/versionsExample).
 *
 * ⚠️ THE EXAMPLE CANNOT BE USED: `inert` and `aria-hidden` (no Tab stop, nothing read out), no pointer events, every
 *    handler a no-op, no count or arrows on its rail, no tree and no timeline. It never reads the writer's data.
 * ⚠️ IT GOES with the first save: the page draws this only while the manuscript has no versions (`fresh`).
 */
import React from "react";
import { ArtSlot } from "../../todo/ArtSlot";
import { V7DayOne } from "../v7/V7Parts";
import { V8Columns } from "../v8/V8Columns";
import { msChips } from "../../../lib/versionsV10";
import { EXAMPLE_IN_USE, EXAMPLE_LINE, exampleModel } from "./versionsExample";

const none = () => {};
const nothing = async () => "ok" as const;

/** The example's columns: the real component, given the fixed model and nothing that writes. */
const Example: React.FC = () => {
  const x = exampleModel();
  return (
    <V8Columns ms={x.ms} m={x.m} rows={x.rows} agents={x.agents} sel={EXAMPLE_IN_USE} stamp={null} reveal={null} notice={null}
      msChips={msChips(x.ms, x.m.live.find((v) => v.id === EXAMPLE_IN_USE)?.wordCount ?? null)} msSide={[EXAMPLE_LINE]} onOpenMs={none}
      example usePopOpen={false} archFor={null} swapFor={null}
      onSelect={none} onUse={none} onUsePop={none} onArchiveAsk={none} onNewFrom={none} onNew={none}
      onEdit={nothing} onChanges={async () => false} onOpenQuery={none} onSwap={none} onSeeAll={none} />
  );
};

export const V9DayOne: React.FC<{ onNew: () => void; disabled?: boolean }> = ({ onNew, disabled }) => (
  <>
    <section className="v9-first" data-vv9="first-card" aria-labelledby="vv9-first-h">
      <div>
        <h2 className="v9-first-h" id="vv9-first-h">Create your first version</h2>
        <p>Save a new version of your manuscript here.</p>
      </div>
      <button type="button" className="v8-b1" data-vv9="first-new" disabled={disabled} onClick={onNew}>+ New version</button>
      <ArtSlot name="versions-making-changes" className="v8-art v9-first-art" />
    </section>
    <V7DayOne />
    <section className="v9-exw" data-vv9="example" aria-labelledby="vv9-ex-h">
      <div className="v8-sec"><div className="v8-sec-t"><h2 className="v8-h" id="vv9-ex-h">Tweak it. Send it. See what lands.</h2></div></div>
      <div className="v9-exw-in" inert aria-hidden="true" data-vv9="example-in">
        <Example />
      </div>
    </section>
  </>
);
