/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FEED v1 — the activity feed in the page's middle column (Part D; ref design-refs/dashboard-feed-v1/).
 *
 * At the top, three equal pills: All activity · Agents · You. Below them the feed scrolls inside the column, under day
 * headings: BIG cards for requests, offers and your materials going out (who, what happened, two figures, the query's
 * journey, "Sent with" and Open query), one-line MINI rows for everything else. Seven days at a time; "Show earlier"
 * loads the next seven in place.
 *
 * Dashboard v2.1 (Part D; ref design-refs/dashboard-v2-1, screens/01 and 04): a big event opens as its full card only
 * while its query still needs the writer (`needsYou`, read from Next up's own plan). Otherwise it is a one-line row in
 * the event's tint that opens in place on a click, with a round fold button to close it again. What is opened lasts
 * for the session (component state; nothing stored).
 *
 * ⚠️ IT WRITES NOTHING. "Open query" goes to the query in the Query Centre. The words and figures are
 * `lib/dashF1Feed`'s, over `feedEntries` (the one resolver every feed surface narrates from).
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Activity, Agent, Manuscript, Query } from "../../../types";
import type { FeedSeg } from "../../../lib/dashFeed";
import { feedEntries, sayText } from "../../../lib/dashFeed";
import { feedAt } from "../../../lib/feedAt";
import { drawerEvents, type FeedFilter } from "../../../lib/dashFeedDrawer";
import { buildQcRows } from "../../../lib/qcSummary";
import { F1_EARLIER, F1_END, F1_NOTHING, F1_WINDOW_DAYS, f1Days, f1From, type F1Big, type F1Mini } from "../../../lib/dashF1Feed";
import { StatusDot } from "../../StatusDot";
import { FeedSay } from "../../shared/FeedSay";
import { FeedIcon } from "../../shared/FeedIcon";

export const F1_SWITCH: readonly { key: FeedFilter; label: string }[] = [
  { key: "all", label: "All activity" },
  { key: "in", label: "Agents" },
  { key: "out", label: "You" },
];


/* Feed wording v1.1 · every sentence is drawn by the one renderer, names as links (shared/FeedSay) */
const Segs: React.FC<{ say: readonly FeedSeg[] }> = ({ say }) => <FeedSay say={say} />;

const Chevron = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>);
const FoldGlyph = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>);

/** Feed wording v1.1 · a card's sub-line: the agency or the title in italic, then the time ("Hussain Literary · 9:40am") */
const SubLine: React.FC<{ c: F1Big; df1: string }> = ({ c, df1 }) => (
  <small className="df1-sub" data-df1={df1}>
    {/* Feed live v1: an old row given a day and never a time has no clock, and no separator before one */}
    {c.sub.length > 0 && <Segs say={c.sub} />}{c.sub.length > 0 && c.time && " · "}{c.time && <time className="df1-t" data-df1="time">{c.time}</time>}
  </small>
);

/**
 * A big event whose query no longer needs the writer: one line that opens the card in place on a click.
 * ⚠️ A LINK MUST NOT SIT INSIDE A BUTTON (v1.1 Part 3): the row is a container, and the toggle (the chevron's button,
 * stretched over the whole row by its ::after) and the names' links are siblings. A click on a name goes to that name;
 * anywhere else lands on the toggle. The toggle keeps aria-expanded and the focus hand-over (the ref is the toggle).
 */
const Collapsed = React.forwardRef<HTMLButtonElement, { c: F1Big; onToggle: () => void }>(({ c, onToggle }, ref) => (
  <div className="df1-crow" data-df1="collapsed" data-kind={c.kind} data-dir={c.dir} data-status={c.status} data-query={c.queryId}>
    <span className="df1-cg"><StatusDot status={c.status} overrideSize={20} decorative /></span>
    <span className="df1-ctx"><span className="df1-hl" data-df1="collapsed-headline" data-say="1"><Segs say={c.headline} /></span><SubLine c={c} df1="collapsed-sub" /></span>
    <button ref={ref} type="button" className="df1-cv df1-crow-t" data-df1="collapsed-toggle" aria-expanded="false"
      aria-label={sayText(c.headline)} onClick={onToggle}><Chevron /></button>
  </div>
));
Collapsed.displayName = "Collapsed";

