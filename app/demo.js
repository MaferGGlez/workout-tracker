// Made-up workouts for trying the app: open it with ?demo=1. Nothing here is real, and nothing is saved.
(function (root) {
  'use strict';
  const W = root.Workout;
  root.demoData = function () {
    const d = W.blank();
    d.routines = root.Library.starters();
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const today = W.dateKey(Date.now());
    const lift = (r, i) => r.items.map((it) => {
      const kind = root.Library.EXERCISES.find((e) => e.name === it.ex).kind;
      const base = 10 + (it.ex.length % 5) * 7.5 + Math.floor(i / 2) * 2.5;
      return { ex: it.ex, sets: Array.from({ length: it.sets }, (_, k) => (kind === 'weight' ? { kg: base, reps: 10 - k } : kind === 'time' ? { secs: 30 + i * 3 } : W.eachSide(it.ex) ? { reps: 7 + Math.floor(i / 2), right: 8 + Math.floor(i / 2), left: 7 + Math.floor(i / 2) } : { reps: 8 + Math.floor(i / 2) + (2 - k) })) };
    });
    d.plan = root.Flex.build({ goals: ['front'], days: [0, 2, 4], mins: 20 }, W.midnight(W.addDays(W.dateKey(Date.now()), -20)));
    const plan = [['strength', 'lift-a', 18, 52], ['yoga', 'yoga-short', 7, 48], ['strength', 'lift-home', 18, 35], ['stretch', 'flex-split', 21, 22], ['cardio', '', 17, 34], ['hiit', 'hiit-tabata', 7, 12], ['strength', 'lift-b', 18, 50]];
    for (let back = 70, i = 0; back >= 1; back -= 1 + Math.round(rnd() * 2), i++) {
      const [type, id, hour, min] = plan[i % plan.length];
      const r = d.routines.find((x) => x.id === id);
      const start = W.midnight(W.addDays(today, -back)) + hour * 60 * W.MIN;
      const s = { id: `demo${i}`, type, name: r ? r.name : 'Treadmill', start, end: start + (min + Math.round(rnd() * 8)) * W.MIN };
      if (type === 'strength') s.entries = lift(r, Math.floor(i / plan.length) * 2 + 1);
      if (type === 'cardio') s.km = W.round(2.4 + rnd(), 2);
      s.hr = 95 + Math.round(rnd() * 40); s.hrMax = s.hr + 24; s.kcal = Math.round(min * (4 + rnd() * 3));
      if (i % 5 !== 3) s.feel = type === 'hiit' ? (back < 30 ? 1 : 2) : type === 'yoga' ? (back < 35 ? 3 : 2) : [3, 3, 2][i % 3];
      if (type === 'hiit' && back < 30) { s.hurt = ['knee']; s.note = 'Left knee clicked on the jump squats. Step instead of jumping next time.'; }
      if (type === 'yoga' && back < 20) s.note = 'Chaturanga finally feels lighter!';
      d.sessions.unshift(s);
    }
    for (let i = 0; i < 14; i++) d.days[W.addDays(today, -i)] = { steps: 4200 + Math.round(rnd() * 6500), km: W.round(3 + rnd() * 4, 2), kcal: 240 + Math.round(rnd() * 300) };
    const walk = W.midnight(W.addDays(today, -1)) + 1050 * W.MIN;
    d.walks = [{ start: walk, end: walk + 31 * W.MIN, km: 2.64, hr: 118, hrMax: 134, kcal: 171 }];
    d.sessions = d.sessions.filter((s) => !W.overlaps(s, d.walks[0]));
    d.lastImport = Date.now();
    return d;
  };
})(window);
