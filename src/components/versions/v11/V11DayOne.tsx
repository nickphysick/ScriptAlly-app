/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 (6 Dec; design-refs/versions-v11, the ref's `lpHtml`, screens 10–11) — DAY ONE: the page before any
 * version, laid out as a landing page. It replaces v9's day one (V9DayOne, its first card, v7's three step cards and the
 * v8 columns example — all deleted in the same commit). No header, no explainer, no warning band.
 *
 *   the opening   "Find which / version lands.", its paragraph, "+ Create your first version" and "How it works";
 *                 the picture: the list and the open version
 *   Tweak it.     the picture: the open version's bar and one box, a change being typed
 *   Save it.      (flipped) the picture: the list, as the tree
 *   See what lands.  the picture: the batches of two versions
 *   the close     a sand band: "Got a tweak in mind? Save it as a version." and the button again
 *
 * ⚠️ EVERY PICTURE IS THE REAL COMPONENT drawing fixed example data (v9/versionsExample: "The Glass Orchard"), never the
 *    writer's data. Each is `inert` and `aria-hidden` (no Tab stop, nothing read out), takes no pointer events, and
 *    is given no handler that writes.
 * ⚠️ IT GOES with the first save: the page draws this only while the manuscript has no versions.
 */
import React from "react";
import { factsCounts } from "../../../lib/versionsV6";
import { batchesOf, displayNumbers, monthColumns, plainOrder, treeOrder } from "../../../lib/versionsV11";
import { EXAMPLE_IN_USE, EXAMPLE_TITLE, exampleModel } from "../v9/versionsExample";
import { V11List } from "./V11List";
import { V11Open } from "./V11Open";
import { V11Batches, type BatchRow } from "./V11Batches";

const none = () => {};
const nothing = async () => "ok" as const;
const no = async () => false;
/** the "See what lands." picture's months: Wedding first's save to the example's last batch */
const BATCH_MONTHS = monthColumns("2026-07-03", "2026-11-02");

const Picture: React.FC<{ cls: string; probe: string; children: React.ReactNode }> = ({ cls, probe, children }) => (
  <div className={`v11-lp-v ${cls}`} inert aria-hidden="true" data-vv11="picture" data-picture={probe}>{children}</div>
);

/** The example, through the real parts. */
function example() {
  const x = exampleModel();
  const nums = displayNumbers(x.m.versions);
  const counts = new Map(x.m.versions.map((v) => { const c = factsCounts(x.m.facts.get(v.id)!); return [v.id, { more: c.more, sent: c.sent }]; }));
  return { x, nums, counts };
}

const OpenPicture: React.FC<{ id: string; tweak?: { heading: string; typing: string } }> = ({ id, tweak }) => {
  const { x, nums } = example();
  const v0 = x.m.live.find((v) => v.id === id)!;
  /* the "Tweak it." picture lists the first change and is typing the second */
  const v = tweak ? { ...v0, changes: v0.changes.slice(0, 1) } : v0;
  return (
    <V11Open ms={x.ms} v={v} n={nums.get(id) ?? 0} f={x.m.facts.get(id)!}
      parent={v.parentId ? x.m.versions.find((p) => p.id === v.parentId) ?? null : null}
      rows={x.rows} agents={x.agents} inUse={id === x.m.inUse} multi most={false} tab="changes" stamp={null}
      archOpen={false} swapFor={null} onTab={none} onUse={none} onEdit={nothing} onNewFrom={none} onArchiveAsk={none}
      onChanges={no} onOpenQuery={none} onSwap={none} onSeeAll={none} tweak={tweak} idBase={`vv11-ex-${tweak ? "tw" : "pg"}`} />
  );
};

const ListPicture: React.FC<{ tree?: boolean }> = ({ tree }) => {
  const { x, nums, counts } = example();
  return (
    <V11List rows={tree ? treeOrder(x.m.live, x.m.versions) : plainOrder(x.m.live)} nums={nums} counts={counts}
      inUse={x.m.inUse} sel={EXAMPLE_IN_USE} connect={!!tree} picture />
  );
};

