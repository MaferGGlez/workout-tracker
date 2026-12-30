// Shared pieces: saved data, small helpers, icons, sheets and moving between screens.
(function (root) {
  'use strict';
  const W = root.Workout;
  const L = root.Library;
  const DEMO = new URLSearchParams(location.search).get('demo') === '1';
  const KEY = 'workout.v1';

  const App = root.App = { DEMO, views: {}, ui: { view: 'home' } };

  // ---------- saved data (this device only) ----------
  App.fresh = () => ({ ...W.blank(), routines: L.starters() });
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
  // Routines that arrived with a later version, for anyone who already had the app.
  const PACKS = { 2: ['skate'], 3: ['turn', 'trick', 'hand'] };
  App.upgrade = (d) => {
    for (const [pack, types] of Object.entries(PACKS)) if (d.pack < +pack) { d.routines.push(...L.starters().filter((r) => types.includes(r.type) && !d.routines.some((x) => x.id === r.id))); d.pack = +pack; }
    if (d.pack < 4) {
      d.routines = d.routines.map(W.countMoves);
      if (d.plan) d.plan.sessions = d.plan.sessions.map(W.countMoves);
      d.pack = 4;
    }
    return d;
  };
  App.data = DEMO ? root.demoData() : stored ? App.upgrade(W.clean(stored)) : App.fresh();
  let warned = false;
  App.save = () => {
    if (DEMO) return true;
    try { localStorage.setItem(KEY, JSON.stringify(App.data)); return true; } catch {
      if (!warned) { warned = true; App.toast("This phone is out of storage for the app. New entries aren't being saved."); }
      return false;
    }
  };
  // For typing: saves once you pause, and right away if you leave the app.
  let soon = null;
  const flush = () => { if (soon) { clearTimeout(soon); soon = null; App.save(); } };
  App.saveSoon = () => { clearTimeout(soon); soon = setTimeout(flush, 300); };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  App.forget = () => { if (!DEMO) localStorage.removeItem(KEY); };
  App.id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  App.addSession = (s) => { App.data.sessions.push(s); App.data.sessions.sort((a, b) => b.start - a.start); };

  // ---------- building the page ----------
  const $ = App.$ = (id) => document.getElementById(id);
  function build(node, props, kids) {
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(4)) if (kid != null && kid !== false) node.append(kid);
    return node;
  }
  const h = App.h = (tag, props, ...kids) => build(document.createElement(tag), props, kids);
  const s = App.s = (tag, props, ...kids) => build(document.createElementNS('http://www.w3.org/2000/svg', tag), props, kids);

  const PATHS = {
    home: 'M4 11 12 4l8 7M6 10v9h12v-9', chart: 'M5 20v-7M12 20V5M19 20v-10', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', back: 'M15 5l-7 7 7 7',
    close: 'M6 6l12 12M18 6 6 18', check: 'M5 13l4.500 4.500L19 7', up: 'M12 19V6M6 11l6-6 6 6', down: 'M12 5v13M6 13l6 6 6-6', more: 'M5 12h.01M12 12h.01M19 12h.01',
    undo: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3', prev: 'M18 6v12l-9-6zM6 6v12', next: 'M6 6v12l9-6zM18 6v12', pause: 'M9 6v12M15 6v12', play: 'M8 5.500v13l11-6.500z',
    help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 18h.01',
    settings: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 5.500v5M9 13.500v5', heart: 'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20Z',
    strength: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12', hiit: 'M13 3 5 14h6l-1 7 8-11h-6z', stretch: 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4',
    yoga: 'M12 5c3 3 3.500 7 0 13-3.500-6-3-10 0-13ZM3 11c4 0 7 2 9 7-5 1-8.500-2-9-7ZM21 11c-4 0-7 2-9 7 5 1 8.500-2 9-7Z', skills: 'M12 3l2.400 6.200L21 12l-6.600 2.800L12 21l-2.400-6.200L3 12l6.600-2.800z', turn: 'M12 12a2 2 0 1 1-2-2 4.500 4.500 0 1 1 4.500 4.500M5 14a7.500 7.500 0 1 1 7 5l3-2.500M12 19l3 2', trick: 'M12 21v-9M12 12 5 5M12 12l5-2M12 6.500h.01', hand: 'M8 20l3-6V8M16 20l-3-6V8M12 4v4M12 17.500h.01', skate: 'M6 4h5l1 7 6 2a2 2 0 0 1 1 2v1H6zM4 20h16M9 16v4M16 16v4', cardio: 'M3 18h14l4-12h-5M6 18a1.500 1.500 0 1 0 .01 0M14 18a1.500 1.500 0 1 0 .01 0',
  };
  App.icon = (name, size = 24) => s('svg', { class: 'icon', width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: PATHS[name], class: /play|prev|next/.test(name) ? 'fill' : null }));
  App.round = (icon, label, onclick, cls = '') => h('button', { class: `round ${cls}`, 'aria-label': label, onclick }, App.icon(icon));

  const TYPE = App.TYPE = {
    strength: { label: 'Strength', color: 'yellow', band: '#f0a0d8', pose: 'lift', say: 'set' },
    hiit: { label: 'HIIT', color: 'coral', band: '#f4dc78', pose: 'run', say: 'hiit' },
    stretch: { label: 'Flexibility', color: 'pink', band: '#aebd76', pose: 'bow', say: 'stretch' },
    yoga: { label: 'Yoga', color: 'green', band: '#f6a88f', pose: 'zen', say: 'yoga' },
    cardio: { label: 'Treadmill', color: 'blue', band: '#f4dc78', pose: 'run', say: 'walk' },
    skate: { label: 'Skating jumps', color: 'ice', band: '#f0a0d8', pose: 'twirl', say: 'skate', counted: 'jumps and turns' },
    turn: { label: 'Dance turns', color: 'lilac', band: '#f4dc78', pose: 'twirl', say: 'turn', counted: 'turns and rises' },
    trick: { label: 'Flexibility tricks', color: 'peach', band: '#bccff4', pose: 'bow', say: 'trick', counted: 'reps' },
    hand: { label: 'Handstands', color: 'lime', band: '#f6a88f', pose: 'flip', say: 'hand', counted: 'reps' },
  };
  App.cat = (pose, type) => root.Cat.draw(pose, type ? TYPE[type].band : '#f0a0d8');

  // A wavy-edged circle.
  App.burst = (points, depth) => {
    let d = '';
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const r = 50 * (1 - depth + depth * Math.cos(points * a));
      d += `${i ? 'L' : 'M'}${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;
    }
    return `${d}Z`;
  };

  // ---------- words and numbers ----------
  const metric = () => App.data.units === 'metric';
  App.kgUnit = () => (metric() ? 'kg' : 'lb');
  App.kmUnit = () => (metric() ? 'km' : 'mi');
  App.showKg = (kg) => W.round(metric() ? kg : kg / W.LB, 1);
  App.toKg = (v) => W.round(metric() ? v : v * W.LB, 4);
  App.showKm = (km) => W.round(metric() ? km : km / W.MILE, 2);
  App.toKm = (v) => W.round(metric() ? v : v * W.MILE, 3);
  App.big = (n) => Math.round(n).toLocaleString('en');
  App.count = (n, word, many = `${word}s`) => `${App.big(n)} ${n === 1 ? word : many}`;
  App.clock = (secs) => {
    const t = Math.max(0, Math.round(secs));
    const m = Math.floor(t / 60);
    const pad = (x) => String(x).padStart(2, '0');
    return m >= 60 ? `${Math.floor(m / 60)}:${pad(m % 60)}:${pad(t % 60)}` : `${m}:${pad(t % 60)}`;
  };
  App.mins = (ms) => {
    const m = Math.max(1, Math.round(ms / W.MIN));
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ''}`.trim();
  };
  App.day = (t, opts) => new Date(t).toLocaleDateString('en', opts);
  App.when = (t) => {
    const today = W.dateKey(Date.now());
    const k = W.dateKey(t);
    if (k === today) return 'Today';
    if (k === W.addDays(today, -1)) return 'Yesterday';
    return App.day(t, { weekday: 'short', day: 'numeric', month: 'short' });
  };
  App.time = (t) => new Date(t).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit', hour12: new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hour12 });
  // Two sides read right first: 10/9.
  App.setText = (x, kind) => {
    const f = kind === 'time' ? App.clock : String;
    const main = W.split(x) ? `${f(x.right)}/${f(x.left)}` : f((kind === 'time' ? x.secs : x.reps) || 0);
    if (kind === 'weight') return `${App.showKg(x.kg || 0)} × ${main}`;
    return x.kg ? `${main} +${App.showKg(x.kg)}` : main;
  };

  App.exercises = () => [...L.EXERCISES, ...App.data.exercises.map((e) => ({ ...e, group: 'Yours' }))];
  App.kind = (name) => { const e = App.exercises().find((x) => W.slug(x.name) === W.slug(name)); return e ? e.kind : 'weight'; };
  App.eachSide = (name) => W.eachSide(name, App.data.sides);
  App.addExercise = (name, kind) => { if (!App.exercises().some((e) => W.slug(e.name) === W.slug(name))) App.data.exercises.push({ name, kind }); };

  App.routineInfo = (r) => {
    if (r.type === 'strength') return `${App.count(r.items.length, 'exercise')}`;
    const secs = W.totalSecs(W.buildSteps(r, App.data.breath), r.type === 'yoga' ? 30 : 5);
    const what = r.type === 'yoga' ? App.count(r.items.length, 'pose') : App.count(r.items.length, 'move');
    return `${what}${r.rounds > 1 ? `, ${r.rounds} rounds` : ''}, about ${App.mins(secs * 1000)}`;
  };

  // ---------- sheets and toasts ----------
  const sheet = $('sheet');
  App.openSheet = (title, ...kids) => {
    sheet.replaceChildren(h('div', { class: 'sheet' },
      h('div', { class: 'row' }, h('h2', { id: 'sheet-title' }, title), App.round('close', 'Close', () => sheet.close(), 'soft')), kids));
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  };
  App.closeSheet = () => { if (sheet.open) sheet.close(); };
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  App.btn = (label, onclick, cls = '') => h('button', { class: `btn ${cls}`, onclick }, label);
  App.field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint ? h('small', {}, hint) : null);
  App.select = (options, value, onchange) => {
    const el = h('select', { onchange: (e) => onchange && onchange(e.target.value) }, options.map(([v, t]) => h('option', { value: v }, t)));
    el.value = value;
    return el;
  };
  // A number with − and + buttons.
  App.stepper = (label, value, { min = 0, max = 999, step = 1, show = String }, onchange) => {
    const out = h('output', {}, show(value));
    const move = (d) => {
      value = Math.max(min, Math.min(max, d > 0 ? Math.floor(value / step + 1e-9) * step + step : Math.ceil(value / step - 1e-9) * step - step));
      out.textContent = show(value);
      onchange(value);
    };
    return h('div', { class: 'row stepper', role: 'group', 'aria-label': label }, h('span', {}, label),
      h('div', { class: 'row' }, App.round('minus', `Less, ${label}`, () => move(-1), 'soft'), out, App.round('plus', `More, ${label}`, () => move(1), 'soft')));
  };
  App.seg = (label, options, value, onchange) => h('div', { class: 'seg', role: 'group', 'aria-label': label },
    options.map(([v, t]) => h('button', { 'aria-pressed': String(v === value), onclick: () => onchange(v) }, t)));

  let toastTimer;
  App.toast = (text, pose) => {
    const box = $('toast');
    box.replaceChildren(h('div', { class: 'toast' }, pose ? App.cat(pose) : null, h('span', {}, text)));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.replaceChildren(), pose === 'record' ? 4200 : 2600);
  };

  // ---------- moving between screens ----------
  App.go = (view, params = {}) => { App.ui = { ...params, view }; App.closeSheet(); App.render(); scrollTo(0, 0); };
  App.render = () => {
    const v = App.views[App.ui.view] || App.views.home;
    const { color = 'cream', nav = true, body } = v(App.ui);
    document.body.className = `on-${color}${nav ? '' : ' no-nav'}`;
    $('view').replaceChildren(...[DEMO && nav ? h('p', { class: 'demo' }, 'Sample data. ', h('a', { href: './' }, 'Go to my own')) : null, ...[body].flat(4)].filter(Boolean));
    const tab = (view, icon, label) => h('button', { 'aria-current': App.ui.view === view ? 'page' : null, onclick: () => App.go(view) }, App.icon(icon), h('span', {}, label));
    $('nav').replaceChildren(...(nav ? [tab('home', 'home', 'Home'), h('button', { class: 'go', 'aria-label': 'Start a workout', onclick: () => App.go('start') }, App.icon('plus', 30)), tab('progress', 'chart', 'Progress')] : []));
  };
})(window);
