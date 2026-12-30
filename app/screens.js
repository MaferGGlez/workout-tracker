// The quiet screens: home, picking a workout, editing routines, progress and settings.
(function (root) {
  'use strict';
  const W = root.Workout;
  const L = root.Library;
  const App = root.App;
  const { h, s, btn, round, icon, count, TYPE } = App;
  const today = () => W.dateKey(Date.now());

  // ---------- home ----------
  function greeting() {
    const d = App.data;
    const hour = new Date().getHours();
    const part = hour < 12 ? 'morning' : hour < 19 ? 'afternoon' : 'evening';
    if (!d.sessions.length) return ['first', 'sit'];
    const week = W.weeks(d.sessions, today(), 1)[0].count;
    if (W.dateKey(d.sessions[0].start) === today()) return week >= d.goal ? ['goal', 'cheer'] : ['today', 'nap'];
    if (Date.now() - d.sessions[0].start > 8 * 864e5) return ['back', 'sit'];
    if (week === d.goal - 1 && d.goal > 1) return ['almost', 'look'];
    return [part, part === 'evening' ? 'zen' : part === 'morning' ? 'bow' : 'sit'];
  }

  function weekCard() {
    const d = App.data;
    const from = W.weekOf(today());
    const now = W.weeks(d.sessions, today(), 1)[0].count;
    const run = W.streak(d.sessions, today(), d.goal);
    const dots = Array.from({ length: 7 }, (_, i) => {
      const key = W.addDays(from, i);
      const done = d.sessions.filter((x) => W.dateKey(x.start) === key);
      const type = done.length ? done[0].type : null;
      const name = App.day(W.midnight(key), { weekday: 'long' });
      return h('li', { 'aria-label': `${name}: ${done.length ? done.map((x) => TYPE[x.type].label).join(', ') : 'nothing logged'}`, class: key === today() ? 'today' : null },
        h('span', { class: `dot ${type ? TYPE[type].color : ''}` }, type ? icon(type, 20) : null), h('small', { 'aria-hidden': 'true' }, name.slice(0, 2)));
    });
    return h('section', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, 'This week'), h('p', {}, h('b', {}, String(now)), ` of ${count(d.goal, 'workout')}`)),
      h('ul', { class: 'week' }, dots), run ? h('p', { class: 'muted' }, `${count(run, 'week')} in a row at your goal`) : null);
  }

  const routineCard = (r, color) => h('div', { class: `routine ${color || ''}` },
    h('button', { class: 'start', onclick: () => App.startRoutine(r) }, h('span', { class: 'round' }, icon(color ? r.type : 'play')), h('span', { class: 'stack' }, h('b', {}, r.name), h('small', {}, App.routineInfo(r)), App.lastNote(r))),
    color ? null : round('more', `Edit ${r.name}`, () => App.go('edit', { id: r.id }), 'soft'));

  // What you did longest ago comes first, so a rotation keeps rotating.
  function upNext() {
    const last = {};
    for (const x of App.data.sessions) { const k = `${x.type} ${x.name}`; if (!last[k]) last[k] = x.start; }
    const known = App.data.routines.filter((r) => last[`${r.type} ${r.name}`]).sort((a, b) => last[`${b.type} ${b.name}`] - last[`${a.type} ${a.name}`]).slice(0, 5).reverse();
    return (known.length ? known : ['lift-a', 'flex-full', 'yoga-suns'].map((id) => App.data.routines.find((r) => r.id === id)).filter(Boolean)).slice(0, 3);
  }

  function activityCard() {
    const d = App.data;
    if (!d.lastImport) return h('section', { class: 'card blue' }, h('h2', {}, 'Got your Apple Watch?'), h('p', {}, 'Bring in heart rate, calories, steps and treadmill time from Apple Health.'), btn('Bring it in', App.healthSheet, 'main'));
    const days = Array.from({ length: 7 }, (_, i) => W.addDays(today(), i - 6));
    const now = d.days[today()];
    return h('section', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, 'Steps'), btn('Update', App.healthSheet, 'soft')),
      h('p', {}, h('b', { class: 'figure' }, now ? App.big(now.steps) : '–'), ` today${now && now.kcal ? `, ${App.big(now.kcal)} active calories` : ''}`),
      columns(days.map((k) => ({ value: d.days[k] ? d.days[k].steps : 0, tick: App.day(W.midnight(k), { weekday: 'short' }).slice(0, 2), text: `${App.day(W.midnight(k), { weekday: 'long' })}: ${d.days[k] ? count(d.days[k].steps, 'step') : 'no data'}` })), 'Steps, last 7 days'),
      h('p', { class: 'muted' }, `Last import: ${App.when(d.lastImport).toLowerCase()}, ${App.time(d.lastImport)}`));
  }

  App.views.home = (ui) => {
    if (!ui.hello) { const [kind, pose] = greeting(); ui.hello = [L.say(kind), pose]; }
    const hour = new Date().getHours();
    const color = hour < 12 ? 'yellow' : hour < 19 ? 'pink' : 'blue';
    const a = App.data.active;
    return { color: 'cream', body: [
      h('section', { class: `hero ${color}` },
        h('div', { class: 'row' }, h('span', { class: 'date' }, App.day(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })), round('settings', 'Settings', () => App.go('settings'))),
        h('h1', { class: 'huge' }, ui.hello[0]),
        h('button', { class: 'pet', 'aria-label': `Pet ${App.data.cat}`, onclick: (e) => { e.currentTarget.replaceChildren(App.cat('happy')); App.toast('Purrrrr.'); } }, App.cat(ui.hello[1]))),
      a ? h('section', { class: `card ${TYPE[a.type].color}` }, h('h2', {}, `${a.name} is still open`), btn('Go back to it', () => App.go('live'), 'main')) : null,
      weekCard(),
      App.planToday(),
      App.data.walks.slice(0, 2).map(App.walkCard),
      h('h2', { class: 'title' }, 'Jump in'),
      upNext().map((r) => routineCard(r, TYPE[r.type].color)),
      activityCard(),
    ] };
  };

  // ---------- picking a workout ----------
  App.views.start = () => {
    const shape = {
      strength: s('rect', { x: 5, y: 5, width: 90, height: 90, rx: 10, transform: 'rotate(-9 50 50)' }),
      hiit: s('path', { d: App.burst(9, 0.08) }),
      stretch: s('path', { d: App.burst(6, 0.07) }),
      yoga: s('circle', { cx: 50, cy: 50, r: 49 }),
      cardio: s('rect', { x: 2, y: 20, width: 96, height: 60, rx: 30, transform: 'rotate(6 50 50)' }),
      skills: s('path', { d: App.burst(5, 0.09) }),
    };
    return { color: 'cream', body: [
      h('h1', { class: 'huge pad' }, 'What are we', h('br'), h('span', { class: 'light' }, 'moving today?')),
      h('div', { class: 'shapes' }, h('div', { class: 'sneak' }, App.cat('peek')), Object.keys(shape).map((t) => h('button', { class: `shape ${t} ${t === 'skills' ? 'ice' : TYPE[t].color}`, onclick: () => (t === 'skills' ? App.go('skills') : App.go('type', { type: t })) },
        s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, shape[t]), h('span', {}, icon(t, 28), t === 'skills' ? 'New tricks' : TYPE[t].label)))),
      btn('Add a past workout', () => pastSheet('strength'), 'wide'),
    ] };
  };

  function quickTimer() {
    const q = App.quick || (App.quick = { work: 30, rest: 15, rounds: 8 });
    const time = (v) => App.clock(v);
    return h('section', { class: 'card' }, h('h2', {}, 'Quick timer'),
      App.stepper('Work', q.work, { min: 5, max: 600, step: 5, show: time }, (v) => { q.work = v; }),
      App.stepper('Rest', q.rest, { min: 0, max: 600, step: 5, show: time }, (v) => { q.rest = v; }),
      App.stepper('Rounds', q.rounds, { min: 1, max: 50 }, (v) => { q.rounds = v; }),
      btn('Start', () => App.startRoutine({ type: 'hiit', name: 'Quick timer', rounds: q.rounds, gap: 0, rest: q.rest, ready: 10, items: [{ name: 'Go!', mode: 'time', n: q.work }] }), 'main wide'));
  }

  function freeYoga() {
    const style = App.select(L.STYLES.map((x) => [x, x]), App.style || 'Ashtanga', (v) => { App.style = v; });
    return h('section', { class: 'card' }, h('h2', {}, 'Without a guide'), App.field('Type of yoga', style),
      h('div', { class: 'wrap' }, btn('Tap counter', () => App.startCounter(style.value), 'main'), btn('Just time it', () => App.startClock('yoga', style.value))));
  }

  App.views.type = (ui) => {
    const t = TYPE[ui.type];
    const mine = App.data.routines.filter((r) => r.type === ui.type);
    return { color: t.color, body: [
      h('header', { class: 'bar loose' }, round('back', 'Back', () => App.go(W.SKILLS.includes(ui.type) ? 'skills' : 'start'))),
      h('div', { class: 'banner' }, h('h1', { class: 'huge' }, t.label), App.cat(t.pose, ui.type)),
      App.hurtCard(),
      ui.type === 'cardio' ? h('section', { class: 'card' }, h('p', {}, 'Start the clock when you step on, and type the distance when you step off.'), btn('Start the clock', () => App.startClock('cardio', 'Treadmill'), 'main wide'), btn('Log one I already did', () => pastSheet('cardio'), 'wide')) : null,
      ui.type === 'stretch' ? App.planCard() : null,
      W.SKILLS.includes(ui.type) ? App.skillCard(ui.type) : null,
      mine.map((r) => routineCard(r)),
      ui.type === 'strength' ? btn('Start an empty workout', App.startEmpty, 'wide') : null,
      ui.type === 'hiit' ? quickTimer() : null,
      ui.type === 'yoga' ? btn('Look up a pose', () => App.seriesSheet(), 'wide') : null,
      ui.type === 'yoga' ? freeYoga() : null,
      ui.type === 'cardio' ? null : btn('New routine', () => App.go('edit', { type: ui.type }), 'wide'),
    ] };
  };

  // ---------- editing a routine ----------
  App.views.edit = (ui) => {
    const old = App.data.routines.find((r) => r.id === ui.id);
    const type = old ? old.type : ui.type;
    const r = ui.draft || (ui.draft = old ? JSON.parse(JSON.stringify(old)) : { id: App.id(), type, name: '', items: [], ...(type === 'strength' ? {} : { rounds: 1, gap: type === 'hiit' ? 15 : 8, rest: type === 'hiit' ? 60 : 0, ready: 10 }) });
    const lift = type === 'strength';
    const back = () => App.go('type', { type });
    const name = h('input', { type: 'text', value: r.name, maxlength: 80, placeholder: lift ? 'Leg day' : type === 'yoga' ? 'Morning practice' : 'My routine', oninput: (e) => { r.name = e.target.value; } });
    const move = (i, d) => { const [x] = r.items.splice(i, 1); r.items.splice(i + d, 0, x); App.render(); };
    const itemSheet = (i) => {
      const it = i == null ? { name: '', mode: type === 'yoga' ? 'breaths' : 'time', n: type === 'yoga' ? 5 : type === 'hiit' ? 40 : 45 } : { ...r.items[i] };
      const label = h('input', { type: 'text', value: it.name || '', maxlength: 80, placeholder: type === 'yoga' ? 'Trikonasana' : type === 'hiit' ? 'Jump squats' : { skate: 'Waltz jump', turn: 'Pirouette', trick: 'Heel stretch', hand: 'Crow' }[type] || 'Pigeon' });
      const holder = h('div', {});
      const each = h('input', { type: 'checkbox', checked: lift && App.eachSide(it.ex) });
      const steps = () => holder.replaceChildren(lift ? App.stepper('Sets', it.sets, { min: 1, max: 12 }, (v) => { it.sets = v; })
        : it.mode === 'time' ? App.stepper('Hold for', it.n, { min: 5, max: 1800, step: 5, show: App.clock }, (v) => { it.n = v; })
          : App.stepper(it.mode === 'reps' ? 'Times' : 'Breaths', it.n, { min: 1, max: 108 }, (v) => { it.n = v; }));
      steps();
      const sides = App.select([['', 'No sides'], ['both', 'Right, then left'], ['right', 'Right only'], ['left', 'Left only']], it.sides ? 'both' : it.side || '', (v) => { it.sides = v === 'both'; if (v === 'right' || v === 'left') it.side = v; else delete it.side; });
      const keep = () => {
        if (!lift) { it.name = label.value.trim(); if (!it.name) { label.focus(); return; } }
        if (lift && each.checked !== App.eachSide(it.ex)) { App.data.sides[W.slug(it.ex)] = each.checked; App.save(); }
        if (i == null) r.items.push(it); else r.items[i] = it;
        App.closeSheet(); App.render();
      };
      App.openSheet(lift ? it.ex : i == null ? 'Add a move' : 'Edit this move', lift ? null : App.field('Name', label),
        lift ? null : App.field('Count it in', App.select([['time', 'Seconds'], ['breaths', 'Breaths'], ['reps', type === 'yoga' ? 'Taps, one per rep' : 'Times, then tap when done']], it.mode, (v) => { it.mode = v; it.n = v === 'time' ? 45 : 5; steps(); })),
        holder, lift ? h('label', { class: 'check' }, each, 'Count right and left separately') : App.field('Sides', sides),
        btn('Keep', keep, 'main wide'), i == null ? null : btn('Remove', () => { r.items.splice(i, 1); App.closeSheet(); App.render(); }, 'wide danger'));
    };
    const info = (x) => (lift ? `${count(x.sets, 'set')}${App.eachSide(x.ex) ? ', each side' : ''}` : `${x.mode === 'time' ? App.clock(x.n) : x.mode === 'reps' ? `${x.n} times` : count(x.n, 'breath')}${x.sides ? ', each side' : x.side ? `, ${x.side}` : ''}`);
    const save = () => {
      const ok = W.cleanRoutine(r);
      if (!ok) { App.toast(r.items.length ? 'Give it a name first.' : lift ? 'Add an exercise first.' : 'Add a move first.'); if (r.items.length) name.focus(); return; }
      const at = App.data.routines.findIndex((x) => x.id === ok.id);
      if (at < 0) App.data.routines.unshift(ok); else App.data.routines[at] = ok;
      App.save(); back(); App.toast('Saved.');
    };
    return { color: TYPE[type].color, nav: false, body: [
      h('header', { class: 'bar' }, round('close', 'Close without saving', back), h('div', { class: 'mid' }, h('h1', {}, old ? 'Edit routine' : 'New routine')), btn('Save', save, 'main')),
      h('section', { class: 'card' }, App.field('Name', name)),
      h('section', { class: 'card list' }, h('h2', {}, lift ? 'Exercises' : type === 'yoga' ? 'Poses, in order' : 'Moves, in order'),
        r.items.map((x, i) => h('div', { class: 'item' }, h('button', { class: 'stack grow', onclick: () => itemSheet(i) }, h('b', {}, lift ? x.ex : x.name), h('small', {}, info(x))),
          i ? round('up', `Move ${lift ? x.ex : x.name} up`, () => move(i, -1), 'soft small') : null, i < r.items.length - 1 ? round('down', `Move ${lift ? x.ex : x.name} down`, () => move(i, 1), 'soft small') : null)),
        btn(lift ? 'Add an exercise' : 'Add a move', () => (lift ? App.pickExercise((ex) => { r.items.push({ ex, sets: 3 }); App.render(); }) : itemSheet(null)), 'soft wide')),
      lift ? null : h('section', { class: 'card' }, h('h2', {}, 'Timing'),
        App.stepper('Get ready', r.ready, { min: 0, max: 120, step: 5, show: App.clock }, (v) => { r.ready = v; }),
        App.stepper(type === 'hiit' ? 'Rest between moves' : 'Time to change position', r.gap, { min: 0, max: 300, step: type === 'hiit' ? 5 : 1, show: App.clock }, (v) => { r.gap = v; }),
        App.stepper('Rounds', r.rounds, { min: 1, max: 50 }, (v) => { r.rounds = v; }),
        App.stepper('Rest between rounds', r.rest, { min: 0, max: 600, step: 5, show: App.clock }, (v) => { r.rest = v; })),
      r.link ? h('a', { class: 'btn wide', href: r.link, target: '_blank', rel: 'noopener noreferrer' }, 'Watch the video') : null,
      old ? btn('Delete this routine', () => App.openSheet(`Delete “${old.name}”?`, h('p', {}, 'Workouts you already did with it stay in your history.'), btn('Delete it', () => { App.data.routines = App.data.routines.filter((x) => x.id !== old.id); App.save(); back(); }, 'wide danger')), 'wide danger') : null,
    ] };
  };

  // ---------- charts ----------
  const width = App.chartWidth = () => Math.max(240, Math.min(560, document.documentElement.clientWidth) - 72);

  // Tap, drag, hover or use the arrow keys to read any value.
  App.readable = readable;
  function readable(svg, n, x, describe, resting, mark) {
    const out = h('p', { class: 'readout', 'aria-live': 'polite' }, resting);
    let at = n - 1;
    const show = (i) => { at = Math.max(0, Math.min(n - 1, i)); out.textContent = describe(at); mark(at); };
    const move = (e) => {
      const box = svg.getBoundingClientRect();
      const px = (e.clientX - box.left) * (svg.viewBox.baseVal.width / box.width);
      let best = 0;
      for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
      show(best);
    };
    const rest = () => { out.textContent = resting; mark(-1); };
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') rest(); });
    svg.addEventListener('blur', rest);
    svg.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); show(at + (e.key === 'ArrowLeft' ? -1 : 1)); });
    return out;
  }

  function columns(items, label) {
    const w = width();
    const H = 108;
    const base = 88;
    const top = Math.max(1, ...items.map((i) => i.value));
    const slot = w / items.length;
    const bw = Math.min(24, slot - 6);
    const x = (i) => (i + 0.5) * slot;
    const bars = items.map((it, i) => {
      const hgt = it.value ? Math.max(3, (it.value / top) * 78) : 0;
      const r = Math.min(4, hgt);
      const l = x(i) - bw / 2;
      return s('path', { class: 'column', d: hgt ? `M${l} ${base}v${r - hgt}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${hgt - r}Z` : `M${l} ${base}h${bw}` });
    });
    const svg = s('svg', { class: 'chart', viewBox: `0 0 ${w} ${H}`, role: 'img', tabindex: 0, 'aria-label': `${label}. ${items.map((i) => i.text).join('. ')}` },
      s('line', { x1: 0, x2: w, y1: base + 0.5, y2: base + 0.5, class: 'axis' }), bars,
      items.map((it, i) => (it.tick ? s('text', items.length > 7 && (i === 0 || i === items.length - 1) ? { x: i ? w : 0, y: H - 4, 'text-anchor': i ? 'end' : 'start' } : { x: x(i), y: H - 4, 'text-anchor': 'middle' }, it.tick) : null)));
    return h('div', {}, svg, readable(svg, items.length, x, (i) => items[i].text, 'Tap a bar to read it', (k) => bars.forEach((b, i) => b.classList.toggle('dim', k >= 0 && k !== i))));
  }

  function lineChart(points, show, label) {
    const w = width();
    const H = 150;
    const vals = points.map((p) => p.value);
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    if (hi - lo < hi * 0.1) { lo = Math.max(0, lo - hi * 0.05); hi += hi * 0.05; }
    const y = (v) => 118 - ((v - lo) / (hi - lo || 1)) * 96;
    const t0 = points[0].start;
    const span = points[points.length - 1].start - t0 || 1;
    const x = (i) => 8 + ((points[i].start - t0) / span) * (w - 16);
    const dot = s('circle', { r: 5, class: 'dotmark', cx: x(points.length - 1), cy: y(vals[vals.length - 1]) });
    const best = vals.indexOf(Math.max(...vals));
    const bx = x(best);
    const svg = s('svg', { class: 'chart', viewBox: `0 0 ${w} ${H}`, role: 'img', tabindex: 0, 'aria-label': `${label}, from ${show(vals[0])} to ${show(vals[vals.length - 1])}. The table below has every value.` },
      s('line', { x1: 0, x2: w, y1: 124.5, y2: 124.5, class: 'axis' }),
      s('path', { class: 'line', d: points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('') }), dot,
      s('text', { x: bx, y: y(vals[best]) - 9, 'text-anchor': bx > w - 50 ? 'end' : bx < 50 ? 'start' : 'middle', class: 'strong' }, show(vals[best])),
      s('text', { x: 0, y: H - 6 }, App.day(t0, { day: 'numeric', month: 'short' })), s('text', { x: w, y: H - 6, 'text-anchor': 'end' }, App.day(t0 + span, { day: 'numeric', month: 'short' })));
    return h('div', {}, svg, readable(svg, points.length, x, (i) => `${App.day(points[i].start, { day: 'numeric', month: 'long' })}: ${show(vals[i])}`, 'Tap the chart to read a day', (k) => { const i = k < 0 ? points.length - 1 : k; dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(vals[i])); }));
  }

  // ---------- progress ----------
  const units = (kind) => (v) => (kind === 'weight' ? `${App.showKg(v)} ${App.kgUnit()}` : kind === 'time' ? App.clock(v) : count(v, 'rep'));

  function exerciseSheet(name) {
    const kind = App.kind(name);
    const every = W.progress(App.data.sessions, name, kind);
    const each = App.eachSide(name) && every.some((p) => W.alike(p.sets, true).length);
    // The best and the chart only compare sets counted the same way. The table shows them all.
    const all = each ? every.map((p) => ({ ...p, sets: W.alike(p.sets, true) })).filter((p) => p.sets.length).map((p) => ({ ...p, value: W.bests(p.sets, kind)[W.MAIN[kind]] })) : every;
    const b = W.bests(all.flatMap((p) => p.sets), kind);
    const show = units(kind);
    const tile = (v, t) => h('div', { class: 'tile' }, h('b', {}, v), h('span', {}, t));
    const what = { weight: 'Heaviest set', body: each ? 'Most reps on each side' : 'Most reps in one set', time: each ? 'Longest hold on each side' : 'Longest hold' }[kind];
    App.openSheet(name,
      h('div', { class: 'tiles' }, tile(show(b[W.MAIN[kind]]), what.toLowerCase()), b.orm ? tile(show(W.round(b.orm, 1)), 'estimated one-rep max') : null, kind !== 'weight' && b.kg ? tile(`+${App.showKg(b.kg)} ${App.kgUnit()}`, 'most added weight') : null, tile(String(every.length), every.length === 1 ? 'session' : 'sessions')),
      all.length > 1 ? h('div', { class: 'stack' }, h('h3', {}, `${what}, each session`), lineChart(all, show, what)) : h('p', { class: 'muted' }, 'Do it once more and your chart starts here.'),
      h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Day'), h('th', {}, kind === 'weight' ? `Sets (${App.kgUnit()} × ${each ? 'right/left' : 'reps'})` : `${kind === 'time' ? 'Holds' : 'Reps in each set'}${each ? ', right/left' : ''}`))),
        h('tbody', {}, every.slice(-30).reverse().map((p) => h('tr', {}, h('td', {}, App.when(p.start)), h('td', {}, p.sets.map((x) => App.setText(x, kind)).join(', ')))))));
  }

  App.sessionSheet = sessionSheet;
  function sessionSheet(x) {
    let changed = false;
    App.openSheet(x.name, h('p', { class: 'muted' }, `${TYPE[x.type].label}. ${App.day(x.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${App.time(x.start)}`),
      App.stats(x),
      App.feelCard(x, () => { App.saveSoon(); if (changed) return; changed = true; App.$('sheet').addEventListener('close', () => { if (App.ui.view === 'progress') App.render(); }, { once: true }); }),
      x.entries ? x.entries.map((e) => h('div', { class: 'stack' }, h('h3', {}, e.ex, e.sets.some(W.split) ? h('small', {}, ' right/left') : null), h('p', { class: 'nums' }, e.sets.map((y) => App.setText(y, App.kind(e.ex))).join(', ')))) : null,
      btn(x.hr || x.kcal ? 'Correct the details' : 'Add heart rate and calories', () => pastSheet(x.type, x), 'wide'),
      btn('Delete this workout', () => App.openSheet('Delete this workout?', h('p', {}, `“${x.name}”, ${App.when(x.start)}. This can't be undone.`), btn('Delete it', () => { App.data.sessions = App.data.sessions.filter((y) => y !== x); App.data.dismissed.push({ start: x.start, end: x.end }); App.save(); App.closeSheet(); App.render(); }, 'wide danger'), btn('Keep it', () => sessionSheet(x), 'wide')), 'wide danger'));
  }

  // Adds a workout you forgot to log, or corrects one.
  const pastSheet = App.pastSheet = (type, x) => {
    const pad = (n) => String(n).padStart(2, '0');
    const at = new Date(x ? x.start : Date.now() - 36e5);
    const hm = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
    const f = {
      type: App.select(W.TYPES.map((t) => [t, TYPE[t].label]), type, (v) => pastSheet(v)),
      name: h('input', { type: 'text', maxlength: 80, value: x ? x.name : TYPE[type].label }),
      date: h('input', { type: 'date', max: today(), value: W.dateKey(at) }),
      time: h('input', { type: 'time', value: hm }),
      min: h('input', { type: 'text', inputmode: 'numeric', value: x ? String(Math.round((x.end - x.start) / W.MIN)) : '30' }),
      km: h('input', { type: 'text', inputmode: 'decimal', value: x && x.km ? String(App.showKm(x.km)) : '' }),
      hr: h('input', { type: 'text', inputmode: 'numeric', value: x && x.hr ? String(x.hr) : '' }),
      kcal: h('input', { type: 'text', inputmode: 'numeric', value: x && x.kcal ? String(x.kcal) : '' }),
    };
    const message = h('div', { role: 'status' });
    const rated = {};
    App.openSheet(x ? 'Workout details' : 'Add a past workout', x ? null : App.field('Type', f.type), App.field('Name', f.name), App.field('Day', f.date), App.field('Started at', f.time), App.field('Minutes', f.min),
      type === 'cardio' ? App.field(`Distance (${App.kmUnit()})`, f.km) : null,
      App.field('Average heart rate', f.hr, 'Optional. From the workout in the Fitness app.'), App.field('Active calories', f.kcal, 'Optional.'), x ? null : App.feelCard(rated, () => {}), message,
      btn('Save', () => {
        const bad = (t) => message.replaceChildren(h('p', { class: 'note' }, t));
        const start = W.parseDate(`${f.date.value} ${f.time.value}`);
        const min = W.number(f.min.value);
        if (!Number.isFinite(start)) return bad('Fill in the day and the time.');
        const hr = Math.round(W.number(f.hr.value) || 0);
        const kcal = Math.round(W.number(f.kcal.value.replace(/[.,](?=\d{3}\b)/g, '')) || 0);
        if (f.hr.value.trim() && !(hr >= 30 && hr <= 230)) return bad('Heart rate should be between 30 and 230.');
        if (f.kcal.value.trim() && !(kcal >= 1 && kcal <= 10000)) return bad('Calories should be between 1 and 10,000.');
        if (start > Date.now()) return bad("That's in the future. Bold, but no.");
        if (!(min >= (x ? 0 : 1) && min <= 1440)) return bad('Minutes should be between 1 and 1,440.');
        const moved = !x || f.date.value !== W.dateKey(at) || f.time.value !== hm || min !== Math.round((x.end - x.start) / W.MIN);
        const o = x || { id: App.id(), type, ...(type === 'strength' ? { entries: [] } : {}) };
        Object.assign(o, rated);
        Object.assign(o, { name: f.name.value.trim() || TYPE[type].label, ...(moved ? { start, end: start + min * W.MIN } : {}) });
        const km = W.number(f.km.value);
        if (type === 'cardio') { if (km > 0) o.km = App.toKm(km); else delete o.km; }
        if (hr !== (o.hr || 0)) { delete o.hrMax; if (hr) o.hr = hr; else delete o.hr; }
        if (kcal) o.kcal = kcal; else delete o.kcal;
        if (x) App.data.sessions.sort((a, b) => b.start - a.start); else App.addSession(o);
        App.save(); App.closeSheet(); if (App.ui.view === 'done') App.render(); else App.go('progress'); App.toast(x ? 'Saved.' : 'Logged. It counts!', x ? null : 'happy');
      }, 'main wide'));
  };

  function historyTab(ui) {
    const all = App.data.sessions;
    if (!all.length) return h('div', { class: 'empty' }, App.cat('nap'), h('p', {}, 'Nothing here yet. Your first workout will be.'), btn('Bring my history from Strong', App.strongSheet, 'main'));
    const weeks = W.weeks(all, today(), 12);
    const n = ui.more || 30;
    let month = '';
    return [
      h('section', { class: 'card' }, h('h2', {}, 'Minutes moved each week'),
        columns(weeks.map((w, i) => ({ value: w.minutes, tick: i % 4 === 3 || i === 0 ? App.day(W.midnight(w.week), { day: 'numeric', month: 'short' }) : '', text: `Week of ${App.day(W.midnight(w.week), { day: 'numeric', month: 'long' })}: ${App.big(w.minutes)} min, ${count(w.count, 'workout')}` })), 'Minutes moved each week')),
      all.slice(0, n).map((x) => {
        const m = App.day(x.start, { month: 'long', year: 'numeric' });
        const head = m !== month ? h('h2', { class: 'title' }, month = m) : null;
        return [head, h('button', { class: 'past', onclick: () => sessionSheet(x) }, h('span', { class: `dot ${TYPE[x.type].color}` }, icon(x.type, 22)),
          h('span', { class: 'stack grow' }, h('b', {}, x.name), h('small', {}, `${App.when(x.start)}, ${App.mins(x.end - x.start)}${x.km ? `, ${App.showKm(x.km)} ${App.kmUnit()}` : ''}`)), x.records ? h('span', { class: 'pr', 'aria-label': count(x.records, 'record') }, `★ ${x.records}`) : null, x.feel ? App.feelFace(x.feel) : null)];
      }),
      all.length > n ? btn('Show more', () => { ui.more = n + 50; App.render(); }, 'wide') : null,
    ];
  }

  function exercisesTab() {
    const seen = new Map();
    for (const x of App.data.sessions) for (const e of x.entries || []) seen.set(e.ex, [...(seen.get(e.ex) || []), ...e.sets]);
    if (!seen.size) return h('div', { class: 'empty' }, App.cat('look'), h('p', {}, 'Your bests will live here once you log some strength.'));
    return h('section', { class: 'card list' }, [...seen].map(([name, sets]) => {
      const kind = App.kind(name);
      return h('button', { class: 'item', onclick: () => exerciseSheet(name) }, h('b', { class: 'grow' }, name), h('span', { class: 'nums' }, units(kind)(W.bests(App.eachSide(name) && W.alike(sets, true).length ? W.alike(sets, true) : sets, kind)[W.MAIN[kind]])));
    }));
  }

  App.views.progress = (ui) => ({ color: 'cream', body: [
    h('h1', { class: 'huge pad' }, 'Progress'),
    App.seg('Show', [['history', 'History'], ['exercises', 'Exercises'], ['feel', 'Feeling']], ui.tab || 'history', (v) => { ui.tab = v; App.render(); }),
    ui.tab === 'exercises' ? exercisesTab() : ui.tab === 'feel' ? App.feelTab(ui) : historyTab(ui),
  ] });

  // ---------- settings ----------
  App.views.settings = () => {
    const d = App.data;
    const set = (k, redraw) => (v) => { d[k] = v; App.save(); if (redraw) App.render(); };
    const name = h('input', { type: 'text', maxlength: 20, value: d.cat, onchange: (e) => { d.cat = e.target.value.trim() || 'Michi'; App.save(); App.render(); App.toast(`${d.cat} approves.`, 'wink'); } });
    const pick = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: App.restore });
    const pickRoutines = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: App.addRoutines });
    return { color: 'cream', body: [
      h('header', { class: 'bar' }, round('back', 'Back', () => App.go('home')), h('div', { class: 'mid' }, h('h1', {}, 'Settings')), h('span', { class: 'round ghost' })),
      h('section', { class: 'card' }, h('h2', {}, 'You'), App.stepper('Workouts a week', d.goal, { min: 1, max: 14 }, set('goal')),
        App.field('Units', App.select([['metric', 'Kilos and kilometres'], ['imperial', 'Pounds and miles']], d.units, set('units', true))), App.field("Your cat's name", name)),
      h('section', { class: 'card' }, h('h2', {}, 'Timers'),
        App.stepper('Rest after a set', d.rest, { min: 0, max: 600, step: 15, show: (v) => (v ? App.clock(v) : 'Off') }, set('rest')),
        App.stepper('Length of one breath', d.breath, { min: 2, max: 15, show: (v) => `${v}s` }, set('breath')),
        App.field('Sounds', App.select([['mix', 'Play over my music'], ['loud', 'Play even on silent'], ['off', 'Off']], d.sound, (v) => { d.sound = v; App.save(); App.render(); App.Sound.wake(); setTimeout(App.Sound.end, 150); }),
          { mix: 'Needs the iPhone off silent mode.', loud: 'May pause your music.', off: 'Timers only show on screen.' }[d.sound]),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: d.voice, onchange: (e) => { d.voice = e.target.checked; App.save(); App.Sound.speak('Next, downward dog'); } }), 'Say the next move out loud'),
        h('p', { class: 'muted' }, "Keep the app open during a workout. It stops the screen from sleeping, but iPhones don't let it beep while locked.")),
      h('section', { class: 'card' }, h('h2', {}, 'Bring things in'), btn('Import from Apple Health', App.healthSheet, 'wide'), btn('Import from Strong', App.strongSheet, 'wide'), btn('Add routines from a file', () => pickRoutines.click(), 'wide'), pickRoutines),
      h('section', { class: 'card' }, h('h2', {}, 'Your data'), h('p', { class: 'muted' }, 'Everything stays on this phone. Save a backup now and then, because deleting the app deletes your workouts.'),
        btn('Save a backup', App.backup, 'wide'), btn('Restore a backup', () => pick.click(), 'wide'), pick, btn('Erase everything', App.eraseSheet, 'wide danger')),
    ] };
  };

  // ---------- start ----------
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w && App.ui.view !== 'live') { w = innerWidth; App.render(); } });
  let shown = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shown !== today() && App.ui.view === 'home') { shown = today(); App.go('home'); } });
  if (App.data.active) App.go('live'); else App.go('home');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})(window);