const Big: React.FC<{ c: F1Big; onOpen: (queryId: string) => void; onFold?: () => void; foldRef?: React.Ref<HTMLButtonElement> }> = ({ c, onOpen, onFold, foldRef }) => (
  <article className={`df1-entry${onFold ? " is-opened" : ""}`} data-df1="big" data-kind={c.kind} data-dir={c.dir} data-status={c.status} data-query={c.queryId}>
    {onFold && (
      <button ref={foldRef} type="button" className="df1-fold" data-df1="fold" aria-expanded="true" aria-label="Collapse" onClick={onFold}><FoldGlyph /></button>
    )}
    {/* Feed wording v1.1 · the card starts with its own row: the mark, the sentence (full name), the sub-line and time */}
    <div className="df1-erow" data-df1="big-top">
      <span className="df1-cg"><StatusDot status={c.status} overrideSize={20} decorative /></span>
      <span className="df1-ctx"><span className="df1-hl" data-df1="big-headline" data-say="1"><Segs say={c.top} /></span><SubLine c={c} df1="big-sub" /></span>
    </div>
    {c.figs.length > 0 && (
      <div className="df1-figs" data-df1="figs">
        {c.figs.map((f) => <div key={f.label}><small>{f.label}</small><b>{f.value}</b></div>)}
      </div>
    )}
    <div className="df1-journey" data-df1="journey">
      {c.stops.length > 0 && (
        <ol className="df1-trk">
          {c.stops.map((s, i) => {
            const last = i === c.stops.length - 1;
            const toNext = !last && c.stops[i + 1].next;
            return (
              <li key={`${s.status}-${i}`} className={[last ? "is-last" : "", toNext ? "is-to" : "", s.next ? "is-next" : ""].filter(Boolean).join(" ") || undefined} data-df1="stop" data-next={s.next ? "1" : undefined}>
                <span className="df1-sd"><StatusDot status={s.status} overrideSize={18} decorative /></span>
                {!last && <span className="df1-ln" aria-hidden="true" />}
                <b>{s.label}</b>
                <small>{s.date || " "}</small>
              </li>
            );
          })}
        </ol>
      )}
      <div className="df1-jf">
        <span>{c.pkg ? <>Sent with <span className="df1-chip" data-df1="pkg">{c.pkg}</span></> : null}</span>
        <button type="button" className="sp-btn sp-btn--line df1-btn" data-df1="open-query" onClick={() => onOpen(c.queryId)}>Open query</button>
      </div>
    </div>
    {c.mats && (
      <div className="df1-mats" data-df1="mats">
        {c.mats.map((m, i) => (
          <div key={i} className="df1-mat" data-df1="mat">
            <div className="df1-matl" aria-hidden="true"><i /><i /><i /></div>
            <div><b>{m.name}</b>{m.version && <small>{m.version}</small>}</div>
          </div>
        ))}
      </div>
    )}
  </article>
);

/* Feed wording v1.1 · a row about one query opens it on a click anywhere but a link: the row's own link, stretched over
   the row (df1-rowgo), sits beside the names' links rather than around them */
const Mini: React.FC<{ m: F1Mini }> = ({ m }) => (
  <div className="df1-mini" data-df1="mini" data-dir={m.dir} data-status={m.status ?? ""} data-glyph={m.glyph} data-go={m.go ?? undefined}>
    {m.go && <Link to={m.go} className="df1-rowgo" data-df1="row-go" aria-label={`Open the query: ${sayText(m.say)}`} />}
    {/* Feed wording v1.1 · one icon per kind of event (shared/FeedIcon); a row about a query's status keeps its StatusDot */}
    <span className={`df1-mg df1-mg--${m.glyph}`} aria-hidden="true" data-df1="mark" data-icon={m.icon ?? "status"}>
      {m.icon ? <FeedIcon kind={m.icon} /> : m.status ? <StatusDot status={m.status} overrideSize={20} decorative /> : null}
    </span>
    {/* Feed wording v1.1 · the time sits under the sentence, on its own line; no right-hand time column */}
    <span className="df1-mtx"><span data-df1="mini-say" data-say="1"><Segs say={m.say} /></span>{m.time && <time className="df1-t" data-df1="time">{m.time}</time>}</span>
  </div>
);

