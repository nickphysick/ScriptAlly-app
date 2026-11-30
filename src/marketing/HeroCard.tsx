/**
 * HeroCard — the "Every query tracked" card: today's slide-out query card (v168), playing one query's journey, with
 * two of the same card fanned behind it (landing track card v1, ref design-refs/landing-track-card-v1).
 *
 * ⚠️ IT IS A PORT, NOT A REWRITE, AND IT DOES NOT IMPORT THE APP'S CARD. Words, days, stages and marks are data in
 * `trackCard.ts`; the look is `trackCard.css`. Where a value looks arbitrary it is the ref's; change it there first.
 *
 * ⚠️ THE WHOLE PILE IS DECORATIVE — `aria-hidden` on the root, and nothing in it is a control: the ⋯, the ✕, the tabs
 * and the footer's button are drawn.
 *
 * ⚠️ THE MARKUP IS THE STORY'S END STATE, AND THAT IS WHAT RENDERS WITHOUT SCRIPT: Day 110, Full requested, every
 * message. With reduced motion the effect never runs at all.
 *
 * ⚠️ THE EFFECT MUTATES ITS OWN SUBTREE AND THE COMPONENT MUST NEVER RE-RENDER. The story retypes the messages and
 * redraws the track; a React re-render over that would fight it. So the component takes no props that change, holds no
 * state, and is memoised.
 */
import React, { useEffect, useRef } from "react";
import { MaterialIcon } from "../components/shared/MaterialIcon";
import { TRACK_AGENT, TRACK_BACKS, TRACK_BOOK, TRACK_END, TRACK_FOOT, TRACK_STAGES, TRACK_STORY, TRACK_TABS, TrackBeat, TrackFoot, TrackMessage, TrackStage, footHtml, msgDisc, msgMarker, trackHtml, wordHtml } from "./trackCard";
import { makeTrackStory } from "./trackCardStory";
import "./trackCard.css";

/** The share of the card that must be on screen before the story starts (waitlist rule 4). */
export const FEATURE_VISIBLE = 0.6;

const BookIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M3.5 5.5c2.8-1.3 5.8-1.3 8.5.6 2.7-1.9 5.7-1.9 8.5-.6v13c-2.8-1.3-5.8-1.3-8.5.6-2.7-1.9-5.7-1.9-8.5-.6z" /><path d="M12 6.1v13" />
  </svg>
);
const LAST_THEM = TRACK_STORY.map((b) => b.msg?.side).lastIndexOf("them");
const html = (__html: string) => ({ dangerouslySetInnerHTML: { __html } });

/** `desk` (Query card v169): the seal in the bubble, the markers, the latest reply's airmail slip and postmark; the phone's
 *  pile draws what it drew. `last`: the newest of the agent's, so the markup is the story's end with no script. */
const Message: React.FC<{ m: TrackMessage; b: TrackBeat; desk: boolean; last: boolean }> = ({ m, b, desk, last }) => (
  <div className={"mk-qc-m mk-" + m.side + (desk && m.side === "them" ? (last ? " mk-air" : " mk-was") : "")} data-hc="msg"
    style={{ ...(m.tint ? { "--mk-qc-bt": m.tint.fill, "--mk-qc-be": m.tint.edge, ...(desk ? { "--mk-qc-soft": m.tint.soft, "--mk-qc-pmc": m.tint.mark } : {}) } : {}), ...(desk && m.side === "me" ? { "--mk-qc-dc": msgDisc(b) } : {}) } as React.CSSProperties}>
    {m.side === "them" && <span className="mk-qc-av">{TRACK_AGENT.ini}</span>}
    <div className="mk-qc-bx">
      <div className="mk-qc-bw">
        <span className="mk-qc-g" {...html((desk && m.side === "them" ? `<span class="mk-qc-sl">${TRACK_AGENT.ini}</span>` : "") + m.glyph + (desk ? msgMarker(m) : ""))} />
        <div className="mk-qc-qx">
          <div className="mk-qc-r1"><b data-hc="title">{m.title}</b></div>
          {m.quote && <div className="mk-qc-qw" data-hc="quote">{m.quote}</div>}
          <div className="mk-qc-r2">
            <span className={"mk-qc-chs" + (m.chips.length ? "" : " mk-none")} data-hc="chips">
              {m.chips.map((c) => <span className="mk-qc-ch" key={c.text}>{c.kind && <MaterialIcon kind={c.kind} />}{c.text}</span>)}
            </span>
            <span className="mk-qc-tsp">{m.date}</span>
          </div>
        </div>
      </div>
      <span className="mk-qc-ts">{m.date}</span>
      {desk && m.side === "them" ? <span className="mk-qc-pm"><span>{m.date.split(" ").map((x) => <i key={x}>{x}</i>)}</span></span> : null}
    </div>
  </div>
);

