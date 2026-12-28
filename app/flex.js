// The flexibility program builder: which stretch works what, how much each week, and how to share it out.
(function (root) {
  'use strict';
  const W = root.Workout;

  // A 2025 meta-regression (Ingram et al., Sports Medicine) found long-term gains level off at about
  // 10 minutes a week per muscle, however the week is split up and however hard the stretch is.
  const WEEKLY = 600;
  const AREAS = { ham: 'Hamstrings', hip: 'Front of the hips', inner: 'Inner thighs', glute: 'Outer hips', back: 'Back bend', chest: 'Chest and shoulders' };
  const GOALS = {
    front: { name: 'Front splits', areas: ['ham', 'hip'], pose: 'Front split', best: ['Low lunge', 'Half split', 'Low lunge, back knee bent', 'Lying hamstring stretch', 'Standing fold over the front leg'] },
    middle: { name: 'Middle splits', areas: ['inner', 'ham'], pose: 'Middle split', best: ['Frog', 'Butterfly', 'Side lunge', 'Straddle, fold to the center'] },
    back: { name: 'Back bends', areas: ['back', 'chest', 'hip'], pose: 'Bridge', best: ['Seal stretch', 'Kneeling backbend', 'Bridge', 'Wall chest stretch', 'Puppy pose'] },
    full: { name: 'Full body', areas: ['ham', 'hip', 'inner', 'glute', 'back', 'chest'] },
  };
  // In the order you'd do them, gentle first.
  const BANK = [
    ['Wall chest stretch', ['chest']], ['Puppy pose', ['chest', 'back']],
    ['Low lunge', ['hip'], 1], ['Half split', ['ham'], 1], ['Low lunge, back knee bent', ['hip'], 1], ['Standing fold over the front leg', ['ham'], 1],
    ['Side lunge', ['inner'], 1], ['Pigeon', ['glute'], 1], ['Figure four', ['glute'], 1], ['Lying hamstring stretch', ['ham'], 1],
    ['Butterfly', ['inner']], ['Seated forward fold', ['ham']], ['Straddle, fold to the center', ['inner', 'ham']], ['Frog', ['inner']],
    ['Seal stretch', ['back']], ['Kneeling backbend', ['back']], ['Bridge', ['back', 'chest']],
    ['Front split', ['ham', 'hip'], 1], ['Middle split', ['inner']],
  ].map(([name, areas, sides], order) => ({ name, areas, sides: !!sides, order }));

  // What a move works, judged by its name, so your own routines count too. The first match wins.
  const RULES = [
    [/front (over)?splits?\b/, ['ham', 'hip']], [/middle (over)?splits?\b|\bfrog\b|butterfly|side lunge|wide squat|wall straddle/, ['inner']],
    [/straddle (kicks|crunches)|ankle roll/, []], [/straddle/, ['inner', 'ham']],
    [/half split|hamstring|leg hold|standing split|\bpike\b|leg kicks/, ['ham']],
    [/lunge|quad stretch/, ['hip']], [/pigeon|figure four|knee to chest|armpit/, ['glute']],
    [/puppy/, ['chest', 'back']], [/chest to the leg|chest to leg/, ['ham']],
    [/bridge|wheel/, ['back', 'chest']], [/kneeling backbend|camel|seal stretch|back ?bend|lying bow|cobra/, ['back']],
    [/shoulder|triceps|chest/, ['chest']],
    [/\bfold\b|flat back over|front leg straight/, ['ham']],
  ];
  const areasOf = (name) => { const t = W.slug(name); const hit = RULES.find(([re]) => re.test(t)); return hit ? hit[1] : []; };

  // Seconds and holds each area gets, per leg. A move done on both sides gives each leg its own time.
  function dose(items) {
    const out = {};
    for (const it of items) {
      if (it.mode && it.mode !== 'time') continue;
      const part = it.side ? 0.5 : 1; // only one leg gets this one
      for (const a of areasOf(it.name)) { const o = out[a] || (out[a] = { secs: 0, holds: 0 }); o.secs += it.n * part; o.holds += part; }
    }
    return out;
  }
  function sum(doses) {
    const out = {};
    for (const d of doses) for (const [a, v] of Object.entries(d)) { const o = out[a] || (out[a] = { secs: 0, holds: 0 }); o.secs += v.secs; o.holds += v.holds; }
    return out;
  }
  const areasFor = (goals) => Object.keys(AREAS).filter((a) => goals.some((g) => GOALS[g] && GOALS[g].areas.includes(a)));

  const GAP = 8;
  const warmUp = () => [{ name: 'Warm up: march, then swing your legs', mode: 'time', n: 90, sides: false }];
  const COOL = { name: "Child's pose", mode: 'time', n: 30, sides: false };
  const cost = (m, n) => (n + GAP) * (m.sides ? 2 : 1);

  // One session: keep adding the stretch that fills the biggest gap for the time it takes.
  function session(goals, need, mins, used) {
    const hold = mins < 15 || Math.max(...Object.values(need)) < 100 ? 45 : 60;
    let room = mins * 60 - 10 - cost({}, 90) - 30;
    const mineUsed = {};
    const picked = [];
    const left = { ...need };
    const add = (m) => {
      picked.push(m);
      room -= cost(m, hold);
      mineUsed[m.name] = (mineUsed[m.name] || 0) + 1;
      used[m.name] = (used[m.name] || 0) + 1;
      for (const a of m.areas) if (left[a] != null) left[a] = Math.max(0, left[a] - hold);
    };
    // Every goal gets its own pose in every session: you get better at what you practise.
    for (const g of goals) {
      const m = BANK.find((x) => x.name === GOALS[g].pose);
      if (m && cost(m, hold) <= room && m.areas.some((a) => left[a] > 0)) add(m);
    }
    for (;;) {
      let best = null;
      let top = 0;
      for (const m of BANK) {
        const twice = mineUsed[m.name] || 0;
        if (cost(m, hold) > room || twice >= 2 || (Object.values(GOALS).some((g) => g.pose === m.name) && !goals.some((g) => GOALS[g].pose === m.name || g === 'full'))) continue;
        // Even a light day gets at least three stretches.
        const gain = m.areas.reduce((t, a) => t + (left[a] == null ? 0 : Math.min(Math.max(left[a], picked.length < 3 ? hold * 0.4 : 0), hold)), 0);
        const score = (gain / cost(m, hold)) * (goals.some((g) => GOALS[g].best && GOALS[g].best.includes(m.name)) ? 2.5 : 1) * 0.45 ** twice * 0.85 ** (used[m.name] || 0);
        if (gain >= hold / 3 && score > top) { best = m; top = score; }
      }
      if (!best) break;
      add(best);
    }
    picked.sort((a, b) => a.order - b.order);
    return [...warmUp(), ...picked.map((m) => ({ name: m.name, mode: 'time', n: hold, sides: m.sides })), COOL];
  }

  // goals: keys of GOALS. days: 0 Monday to 6 Sunday. mine: your own routines that each take one day.
  function build({ goals, days, mins, mine = [] }, now) {
    const order = [...days].sort((a, b) => a - b);
    const own = mine.slice(0, order.length);
    const free = order.length - own.length;
    const need = Object.fromEntries(areasFor(goals).map((a) => [a, WEEKLY]));
    const got = sum(own.map((r) => dose(r.items)));
    for (const a in need) need[a] = Math.max(0, need[a] - (got[a] ? got[a].secs : 0));
    const label = goals.length === 1 ? GOALS[goals[0]].name : 'Stretch';
    const used = {};
    const made = [];
    for (let k = 0; k < free; k++) {
      const share = Object.fromEntries(Object.entries(need).map(([a, v]) => [a, v / (free - k)]));
      const items = session(goals, share, mins, used);
      const d = dose(items);
      for (const a in need) if (d[a]) need[a] = Math.max(0, need[a] - d[a].secs);
      made.push({ id: `plan-${k + 1}`, type: 'stretch', name: `${label} ${k + 1}`, rounds: 1, gap: GAP, rest: 0, ready: 10, items });
    }
    // Spread your own routines between the new ones.
    const sessions = [];
    let a = 0;
    let b = 0;
    order.forEach((day, i) => {
      const takeOwn = b < own.length && (a >= made.length || (b + 1) / (own.length + 1) <= (i + 1) / (order.length + 1));
      const r = takeOwn ? { ...own[b], ref: own[b++].id } : made[a++];
      sessions.push({ ...r, day });
    });
    return { goals: [...goals], days: order, mins, mine: own.map((r) => r.id), start: now, sessions };
  }

  // Which of this week's sessions are done. They're matched by name, so a missed day just moves along.
  function status(plan, sessions, today) {
    const from = Math.max(W.midnight(W.weekOf(today)), W.midnight(W.dateKey(plan.start)));
    const names = new Set(sessions.filter((s) => s.type === 'stretch' && s.start >= from).map((s) => s.name));
    const done = plan.sessions.map((s) => names.has(s.name));
    return { done, next: done.indexOf(false) };
  }

  root.Flex = { WEEKLY, AREAS, GOALS, BANK, areasOf, areasFor, dose, sum, build, status };
})(window);