const BatchesPicture: React.FC = () => {
  const { x, nums, counts } = example();
  const rows: BatchRow[] = x.m.live.filter((v) => !v.original).map((v) => ({
    v, n: nums.get(v.id) ?? 0, sent: counts.get(v.id)?.sent ?? 0, batches: batchesOf(x.m.facts.get(v.id)!.qs, x.rows),
  }));
  return <V11Batches rows={rows} months={BATCH_MONTHS} inUse={x.m.inUse} sel={EXAMPLE_IN_USE} picture />;
};

export const V11DayOne: React.FC<{ onNew: () => void; onHow: () => void; disabled?: boolean }> = ({ onNew, onHow, disabled }) => {
  const cta = (probe: string) => (
    <button type="button" className="v11-lp-b v11-lp-b--p" data-vv11={probe} disabled={disabled} onClick={onNew}>+ Create your first version</button>
  );
  return (
    /* data-example: the pictures' manuscript (no picture draws a book title; VV11-13 reads it here) */
    <div className="v11-lp" data-vv11="day-one" data-example={EXAMPLE_TITLE}>
      <section className="v11-lp-hero" aria-labelledby="vv11-lp-h">
        <div className="v11-lp-t">
          <h1 id="vv11-lp-h">Find which<br />version lands.</h1>
          <p>Prologue? Flashback? Straight into the action? Versions are a way of chopping and changing your opening to find what resonates with agents. Nothing wholesale – just a way to make sure your sample showcases the best of your story.</p>
          <div className="v11-lp-a">
            {cta("first-new")}
            <button type="button" className="v11-lp-b v11-lp-b--o" data-vv11="first-how" onClick={onHow}>How it works</button>
          </div>
        </div>
        <Picture cls="v11-lp-pg" probe="page">
          <div className="v11-lp-pgi">
            <div className="ql6-dk v11-dk">
              <ListPicture />
              <OpenPicture id={EXAMPLE_IN_USE} />
            </div>
          </div>
        </Picture>
      </section>
      <section className="v11-lp-s" aria-labelledby="vv11-lp-tw">
        <div className="v11-lp-t">
          <h2 id="vv11-lp-tw">Tweak it.</h2>
          <p>Cut the prologue. Move the wedding to chapter one. Whatever you change, note it in a line, so months later you still know what was different about each version.</p>
        </div>
        <Picture cls="v11-lp-tw" probe="tweak">
          <OpenPicture id="ex-v2" tweak={{ heading: "What did you change?", typing: "Cut the school flashback" }} />
        </Picture>
      </section>
      <section className="v11-lp-s flip" aria-labelledby="vv11-lp-sv">
        <Picture cls="v11-lp-ls" probe="list">
          <ListPicture tree />
        </Picture>
        <div className="v11-lp-t">
          <h2 id="vv11-lp-sv">Save it.</h2>
          <p>Give the version a name and save it. Each version is joined to the one it started from, all the way back to your original.</p>
        </div>
      </section>
      <section className="v11-lp-s" aria-labelledby="vv11-lp-sl">
        <div className="v11-lp-t">
          <h2 id="vv11-lp-sl">See what lands.</h2>
          <p>Every batch of queries sits under the version that went with it, in the month you sent it. As replies come in, you can see which batches agents asked to read more of.</p>
        </div>
        <Picture cls="v11-lp-bgw" probe="batches">
          <div className="v11-lp-bgi"><BatchesPicture /></div>
        </Picture>
      </section>
      <section className="v11-lp-end" aria-labelledby="vv11-lp-end">
        <h2 id="vv11-lp-end">Got a tweak in mind? Save it as a version.</h2>
        {cta("end-new")}
      </section>
    </div>
  );
};
