/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Preview cards v2 — THE CONTACT CARD: an agent's key details on one small card, for the Add an agent journey's review
 * and added screens (Nick, 2 Dec: the full agent card, shrunk or cut off, was no preview). It is the query card's frame
 * (QcCard173's framed card A: white, a 6px mat, a hairline inside, a band with the seal, the name and the agency), in
 * the agent card's slate, so the two cards a journey can end on are a pair.
 *
 * ⚠️ EVERY FACT IS THE AGENT CARD'S OWN (lib/agentCardV2 `factBoxes`, `askList`, `acPill`; AgentCard262 `placeOf`), so
 *    this card cannot say anything the full card does not. An unknown value reads "Not known yet", as it does there.
 * ⚠️ KEY DETAILS ONLY, ONE LINE EACH: the email, the wishlist, the links and the "checked" date stay on the full card.
 * ⚠️ A DRAWING: no role, no tab stop, nothing to press. "Open {First}'s card" in the journey's footer is the door.
 */
import React from "react";
import type { Agent } from "../../../types";
import type { AgentFacts } from "../../../lib/contactList";
import { agentInitials, agentPrimary } from "../../../lib/agentDisplay";
import { askList, factBoxes } from "../../../lib/agentCardV2";
import { placeOf } from "../../agents/contact/AgentCard262";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { CLIP } from "./QcSlip153";

const NOT_KNOWN = "Not known yet";

export const AgentContactCard: React.FC<{
  agent: Agent;
  door: AgentFacts["door"];
  /** the label on the card's top edge ("Not queried", or how the query stands) */
  standing: string;
  /** a genre as the writer reads it */
  genreWord?: (g: string) => string;
}> = ({ agent: a, door, standing, genreWord = (g) => g }) => {
  const name = agentPrimary(a);
  const agency = (a.name ?? "").trim() ? ((a.agency ?? "").trim() || (a.agencyUnknown ? "Agency unknown" : "")) : "";
  const place = placeOf({ country: a.country ?? "", city: a.city ?? "" });
  const [reply, method, open] = factBoxes(a, door);
  const email = (a.email ?? "").trim();
  const asks = askList(a);
  const genres = (a.genres ?? []).map(genreWord);
  const rating = typeof a.starRating === "number" ? a.starRating : 0;
  const row = (k: string, label: string, value: React.ReactNode | null, sub?: string | null) => (
    <div className="aagc-r" data-aagc="row" data-k={k}>
      <dt>{label}</dt>
      <dd className={value ? "" : "is-nil"}>{value ?? NOT_KNOWN}{value && sub ? <small>{sub}</small> : null}</dd>
    </div>
  );
  return (
    <div className="aagc" data-aagc="card" aria-hidden="true">
      <span className="aagc-lab" data-aagc="label">{standing}</span>
      <div className="aagc-in">
        <div className="aagc-hd" data-aagc="band">
          <span className="aagc-seal">{agentInitials(a).slice(0, 2)}</span>
          <span className="aagc-who"><b data-aagc="name">{name}</b>{agency ? <em>{agency}</em> : null}</span>
          {rating ? <span className="aagc-fit" data-aagc="fit">{"★".repeat(rating)}<i>{"★".repeat(5 - rating)}</i></span> : null}
        </div>
        <dl className="aagc-facts">
          {row("place", "Based in", place.text ? <>{place.flag ? <span className={`${place.flag} aagc-flag`} /> : null}{place.text}</> : null)}
          {row("method", method.label, method.value ?? (email || null))}
          {row("door", open.label, open.value)}
          {row("reply", reply.label, reply.value, reply.sub)}
          {row("genres", "Genres", genres.length ? genres.join(", ") : null)}
        </dl>
        <div className="aagc-ft" data-aagc="asks">
          <b>Asks for</b>
          {asks.length
            ? <ul>{asks.map((x, i) => <li key={i}><span className="aagc-mi">{x.icon ? <MaterialIcon kind={x.icon} size={16} /> : CLIP}</span>{x.label}</li>)}</ul>
            : <span className="is-nil">{NOT_KNOWN}</span>}
        </div>
      </div>
    </div>
  );
};
