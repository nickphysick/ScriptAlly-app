{
  const $ = (id) => document.getElementById(id);
  const ARROW = '<svg viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const TICK = '<svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
  const GRID = '<svg viewBox="0 0 18 18"><rect x="2.5" y="2.5" width="5.5" height="5.5" rx="1.5"/><rect x="10" y="2.5" width="5.5" height="5.5" rx="1.5"/><rect x="2.5" y="10" width="5.5" height="5.5" rx="1.5"/><rect x="10" y="10" width="5.5" height="5.5" rx="1.5"/></svg>';
  const G = { partial: '<img class="gd" src="disc-partial.png" alt="">', full: '<img class="gd" src="disc-full.png" alt="">', nudge: '<img class="gd" src="disc-nudge.png" alt="">',
    offer: '<span class="gd" style="background:#f3dccb;box-shadow:inset 0 0 0 1.5px #dab29f"><svg viewBox="0 0 16 16" style="stroke:#1c130f;stroke-width:1.8"><circle cx="8" cy="8" r="5.2"/><path d="M5.6 8.2l1.7 1.6 3.1-3.4"/></svg></span>',
    sent: '<span class="gd" style="background:#efe9dd;box-shadow:inset 0 0 0 1.5px #d8ccb6"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2" style="fill:#1c130f;stroke:none"/></svg></span>',
    went: '<span class="gd" style="background:#d7e0e8;box-shadow:inset 0 0 0 1.5px #9aaac0"><svg viewBox="0 0 16 16" style="stroke:#2a3a52;stroke-width:2.4"><path d="M3.5 8.5l3 2.8L12.5 5"/></svg></span>',
    yes: '<span class="gd" style="background:#2a3a52;box-shadow:none"><svg viewBox="0 0 16 16" style="stroke:#fff;stroke-width:2.4"><path d="M3.5 8.5l3 2.8L12.5 5"/></svg></span>',
    shut: '<span class="gd" style="background:#e4e2de;box-shadow:inset 0 0 0 1.5px #b9b4ac"><svg viewBox="0 0 16 16" style="stroke:#1c130f;stroke-width:2"><path d="M5 5l6 6M11 5l-6 6"/></svg></span>',
    tick: '<span class="gd">' + TICK + '</span>', doc: '<span class="gd doc"><svg viewBox="0 0 16 16"><rect x="4" y="2.5" width="8" height="11" rx="1.5"/><path d="M6 6h4M6 8.5h4"/></svg></span>' };
  const IC = {
    Today: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
    Yesterday: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/></svg>',
    'Another day': '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    yes: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M8 12.4l2.8 2.7L16.2 9"/></svg>', no: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M9 7h10M9 12h10M9 17h10"/><circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/></svg>', later: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    shut: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="11" rx="2"/><path d="M4 8l2-3h12l2 3M10 12.5h4"/></svg>', reply: '<svg viewBox="0 0 24 24"><path d="M4 6.5h16v11H9l-5 3z"/></svg>' };

  /* ── dates ── */
  const TODAY = new Date(2026, 10, 29), MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dm = (dt) => dt.getDate() + ' ' + MON[dt.getMonth()], fmt = (dt) => WD[dt.getDay()] + ' ' + dm(dt);
  const plus = (dt, n) => { const c = new Date(dt); c.setDate(c.getDate() + n); return c; };
  const weekday = (c) => { c = new Date(c); if (c.getDay() === 6) c.setDate(c.getDate() + 2); else if (c.getDay() === 0) c.setDate(c.getDate() + 1); return c; };

  /* ── the tasks ── */
  const T = {
    partial: { kind: 'send', mat: 'partial', first: 'Greg', name: 'Greg Panetta', ag: 'No agency', ini: 'GP', q: '15 Nov', asked: '18 Nov', askedDt: new Date(2026, 10, 18), wait: 11, wk: 8, pos: 1,
      asks: [['sample', 'Sample'], ['syn', 'Synopsis', 'One page']], askLine: 'Greg asked for 10 pages and a synopsis.', unit: 'Pages', amt: 10,
      row: { k: 'partial', t: 'Send Greg your partial', a: 'Greg Panetta', d: 11, w: 'waiting' }, reqHead: 'Partial requested', reqBg: '#eddad0', sentHead: 'Partial sent' },
    full: { kind: 'send', mat: 'full', first: 'Jonathan', name: 'Jonathan', ag: 'The Marsh Agency', ini: 'J', q: '2 Sep', asked: '24 Nov', askedDt: new Date(2026, 10, 24), wait: 5, wk: 10, pos: 2,
      asks: [['ms', 'Full manuscript']], askLine: 'Jonathan asked for the full manuscript.',
      row: { k: 'full', t: 'Send Jonathan your full', a: 'The Marsh Agency' }, reqHead: 'Full requested', reqBg: '#d5dee9', sentHead: 'Full sent' },
    revision: { kind: 'send', mat: 'revision', first: 'Daniel', name: 'Daniel', ag: 'Inkwell & Stone', ini: 'D', q: '26 Jul', asked: '10 Nov', askedDt: new Date(2026, 10, 10), wait: 19, wk: 8, pos: 3,
      asks: [['ms', 'Revised manuscript']], askLine: 'Daniel asked you to revise and send it again.',
      row: { k: 'partial', t: 'Send Daniel your revision', a: 'Inkwell & Stone' }, reqHead: 'Revision requested', reqBg: '#eddad0', sentHead: 'Revision sent' },
    offer: { kind: 'offer', first: 'Priya', name: 'Priya', ag: 'Harbour Lights Literary', ini: 'P', pos: 1, others: 2, offerDt: new Date(2026, 10, 24),
      row: { k: 'offer', t: 'Answer Priya’s offer', a: 'Harbour Lights Literary', d: 5, w: 'since it came in' } },
    close: { kind: 'close', first: 'Tom', name: 'Tom', ag: 'Lark & Pine', ini: 'T', pos: 7,
      row: { k: 'nudge', t: 'Close or keep waiting: Tom', a: 'Lark & Pine', d: 32, w: 'since your nudge' } },
    fix: { kind: 'fix', pos: 12, row: { k: 'doc', t: 'Fill in what you sent', a: '9 queries', qf: 1 } },
    ask: { kind: 'ask', pos: 13, row: { k: 'doc', t: 'What materials does Aisha ask for?', a: 'The Lantern Agency', qf: 1 } },
    own: { kind: 'own', pos: 9, row: { k: 'tick', t: 'Trim the synopsis to one page', a: 'Added 1 Sep' } },
    nudge: { kind: 'nudge', first: 'William', name: 'William', ag: 'Foxglove Literary', ini: 'W', pos: 4, sent: '3 Jun', due: '29 Jul', ago: 'four months',
      row: { k: 'nudge', t: 'Nudge William', a: 'Foxglove Literary', d: 123, w: 'since your reminder' } } };
  const ORDER = ['fix', 'ask'];
  const SHORT = { ask: 'the next task',  partial: 'Jonathan’s full', full: 'Daniel’s revision', revision: 'Priya’s offer', offer: 'Tom', close: 'Housekeeping', fix: 'Aisha’s asks', own: 'Nudge William', nudge: 'Greg’s partial' };
  const BATCH = [['Tom', 'Curtis Vane', 'Tom Ellery', '3 Mar 2024', 'TE', [1, 1, 'Pages', 10]], ['Harriet', 'Bellweather Agency', 'Harriet Dunn', '11 Mar 2024', 'HD', [1, 0, 'Chapters', 3]], ['Priya', 'Harbour Lights Literary', 'Priya Raman', '2 Apr 2024', 'PR', [1, 1, 'Words', 5000]], ['Imogen', 'Quill & Co', 'Imogen Hale', '2 Apr 2024', 'IH', [1, 1, 'Chapters', 3]], ['Callum', 'Northlight', 'Callum Reid', '19 Apr 2024', 'CR', [1, 1, 'Chapters', 3]], ['Saoirse', 'Tidewater Literary', 'Saoirse Byrne', '6 May 2024', 'SB', [1, 1, 'Chapters', 3]], ['Anil', 'Marlow & Finch', 'Anil Mehta', '6 May 2024', 'AM', [1, 1, 'Chapters', 3]], ['Beth', 'Open Door Agency', 'Beth Okafor', '20 May 2024', 'BO', [1, 1, 'Chapters', 3]], ['Dafydd', 'Slate Row', 'Dafydd Price', '3 Jun 2024', 'DP', [1, 1, 'Chapters', 3]]];
  const AG = [['Aisha', 'Aisha Kapoor', 'The Lantern Agency', 'AK', 'Not queried yet', 'About 7 weeks', 'no reply means no'], ['William', 'William Hart', 'Foxglove Literary', 'WH', 'Nudge due', 'About 8 weeks', ''], ['Daniel', 'Daniel Osei', 'Inkwell & Stone', 'DO', 'Nudge due', 'About 6 weeks', 'no reply means no']];
  const ASKT = { first: '', asks: [['letter', 'Query letter'], ['syn', 'Synopsis'], ['sample', 'Sample']], unit: 'Chapters', amt: 3 };

  const LOOKS = { partial: ['went', 'partial', '#f6e5dc', '#eddad0'], full: ['went', 'full', '#dfe6ef', '#d5dee9'], revision: ['went', 'partial', '#f6e5dc', '#eddad0'], nudge: ['nudge', 'nudge', '#f1ebdf', '#efe9dd'], offer: ['yes', 'offer', '#f6e2d4', '#f3dccb'], close: ['shut', 'nudge', '#f1ebdf', '#efe9dd'], fix: ['doc', 'doc', '#e9edf2', '#dfe5ec'], ask: ['doc', 'doc', '#e9edf2', '#dfe5ec'], own: ['tick', 'tick', '#f4efe6', '#efe9dd'] };
  const LK = () => LOOKS[S.task];
  const S = { task: 'fix', om: 'full', ask: '1', where: 'desk', A: null, logged: false };
  const fresh = () => ({ v: {}, edit: null, calOpen: false, fi: 0, last: null });
  let noteT = 0, tlKey = '';
  const say = (m) => { const n = $('note'); n.textContent = m; n.dataset.on = '1'; clearTimeout(noteT); noteT = setTimeout(() => { n.dataset.on = '0'; }, 2800); };

  /* ── list ── */
  function row(r, on) {
    return '<button type="button" class="tr" data-go="' + r.id + '"' + (on ? ' data-on' : '') + '>' + G[r.k] + '<span><span class="tt">' + r.t + '</span><span class="ts">' + r.a + '</span></span>' + (r.d ? '<span class="tf"><i>' + r.d + '</i>days<small>' + r.w + '</small></span>' : r.qf ? '<span class="tf qf">Quick fill</span>' : '<span></span>') + '</button>';
  }
  function drawList() {
    const R = (id) => Object.assign({ id }, T[id].row), t = S.task, low = true;
    const groups = [
      { c: 'wait', h: 'Agents are waiting', rows: (t === 'offer' ? [R('offer')] : []).concat([R('partial'), R('full'), R('revision')]), open: false },
      { c: 'nudge', h: 'Nudges', rows: [R('nudge'), { id: 'x', k: 'nudge', t: 'Nudge Daniel', a: 'Inkwell & Stone', d: 70, w: 'since your reminder' }, { id: 'x', k: 'nudge', t: 'Nudge Harriet', a: 'Bellweather Agency', d: 57, w: 'since your reminder' }].concat(t === 'close' || t === 'offer' ? [] : [{ id: 'x', k: 'nudge', t: 'Nudge Priya', a: 'Harbour Lights Literary', d: 6, w: 'since your reminder' }]).concat([R('close')]), open: false, n: 5 },
      { c: 'own', h: 'Your tasks', rows: [ { id: 'x', k: 'tick', t: 'Find five more agents', a: 'Added 8 Aug' }, { id: 'x', k: 'tick', t: 'Update the author bio', a: 'Added 8 Aug' }], open: false },
      { c: 'tidy', h: 'Housekeeping', rows: (t === 'fix' && S.A && S.A.fi >= BATCH.length ? [] : [R('fix')]).concat(AG.slice(t === 'ask' && S.A ? S.A.fi : 0).map((g, k) => ({ id: k === 0 ? 'ask' : 'x', k: 'doc', t: 'What materials does ' + g[0] + ' ask for?', a: g[2], qf: 1 }))), open: true, n: 32 - (S.A ? (t === 'ask' ? S.A.fi : S.A.fi >= BATCH.length ? 1 : 0) : 0), more: 'Show 28 more', qf: 1 }];
    const B = document.body.dataset;
    if (B.vp === '1280' && B.narrow === 'rail') {
      B.lf = 'rail'; const cur = low ? (t === 'own' ? 'own' : 'tidy') : (t === 'nudge' || t === 'close') ? 'nudge' : 'wait';
      $('list').innerHTML = '<div class="railin"><button type="button" class="rl ex" data-say="Opens the list over the desk" aria-label="Open the list"><svg viewBox="0 0 18 18"><path d="M5 4l5 5-5 5M10 4l5 5-5 5"/></svg></button><button type="button" class="rl" data-say="Back to Where to start"><span class="ic">' + GRID + '</span>Start</button><hr>' +
        [['wait', 'partial', 3, 'Waiting'], ['nudge', 'nudge', 5, 'Nudges'], ['own', 'tick', 3, 'Tasks'], ['tidy', 'doc', 32, 'Tidy']].map((g) => '<button type="button" class="rl' + (g[0] === 'tidy' ? ' q' : '') + '"' + (g[0] === cur ? ' data-on' : '') + ' data-say="Opens the list at ' + g[3] + '">' + G[g[1]] + '<em>' + g[2] + '</em>' + g[3] + '</button>').join('') + '</div>';
      return;
    }
    B.lf = 'open';
    let h = '<div><div class="thead"><b>To do <sup>46</sup></b><span>Snoozed</span><span>Done</span><span class="sp"></span><svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="5"/><path d="M12 12l3.5 3.5"/></svg><svg viewBox="0 0 18 18"><path d="M3 5h12M5.5 9h7M8 13h2"/></svg><button type="button" data-say="Folds the list, as now" aria-label="Fold the list"><svg viewBox="0 0 18 18"><path d="M9 4L4 9l5 5M14 4L9 9l5 5"/></svg></button></div>' +
      '<button type="button" class="wbrow" data-say="Back to Where to start, with the list folded to its rail"><span class="ic">' + GRID + '</span><span><b>Where to start</b><small>Your day at a glance</small></span><kbd>Esc</kbd></button>';
    groups.forEach((g) => {
      if (g.hide) return;
      h += '<section class="grp g-' + g.c + (g.open ? '' : ' shut') + '"><div class="gh"><h4>' + g.h + '</h4><span>' + (g.n || g.rows.length) + '</span><hr>' + (g.qf ? '<button type="button" class="ghq" data-say="Quick fill, as built">Quick fill</button>' : '') + '<svg viewBox="0 0 14 14"' + (g.open ? '' : ' style="transform:rotate(-90deg)"') + '><path d="M3 5l4 4 4-4"/></svg></div>';
      if (g.open) g.rows.forEach((r) => { h += row(r, r.id === t); }); if (g.open && g.more) h += '<button type="button" class="tmore" data-say="Shows the rest, as built">' + g.more + '</button>';
      h += '</section>';
    });
    $('list').innerHTML = h + '</div>';
  }

  /* ── shared desk parts ── */
  function bar(title, meta, chip, pos) {
    return '<div class="dbar"><h2>' + title + '</h2><em>' + meta + '</em><span class="sp"></span>' + (chip ? '<span class="dchip">' + chip + '</span>' : '') + '<span class="dpos">' + pos + '/46</span><button type="button" class="dar" data-say="Previous task, as now" aria-label="Previous task"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button><button type="button" class="dar" data-say="Next task, as now" aria-label="Next task"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button></div>';
  }
  const LAD = (n) => [1, 2, 3, 4].map((i) => '<i' + (i === n ? ' class="on"' : '') + '></i>').join('<s></s>');
  function card(t, lad, title, bg, body, tabsCls) {
    const cc = document.body.dataset.cc, ab = cc === 'wellab', aft = pvAfter();
    if (!S.logged) body = body.replace(/(<div class="typing">.*?<\/div>|<div class="bub (?:ghost|land)">.*?<\/div>)(<\/div>)$/, (m, a, b) => '<div class="zone"><span class="zl">' + (S.ready ? 'Added when you log it' : 'Your update will go here') + '</span>' + a + '</div>' + b);
    const head = '<div class="pvhead"><b>Preview</b><em>' + t.first + '’s query card</em><span class="sp"></span>' + (ab ? '<span class="pvsw" role="group" aria-label="Which state to show"><button type="button" data-pv="now" aria-pressed="' + !aft + '">As it stands</button><button type="button" data-pv="after" aria-pressed="' + aft + '"' + (S.ready ? '' : ' disabled title="Answer the steps to see this"') + '>Once you log it</button></span>' : '<button type="button" class="lkc" data-say="Opens ' + t.first + '’s real card, as now">Open the card</button>') + '</div>';
    return '<div class="dc">' + head + '<div class="qcw"><span class="pvwm">Preview</span>' +
      '<div class="qc"><div class="qch" style="background:' + bg + '"><span class="lad">' + LAD(lad) + '</span>' + title + '</div><div class="qcb"><div class="who"><span class="av">' + t.ini + '</span><span><b>' + t.name + '</b><small>' + t.ag + '</small></span></div><div class="qrow">Querying<b>Murphy’s Day Out</b></div><div class="tabs2' + (tabsCls || '') + '"><span>Tracking</span><span>Agent</span><span>Materials</span><span>Notes</span></div>' + body + '</div></div></div></div>';
  }
  const pvAfter = () => document.body.dataset.cc === 'wellab' && S.ready && (S.pv || 'after') === 'after';
  const done = () => S.logged || pvAfter();
  const out = (t, s) => '<div class="bub">' + t + '<small>' + s + '</small></div>';
  const inn = (t, s) => '<div class="bub in">' + t + '<small>' + s + '</small></div>';
  const gap = (t, c) => '<span class="gap' + (c ? ' c' : '') + '">' + t + '</span>';
  const DOTS = '<div class="typing"><i></i><i></i><i></i></div>';
  const ghost = (t, s) => '<div class="bub ' + (S.logged ? 'land' : 'ghost') + '">' + t + '<small>' + s + '</small></div>';
  const ctx = (h, p) => '<div class="ctx"><img src="mentor.png" alt=""><div><h2>' + h.replace('<em>', '<em style="--emf:' + LK()[2] + '"><span class="emg">' + G[LK()[1]] + '</span>') + '</h2><p>' + p + '</p></div></div>';
  const SNZ = '<button type="button" class="sb" data-say="Snooze, as now">Snooze</button><button type="button" class="sb" data-say="Dismiss, as now">Dismiss</button>';

  /* the timeline card: points placed by hand, as a picture of the story so far */
  function tl(title, parts, key) {
    const cls = key && key !== tlKey ? 'tl upd' : 'tl'; tlKey = key || '';
    return '<div class="' + cls + '" style="--band:' + LK()[3] + '"><h5>' + title + '</h5><div class="tline">' + parts.join('') + '</div></div>';
  }
  const seg = (a, b, c, st) => '<span class="sg ' + c + (st ? ' st-' + st : '') + '" style="left:' + a + '%;width:' + (b - a) + '%"></span>';
  const pt = (x, c, a, b, o, g) => '<span class="p ' + (c || '') + (g ? ' hg' : '') + '" style="left:' + x + '%"></span>' + (c === 'now' ? '<span class="nowx" style="left:' + x + '%"><i></i><i></i><i></i><span class="gho">' + G[LK()[0]] + '</span></span>' : '') + (g ? '<span class="pg' + (/new/.test(c || '') ? ' new' : '') + (g === 'soon' ? ' later' : '') + '" style="left:' + x + '%">' + G[g === 'soon' ? 'nudge' : g] + '</span>' : '') + '<span class="l ' + (o || 'dn') + (/new/.test(c || '') ? ' nwl' : '') + (/nud|shut/.test(c || '') ? ' nw' : '') + '" style="left:' + (o === 'dn lft' ? 'calc(' + x + '% - 8px)' : /end/.test(o || '') ? 'calc(' + x + '% + 8px)' : x + '%') + '">' + a + '<b>' + b + '</b></span>';
  const up = (x, t) => '<span class="l up" style="left:' + x + '%"><i>' + t + '</i></span>';

  /* ── the when answer ── */
  function when(A) {
    const w = A.v.when; if (!w || (w === 'Another day' && !A.v.dt)) return null;
    const dt = w === 'Today' ? TODAY : w === 'Yesterday' ? plus(TODAY, -1) : new Date(A.v.dt), d = Math.round((TODAY - dt) / 864e5);
    return { dt, d, word: d === 0 ? 'today' : d === 1 ? 'yesterday' : 'on ' + fmt(dt), short: d === 0 ? 'Today' : d === 1 ? 'Yesterday' : dm(dt), date: dm(dt) };
  }
  function calendar(A, minDt, foot) {
    const m = A.calM ?? 10, off = (new Date(2026, m, 1).getDay() + 6) % 7, len = new Date(2026, m + 1, 0).getDate();
    let h = '<div class="cal"><div class="calh"><button type="button" class="calnav" data-calm="' + (m - 1) + '"' + (m <= minDt.getMonth() ? ' disabled' : '') + ' aria-label="Previous month"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button><b>' + ['January','February','March','April','May','June','July','August','September','October','November','December'][m] + ' 2026</b><button type="button" class="calnav" data-calm="' + (m + 1) + '"' + (m >= 10 ? ' disabled' : '') + ' aria-label="Next month"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button></div><div class="calg">';
    ['M','T','W','T','F','S','S'].forEach((w) => { h += '<span class="wd">' + w + '</span>'; });
    for (let i = 0; i < off; i++) h += '<span></span>';
    for (let d = 1; d <= len; d++) { const dt = new Date(2026, m, d); h += '<button type="button" class="cd' + (dt.getTime() === TODAY.getTime() ? ' t' : '') + (A.v.dt === dt.getTime() ? ' on' : '') + '" data-cday="' + dt.getTime() + '"' + (dt > TODAY || dt < minDt ? ' disabled' : '') + '>' + d + '</button>'; }
    return h + '</div><p class="calf">' + foot + '</p></div>';
  }

  /* ── steps: what each task asks, in its own order ── */
  function sampleWords(A, t) { const u = A.v.unit || t.unit || 'Chapters', n = A.v.amt ?? t.amt ?? 3; return 'First ' + (u === 'Words' ? n.toLocaleString('en-GB') + ' words' : n + ' ' + u.toLowerCase()); }
  function wentWords(A, t) {
    const on = A.v.tiles || {}; return t.asks.filter((a) => on[a[0]]).map((a) => a[0] === 'sample' ? sampleWords(A, t).replace('First ', '') : a[1]).concat(A.v.elseText ? [A.v.elseText] : []);
  }
  function steps(t, A) {
    const f = t.first, w = when(A);
    if (t.kind === 'nudge') {
      const nx = w ? weekday(plus(w.dt, 28)) : null;
      return [{ id: 'sent', type: 'confirm', title: 'Send ' + f + ' a nudge', desc: 'From your own email, the way you sent the query: a short note asking if it reached them.' },
        { id: 'when', type: 'when', title: 'When did you send it?', min: new Date(2026, 5, 3), calf: 'The day the nudge went. Later days aren’t open.', sum: w ? 'You nudged ' + f + ' <b>' + w.word + '</b>. Next reminder <b>' + dm(nx) + '</b>.' : '' }];
    }
    if (t.kind === 'send') {
      const exp = w && !A.v.unk ? plus(w.dt, (A.v.wk ?? t.wk) * 7) : null;
      return [{ id: 'sent', type: 'confirm', tiles: true, title: 'Tick what went', desc: t.askLine + ' Send it from your own email, then tick what went.' },
        { id: 'when', type: 'when', title: 'When did you send it?', min: t.askedDt, calf: 'The day it went. Not before ' + f + ' asked, on ' + t.asked + '.', sum: w ? 'You sent it <b>' + w.word + '</b>.' : '' },
        { id: 'reply', type: 'slider', title: 'When might ' + f + ' reply?', lab: 'Reply time', hero: 'Reply expected by', usual: t.wk, usualLab: t.ag === 'No agency' ? 'Usual for a ' + t.mat : t.ag.split(' ')[0] === 'The' ? 'Their usual' : 'Their usual', min: 1, max: 26, unk: true,
          from: t.ag === 'No agency' ? f + ' has no reply time saved, so this starts at eight weeks.' : 'It starts at ' + t.ag + '’s usual ' + t.wk + ' weeks. Change it if ' + f + ' said otherwise.',
          read: A.v.unk ? 'No date yet' : exp ? 'Reply expected by ' + fmt(exp) : '', remind: 'Remind me then',
          sum: A.v.unk ? 'No reply date yet, so no reminder.' : exp ? 'Reply expected by <b>' + fmt(exp) + '</b>.' + (A.v.remind === false ? ' No reminder.' : ' I’ll remind you to nudge then.') : '', exp }];
    }
    if (t.kind === 'offer') {
      const yes = A.v.ans === 'yes', s = [{ id: 'ans', type: 'choice', cols: 'two', title: 'What did you tell ' + f + '?', desc: f + ' offered on 24 Nov and asked for an answer by 8 Dec.',
        opts: [['yes', 'I accepted', 'You’re signing with ' + f + '.', IC.yes], ['no', 'I turned it down', 'It closes the query.', IC.no]], sum: A.v.ans ? (yes ? 'You <b>accepted</b>.' : 'You <b>turned it down</b>.') : '' },
        { id: 'when', type: 'when', title: 'When did you tell ' + f + '?', min: t.offerDt, calf: 'The day you answered. Not before the offer, on 24 Nov.', sum: w ? 'You told ' + f + ' <b>' + w.word + '</b>.' : '' }];
      if (yes) s.push({ id: 'others', type: 'choice', cols: 'two', title: 'Let the other agents know?', desc: 'Two of your queries are still with other agents.',
        opts: [['todo', 'Put it on my to-do list', 'One task, with both agents listed.', IC.list], ['no', 'Not now', 'Their queries stay open.', IC.later]], sum: A.v.others ? (A.v.others === 'todo' ? 'It goes on your to-do list for <b>today</b>.' : 'Their queries stay open.') : '' });
      return s;
    }
    if (t.kind === 'close') {
      const s = [{ id: 'what', type: 'choice', cols: 'three', solo: true, title: 'What do you want to do?', desc: 'Lark & Pine says no reply means no.',
        opts: [['close', 'Close it', 'Marked as no reply. A reply later reopens it.', IC.shut], ['longer', 'Give it longer', 'Set another reminder.', IC.later], ['replied', f + ' replied', 'That’s a reply, so it’s recorded as one.', IC.reply]],
        sum: A.v.what === 'longer' ? 'You’re giving it longer.' : '' }];
      if (A.v.what === 'longer') { const nx = weekday(plus(TODAY, (A.v.wk ?? 4) * 7)); s.push({ id: 'reply', type: 'slider', title: 'How much longer?', lab: 'Give it another', hero: 'It comes back on', min: 1, max: 12, def: 4, read: 'Next reminder ' + fmt(nx), sum: 'It comes back on <b>' + fmt(nx) + '</b>.', exp: nx }); }
      return s;
    }
    return [];
  }
  const isDone = (st, A) => st.type === 'confirm' ? !!A.v.sent : st.type === 'when' ? !!when(A) : st.type === 'choice' ? !!A.v[st.id] : !!A.v.replyOk;
  function stepCard(t, A) {
    const ss = steps(t, A), first = ss.findIndex((s) => !isDone(s, A)), cur = A.edit != null ? A.edit : first, solo = ss.length === 1;
    const h = ss.map((st, i) => {
      const done = isDone(st, A), state = i === cur ? 'on' : done ? 'done' : 'off';
      const folded = state === 'done' && st.type !== 'confirm' && i < ss.length - 1;
      const num = solo ? '' : '<span class="num">' + (done && state !== 'on' || (done && st.type === 'confirm') ? TICK : i + 1) + '</span>';
      let small = '';
      if (done && st.sum && st.type !== 'confirm') small = '<small>' + st.sum + (folded ? '<button type="button" class="lkc" data-edit="' + i + '">Change</button>' : '') + '</small>';
      else if ((st.desc || st.from) && state !== 'off') small = '<small>' + (st.desc || st.from) + '</small>';
      let right = '<span></span>', body = '';
      if (st.type === 'confirm') {
        right = '<button type="button" class="sentbtn' + (A.v.sent ? ' on' : '') + '" data-tick="1"' + (st.tiles && !wentWords(A, t).length ? ' disabled style="opacity:.4;cursor:default"' : '') + '>' + (A.v.sent ? TICK + 'Sent' : 'I’ve sent it') + '</button>';
        if (st.tiles && !A.v.sent) body = tiles(t, A);
        if (st.tiles && A.v.sent) small = '<small>You sent <b>' + wentWords(A, t).join(', ').toLowerCase() + '</b>.</small>';
      } else if (!folded && state !== 'off') {
        if (st.type === 'when') body = '<div class="chs" role="radiogroup">' + ['Today', 'Yesterday', 'Another day'].map((x) => '<button type="button" class="ch" role="radio" aria-checked="' + (A.v.when === x) + '" data-when="' + x + '">' + IC[x] + '<b>' + x + '</b><small>' + (x === 'Another day' ? (A.v.dt ? fmt(new Date(A.v.dt)) : 'Pick the day') : fmt(x === 'Today' ? TODAY : plus(TODAY, -1))) + '</small></button>').join('') + '</div>' + (A.calOpen ? calendar(A, st.min, st.calf) : '');
        if (st.type === 'choice') body = '<div class="rws ' + st.cols + '" role="radiogroup">' + st.opts.map((o) => '<button type="button" class="rw" role="radio" aria-checked="' + (A.v[st.id] === o[0]) + '" data-pick="' + st.id + ':' + o[0] + '">' + o[3] + '<b>' + o[1] + '</b><small>' + o[2] + '</small></button>').join('') + '</div>';
        if (st.type === 'slider') { const wk = A.v.wk ?? st.def ?? t.wk, pc = ((wk - st.min) / (st.max - st.min) * 100).toFixed(1), marks = st.max > 12 ? [1, 4, 8, 12, 16, 20, 26] : [1, 2, 4, 6, 8, 10, 12];
          body = '<div class="rt' + (A.v.unk ? ' unk' : '') + '"><div class="rth"><div class="rtd"><span>' + st.hero + '</span><b id="slr">' + (A.v.unk ? 'No date yet' : fmt(st.exp)) + '</b></div><div class="rtw"><b id="slv">' + (A.v.unk ? '?' : wk) + '</b><span>' + (wk === 1 && !A.v.unk ? 'week' : 'weeks') + '</span></div></div>' +
            '<div class="rts"><input type="range" min="' + st.min + '" max="' + st.max + '" value="' + wk + '" style="--p:' + pc + '%" data-slider="1" aria-label="' + st.lab + ' in weeks"' + (A.v.unk ? ' disabled' : '') + '>' +
            (st.usual ? '<i class="usual" title="' + st.usualLab + '" style="left:' + ((st.usual - st.min) / (st.max - st.min) * 100).toFixed(1) + '%"></i>' : '') +
            '<div class="rtm">' + marks.map((m) => '<span style="left:' + ((m - st.min) / (st.max - st.min) * 100).toFixed(1) + '%">' + m + '</span>').join('') + '</div></div>' +
            '<div class="rtf">' + (st.remind && !A.v.unk ? '<label class="rm"><input type="checkbox" data-remind="1"' + (A.v.remind === false ? '' : ' checked') + '><i></i>' + st.remind + '</label>' : '') + (st.unk ? '<button type="button" class="lkc" data-unk="1">' + (A.v.unk ? 'Set a time' : 'I don’t know') + '</button>' : '') + '<span style="flex:1"></span><button type="button" class="sb ok" data-ok="1">' + (A.v.replyOk ? TICK + 'Set' : 'That’s right') + '</button></div></div>'; }
      }
      return '<div class="stp ' + state + (solo ? ' one' : '') + '">' + num + '<div class="tx"><b>' + st.title + '</b>' + small + '</div>' + right + body + '</div>';
    }).join('');
    S.left = ss.filter((x) => !isDone(x, A)).length;
    return { html: '<div class="todo2">' + h + '</div>', ready: first < 0, ss };
  }
  function tiles(t, A) {
    const on = A.v.tiles || {};
    let h = '<div class="mts" role="group" aria-label="What went">' + t.asks.map((a) => '<button type="button" class="mt" role="checkbox" aria-checked="' + !!on[a[0]] + '" data-mt="' + a[0] + '"><span class="bx">' + TICK + '</span>' + a[1] + '<small>' + (a[0] === 'sample' ? sampleWords(A, t) : a[2] || '') + '</small>' + (a[0] === 'sample' && on.sample ? '<span class="chg" data-smp="1">' + (A.v.smpOpen ? 'Done' : 'Change') + '</span>' : '') + '</button>').join('') +
      '<button type="button" class="mt' + (A.v.elseText ? '' : ' add') + '" role="checkbox" aria-checked="' + !!A.v.elseText + '" data-else="1">' + (A.v.elseText ? '<span class="bx">' + TICK + '</span><span id="elseLab">' + esc(A.v.elseText) + '</span><small>Something else</small><span class="chg">' + (A.v.elseOpen ? 'Done' : 'Change') + '</span>' : '+ Something else went too') + '</button></div>';
    if (A.v.elseOpen) h += '<div class="smp els"><span class="elsf"><input id="elseIn" type="text" maxlength="40" aria-label="What else went? Up to 40 characters" value="' + esc(A.v.elseText || '') + '" placeholder="What else went?" autocomplete="off"><i id="elseN">' + (A.v.elseText || '').length + '/40</i></span>' + ['Author bio', 'Chapter outline'].map((x) => '<button type="button" class="sug" data-sug="' + x + '">' + x + '</button>').join('') + (A.v.elseText ? '<button type="button" class="lkc" data-sug="">Remove</button>' : '') + '</div>';
    if (A.v.smpOpen && on.sample) { const u = A.v.unit || t.unit || 'Chapters';
      h += '<div class="smp">The sample was the first <span class="stpr"><button type="button" data-amt="-1" aria-label="Fewer">−</button><b>' + (A.v.amt ?? t.amt ?? 3).toLocaleString('en-GB') + '</b><button type="button" data-amt="1" aria-label="More">+</button></span><span class="us">' + ['Chapters', 'Pages', 'Words'].map((x) => '<button type="button" aria-pressed="' + (u === x) + '" data-unit="' + x + '">' + x.toLowerCase() + '</button>').join('') + '</span><button type="button" class="lkc" data-say="Opens “not from the start”, as the sample picker has it">Not from the start?</button></div>'; }
    return h;
  }
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function seedTiles(t, A) { if (A.v.tiles) return; A.v.tiles = {}; (t.asks || []).forEach((a) => { A.v.tiles[a[0]] = true; }); }

  /* ── the desks ── */
  const STAMP = { partial: 'Sent', full: 'Sent', revision: 'Sent', nudge: 'Nudged', offer: 'Logged', close: 'Closed', fix: 'Done', ask: 'Saved', own: 'Done' };
  function bigLine() {
    const t = T[S.task], A = S.A;
    if (t.kind === 'send') return 'Your ' + t.mat + ' is with ' + t.first + '.';
    if (t.kind === 'nudge') return 'Your nudge is with ' + t.first + '.';
    if (t.kind === 'offer') return 'You turned ' + t.first + '’s offer down.';
    if (t.kind === 'close') return A.v.what === 'longer' ? 'You’re giving ' + t.first + ' longer.' : t.first + '’s query is closed.';
    if (t.kind === 'fix') return 'All 9 queries now say what you sent.';
    if (t.kind === 'ask') return 'Those three agents now say what materials they ask for.';
    return 'Ticked off.';
  }
  function corner(h, p) {
    const st = S.task === 'close' && S.A.v.what === 'longer' ? 'Set' : STAMP[S.task];
    return '<div class="mo-win" style="--wf:' + (S.task === 'close' && S.A.v.what !== 'longer' ? '#e4e2de' : /partial|full|revision/.test(S.task) ? '#d7e0e8' : LK()[2]) + '"><div class="ill">The Courier, lifting off</div><div class="tx"><span class="stamp thump">' + st + '<small>' + ((when(S.A) || {}).date || '29 Nov') + ' 2026</small></span><h2>' + bigLine() + '</h2><p>' + p + '</p><div class="acts"><button type="button" class="go" data-next="1">Next: ' + SHORT[S.task] + ' ' + ARROW + '</button><button type="button" class="lk" data-undo="1">Undo</button></div></div><i class="drain"></i></div>';
  }
  function foot(left, right) { return '<div class="dfoot">' + left + '<span class="sp"></span>' + right + '</div>'; }
  const logBtn = (label, ready) => (!ready && !S.logged && S.left ? '<em class="left">' + (S.left === 1 ? 'One step to go' : ['', '', 'Two', 'Three'][S.left] + ' steps to go') + '</em>' : '') + '<button type="button" class="go" data-log="1"' + (ready && !S.logged ? '' : ' disabled') + '>' + (S.logged ? TICK + 'Logged' : label) + '</button>';

  function sendDesk(t) {
    const A = S.A; seedTiles(t, A);
    const sc = stepCard(t, A), w = A.v.sent ? when(A) : null, sl = sc.ss[2]; S.ready = sc.ready; const went = wentWords(A, t), wentS = went.join(' · ');
    const parts = [seg(0, 26, 's1', 'sent'), seg(26, 60, 's2', t.mat === 'full' ? 'full' : 'partial'), pt(0, '', 'Queried', t.q, 'dn lft', 'sent'), pt(26, '', t.first + ' asked', t.asked, '', t.row.k), up(43, w ? (t.wait - w.d <= 0 ? 'Sent the day ' + t.first + ' asked' : 'Waited ' + (t.wait - w.d) + (t.wait - w.d === 1 ? ' day' : ' days')) : 'Waiting on you for ' + t.wait + ' days')];
    if (w) { parts.push(pt(60, 'nud new', 'You sent it', w.short, '', 'went')); if (A.v.replyOk && sl.exp) parts.push('<span class="sg s3" style="left:60%;width:36%"></span>', pt(96, 'fut new', 'Reply expected', dm(sl.exp), 'up end')); }
    else parts.push(pt(60, 'now', '', 'Today'));
    const th = '<div class="thr">' + out('You sent ' + t.first + ' your query', t.q) + gap(t.mat === 'partial' ? '3 days later' : 'Later') + inn(t.first + ' asked for ' + (t.mat === 'revision' ? 'a revision' : 'a ' + t.mat), (t.mat === 'partial' ? '10 pages · Synopsis · ' : '') + t.asked) + gap(t.wait + ' days ago', 1) +
      (sc.ready ? ghost('You sent ' + t.first + ' your ' + t.mat, (wentS ? wentS + ' · ' : '') + w.date) : DOTS) + '</div>';
    const q = '<div class="dqs">' + ctx(t.first + ' is waiting for your <em>' + t.mat + '</em>.', 'Send it yourself, then log it below.') + tl(t.first + (w ? '’s updated timeline' : '’s timeline'), parts, (w ? w.short : '') + (A.v.replyOk ? 'r' : '')) + sc.html + '</div>' + foot(SNZ, logBtn('Log it', sc.ready));
    const over = S.logged ? corner(t.sentHead, sl.exp ? t.first + '’s reply is expected by ' + dm(sl.exp) + '.' : 'There’s no reply date yet.') : '';
    return bar('Send ' + t.first + ' your ' + t.mat, t.name === t.first ? t.ag : t.name, '<i>' + t.wait + '</i>days waiting', t.pos) + '<div class="dbody"><div class="dq">' + q + '</div>' + card(t, done() ? 3 : 2, done() ? t.sentHead : t.reqHead, done() ? '#d7e0e8' : t.reqBg, th) + over + '</div>';
  }

  function nudgeDesk(t) {
    const A = S.A, sc = stepCard(t, A), w = A.v.sent ? when(A) : null; S.ready = sc.ready;
    const parts = [seg(0, 26, 's1', 'sent'), seg(26, 84, 's2', 'late'), pt(0, '', 'Queried', t.sent, 'dn lft', 'sent'), pt(26, '', '8 weeks up', t.due), up(55, 'No reply for ' + t.ago)];
    if (w) parts.push('<span class="sg s3" style="left:84%;width:13%"></span>', pt(84, 'nud new', 'You nudged', w.short, '', 'nudge'), pt(97, 'fut new', 'Next reminder', dm(weekday(plus(w.dt, 28))), 'up end', 'soon')); else parts.push(pt(84, 'now', '', 'Today'));
    const th = '<div class="thr">' + out('You sent ' + t.first + ' your query', t.sent) + gap('8 weeks later') + gap('Reply was expected by ' + t.due, 1) + gap('Four months on') + (sc.ready ? ghost('You nudged ' + t.first, w.date) : DOTS) + '</div>';
    const q = '<div class="dqs">' + ctx(t.first + '’s reply is <em>overdue</em>.', 'Send a nudge, then log it below.') + tl(t.first + (w ? '’s updated timeline' : '’s timeline'), parts, w ? w.short : '') + sc.html + '</div>' + foot(SNZ, logBtn('Log it', sc.ready));
    return bar('Nudge ' + t.first, t.ag, '<i>123</i>days since your reminder', t.pos) + '<div class="dbody"><div class="dq">' + q + '</div>' + card(t, 1, 'Query sent', '#efe9dd', th) + (done() ? corner('Nudge logged', t.first + '’s next reminder is ' + dm(weekday(plus(w.dt, 28))) + '.') : '') + '</div>';
  }

  function offerDesk(t) {
    const A = S.A, sc = stepCard(t, A), w = A.v.ans ? when(A) : null, yes = A.v.ans === 'yes'; S.ready = sc.ready;
    const parts = [seg(0, 30, 's1', 'sent'), seg(30, 62, 's1', 'fullsent'), pt(0, '', 'Queried', '2 Sep', 'dn lft', 'sent'), pt(30, '', 'Full sent', '20 Oct', '', 'full'), pt(62, 'offer', t.first + ' offered', '24 Nov', '', 'offer')];
    if (w) parts.push('<span class="sg s3" style="left:62%;width:20%"></span>', pt(82, (yes ? 'nud' : 'shut') + ' new', yes ? 'You accepted' : 'You turned it down', w.short, '', yes ? 'yes' : 'shut'));
    else parts.push('<span class="sg s3" style="left:62%;width:34%"></span>', pt(80, 'now', '', 'Today'), pt(96, 'fut', 'Answer by', '8 Dec', 'up end'));
    const th = '<div class="thr">' + out('You sent ' + t.first + ' your full', '20 Oct') + gap('5 weeks later') + inn(t.first + ' offered to represent you', 'Answer by 8 Dec · 24 Nov') + gap('5 days ago', 1) + (sc.ready ? ghost(yes ? 'You accepted ' + t.first + '’s offer' : 'You turned ' + t.first + '’s offer down', w.date) : DOTS) + '</div>';
    const q = '<div class="dqs">' + ctx(t.first + ' has <em>offered</em> to represent you.', 'Tell ' + t.first + ' your answer yourself, then log it below.') + tl(t.first + (w ? '’s updated timeline' : '’s timeline'), parts, (A.v.ans || '') + (w ? w.short : '')) + sc.html + '</div>' + foot(SNZ, logBtn('Log your answer', sc.ready));
    let over = '';
    if (S.logged && !(yes && S.om === 'full')) over = yes ? corner('You said yes', 'You’re signing with ' + t.first + '.' + (A.v.others === 'todo' ? ' Telling the other two is on your list.' : '')) : corner('Answer logged', t.first + '’s query is closed. Seven queries are still with agents.');
    return bar('Answer ' + t.first + '’s offer', t.ag, '<i>5</i>days since it came in', t.pos) + '<div class="dbody"><div class="dq">' + q + '</div>' + card(t, 4, done() ? (yes ? 'Offer accepted' : 'Offer declined') : 'Offer', done() && !yes ? '#e4e2de' : '#f3dccb', th) + over + '</div>';
  }
  function offerFull(t) {
    const A = S.A, w = when(A);
    return '<div id="full"><div class="mo-big"><div class="ill">Illustration for your illustrator:<br>the whole cast, hats in the air</div><div class="tx"><span class="stamp thump">Signed<small>' + w.date + ' 2026</small></span><h2>You’re signing with ' + t.first + '.</h2><p>Congratulations, Bethany.</p><p style="margin-top:10px">' + (A.v.others === 'todo' ? 'Telling the other two agents is on your to-do list for <b>today</b>.' : 'Your other two queries are still open.') + '</p><div class="acts">' +
      '<button type="button" class="go" data-next="1">Back to my list ' + ARROW + '</button><button type="button" class="lk" data-undo="1">Undo</button></div></div></div></div>';
  }

  function closeDesk(t) {
    const A = S.A, sc = stepCard(t, A), what = A.v.what, longer = what === 'longer' && A.v.replyOk, sl = sc.ss[1];
    const parts = [seg(0, 30, 's1', 'sent'), seg(30, 82, 's2', 'late'), pt(0, '', 'Queried', '12 Aug', 'dn lft', 'sent'), pt(30, '', '8 weeks up', '7 Oct'), pt(56, 'nud', 'You nudged', '28 Oct', '', 'nudge'), up(69, 'Nothing since')];
    if (what === 'close') parts.push(pt(82, 'shut new', 'Closed', 'Today', '', 'shut'));
    else if (longer) parts.push('<span class="sg s3" style="left:82%;width:15%"></span>', pt(82, 'now set', '', 'Today'), pt(97, 'fut new', 'Next reminder', dm(sl.exp), 'up end', 'soon'));
    else parts.push(pt(82, 'now', '', 'Today'));
    const ready = what === 'close' || longer; S.ready = ready;
    const th = '<div class="thr">' + out('You sent ' + t.first + ' your query', '12 Aug') + gap('Reply was expected by 7 Oct', 1) + out('You nudged ' + t.first, '28 Oct') + gap('32 days ago', 1) + (what === 'close' ? ghost('You closed the query', 'No reply · 29 Nov') : longer ? ghost('You’re giving it longer', 'Next reminder ' + dm(sl.exp)) : DOTS) + '</div>';
    const prim = what === 'replied' ? '<button type="button" class="go" data-say="Opens Record a response for Tom, as built">Record the reply ' + ARROW + '</button>' : logBtn(what === 'longer' ? 'Set the reminder' : 'Close the query', ready);
    const q = '<div class="dqs">' + ctx(t.first + ' <em>hasn’t replied</em> to your nudge.', 'Close the query, or give it longer.') + tl(t.first + (ready ? '’s updated timeline' : '’s timeline'), parts, (what || '') + (longer ? 'l' : '')) + sc.html + '</div>' + foot(SNZ, prim);
    const over = S.logged ? (what === 'close' ? corner('Query closed', 'It’s marked as no reply. Seven queries are still with agents.') : corner('Reminder set', 'I’ll remind you about ' + t.first + ' on ' + dm(sl.exp) + '.')) : '';
    return bar('Close or keep waiting: ' + t.first, t.ag, '<i>32</i>days since your nudge', t.pos) + '<div class="dbody"><div class="dq">' + q + '</div>' + card(t, 1, done() && what === 'close' ? 'Closed · no reply' : 'Query sent', done() && what === 'close' ? '#e4e2de' : '#efe9dd', th) + over + '</div>';
  }

  const FIXT = { first: '', asks: [['letter', 'Query letter'], ['syn', 'Synopsis'], ['sample', 'Sample']], unit: 'Chapters', amt: 3 };
  const CLIP = '<svg viewBox="0 0 16 16"><path d="M11.5 7.2L7.3 11.4a2.3 2.3 0 0 1-3.2-3.2l4.6-4.6a1.6 1.6 0 0 1 2.2 2.2L6.5 10.2a.8.8 0 0 1-1.1-1.1l3.8-3.8"/></svg>';
  const WHY = (on, p) => on ? '<div class="why"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z"/></svg><div><b>Why this matters</b><p>' + p + '</p><p class="q">It isn’t urgent. Do a few now and the rest another day.</p></div><button type="button" class="lkc" data-why="1">Got it</button></div>' : '';
  const WHYB = () => '';
  const WHYQ = (on, p) => '<div class="whyw">' + (on ? '<div class="whyp" role="note"><b>Why this matters</b><p>' + p + '</p><p class="q">It isn’t urgent. Do a few now and the rest another day.</p></div>' : '') + '<button type="button" class="whyq" data-why="1" aria-expanded="' + on + '"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z"/></svg>Why does this matter?</button></div>';
  const QUIET = '<button type="button" class="sb" data-say="Snooze, as now">Snooze</button><button type="button" class="sb" data-say="Dismiss, as now">Dismiss</button>';
  function fixDesk() {
    const A = S.A, i = A.fi, n = BATCH.length, finished = i >= n, b = BATCH[Math.min(i, n - 1)], t = Object.assign({}, FIXT, { first: b[0], name: b[2], ag: b[1], ini: b[4] });
    const ak = b[5]; if (!A.v.tiles) { A.v.tiles = {}; if (S.ask === '1') { A.v.tiles = { letter: !!ak[0], syn: !!ak[1], sample: true }; A.v.unit = ak[2]; A.v.amt = ak[3]; } }
    S.ready = true; const went = wentWords(A, t), whyOn = !!A.why;
    const chips = '<div class="bq">' + BATCH.map((x, k) => '<i class="' + (k < i ? 'done' + (k === i - 1 && A.pop ? ' pop' : '') : k === i ? 'cur' : '') + '" title="' + x[2] + ', ' + x[1] + '">' + (k < i ? TICK : x[4]) + '</i>').join('') + '</div>';
    const batch = '<div class="tl pdisc"><h5>Fill in what you sent<span>' + (finished ? 'All ' + n + ' done' : i + ' of ' + n + ' done') + '</span></h5>' + chips + '</div>';
    const prog = '<div class="dprog"><div class="pb">' + BATCH.map((x, k) => '<i class="' + (k < i ? 'd' + (k === i - 1 && A.pop ? ' pop' : '') : k === i ? 'c' : '') + '"></i>').join('') + '</div><p>' + (finished ? 'All ' + n + ' filled in' : 'Now: <b>' + b[2] + '</b> · ' + b[1] + ' · queried ' + b[3] + '<span>' + (i + 1) + ' of ' + n + '</span>') + '</p></div>';
    A.pop = false;
    const lower = went.join(', ').toLowerCase().replace(/, ([^,]*)$/, ' and $1');
    const th = '<div class="thr">' + out('You sent ' + b[0] + ' your query', b[3]) + '<div class="clipl">' + CLIP + (went.length ? '<span class="in">' + lower + '</span>' : '<span class="gb"></span><em>nothing recorded</em>') + '</div>' + (i === 0 ? gap('866 days later') + inn('Tom offered', 'Answer by 31 Jul · 17 Jul') : '') + '</div>';
    let q;
    if (finished) q = '<div class="dqs">' + ctx('All ' + n + ' queries now say <em>what you sent</em>.', 'That’s this batch done.') + batch + '</div>' + foot('', '<button type="button" class="go" data-next="1">Next: ' + SHORT.fix + ' ' + ARROW + '</button>');
    else {
      const on = A.v.tiles || {}, smp = sampleWords(Object.assign({}, A, { v: { unit: ak[2], amt: ak[3] } }), t).replace('First ', 'first '), saved = S.ask === '1';
      const asked = [['letter', 'Query letter', ak[0] ? 'Yes' : ''], ['syn', 'Synopsis', ak[1] ? 'Yes' : ''], ['sample', 'Sample', smp]];
      const diff = []; if (saved) asked.forEach((r) => { if (r[2] && !on[r[0]]) diff.push('no ' + r[1].toLowerCase()); if (!r[2] && on[r[0]]) diff.push('a ' + r[1].toLowerCase() + ' they don’t ask for'); }); if (saved && on.sample && sampleWords(A, t) !== sampleWords(Object.assign({}, A, { v: { unit: ak[2], amt: ak[3] } }), t)) diff.push(sampleWords(A, t).toLowerCase() + ', not ' + smp);
      const askList = asked.filter((r) => r[2]).map((r) => r[0] === 'sample' ? 'the ' + smp : r[0] === 'letter' ? 'a query letter' : 'a synopsis');
      const askLine = askList.slice(0, -1).join(', ') + (askList.length > 1 ? ' and ' : '') + askList[askList.length - 1];
      const SM = document.body.dataset.asked;
      const strip = saved ? '<div class="askd"><div class="ah"><b>' + b[1] + ' asks for</b><button type="button" class="lk" data-say="Opens ' + b[0] + '’s card at “Send them”">Not right? Change it</button></div><div class="ai">' + asked.map((r) => '<span class="' + (r[2] ? 'y' : 'n') + '">' + (r[2] ? TICK : '<svg viewBox="0 0 16 16"><path d="M4 8h8"/></svg>') + r[1] + (r[0] === 'sample' && r[2] ? '<em>' + smp + '</em>' : '') + '</span>').join('') + '</div><small>From their guidelines, saved when you added ' + b[0] + '.</small></div>' : '<div class="askd none"><b>' + b[1] + '’s asks aren’t saved.</b> Nothing is filled in, so tick what went.</div>';
      let pick;
      if (SM === 'compare' && saved) pick = '<div class="cmp"><div class="cmh"><span></span><span>They ask for</span><span>You sent</span></div>' + asked.map((r) => '<div class="cr' + ((!!r[2]) !== !!on[r[0]] ? ' off' : '') + '"><b>' + r[1] + '</b><span class="ask">' + (r[2] ? (r[0] === 'sample' ? smp.charAt(0).toUpperCase() + smp.slice(1) : 'Yes') : '<i>Not asked for</i>') + '</span><button type="button" class="mt mini" role="checkbox" aria-checked="' + !!on[r[0]] + '" data-mt="' + r[0] + '"><span class="bx">' + TICK + '</span>' + (on[r[0]] ? (r[0] === 'sample' ? sampleWords(A, t) : 'Sent') : 'Didn’t send') + '</button>' + (r[0] === 'sample' && on.sample ? '<span class="chg" data-smp="1">' + (A.v.smpOpen ? 'Done' : 'Change') + '</span>' : '<span></span>') + '</div>').join('') + '</div>' + (A.v.smpOpen && on.sample ? tiles(t, A).replace(/^<div class="mts"[\s\S]*?<\/div>(?=<div class="smp")/, '').replace(/^<div class="mts"[\s\S]*<\/div>$/, '') : '');
      else pick = tiles(t, A);
      const tileAsk = SM === 'tiles' && saved;
      if (tileAsk) pick = pick.replace(/data-mt="(\w+)">([\s\S]*?)<\/button>/g, (m, k, inner) => 'data-mt="' + k + '">' + inner + '<span class="atag ' + ((asked.find((r) => r[0] === k) || [])[2] ? 'y' : 'n') + '">' + ((asked.find((r) => r[0] === k) || [])[2] ? 'Asked for' : 'Not asked for') + '</span></button>');
      q = '<div class="dqs">' + ctx('What <em>materials</em> did you send to ' + b[0] + '?', saved ? 'Filled in from what ' + b[0] + ' asks for. Check it against what you actually sent.' : 'Tick what you sent.') + (SM === 'strip' || !saved ? strip : '') +
        '<div class="todo2"><div class="stp one on"><div class="tx"><b>' + (SM === 'compare' && saved ? 'Asked for, and what went' : 'What you sent') + '</b>' + (SM === 'tiles' && saved ? '<small>' + b[1] + ' asks for ' + askLine + '.</small>' : '') + '</div><span></span>' + (SM === 'compare' && saved ? '<div style="grid-column:1/-1">' + pick + '</div>' : pick.replace('class="mts"', 'class="mts" style="grid-column:1/-1"').replace('class="smp"', 'class="smp" style="grid-column:1/-1"')) +
        (diff.length ? '<div class="dif"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M8 5v3.5M8 11h0"/></svg>Different from what ' + b[0] + ' asks for: ' + diff.join(', ') + '. That’s fine if it’s what went.</div>' : '') +
        (A.last ? '<div class="same"><button type="button" class="sb sm" data-same="1">Same as ' + A.last.who + '’s</button><span>' + A.last.words + '. Saves and moves on.</span></div>' : '') + '</div></div>' +
        WHYQ(whyOn, 'It’s how QueryHawk can tell you which letter, synopsis and sample are getting requests. A query with nothing recorded is left out of those figures.') + '</div>' +
        foot(QUIET + '<button type="button" class="lk" style="margin-left:8px" data-skip="1">Skip this one</button>', '<em class="left">' + (n - i - 1 ? (n - i - 1) + ' more after this' : 'The last one') + '</em><button type="button" class="go" data-save="1"' + (went.length ? '' : ' disabled') + '>Save and next ' + ARROW + '</button>');
    }
    const over = finished && S.logged ? corner('Batch done', 'Nine fewer things under Housekeeping.') : '';
    const tog = '<span class="dtog" role="group" aria-label="How to fill them in"><button type="button" aria-pressed="true">One at a time</button><button type="button" aria-pressed="false" data-say="Opens the table for all nine, as built">All at once</button></span>';
    const tom = i === 0;
    return bar('Fill in what you sent', n + ' queries with nothing recorded', '', T.fix.pos).replace(/<span class="dpos">.*$/, tog + '</div>') + prog + '<div class="dbody hk b"><div class="dq">' + q + '</div>' + card(t, tom ? 4 : 1, tom ? 'Offer' : 'Query sent', tom ? '#cfe3d8' : '#efe9dd', th) + over + '</div>';
  }
  function agentCard(a, A, built) {
    const on = A.v.tiles || {}, r = (l, k, v) => '<div class="mrow"><span>' + l + '</span>' + (on[k] ? '<b class="in">' + v + '</b>' : '<span class="gb"></span>') + '</div>';
    return '<div class="dc"><div class="qcw"><div class="qc ac"><div class="ach"><span>Good fit</span><b>★★★<i>★★</i></b><span class="sp"></span><span>1 / 1</span><i class="rb">‹</i><i class="rb">›</i><i class="rb">···</i><i class="rb">×</i></div>' +
      '<div class="qcb"><div class="who"><span class="av lt">' + a[3] + '</span><span><b>' + a[1] + '</b><small class="agn">' + a[2] + '</small></span><span class="sp"></span><span class="stpill">' + a[4] + '</span></div>' +
      '<div class="acl"><span>example@email.com</span><span><u>www.example.com</u></span></div>' +
      '<div class="acm"><span><b>Murphy’s Day Out</b><small>' + a[4] + '</small></span><em>Open the query →</em></div>' +
      '<div class="tabs2"><span>Profile</span><span>History</span><span>Notes</span></div>' +
      '<div class="act"><div><small>Replies in</small><b>' + a[5] + '</b><em>' + a[6] + '</em></div><div><small>Takes queries</small><b>By email</b></div><div><small>Open to queries</small><b>Open</b><em>checked Jul</em></div></div>' +
      (built ? '' : '<div class="acs' + (wentWords(A, ASKT).length ? ' has' : '') + '"><h6>Send them</h6>' + r('Query letter', 'letter', 'Yes') + r('Synopsis', 'syn', 'Yes') + r('Sample', 'sample', sampleWords(A, ASKT)) + '<div class="mrow"><span>Also</span>' + (A.v.elseText ? '<b class="in">' + esc(A.v.elseText) + '</b>' : '<span class="gb"></span>') + '</div></div>') +
      '</div></div></div></div>';
  }
  function askDesk() {
    const A = S.A, n = AG.length, i = A.fi, finished = i >= n, a = AG[Math.min(i, n - 1)], f = a[0];
    if (!A.v.tiles) A.v.tiles = {};
    S.ready = true; const went = wentWords(A, ASKT), whyOn = !!A.why;
    const head = bar('What materials does ' + f + ' ask for?', a[1] + ' · ' + a[2], '', T.ask.pos + Math.min(i, n - 1));
    if (S.where === 'card') return head + '<div class="dbody hk"><div class="dq"><div class="dqs"><div class="asb"><img src="mentor.png" alt=""><p>A quick one. Knowing what ' + f + ' wants sent means you’ll have it ready when you query.</p></div></div>' + foot(QUIET + '<button type="button" class="go" data-say="Opens ' + f + '’s card at “Send them”, as built">Open ' + f + '’s card at “Send them” ↗</button>', '') + '</div>' + agentCard(a, A, true) + '</div>';
    let q;
    if (finished) q = '<div class="dqs">' + ctx('Those three agents now say what <em>materials</em> they ask for.', 'The rest are still under Housekeeping.') + '</div>' + foot('', '<button type="button" class="go" data-next="1">Next: ' + SHORT.ask + ' ' + ARROW + '</button>');
    else q = '<div class="dqs">' + ctx('What <em>materials</em> does ' + f + ' ask for?', 'Check ' + a[2] + '’s guidelines, then tick what they ask for.') +
      '<div class="gl"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/><path d="M3 10h14M10 3c2.4 2.6 2.4 11.4 0 14M10 3c-2.4 2.6-2.4 11.4 0 14"/></svg><span>Not sure? <b>' + a[2] + '</b> lists it on their site.</span><button type="button" class="lk" data-say="Opens www.example.com in a new tab">Open their site ↗</button></div>' +
      '<div class="todo2"><div class="stp one on"><div class="tx"><b>What they ask for</b><small>Tick everything on their list.</small></div><span></span>' + tiles(ASKT, A).replace('class="mts"', 'class="mts" style="grid-column:1/-1"').replace('class="smp"', 'class="smp" style="grid-column:1/-1"').replace('+ Something else went too', '+ Something else').replace('What else went?" autocomplete', 'What else do they ask for?" autocomplete').replace('The sample was the first', 'They ask for the first') +
      (A.last ? '<div class="same"><button type="button" class="sb sm" data-same="1">Same as ' + A.last.who + '</button><span>' + A.last.words + '. Saves and moves on.</span></div>' : '') + '</div></div>' + WHYQ(whyOn, 'It’s what QueryHawk fills in for you when you log a query to ' + f + ', so you check it instead of starting from nothing.') + '</div>' +
      foot(QUIET, '<button type="button" class="go" data-save="1"' + (went.length ? '' : ' disabled') + '>Save and next ' + ARROW + '</button>');
    const over = finished && S.logged ? corner('Saved', 'Each is on the agent’s card under “Send them”.') : '';
    return head + '<div class="dbody hk"><div class="dq">' + q + '</div>' + agentCard(a, A, false) + over + '</div>';
  }

  function ownDesk() {
    const A = S.A, d = S.logged;
    const q = '<div class="dqs">' + ctx('One of <em>your own</em> tasks.', 'You added it on 1 September. Tick it off when it’s done.') +
      '<div class="slipwrap"><div class="slip' + (d ? ' done' : '') + '"><h3><button type="button" class="tk' + (d ? ' on' : '') + '" data-log="1" aria-label="Mark as done">' + TICK + '</button><span contenteditable="true" spellcheck="false">Trim the synopsis to one page</span></h3><p class="meta">Added 1 Sep · 89 days on your list · No date</p><textarea placeholder="Add a note" aria-label="Note">' + (A.note || '') + '</textarea><div class="ft"><button type="button" class="lk" data-say="Opens the calendar to give it a date">Add a date</button></div>' + (d ? '<span class="stamp thump">Done<small>29 Nov 2026</small></span>' : '') + '</div></div></div>' +
      foot('<button type="button" class="sb" data-say="Snooze, as now">Snooze</button><button type="button" class="sb" data-say="Deletes the task, with Undo">Delete</button>', '<button type="button" class="go" data-log="1"' + (d ? ' disabled' : '') + '>' + (d ? TICK + 'Done' : 'Mark as done') + '</button>');
    return bar('Your task', 'Added 1 Sep', '<i>89</i>days on your list', T.own.pos) + '<div class="dbody solo"><div class="dq">' + q + '</div>' + (d ? corner('Ticked off', 'Two of your own tasks left.') : '') + '</div>';
  }

  /* ── notes under the mock ── */
  const CAP = {
    send: '<h4>Sending pages: what’s its own</h4><ul><li><b>Three steps, not two.</b> What went, when, and when a reply is due. Each finished step folds to one line with Change, so it all stays on one screen.</li><li><b>The headline’s colour is on the thing asked for</b> (partial, full, revision), not the verb.</li><li><b>What went is filled in</b> from what the agent asked for. Untick, change the sample in place, or add something else: two suggestions and a free line of up to 40 characters. A full or a revision is one tile, already ticked.</li><li><b>The timeline tells a different story:</b> the rust stretch is time waiting on you. It ends when you say when it went, and the dashed run reaches to the reply date.</li><li><b>The card’s strip changes</b> to “sent” when you log it.</li></ul>',
    offer: '<h4>Answering an offer: what’s its own</h4><ul><li><b>It starts with the answer,</b> two large choices that move on by themselves. “Let the other agents know?” only appears after a yes.</li><li><b>The timeline shows the answer-by date</b> until you answer, then your answer takes its place.</li><li><b>Saying yes is the one moment I’d make full screen.</b> The switch above shows it against the corner card. Turning an offer down always gets the quiet corner card.</li></ul>',
    close: '<h4>Close or keep waiting: what’s its own</h4><ul><li><b>It’s a decision, not a record,</b> so there are no numbered steps: one card, three choices. Nothing to send first.</li><li><b>Each choice shows its result on the timeline</b> before you commit: a closed mark, or a dashed run to the next reminder.</li><li><b>The footer button names the act:</b> “Close the query”, “Set the reminder” or “Record the reply”, which hands over to Record a response.</li></ul>',
    fix: '<h4>Fill in what you sent: the batch</h4><ul><li><b>Same structure as built,</b> brought up to the other desks: a headline in place of the bubble, one step card, the quiet footer.</li><li><b>One screen per query, not two.</b> Save and next replaces Next and a second step.</li><li><b>The sample editor is folded into its tile.</b> “Change” opens it, which is what lets the desk fit.</li><li><b>“Same as Tom’s”</b> appears from the second query: one press saves the same combination and moves on.</li><li><b>The card shows the result where it will live:</b> the paperclip line under “You sent Tom your query” rewrites as you tick.</li><li><b>No success screen between queries.</b> The progress bar ticks over; the success screen comes once, when all nine are done.</li><li><b>“Why does this matter?”</b> is folded away at the foot of the questions, and opens over them when you want it.</li><li><b>What they ask for is shown on its own</b>, so you can check the filled-in answer against it. Three ways on the switch. Anything that differs is called out under the tiles, without stopping you.</li></ul>',
    ask: '<h4>What materials does an agent ask for: one agent at a time</h4><ul><li><b>Answered on the desk.</b> As built, the desk is empty and one button sends you to the agent’s card. Here the question is on the desk and the card beside it fills in under “Send them”.</li><li><b>A link to the agent’s site,</b> because this is the one task where you have to look something up.</li><li><b>Nothing is ticked to start with:</b> there is nothing saved to fill it from.</li><li><b>“Same as Aisha”</b> appears from the second agent.</li><li><b>Save and next goes straight to the next agent of this kind.</b> They stay separate tasks in the list; the desk just keeps you moving.</li><li>The switch above shows the desk as built, for comparison.</li></ul>',
    own: '<h4>Your own task: what’s its own</h4><ul><li><b>No query, so no query card.</b> The task is the desk: a paper slip at a slight angle that straightens when you work on it.</li><li><b>One act.</b> The tick on the slip and “Mark as done” do the same thing. The stamp lands on the slip.</li><li>The title and note can be changed in place.</li></ul>',
    nudge: '<h4>The nudge, as you approved it</h4><ul><li>Here for comparison, with the corner card and the angled preview card.</li></ul>' };
  const OPEN = '<p style="font-style:italic">Sample content: every name after Tom in the batch, the surnames of William and Daniel, and what any agent asks for. Striped boxes are slots for illustrations. Glyphs for queried, sent, accepted and closed are stand-ins for the app’s own.</p>';

  /* ── render ── */
  function render(freshIn) {
    const t = T[S.task];
    document.body.style.setProperty('--stage', LK()[3]); document.body.style.setProperty('--stagef', LK()[2]);
    drawList();
    const h = t.kind === 'send' ? sendDesk(t) : t.kind === 'nudge' ? nudgeDesk(t) : t.kind === 'offer' ? offerDesk(t) : t.kind === 'close' ? closeDesk(t) : t.kind === 'fix' ? fixDesk() : t.kind === 'ask' ? askDesk() : ownDesk();
    $('main').innerHTML = '<div' + (freshIn ? ' class="fade"' : '') + '>' + h + '</div>';
    $('over').innerHTML = S.logged && t.kind === 'offer' && S.A.v.ans === 'yes' && S.om === 'full' ? offerFull(t) : '';
    document.body.dataset.pv = pvAfter() ? 'after' : 'now';
    $('cap').innerHTML = CAP[t.kind] + OPEN;
    setTimeout(measure, 60);
    $('askSeg').style.display = t.kind === 'fix' ? '' : 'none'; 
  }
  function open(id) { S.pv = null; S.task = id; S.A = fresh(); S.logged = false; tlKey = ''; document.querySelectorAll('#taskSeg button').forEach((o) => o.setAttribute('aria-pressed', o.dataset.v === id ? 'true' : 'false')); render(true); }
  function fixSave(same) {
    const A = S.A, ask = S.task === 'ask', L = ask ? AG : BATCH, b = L[A.fi], tt = ask ? ASKT : FIXT;
    if (same) { A.v.tiles = Object.assign({}, A.last.tiles); A.v.unit = A.last.unit; A.v.amt = A.last.amt; A.v.elseText = A.last.elseText; }
    const words = wentWords(A, tt).join(', ').toLowerCase();
    A.last = { who: same ? A.last.who : b[0], tiles: Object.assign({}, A.v.tiles), unit: A.v.unit, amt: A.v.amt, elseText: A.v.elseText, words: words.charAt(0).toUpperCase() + words.slice(1) };
    A.fi++; A.pop = true; A.why = false; A.v = { unit: A.last.unit, amt: A.last.amt }; if (ask || S.ask !== '1') A.v.tiles = {};
    if (A.fi >= L.length) S.logged = true;
    render(); say(ask ? 'Saved on ' + b[0] + '’s card. Undo' : 'Saved for ' + b[0] + '. Undo');
  }

  document.addEventListener('click', (e) => {
    const A = S.A;
    if (A.calOpen && !e.target.closest('.cal') && !e.target.closest('[data-when]')) { A.calOpen = false; render(); }
    const sm = e.target.closest('[data-smp]'); if (sm) { e.stopPropagation(); A.v.smpOpen = !A.v.smpOpen; return render(); }
    const t = e.target.closest('[data-go],[data-pv],[data-else],[data-sug],[data-why],[data-tick],[data-when],[data-calm],[data-cday],[data-pick],[data-edit],[data-mt],[data-amt],[data-unit],[data-unk],[data-ok],[data-log],[data-next],[data-undo],[data-save],[data-same],[data-skip],[data-say]'); if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.go) return d.go === 'x' ? say('Opens that task') : open(d.go);
    if (d.tick) { A.v.sent = !A.v.sent; A.v.smpOpen = false; return render(); }
    if (d.when) { A.v.when = d.when; if (d.when === 'Another day') A.calOpen = true; else { A.v.dt = null; A.calOpen = false; A.edit = null; } return render(); }
    if (d.calm !== undefined) { A.calM = +d.calm; return render(); }
    if (d.cday) { A.v.dt = +d.cday; A.calOpen = false; A.edit = null; return render(); }
    if (d.pick) { const p = d.pick.split(':'); A.v[p[0]] = p[1]; if (p[0] === 'what') { A.v.replyOk = false; A.v.wk = undefined; } if (p[0] === 'ans' && p[1] === 'no') A.v.others = null; A.edit = null; return render(); }
    if (d.edit) { A.edit = +d.edit; return render(); }
    if (d.pv) { S.pv = d.pv; return render(); }
    if (d.else) { A.v.elseOpen = !A.v.elseOpen; A.v.smpOpen = false; render(); const i = $('elseIn'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return; }
    if (d.sug !== undefined) { A.v.elseText = d.sug; A.v.elseOpen = false; if (!wentWords(A, (S.task === 'ask' ? ASKT : FIXT)).length) A.v.sent = false; return render(); }
    if (d.why) { A.why = !A.why; A.whySet = true; return render(); }
    if (d.mt) { A.v.tiles[d.mt] = !A.v.tiles[d.mt]; if (d.mt === 'sample' && !A.v.tiles.sample) A.v.smpOpen = false; if (!wentWords(A, (S.task === 'ask' ? ASKT : FIXT)).length) A.v.sent = false; return render(); }
    if (d.amt) { const tt = (S.task === 'ask' ? ASKT : FIXT), u = A.v.unit || tt.unit || 'Chapters', st = u === 'Words' ? 500 : u === 'Pages' ? 5 : 1; A.v.amt = Math.max(st, (A.v.amt ?? tt.amt ?? 3) + st * +d.amt); return render(); }
    if (d.unit) { A.v.unit = d.unit; A.v.amt = d.unit === 'Words' ? 5000 : d.unit === 'Pages' ? 10 : 3; return render(); }
    if (d.unk) { A.v.unk = !A.v.unk; return render(); }
    if (d.ok) { A.v.replyOk = true; A.edit = null; return render(); }
    if (d.log) { S.logged = true; return render(); }
    if (d.next) return open(ORDER[(ORDER.indexOf(S.task) + 1) % ORDER.length]);
    if (d.undo) { S.logged = false; if (S.A.fi) S.A.fi--; S.A.v = {}; render(); return say('Undone. Nothing was logged.'); }
    if (d.save) return fixSave(false);
    if (d.same) return fixSave(true);
    if (d.skip) { A.fi = Math.min(A.fi + 1, BATCH.length - 1); A.v = {}; A.whySet = true; A.why = false; render(); return say('Skipped. It stays in the batch.'); }
    if (d.say) return say(d.say);
  });
  document.addEventListener('input', (e) => {
    const A = S.A, d = e.target.dataset;
    if (d.slider) { A.v.wk = +e.target.value; const st = steps(T[S.task], A).find((s) => s.type === 'slider'); $('slv').textContent = A.v.wk; $('slr').textContent = fmt(st.exp); e.target.style.setProperty('--p', ((A.v.wk - st.min) / (st.max - st.min) * 100).toFixed(1) + '%'); }
    if (e.target.id === 'elseIn') { A.v.elseText = e.target.value.slice(0, 40); $('elseN').textContent = A.v.elseText.length + '/40'; $('elseN').className = A.v.elseText.length >= 40 ? 'full' : ''; }
    if (e.target.tagName === 'TEXTAREA') A.note = e.target.value;
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'elseIn') { S.A.v.elseText = e.target.value.trim().slice(0, 40); S.A.v.elseOpen = false; return render(); } const A = S.A, d = e.target.dataset; if (d.slider) render(); if (d.remind) { A.v.remind = e.target.checked; render(); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'elseIn') { e.target.blur(); return; }
    if (e.key === 'Escape') { if (S.A.calOpen) { S.A.calOpen = false; return render(); } if (!/TEXTAREA|INPUT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) say('Back to Where to start, with the list folded to its rail'); }
  });
  function segs(id, fn) { document.querySelectorAll('#' + id + ' button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#' + id + ' button').forEach((o) => o.setAttribute('aria-pressed', o === b ? 'true' : 'false')); fn(b.dataset.v); })); }
  segs('taskSeg', (v) => open(v));
  segs('omSeg', (v) => { S.om = v; if (S.logged) { S.logged = false; render(); setTimeout(() => { S.logged = true; render(); }, 300); } });
  [['tightSeg', 'tight'], ['vpSeg', 'vp'], ['narrowSeg', 'narrow']].forEach((p) => segs(p[0], (v) => { document.body.dataset[p[1]] = v; fit(); render(); setTimeout(measure, 480); }));
  [['winSeg', 'win'], ['rtSeg', 'rt'], ['emSeg', 'em'], ['bandSeg', 'band'], ['rowSeg', 'row'], ['ftSeg', 'ft'], ['hintSeg', 'hint'], ['bubSeg', 'bub'], ['lsSeg', 'ls'], ['figSeg', 'fig'], ['depthSeg', 'depth'], ['threadSeg', 'thread']].forEach((p) => segs(p[0], (v) => { document.body.dataset[p[1]] = v; }));
  segs('ccSeg', (v) => { document.body.dataset.cc = v; S.pv = null; render(); });
  segs('tlsSeg', (v) => { document.body.dataset.tls = v; });
  segs('askSeg', (v) => { S.ask = v; open('fix'); });
  segs('whereSeg', (v) => { S.where = v; render(); });
  segs('askedSeg', (v) => { document.body.dataset.asked = v; render(); });
  $('reset').addEventListener('click', () => open(S.task));

  const page = $('page');
  const fit = () => { page.style.zoom = Math.min(1, (document.documentElement.clientWidth - 48) / (document.body.dataset.vp === '1280' ? 1280 : 1666)); };
  function measure() { const a = document.querySelector('.todo2'), f = document.querySelector('.dfoot'), m = $('fitnote'); if (!a || !f || !m) return; const z = +page.style.zoom || 1, d = Math.round((f.getBoundingClientRect().top - a.getBoundingClientRect().bottom) / z); m.textContent = d >= 0 ? 'Room above the footer: ' + d + 'px' : 'Runs ' + (-d) + 'px under the footer: the questions would scroll'; m.dataset.bad = d < 0 ? '1' : '0'; }
  fit(); window.addEventListener('resize', fit);
  open('fix');
}
