// The flexibility program: building it, and following it.
(function (root) {
  'use strict';
  const W = root.Workout;
  const F = root.Flex;
  const App = root.App;
  const { h, btn, round, icon, count } = App;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const today = () => W.dateKey(Date.now());
  const mins = (secs) => { const m = Math.round(secs / 30) / 2; return m === Math.floor(m) ? String(m) : m.toFixed(1); };

  // One bar per muscle: how much of the useful weekly amount this plan gives.
  function doses(sessions, goals) {
    const d = F.sum(sessions.map((s) => F.dose(s.items)));
    return h('ul', { class: 'doses' }, F.areasFor(goals).map((a) => {
      const { secs, holds } = d[a] || { secs: 0, holds: 0 };
      const bar = h('i', {});
      bar.style.setProperty('width', `${Math.min(100, (secs / F.WEEKLY) * 100)}%`);
      return h('li', {}, h('b', {}, F.AREAS[a]), h('span', { class: 'nums' }, `${mins(secs)} min, ${count(Math.round(holds), 'hold')}`), h('div', { class: 'meter', 'aria-hidden': 'true' }, bar));
    }));
  }
  function verdict(sessions, goals) {
    const d = F.sum(sessions.map((s) => F.dose(s.items)));
    const low = F.areasFor(goals).filter((a) => !d[a] || d[a].secs < F.WEEKLY * 0.75);
    return low.length ? `A full bar is 10 minutes a week. For more, add a day or a few minutes. Less still helps!` : 'That covers the 10 minutes a week each muscle can use. More adds very little.';
  }
  const why = () => App.openSheet('Why 10 minutes?',
    h('p', {}, 'When researchers pooled the stretching studies, long-term gains levelled off at about 10 minutes a week for each muscle. The total mattered. How many days you split it over, and how hard you pushed, did not.'),
    h('p', {}, 'So go to a clear stretch, not to pain. Sharp pain, pinching in the hip or tingling means ease out.'),
    h('p', { class: 'muted' }, 'Times count each leg separately. Ingram and colleagues, Sports Medicine, 2025. An expert panel the same year suggested more per session: three holds of 2 minutes.'));

  function previewSheet(s) {
    App.openSheet(s.name, h('p', { class: 'muted' }, `${DAYS[s.day]}, ${App.routineInfo(s)}`),
      h('ol', { class: 'moves' }, s.items.map((i) => h('li', {}, h('b', {}, i.name), h('span', { class: 'nums' }, `${App.clock(i.n)}${i.sides ? ', each side' : i.side ? `, ${i.side}` : ''}`)))),
      btn('Start now', () => { App.closeSheet(); App.startRoutine(s); }, 'main wide'));
  }

  const sessionRow = (s, done, next) => h('button', { class: 'item', onclick: () => previewSheet(s) },
    h('span', { class: `dot ${done ? 'pink' : ''}` }, done ? icon('check', 20) : h('small', {}, DAYS[s.day].slice(0, 2))),
    h('span', { class: 'stack grow' }, h('b', {}, s.name), h('small', {}, done ? 'Done this week' : `${next ? 'Next. ' : ''}${App.routineInfo(s)}`)));

  // On the Flexibility page.
  App.planCard = () => {
    const p = App.data.plan;
    if (!p) return h('section', { class: 'card' }, h('h2', {}, 'Want a program?'), h('p', {}, "Pick what you'd like to open up and which days suit you. I'll plan the week."), btn('Build my program', () => App.go('plan'), 'main'));
    const now = F.status(p, App.data.sessions, today());
    return h('section', { class: 'card list' }, h('div', { class: 'row' }, h('h2', {}, 'My program'), btn('Change', () => App.go('plan'), 'soft')),
      p.sessions.map((s, i) => sessionRow(s, now.done[i], i === now.next)),
      now.next < 0 ? h('p', { class: 'muted' }, 'The whole week is done. Rest is part of it!') : null);
  };
  // On Home, only once there is a program.
  App.planToday = () => {
    const p = App.data.plan;
    if (!p) return null;
    const { next } = F.status(p, App.data.sessions, today());
    if (next < 0) return null;
    const s = p.sessions[next];
    const at = (new Date().getDay() + 6) % 7;
    return h('section', { class: 'card pink' }, h('div', { class: 'stack' }, h('h2', {}, s.name), h('p', {}, `Your program, ${s.day === at ? 'today' : s.day < at ? `from ${DAYS[s.day]}` : `on ${DAYS[s.day]}`}. ${App.routineInfo(s)}`)), btn('Start', () => App.startRoutine(s), 'main'));
  };

  App.views.plan = (ui) => {
    const old = App.data.plan;
    const d = ui.draft || (ui.draft = old ? { goals: [...old.goals], days: [...old.days], mins: old.mins, mine: old.mine.filter((id) => App.data.routines.some((r) => r.id === id)) } : { goals: ['front'], days: [0, 2, 4], mins: 20, mine: [] });
    const flip = (list, v, least = 0) => { const i = list.indexOf(v); if (i < 0) list.push(v); else if (list.length > least) list.splice(i, 1); App.render(); };
    const chip = (label, on, onclick, long) => h('button', { class: 'chip', 'aria-pressed': String(on), 'aria-label': long, onclick }, label);
    const areas = F.areasFor(d.goals);
    const own = App.data.routines.filter((r) => r.type === 'stretch' && areas.some((a) => F.dose(r.items)[a]));
    const plan = F.build({ ...d, mine: d.mine.map((id) => App.data.routines.find((r) => r.id === id)).filter(Boolean) }, Date.now());
    const back = () => App.go('type', { type: 'stretch' });
    return { color: 'pink', nav: false, body: [
      h('header', { class: 'bar' }, round('close', 'Close without saving', back), h('div', { class: 'mid' }, h('h1', {}, 'My program')), h('span', { class: 'round ghost' })),
      h('section', { class: 'card' }, h('h2', {}, 'What are we opening up?'),
        h('div', { class: 'wrap' }, Object.entries(F.GOALS).map(([k, g]) => chip(g.name, d.goals.includes(k), () => flip(d.goals, k, 1))))),
      h('section', { class: 'card' }, h('h2', {}, 'Which days?'),
        h('div', { class: 'days' }, DAYS.map((name, i) => chip(name.slice(0, 2), d.days.includes(i), () => { flip(d.days, i, 1); if (d.mine.length > d.days.length) { d.mine.length = d.days.length; App.render(); } }, name))),
        App.stepper('Minutes each day', d.mins, { min: 10, max: 45, step: 5 }, (v) => { d.mins = v; App.render(); })),
      own.length ? h('section', { class: 'card' }, h('h2', {}, 'Mix in your favorites?'), h('p', { class: 'muted' }, 'Each one takes a day, at its own length. The other days fill in what it misses.'),
        own.map((r) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: d.mine.includes(r.id), disabled: !d.mine.includes(r.id) && d.mine.length >= d.days.length, onchange: () => flip(d.mine, r.id) }), h('span', { class: 'stack' }, h('b', {}, r.name), h('small', {}, App.routineInfo(r)))))) : null,
      h('section', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, 'Your week'), btn('Why this much?', why, 'soft')), doses(plan.sessions, d.goals), h('p', { class: 'muted' }, verdict(plan.sessions, d.goals))),
      h('section', { class: 'card list' }, h('h2', {}, 'The plan'), plan.sessions.map((s) => sessionRow(s))),
      btn(old ? 'Save changes' : 'Start this program', () => { App.data.plan = { ...plan, start: old ? old.start : plan.start }; App.save(); back(); App.toast('Your program is ready. One day at a time!', 'happy'); }, 'main wide'),
      old ? btn('Stop this program', () => { App.data.plan = null; App.save(); back(); App.toast('Stopped. Your workouts stay in your history.'); }, 'wide danger') : null,
    ] };
  };
})(window);