export const F1Feed: React.FC<{
  loading: boolean;
  activities: Activity[];
  queries: Query[];
  agents: Agent[];
  manuscripts: Manuscript[];
  userName: string;
  now: Date;
  /** First visit v2 (Part G): drawn under the newest row about `queryId`, or at the top when no such row is showing */
  under?: { queryId: string; node: React.ReactNode } | null;
  /** Dashboard v2.1: the queries that still need the writer (Next up's own); a big event about any other query is a
   *  collapsed row. Absent: every big event is open, as before. */
  needsYou?: ReadonlySet<string>;
}> = ({ loading, activities, queries, agents, manuscripts, userName, now, under, needsYou }) => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FeedFilter>("all");
  /* how many seven-day windows are showing: 1, then 2 after one "Show earlier", … */
  const [windows, setWindows] = useState(1);
  const from = f1From(now, windows);
  const entries = useMemo(
    () => {
      /* a DEV-ONLY review aid (feed live v1): `window.__SA_RENDERS.feed` counts the feed's rebuilds; folded away in production */
      if (import.meta.env.MODE !== "production" && typeof window !== "undefined") {
        const w = window as unknown as { __SA_RENDERS?: Record<string, number> };
        w.__SA_RENDERS = { ...w.__SA_RENDERS, feed: (w.__SA_RENDERS?.feed ?? 0) + 1 };
      }
      return loading ? [] : feedEntries({ activities, queries, agents, manuscripts, now, seenAt: null, from });
    },
    [loading, activities, queries, agents, manuscripts, now, from],
  );
  const qcRows = useMemo(() => buildQcRows(queries, agents, activities, now.getTime()), [queries, agents, activities, now]);
  const events = useMemo(() => drawerEvents(entries, qcRows), [entries, qcRows]);
  const days = useMemo(
    () => f1Days(events, filter, { queries, agents, manuscripts, qcRows, userName, now }),
    [events, filter, queries, agents, manuscripts, qcRows, userName, now],
  );
  /* Feed live v1: "Show earlier" reads the same time the rows are placed by */
  const hasEarlier = useMemo(() => activities.some((a) => { const t = feedAt(a); return Number.isFinite(t) && t < from; }), [activities, from]);
  const open = (id: string) => navigate(`/queries?q=${encodeURIComponent(id)}`);
  /* the collapsed rows the writer has opened, by event id — this session only */
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const keep = useRef<{ top: number; focus: { id: string; to: "fold" | "row" } } | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const toggle = (id: string) => {
    const was = opened.has(id);
    keep.current = { top: scrollRef.current?.scrollTop ?? 0, focus: { id, to: was ? "row" : "fold" } };
    setOpened((prev) => { const next = new Set(prev); if (was) next.delete(id); else next.add(id); return next; });
  };
  /* the feed keeps its place, and focus moves to the control that now stands where the writer pressed */
  useLayoutEffect(() => {
    const k = keep.current;
    if (!k) return;
    keep.current = null;
    if (scrollRef.current) scrollRef.current.scrollTop = k.top;
    buttons.current.get(`${k.focus.to}:${k.focus.id}`)?.focus({ preventScroll: true });
  }, [opened]);
  const reg = (key: string) => (el: HTMLButtonElement | null) => { if (el) buttons.current.set(key, el); else buttons.current.delete(key); };
  /* the newest row about the query the ask belongs under (Part G); the days run newest first */
  const underAt = useMemo(() => {
    if (!under) return null;
    for (const d of days) for (const it of d.items) if (it.queryId === under.queryId) return it.id;
    return null;
  }, [days, under]);

  return (
    <section className="df1-feedcol" aria-label="Activity feed" data-df1="feedcol" data-filter={filter}>
      <div className="df1-sw" role="group" aria-label="Show">
        {F1_SWITCH.map((f) => (
          <button key={f.key} type="button" data-df1-sw={f.key} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>{f.label}</button>
        ))}
      </div>
      <div ref={scrollRef} className="df1-fscroll" data-df1="fscroll" data-loading={loading ? "1" : "0"}>
        {!loading && under && !underAt && under.node}
        {!loading && days.map((d) => (
          <React.Fragment key={d.key}>
            <div className="df1-day" data-df1="day"><b>{d.first}</b><span>{d.rest}</span></div>
            {d.items.map((it) => (
              <React.Fragment key={it.id}>
                {it.type !== "big" ? <Mini m={it} />
                  : !needsYou || needsYou.has(it.queryId) ? <Big c={it} onOpen={open} />
                    : opened.has(it.id) ? <Big c={it} onOpen={open} onFold={() => toggle(it.id)} foldRef={reg(`fold:${it.id}`)} />
                      : <Collapsed ref={reg(`row:${it.id}`)} c={it} onToggle={() => toggle(it.id)} />}
                {under && it.id === underAt && under.node}
              </React.Fragment>
            ))}
          </React.Fragment>
        ))}
        {!loading && (
          <div className="df1-fend" data-df1="feed-end">
            {days.length === 0 ? F1_NOTHING : F1_END(windows * F1_WINDOW_DAYS)}
            {hasEarlier && <> <button type="button" className="df1-earlier" data-df1="earlier" onClick={() => setWindows((w) => w + 1)}>{F1_EARLIER} →</button></>}
          </div>
        )}
      </div>
    </section>
  );
};
