// How workouts felt: the rating with notes, and comparing them over time.
(function (root) {
  'use strict';
  const W = root.Workout;
  const App = root.App;
  const { h, s, btn, count } = App;
  const FEELS = { 3: ['Good', 'content'], 2: ['Okay', 'meh'], 1: ['Rough', 'sad'] };
  const and = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const same = (a, b) => a.type === b.type && W.slug(a.name) === W.slug(b.name);

  // The little cat for a rating.
  App.feelFace = (feel, big) => h('span', { class: `feel f${feel}${big ? ' big' : ''}`, role: 'img', 'aria-label': FEELS[feel][0] }, root.Cat.draw(FEELS[feel][1]));

  // The question itself. It changes x directly and calls saved() after every change.
  App.feelCard = (x, saved) => {
    const card = h('section', { class: 'card feelcard' });
    const draw = (focus) => {
      const open = x.feel || x.note || (x.hurt && x.hurt.length);
      const notes = h('textarea', { maxlength: 500, placeholder: 'What felt easier or harder? Which side hurt?', oninput: (e) => { const t = e.target.value.trim(); if (t) x.note = t; else delete x.note; saved(); } });
      notes.value = x.note || '';
      card.replaceChildren(h('h2', {}, 'How did it feel?'),
        h('div', { class: 'faces', role: 'group', 'aria-label': 'How did it feel?' }, [3, 2, 1].map((n) => h('button', { 'data-key': n, 'aria-pressed': String(x.feel === n), onclick: () => { if (x.feel === n) delete x.feel; else x.feel = n; saved(); draw(n); } },
          h('span', { class: `feel big f${n}` }, root.Cat.draw(FEELS[n][1])), FEELS[n][0]))),
        ...(open ? [
          h('div', { class: 'stack' }, h('h3', {}, 'Did anything hurt?'), h('small', {}, 'More than tired muscles. Skip it if nothing did.')),
          h('div', { class: 'wrap spots', role: 'group', 'aria-label': 'Did anything hurt?' }, W.SPOTS.map((k) => h('button', { class: 'chip', 'data-key': k, 'aria-pressed': String(!!x.hurt && x.hurt.includes(k)), onclick: () => {
            const on = new Set(x.hurt || []);
            if (on.has(k)) on.delete(k); else on.add(k);
            if (on.size) x.hurt = W.SPOTS.filter((y) => on.has(y)); else delete x.hurt;
            saved(); draw(k);
          } }, cap(k)))),
          App.field('Notes', notes)] : []));
      if (focus) { const el = card.querySelector(`[data-key="${focus}"]`); if (el) el.focus({ preventScroll: true }); }
    };
    draw();
    return card;
  };

  // ---------- before a workout ----------
  // A gentle reminder when something hurt in the last week.
  App.hurtCard = () => {
    const recent = W.hurts(App.data.sessions, Date.now()).filter((x) => Date.now() - x.last < 7 * 864e5);
    if (!recent.length) return null;
    return h('section', { class: 'card' }, h('p', {}, h('b', {}, `Your ${and(recent.map((x) => x.spot))} hurt this past week.`), ' Go gently, or pick something that leaves it alone.'),
      btn('See details', () => (recent.length === 1 ? hurtSheet(recent[0]) : hurtsSheet(recent)), 'soft'));
  };
  // What you wrote the last time you did this routine.
  App.lastNote = (r) => {
    const last = App.data.sessions.find((x) => same(x, r));
    return last && last.note ? h('small', { class: 'lastnote' }, `Last time: ${last.note}`) : null;
  };

  // ---------- the Progress page ----------
  const entry = (x, name) => h('button', { class: 'item', onclick: () => App.sessionSheet(x) }, x.feel ? App.feelFace(x.feel) : null,
    h('span', { class: 'stack grow' }, h('b', {}, name ? x.name : App.when(x.start)), name ? h('small', {}, App.when(x.start)) : null, x.hurt ? h('small', {}, `Hurt: ${x.hurt.join(', ')}`) : null, x.note ? h('span', { class: 'said' }, x.note) : null));

  function hurtSheet(x) {
    App.openSheet(cap(x.spot), h('p', {}, x.recent > 1 ? `It hurt ${count(x.recent, 'time')} in the last 4 weeks. Try less weight, a smaller range or a few days off it. If it keeps coming back, have it checked.` : 'Keep an eye on it. Sharp pain, swelling or numbness is worth having checked.'),
      h('div', { class: 'card list flat' }, x.sessions.map((y) => entry(y, true))));
  }
  const hurtRow = (x) => h('button', { class: 'item', onclick: () => hurtSheet(x) }, h('span', { class: 'stack grow' }, h('b', {}, cap(x.spot)), h('small', {}, `Last on ${App.day(x.last, { weekday: 'short', day: 'numeric', month: 'short' })}`)), h('span', { class: 'nums' }, count(x.times, 'time')));
  const hurtsSheet = (list) => App.openSheet('What hurt', h('div', { class: 'card list flat' }, list.map(hurtRow)));

  const TREND = { better: 'Feeling better', harder: 'Feeling harder', same: 'About the same' };
  // Every time you did one workout, with the numbers beside how it felt.
  function compareSheet(g) {
    const all = App.data.sessions.filter((x) => same(x, g) && (x.feel || x.note || x.hurt)).slice(0, 40);
    const numbers = (x) => [App.mins(x.end - x.start), W.volume(x) ? `${App.big(App.showKg(W.volume(x)))} ${App.kgUnit()} lifted` : '', x.km ? `${App.showKm(x.km)} ${App.kmUnit()}` : '', x.hr ? `heart rate ${Math.round(x.hr)}` : ''].filter(Boolean).join(', ');
    App.openSheet(g.name, h('p', {}, g.trend ? { better: 'It has felt better lately than it did before.', harder: 'It has felt harder lately than it did before. More rest or a lighter version could help.', same: 'It feels about the same as before.' }[g.trend] : 'Rate it four times and I can tell you if it is getting easier.'),
      h('div', { class: 'card list flat' }, all.map((x) => h('button', { class: 'item', onclick: () => App.sessionSheet(x) }, x.feel ? App.feelFace(x.feel) : null,
        h('span', { class: 'stack grow' }, h('b', {}, App.when(x.start)), h('small', {}, numbers(x)), x.hurt ? h('small', {}, `Hurt: ${x.hurt.join(', ')}`) : null, x.note ? h('span', { class: 'said' }, x.note) : null)))));
  }

  // One little cat for each rated workout, a column for each week.
  function weekChart(weeks) {
    const w = App.chartWidth();
    const slot = w / weeks.length;
    const most = Math.max(1, ...weeks.map((x) => x.feels.length));
    const size = Math.min(32, slot - 6, 200 / most);
    const base = Math.max(3, most) * size + 4;
    const x = (i) => (i + 0.5) * slot;
    const tally = (f) => [3, 2, 1].map((n) => [n, f.filter((y) => y === n).length]).filter(([, n]) => n).map(([n, k]) => `${k} ${FEELS[n][0].toLowerCase()}`).join(', ') || 'nothing rated';
    const text = weeks.map((k) => `Week of ${App.day(W.midnight(k.week), { day: 'numeric', month: 'long' })}: ${tally(k.feels)}`);
    const cols = weeks.map((k, i) => s('g', {}, k.feels.map((f, j) => {
      const cy = base - (j + 0.5) * size;
      const face = root.Cat.draw(FEELS[f][1]);
      const d = size * 0.68;
      for (const [a, v] of [['x', x(i) - d / 2], ['y', cy - d / 2], ['width', d], ['height', d]]) face.setAttribute(a, v);
      return [s('circle', { cx: x(i), cy, r: size / 2 - 1, class: `f${f}` }), face];
    })));
    const svg = s('svg', { class: 'chart', viewBox: `0 0 ${w} ${base + 24}`, role: 'img', tabindex: 0, 'aria-label': `How workouts felt each week. ${text.join('. ')}` },
      s('line', { x1: 0, x2: w, y1: base + 2, y2: base + 2, class: 'axis' }), cols,
      weeks.map((k, i) => (i % 2 ? s('text', { x: i === weeks.length - 1 ? w : x(i), y: base + 20, 'text-anchor': i === weeks.length - 1 ? 'end' : 'middle' }, App.day(W.midnight(k.week), { day: 'numeric', month: 'short' })) : null)));
    return h('div', {}, svg, App.readable(svg, weeks.length, x, (i) => text[i], 'Tap a week to read it', (k) => cols.forEach((c, i) => c.classList.toggle('dim', k >= 0 && k !== i))));
  }

  App.feelTab = (ui) => {
    const all = App.data.sessions;
    const now = Date.now();
    const said = all.filter((x) => x.note);
    const hurts = W.hurts(all, now);
    if (!said.length && !hurts.length && !all.some((x) => x.feel)) return h('div', { class: 'empty' }, App.cat('look'), h('p', {}, 'Rate a workout when you finish, and see how things change here. For older ones, tap them in History.'));
    const span = (from, to) => all.filter((x) => x.feel && now - x.start >= from * 864e5 && now - x.start < to * 864e5);
    const lately = span(0, 28);
    const before = span(28, 56);
    const n = ui.notes || 5;
    return [
      h('section', { class: 'card' }, h('h2', {}, 'The last 4 weeks'),
        h('div', { class: 'tiles three' }, [3, 2, 1].map((f) => { const k = (l) => l.filter((x) => x.feel === f).length; return h('div', { class: 'tile feeltile' }, App.feelFace(f, true), h('b', {}, String(k(lately))), h('span', {}, FEELS[f][0].toLowerCase()), before.length ? h('span', {}, `${k(before)} before`) : null); })),
        before.length ? h('p', { class: 'muted' }, '“Before” is the 4 weeks before these.') : null,
        weekChart(W.feelWeeks(all, W.dateKey(now), 8))),
      hurts.length ? h('section', { class: 'card list' }, h('h2', {}, 'What hurt'), h('p', { class: 'muted' }, 'The last 8 weeks. Tap one for details.'), hurts.map(hurtRow)) : null,
      h('section', { class: 'card list' }, h('h2', {}, 'Easier or harder?'), h('p', { class: 'muted' }, 'Newest on the right. Tap one to compare.'),
        W.feelGroups(all).map((g) => h('button', { class: 'item', onclick: () => compareSheet(g) }, h('span', { class: 'stack grow' }, h('b', {}, g.name), h('small', {}, g.trend ? TREND[g.trend] : `Rated ${count(g.feels.length, 'time')}`)), h('span', { class: 'strip' }, g.feels.slice(-4).map((f) => App.feelFace(f)))))),
      said.length ? h('section', { class: 'card list' }, h('h2', {}, 'Your notes'), said.slice(0, n).map((x) => entry(x, true)), said.length > n ? btn('Show more', () => { ui.notes = n + 20; App.render(); }, 'wide soft') : null) : null,
    ];
  };
})(window);
