/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §2, day one (no comps): the existing three-step "How it works" container, kept as v32 built it
 * (one framed card, each step on an oat panel with its drawing). No library, no Scout, no podium. The steps' words are
 * v30's (`HOW_STEPS30`), their one owner.
 */
import React from "react";
import { HOW_FOOT, HOW_STEPS30 } from "../comps30/CompsHow30";

export const CompsFirst46: React.FC = () => (
  <section className="cp46-rc cp46-first" data-cp="how-steps" aria-labelledby="cp46-first-h">
    <div className="cp46-rc-in"><div className="cp46-first-in">
      <h2 className="cp46-firsth" id="cp46-first-h">How it works</h2>
      <ol className="cp46-steps">
        {HOW_STEPS30.map((s, i) => (
          <li key={s.art} data-cp="how-step">
            <span className="cp46-slot"><img src={`${s.art}?v=${s.v}`} width={s.w} height={s.h} alt="" /></span>
            <b><span className="cp46-stepn" aria-hidden="true">{i + 1}</span>{s.head}</b>
            {s.line}
          </li>
        ))}
      </ol>
      <p data-cp="how-foot">{HOW_FOOT}</p>
    </div></div>
  </section>
);
