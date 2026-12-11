/**
 * The "Every query tracked" card's story (landing track card v1): the ref's `step()` and `play()` over the structure
 * the card has always had — Web Animations, an odometer day clock, and a loop that deals the card away and deals a
 * fresh one in, for ever.
 *
 * ⚠️ IT PAUSES. Timers are objects that remember how long they had left, animations pause through their own API, the
 * clock shifts its origin by the time spent paused, and the two endless CSS pulses (the typing dots, the z's) stop on
 * `data-pulse="off"`. Scrolled away, nothing runs.
 * ⚠️ NO ANIMATION IS LEFT HOLDING A LAYER: each is created when its step starts and dropped when it finishes (none
 * needs a forwards fill but the deal away, which is cancelled by the next loop's first act).
 * ⚠️ `dispose()` PUTS THE MARKUP'S END STATE BACK, so a second run (StrictMode, a remount) starts from the same card.
 */
import { TRACK_END, TRACK_FOOT, TRACK_STAGES, TRACK_STORY, TrackBeat, TrackMessage, TrackStage, footHtml, trackHtml, wordHtml } from "./trackCard";

/** The ref's timings, in ms. */
export const TRACK_MS = { letter: 26, chip: 260, quietCount: 1600, quietHold: 1700, count: 1500, press: 220, quote: 150, foot: 380, rest: 1500, lead: 500, hold: 6000, fade: 700 } as const;