/** One card, at one stage. The front card and the two behind are this same markup. */
const QueryCard: React.FC<{ slot: "front" | "back1" | "back2"; stage: TrackStage; day: number; agent: { ini: string; name: string; agency: string }; foot: TrackFoot; desk: boolean; children?: React.ReactNode }> =
  ({ slot, stage, day, agent, foot, desk, children }) => (
  <div className={"mk-qc-card mk-qc-" + slot} data-hc={slot}>
    <div className="mk-qc-own">
      <div className="mk-qc-band" data-hc="band">
        <span className="mk-qc-bl" style={{ background: TRACK_STAGES[stage].band }} />
        <span className="mk-qc-stt">
          <span className="mk-qc-trk" data-hc="track" {...html(trackHtml(stage, desk))} />
          <span className="mk-qc-w" data-hc="word" {...html(wordHtml(stage))} />
        </span>
        <span className="mk-qc-x mk-more">⋯</span><span className="mk-qc-x">✕</span>
      </div>
      <div className="mk-qc-agent">
        <span className="mk-qc-disc">{agent.ini}</span>
        <div className="mk-qc-who"><div className="mk-qc-nm">{agent.name}</div><div className="mk-qc-ag">{agent.agency}</div></div>
        <span className="mk-qc-day" data-hc="day" data-n={day}>{"Day " + day}</span>
      </div>
      <div className="mk-qc-ms">
        <span className="mk-qc-bk"><BookIcon /></span>
        <div><b>{TRACK_BOOK.title}</b><span className="mk-qc-facts">{TRACK_BOOK.facts.map((f) => <span key={f}>{f}</span>)}</span></div>
      </div>
      <div className="mk-qc-tabs">{TRACK_TABS.map((t) => <span key={t}>{t}</span>)}</div>
      <div className="mk-qc-body"><div className="mk-qc-th" data-hc="thread">{children}</div></div>
      <div className="mk-qc-rb" data-hc="foot" {...html(footHtml(foot))} />
    </div>
  </div>
);

/** `host` is the frame `TrackFeature` draws; it places and scales the pile, reading the cards' static boxes. */
export const HeroCard: React.FC<{ host: React.RefObject<HTMLElement | null>; variant: "desk" | "phone" }> = React.memo(({ host, variant }) => {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current; if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const story = makeTrackStory(el);
    /* Laid out at once and held on its first frame; it plays while the frame is at least 60% on screen. */
    story.pause(); story.start();
    /* ⚠️ "SEEN" IS THE FRAME'S SHARE ON SCREEN, NOT THE PILE'S: the host is the frame `TrackFeature` draws, and by
       now (after the commit) its ref is set. */
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((es) => {
      es.forEach((e) => (e.intersectionRatio >= FEATURE_VISIBLE ? story.resume : story.pause)());
    }, { threshold: [0, FEATURE_VISIBLE] }) : null;
    if (io) io.observe(host.current ?? el); else story.resume();
    return () => { io?.disconnect(); story.dispose(); };
  }, [host]);

  return (
    <div className={"mk-qc-pile mk-qc-pile--" + variant} ref={root} aria-hidden="true">
      {TRACK_BACKS.map((b) => <QueryCard key={b.key} slot={b.key} stage={b.stage} day={b.day} agent={b} foot={b.foot} desk={variant === "desk"} />)}
      <QueryCard slot="front" stage={TRACK_END.stage} day={TRACK_END.day} agent={TRACK_AGENT} foot={TRACK_FOOT[TRACK_END.stage]} desk={variant === "desk"}>
        {TRACK_STORY.map((b) => b.msg && (
          <React.Fragment key={b.day + b.stage}>
            {b.later && <div className="mk-qc-later" data-hc="later">{b.later}</div>}
            <Message m={b.msg} b={b} desk={variant === "desk"} last={b === TRACK_STORY[LAST_THEM]} />
          </React.Fragment>
        ))}
      </QueryCard>
    </div>
  );
});
HeroCard.displayName = "HeroCard";