export function makeTrackStory(root: HTMLElement) {
  const front = root.querySelector<HTMLElement>('[data-hc="front"]')!;
  const $ = (k: string) => front.querySelector<HTMLElement>(`[data-hc="${k}"]`)!;
  const $$ = (k: string) => [...front.querySelectorAll<HTMLElement>(`[data-hc="${k}"]`)];
  /* Query card v169 — the desktop's card: the capsule; thread v1: the newest message in focus (the phone's pile is as it was) */
  const cap = root.classList.contains("mk-qc-pile--desk");
  const band = $("band"), track = $("track"), word = $("word"), day = $("day"), th = $("thread"), rb = $("foot");
  const laters = $$("later"), msgs = $$("msg").map((el) => ({
    el, title: el.querySelector<HTMLElement>('[data-hc="title"]')!, quote: el.querySelector<HTMLElement>('[data-hc="quote"]'),
    list: el.querySelector<HTMLElement>('[data-hc="chips"]')!, chips: [...el.querySelectorAll<HTMLElement>(".mk-qc-ch")],
    /* thread v1 — "Matches what they asked for", on a send that matches (the desktop's card only) */
    ok: el.querySelector<HTMLElement>('[data-hc="ok"]'),
  }));
  const beats = TRACK_STORY.filter((b): b is TrackBeat & { msg: TrackMessage } => !!b.msg);
  const withLater = beats.filter((b) => b.later);

  /* ── time ── */
  type Timer = { id: number; fn: () => void; due: number; left: number };
  let anims: Animation[] = [], timers: Timer[] = [], paused = false, pausedAt = 0, run = 0;
  const arm = (t: Timer) => {
    t.due = performance.now() + t.left;
    t.id = window.setTimeout(() => { timers = timers.filter((x) => x !== t); t.fn(); }, t.left);
  };
  /** Resolves after `ms` of playing time; never, once the run it belongs to is over. */
  const wait = (ms: number) => new Promise<void>((res) => {
    const id = run, t: Timer = { id: 0, left: ms, due: 0, fn: () => { if (id === run) res(); } };
    timers.push(t); if (!paused) arm(t);
  });
  const A = (el: Element, kf: Keyframe[], o: KeyframeAnimationOptions) => {
    const a = el.animate(kf, { easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards", ...o }); anims.push(a);
    if (o.fill !== "forwards") a.onfinish = () => { anims = anims.filter((x) => x !== a); };
    if (paused) a.pause();
    return a;
  };
  const BOUNCE = "cubic-bezier(.34,1.56,.64,1)", OUT = "cubic-bezier(.22,1,.36,1)";
  const stamp = (el: Element) => A(el, [{ opacity: 0, transform: "scale(1.35)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: BOUNCE });
  const fadeIn = (el: Element, ms: number) => A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease" });

  /* ── the clock: three wheels that turn continuously ── */
  let wheels: HTMLElement[] = [], now = 1, raf = 0;
  let count: { from: number; to: number; t0: number; ms: number; done: () => void } | null = null;
  function buildClock() {
    const strip = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<i>${d}</i>`).join("");
    day.innerHTML = '<span>Day</span><span class="mk-qc-odo">' + `<span class="mk-qc-wh"><span>${strip}</span></span>`.repeat(3) + "</span>";
    wheels = [...day.querySelectorAll<HTMLElement>(".mk-qc-wh")];
  }
  function show(v: number) {
    now = v;
    const n = Math.floor(v + 1e-6), ones = v - Math.floor(v / 10) * 10, carry = Math.max(0, ones - 9);
    const t = Math.floor(v / 10) % 10, turn = [Math.floor(v / 100) + (t === 9 ? carry : 0), t + carry, ones];
    wheels.forEach((w, i) => { (w.firstChild as HTMLElement).style.transform = `translateY(${-turn[i] * 1.25}em)`; });
    wheels[0].classList.toggle("mk-off", v < 99); wheels[1].classList.toggle("mk-off", v < 9);
    if (day.dataset.n !== String(n)) day.dataset.n = String(n);
  }
  const tick = () => {
    const c = count; if (!c) return;
    const k = Math.min(1, (performance.now() - c.t0) / c.ms);
    show(c.from + (c.to - c.from) * k);
    if (k < 1) raf = requestAnimationFrame(tick); else { count = null; c.done(); }
  };
  const countTo = (to: number, ms: number) => new Promise<void>((res) => {
    const id = run; count = { from: now, to, ms, t0: paused ? pausedAt : performance.now(), done: () => { if (id === run) res(); } };
    if (!paused) raf = requestAnimationFrame(tick);
  });
  const pulseDay = () => A(day, [{ transform: "scale(1)" }, { transform: "scale(1.12)", offset: .4 }, { transform: "scale(1)" }], { duration: 500, easing: "ease" });

  /* ── the card's parts ── */
  /** The thread is held by its foot, so anything that grows it would jump: the growth is eased instead. */
  let glide: Animation | null = null;
  function grow(change: () => void) {
    const was = th.offsetHeight, at = new DOMMatrixReadOnly(getComputedStyle(th).transform).m42;
    change();
    const by = th.offsetHeight - was; if (by <= 0) return;
    glide?.cancel(); glide = A(th, [{ transform: `translateY(${at + by}px)` }, { transform: "none" }], { duration: 320, easing: OUT });
  }
  function setBand(stage: TrackStage, fade: boolean) {
    const old = [...band.querySelectorAll<HTMLElement>(".mk-qc-bl")], l = document.createElement("span");
    l.className = "mk-qc-bl"; l.style.background = TRACK_STAGES[stage].band;
    old.length ? old[old.length - 1].after(l) : band.prepend(l);
    if (!fade) { old.forEach((o) => o.remove()); return; }
    A(l, [{ opacity: 0 }, { opacity: 1 }], { duration: TRACK_MS.fade, easing: "ease" });
    void wait(TRACK_MS.fade + 100).then(() => old.forEach((o) => o.remove()));
  }
  function setStage(stage: TrackStage, live: boolean) {
    root.dataset.stage = stage;
    setBand(stage, live); track.innerHTML = trackHtml(stage, cap); word.innerHTML = wordHtml(stage);
    const badge = track.querySelector(".mk-qc-dir"); if (live && badge) stamp(badge);
  }
  function setFoot(stage: keyof typeof TRACK_FOOT) { grow(() => { rb.innerHTML = footHtml(TRACK_FOOT[stage]); }); fadeIn(rb, 350); }
  async function typeInto(node: HTMLElement, text: string) {
    for (let i = 1; i <= text.length; i++) { grow(() => { node.textContent = text.slice(0, i); }); if (i < text.length) await wait(TRACK_MS.letter); }
  }
  function dots(m: TrackMessage) {
    const d = document.createElement("div"); d.className = "mk-qc-typing mk-" + m.side;
    d.innerHTML = "<span><i></i><i></i><i></i></span>";
    if (m.tint) { d.style.setProperty("--mk-qc-bt", m.tint.fill); d.style.setProperty("--mk-qc-be", m.tint.edge); }
    grow(() => th.appendChild(d)); return d;
  }

  /** One beat, the ref's `step()`. */
  async function step(b: TrackBeat) {
    if (!b.msg) { await countTo(b.day, TRACK_MS.quietCount); setStage(b.stage, true); setFoot(b.stage); pulseDay(); await wait(TRACK_MS.quietHold); return; }
    const m = b.msg, p = msgs[beats.indexOf(b as TrackBeat & { msg: TrackMessage })];
    let wt: HTMLElement | null = null;
    if (b.later) {
      wt = dots(m);
      await countTo(b.day, TRACK_MS.count);
      const btn = b.press ? rb.querySelector<HTMLElement>('[data-hc="btn"]') : null;
      if (btn) { A(btn, [{ transform: "scale(1)" }, { transform: "scale(.94)", offset: .55 }, { transform: "scale(1)" }], { duration: TRACK_MS.press }); await wait(TRACK_MS.press); }
    }
    const later = b.later ? laters[withLater.indexOf(b as TrackBeat & { msg: TrackMessage })] : null;
    grow(() => { wt?.remove(); if (later) later.style.display = ""; p.el.style.display = ""; focus(); });
    if (later) fadeIn(later, 300);
    A(p.el, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: OUT });
    setStage(b.stage, true); pulseDay();
    await typeInto(p.title, m.title);
    if (p.quote && m.quote) { const q = p.quote; grow(() => { q.style.display = ""; }); await wait(TRACK_MS.quote); await typeInto(q, m.quote); }
    for (const c of p.chips) { await wait(TRACK_MS.chip); grow(() => { p.list.classList.remove("mk-none"); c.style.display = ""; }); stamp(c); }
    if (p.ok) { const ok = p.ok; await wait(TRACK_MS.chip); grow(() => { ok.style.display = ""; }); fadeIn(ok, 300); }
    await wait(TRACK_MS.foot); setFoot(b.stage); await wait(TRACK_MS.rest);
  }

  /** Query card thread v1 — the newest message showing, on either side, is in focus; the ones before it go quiet */
  function focus() {
    if (!cap) return;
    const on = msgs.filter((p) => p.el.style.display !== "none");
    on.forEach((p, i) => { p.el.classList.toggle("mk-now", i === on.length - 1); p.el.classList.toggle("mk-was", i < on.length - 1); });
  }
  /** Day 1 before anything is sent: an empty thread and no footer yet. */
  function blank() {
    buildClock(); show(1); setStage("queried", false); rb.innerHTML = "";
    laters.forEach((l) => { l.style.display = "none"; });
    msgs.forEach((p) => { p.el.style.display = "none"; p.title.textContent = ""; p.list.classList.add("mk-none"); p.chips.forEach((c) => { c.style.display = "none"; }); if (p.ok) p.ok.style.display = "none"; if (p.quote) { p.quote.textContent = ""; p.quote.style.display = "none"; } });
  }
  /** The end of the story, exactly as the markup draws it. */
  function end() {
    day.textContent = "Day " + TRACK_END.day; day.dataset.n = String(TRACK_END.day);
    setStage(TRACK_END.stage, false); rb.innerHTML = footHtml(TRACK_FOOT[TRACK_END.stage]);
    laters.forEach((l) => { l.style.display = ""; });
    msgs.forEach((p, i) => { p.el.style.display = ""; p.title.textContent = beats[i].msg.title; p.list.classList.toggle("mk-none", !p.chips.length); p.chips.forEach((c) => { c.style.display = ""; }); if (p.ok) p.ok.style.display = ""; if (p.quote) { p.quote.textContent = beats[i].msg.quote ?? ""; p.quote.style.display = ""; } });
    focus();
  }
  function cancelAll() {
    run++; anims.forEach((a) => a.cancel()); anims = []; glide = null;
    timers.forEach((t) => clearTimeout(t.id)); timers = []; cancelAnimationFrame(raf); count = null;
    th.querySelectorAll(".mk-qc-typing").forEach((d) => d.remove());
  }

  async function play(again: boolean) {
    cancelAll(); blank(); root.dataset.story = "play";
    if (again) A(front, [{ translate: "130% 30px", rotate: "10deg", opacity: 0 }, { translate: "0 0", rotate: "0deg", opacity: 1 }], { duration: 620, easing: "cubic-bezier(.16,1,.3,1)" });
    await wait(again ? 650 : TRACK_MS.lead);
    for (const b of TRACK_STORY) await step(b);
    root.dataset.story = "hold";
    await wait(TRACK_MS.hold);
    root.dataset.story = "deal";
    A(front, [{ translate: "0 0", rotate: "0deg", opacity: 1 }, { translate: "-130% -20px", rotate: "-10deg", opacity: 0 }], { duration: 520, fill: "forwards", easing: "cubic-bezier(.5,0,.75,0)" });
    await wait(540);
    void play(true);
  }
  function pause() {
    if (paused) return; paused = true; pausedAt = performance.now(); root.dataset.pulse = "off";
    anims.forEach((a) => { if (a.playState === "running") a.pause(); });
    timers.forEach((t) => { clearTimeout(t.id); t.left = Math.max(0, t.due - pausedAt); });
    cancelAnimationFrame(raf);
  }
  function resume() {
    if (!paused) return; paused = false; root.dataset.pulse = "on";
    const gap = performance.now() - pausedAt;
    anims.forEach((a) => { if (a.playState === "paused") a.play(); });
    timers.forEach(arm);
    if (count) { count.t0 += gap; raf = requestAnimationFrame(tick); }
  }
  function dispose() { cancelAll(); end(); delete root.dataset.pulse; delete root.dataset.story; delete root.dataset.stage; }
  return { start: () => { void play(false); }, pause, resume, dispose };
}
