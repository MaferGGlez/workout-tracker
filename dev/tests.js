'use strict';
const W = window.Workout;
const L = window.Library;
const P = window.Poses;
const F = window.Flex;
const results = [];
function test(name, fn) { try { fn(); results.push([true, name]); } catch (e) { results.push([false, `${name}: ${e.message}`]); } }
function eq(got, want, what = '') {
  const g = JSON.stringify(got); const w = JSON.stringify(want);
  if (g !== w) throw new Error(`${what} got ${g}, wanted ${w}`);
}
const at = (text) => W.parseDate(text);
const lift = (day, sets, ex = 'Squat') => ({ id: day, type: 'strength', name: 'Legs', start: at(`${day} 18:00`), end: at(`${day} 19:00`), entries: [{ ex, sets }] });

test('weeks start on Monday, also across a year end', () => {
  eq(W.weekOf('2026-12-27'), '2026-12-21');
  eq(W.weekOf('2026-12-28'), '2026-12-28');
  eq(W.weekOf('2027-01-02'), '2026-12-28');
});
test('last time uses the latest earlier session', () => {
  const all = [lift('2026-12-01', [{ kg: 40, reps: 8 }]), lift('2026-12-10', [{ kg: 45, reps: 6 }]), lift('2026-12-12', [{ reps: 9 }], 'Push Up')];
  eq(W.lastSets(all, 'Squat'), [{ kg: 45, reps: 6 }]);
  eq(W.lastSets(all, 'Squat', at('2026-12-05 00:00')), [{ kg: 40, reps: 8 }]);
  eq(W.lastSets(all, 'Row'), []);
});
test('records: weight, estimated max, bodyweight reps, holds', () => {
  const old = [{ kg: 40, reps: 8 }];
  eq(W.broken({ kg: 42.5, reps: 8 }, old, 'weight'), ['kg', 'orm']);
  eq(W.broken({ kg: 40, reps: 10 }, old, 'weight'), ['orm']);
  eq(W.broken({ kg: 40, reps: 8 }, old, 'weight'), []);
  eq(W.broken({ kg: 100, reps: 1 }, [], 'weight'), [], 'first time');
  eq(W.broken({ reps: 13 }, [{ reps: 12 }], 'body'), ['reps']);
  eq(W.broken({ secs: 61 }, [{ secs: 60 }], 'time'), ['secs']);
});
test('pounds survive being stored as kilos', () => {
  for (const lb of [2.5, 45, 135, 137.5, 225]) eq(W.round(W.round(lb * W.LB, 4) / W.LB, 1), lb);
});
test('week streak: this week can add but not break it', () => {
  const s = (d) => lift(d, [{ reps: 1 }]);
  const past = [s('2026-12-15'), s('2026-12-16'), s('2026-12-08'), s('2026-12-09')];
  eq(W.streak(past, '2026-12-22', 2), 2);
  eq(W.streak([...past, s('2026-12-21'), s('2026-12-22')], '2026-12-22', 2), 3);
  eq(W.streak(past, '2026-12-29', 2), 0, 'after a missed week');
});
test('interval steps: work, rest between rounds, no rest at the end', () => {
  const steps = W.buildSteps({ items: [{ name: 'Work', mode: 'time', n: 20 }], rounds: 3, gap: 0, rest: 10, ready: 5 });
  eq(steps.map((s) => `${s.phase}${s.secs}`), ['ready5', 'work20', 'rest10', 'work20', 'rest10', 'work20']);
  eq(W.totalSecs(steps), 85);
});
test('both sides and breaths', () => {
  const steps = W.buildSteps({ items: [{ name: 'Trikonasana', mode: 'breaths', n: 5, sides: true }], gap: 8, ready: 0 }, 4);
  eq(steps.map((s) => [s.phase, s.side, s.secs]), [['work', 'Right side', 20], ['gap', undefined, 8], ['work', 'Left side', 20]].map((x) => x.map((y) => (y === undefined ? null : y))));
});
test('player catches up after the phone slept, and stops at a counted pose', () => {
  const p = W.player(W.buildSteps({ items: [{ name: 'A', mode: 'time', n: 30 }, { name: 'B', mode: 'reps', n: 2 }, { name: 'C', mode: 'time', n: 5 }], gap: 5, ready: 10 }), 0);
  W.tick(p, 12000);
  eq([p.i, W.left(p, 12000)], [1, 28]);
  W.tick(p, 500000);
  eq([p.steps[p.i].name, p.done], ['B', 1]);
  W.tap(p, 500000); W.tap(p, 501000);
  eq([p.steps[p.i].phase, p.done], ['gap', 2]);
  W.tick(p, 501000 + 10000);
  eq([W.finished(p), p.done], [true, 3]);
});
test('pause holds the time, skip does not count, back returns', () => {
  const p = W.player(W.buildSteps({ items: [{ name: 'A', mode: 'time', n: 30 }, { name: 'B', mode: 'time', n: 30 }], gap: 0, ready: 0 }), 0);
  W.pause(p, 10000);
  W.tick(p, 90000);
  eq(W.left(p, 90000), 20);
  W.pause(p, 90000);
  eq(W.left(p, 95000), 15);
  W.skip(p, 95000);
  eq([p.steps[p.i].name, p.done], ['B', 0]);
  W.back(p, 96000);
  eq(p.steps[p.i].name, 'A');
  W.pause(p, 100000); W.skip(p, 105000); W.pause(p, 110000);
  eq(W.left(p, 111000), 29, 'skip while paused');
});
const CSV = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2026-01-05 18:00:00,"Legs, heavy",1h 5m,"Squat (Barbell)",1,100,5,0,0,"","",
2026-01-05 18:00:00,"Legs, heavy",1h 5m,"Squat (Barbell)",Rest Timer,0,0,0,90,"","",
2026-01-05 18:00:00,"Legs, heavy",1h 5m,"Plank",1,0,0,0,60,"","",
2026-01-12 18:00:00,"Legs, heavy",50m,"Squat (Barbell)",1,105,5,0,0,"says ""hi""","",
2026-01-12 18:00:00,"Legs, heavy",50m,"Push Up",1,0,15,0,0,"","",
2026-01-13 08:00:00,"Cardio",30m,"Running (Treadmill)",1,0,0,2.5,1500,"","",
nonsense,"x",1m,"y",1,1,1,0,0,"","",`;
test("Strong's export", () => {
  const got = W.parseStrong(CSV, 'metric');
  eq([got.sessions.length, got.bad], [3, 1]);
  eq(got.sessions[0], { id: `strong-${at('2026-01-05 18:00')}`, type: 'strength', name: 'Legs, heavy', start: at('2026-01-05 18:00'), end: at('2026-01-05 19:05'), entries: [{ ex: 'Squat (Barbell)', sets: [{ kg: 100, reps: 5 }] }, { ex: 'Plank', sets: [{ secs: 60 }] }] });
  eq([got.sessions[2].type, got.sessions[2].km, got.sessions[2].end - got.sessions[2].start], ['cardio', 2.5, 1500000]);
  eq(got.kinds, { 'Squat (Barbell)': 'weight', Plank: 'time', 'Push Up': 'body', 'Running (Treadmill)': 'time' });
  eq(W.routinesFrom(got.sessions).map((r) => [r.name, r.items]), [['Legs, heavy', [{ ex: 'Squat (Barbell)', sets: 1 }, { ex: 'Push Up', sets: 1 }]]]);
  eq(W.parseStrong(CSV, 'imperial').sessions[0].entries[0].sets[0].kg, 45.3592);
  eq(W.parseStrong('a,b\n1,2', 'metric'), null);
});
test('semicolon files and a unit column', () => {
  const got = W.parseStrong('Date;Workout Name;Exercise Name;Set Order;Weight;Weight Unit;Reps\n2026-01-05 18:00:00;A;Row;1;22,5;kg;8', 'imperial');
  eq(got.sessions[0].entries[0].sets[0], { kg: 22.5, reps: 8 });
});
const row = (type, from, to, v, unit, src = 'Watch') => `${type}|2026-12-27T${from}:00-06:00|2026-12-27T${to}:00-06:00|${v}|${unit}|${src}`;
test('Health text in English and Spanish, with odd numbers and units', () => {
  const got = W.parseHealth([row('Heart Rate', '10:00', '10:00', 120, 'count/min'), row('Energía activa', '10:00', '10:01', '4,5', 'kcal'), row('Distancia rara', '10:00', '10:01', 0.1, 'mi'), row('Steps', '10:00', '10:05', '1,204', 'count'), row('Mystery', '10:00', '10:05', 3, 'count'), 'junk', 'Steps|yesterday|today|3|count|x'].join('\n'));
  eq(got.samples.map((s) => [s.k, W.round(s.v, 3)]), [['hr', 120], ['kcal', 4.5], ['km', 0.161], ['steps', 1204]]);
  eq([got.unknown, got.bad, got.badDates], [['mystery'], 1, 1]);
  eq(W.parseHealth(row('Mystery', '10:00', '10:05', 3, 'count'), { mystery: 'steps' }).samples.length, 1);
});
test('iPhone and Watch steps are not added together', () => {
  const got = W.parseHealth([row('Steps', '10:00', '10:05', 500, 'count'), row('Steps', '10:00', '10:06', 480, 'count', 'iPhone'), row('Steps', '12:00', '12:05', 200, 'count', 'iPhone')].join('\n'));
  eq(Object.values(W.daily(got.samples))[0].steps, 700);
  eq(W.mergeDays({ a: { steps: 900, km: 1, kcal: 5 } }, { a: { steps: 700, km: 2, kcal: 5 } }), { a: { steps: 900, km: 2, kcal: 5 } });
});
test('numbers during a session, and finding an unlogged walk', () => {
  const lines = [];
  for (let m = 0; m < 20; m++) lines.push(row('Walking + Running Distance', `17:${String(m).padStart(2, '0')}`, `17:${String(m + 1).padStart(2, '0')}`, 0.08, 'km'), row('Heart Rate', `17:${String(m).padStart(2, '0')}`, `17:${String(m).padStart(2, '0')}`, 100 + m, 'count/min'));
  lines.push(row('Walking + Running Distance', '19:00', '19:02', 0.1, 'km'));
  const s = W.parseHealth(lines.join('\n')).samples;
  const from = at('2026-12-27T17:00:00-06:00');
  eq(W.during(s, from, from + 10 * W.MIN), { hr: 105, hrMax: 110, km: 0.8 });
  const walks = W.findWalks(s, []);
  eq(walks.map((w) => [w.end - w.start, w.km, w.hr]), [[20 * W.MIN, 1.6, 110]]);
  eq(W.findWalks(s, [{ start: from + W.MIN, end: from + 2 * W.MIN }]), []);
  eq(W.findWalks(s, [], [{ start: from, end: from + W.MIN }]), []);
});
test('saved data round trip, and damaged data', () => {
  const d = W.blank();
  d.sessions = [{ ...lift('2026-12-01', [{ kg: 40, reps: 8 }]), hr: 120 }];
  d.routines = L.starters();
  eq(W.clean(JSON.parse(JSON.stringify(d))), d);
  eq(W.clean({ pack: 2, sessions: [null, { type: 'x' }, { type: 'yoga', start: 5, end: 1 }], routines: [{ type: 'yoga', name: 'x' }], days: { '../x': {} }, active: { kind: 'player', type: 'yoga', start: 5 } }), W.blank());
});
test('starter routines are valid and have no duplicate ids', () => {
  const all = L.starters();
  eq(new Set(all.map((r) => r.id)).size, all.length);
  for (const r of all) if (r.type === 'strength') for (const i of r.items) if (!L.EXERCISES.some((e) => e.name === i.ex)) throw new Error(`${i.ex} isn't in the library`);
});

test('Warrior II starts on the left, everything else on the right', () => {
  const sides = (name) => W.buildSteps({ items: [{ name, mode: 'breaths', n: 5, sides: true }], ready: 0 }).filter((s) => s.phase === 'work').map((s) => s.side);
  eq(sides('Virabhadrasana II'), ['Left side', 'Right side']);
  eq(sides('Virabhadrasana I'), ['Right side', 'Left side']);
});
test('every Ashtanga pose in the starter routines is in the guide', () => {
  const missing = L.starters().filter((r) => r.type === 'yoga').flatMap((r) => r.items).map((i) => i.name).filter((n) => !P.find(n));
  eq(missing, []);
  eq([P.find('downhill skiing'), P.find('Pigeon')], [null, null]);
});
test('the guide is complete: every pose has a drawing, and no number in it is broken', () => {
  eq(P.SECTIONS.flatMap((s) => s[1]).length, P.names.length);
  for (const n of P.names) if (!P.ART.includes(P.info(n).art)) throw new Error(`${n} has no drawing`);
  for (const f of Object.values(P.FLOWS)) for (const [art] of f) if (!P.ART.includes(art)) throw new Error(`no drawing ${art}`);
  for (const a of P.ART) if (/NaN|undefined|Infinity/.test(P.draw(a).outerHTML)) throw new Error(`${a} is broken`);
  eq(Object.values(P.FLOWS).map((f) => f.length - 1), [9, 17]);
});

test('a side kept with a move, and web links only', () => {
  const r = W.cleanRoutine({ type: 'stretch', name: 'x', link: 'https://www.youtube.com/watch?v=abc', items: [{ name: 'Low lunge', mode: 'time', n: 20, side: 'left' }, { name: 'Pigeon', n: 20, side: 'up' }] });
  eq([r.items[0].side, 'side' in r.items[1], r.link], ['left', false, 'https://www.youtube.com/watch?v=abc']);
  eq(W.buildSteps({ ...r, ready: 0, gap: 0 }).map((s) => s.side), ['Left side', '']);
  eq('link' in W.cleanRoutine({ type: 'yoga', name: 'x', link: 'javascript:alert(1)', items: [{ name: 'a' }] }), false);
});
test('stretching minutes are counted for each leg', () => {
  const t = (name, more) => ({ name, mode: 'time', n: 60, ...more });
  eq(F.dose([t('Half split', { sides: true })]).ham, { secs: 60, holds: 1 });
  eq(F.dose([t('Half split', { side: 'right' }), t('Half split', { side: 'left' })]).ham, { secs: 60, holds: 1 });
  eq(F.dose([t('Front split', { sides: true })]), { ham: { secs: 60, holds: 1 }, hip: { secs: 60, holds: 1 } });
  eq(F.dose([t('Hug your knees'), t('Rest')]), {});
  for (const m of F.BANK) if (JSON.stringify(F.areasOf(m.name)) !== JSON.stringify(m.areas)) throw new Error(`${m.name}: ${F.areasOf(m.name)}`);
});
test('every program fits its minutes, stays near 10 minutes a muscle and includes the goal pose', () => {
  const sets = [['front'], ['middle'], ['back'], ['full'], ['front', 'middle'], ['front', 'middle', 'back', 'full']];
  for (const goals of sets) for (const n of [1, 2, 3, 5, 7]) for (const mins of [10, 20, 30, 45]) {
    const p = F.build({ goals, days: [0, 1, 2, 3, 4, 5, 6].slice(0, n), mins }, 1e12);
    const tag = `${goals} ${n}x${mins}`;
    if (p.sessions.length !== n || new Set(p.sessions.map((s) => s.name)).size !== n) throw new Error(`${tag}: sessions`);
    for (const s of p.sessions) {
      if (W.totalSecs(W.buildSteps(s)) > mins * 60 + 15) throw new Error(`${tag}: too long`);
      if (s.items.length < (mins < 15 ? 4 : 5)) throw new Error(`${tag}: only ${s.items.length} moves`);
    }
    const d = F.sum(p.sessions.map((s) => F.dose(s.items)));
    for (const a of F.areasFor(goals)) if (d[a] && d[a].secs > F.WEEKLY * 1.7) throw new Error(`${tag}: ${a} ${d[a].secs}`);
    if (goals.length === 1 && F.GOALS[goals[0]].pose && !p.sessions[0].items.some((i) => i.name === F.GOALS[goals[0]].pose)) throw new Error(`${tag}: no goal pose`);
  }
});
test('a program keeps your own routines, survives saving, and follows the week', () => {
  const own = W.cleanRoutine({ id: 'mine', type: 'stretch', name: 'Mine', items: [{ name: 'Half split', mode: 'time', n: 300, sides: true }] });
  const p = F.build({ goals: ['front'], days: [0, 2, 4], mins: 20, mine: [own] }, at('2026-12-21T09:00:00'));
  eq(p.sessions.filter((s) => s.ref === 'mine').length, 1);
  const alone = F.build({ goals: ['front'], days: [0, 2, 4], mins: 20 }, 1e12);
  const ham = (x) => F.sum(x.sessions.filter((s) => !s.ref).map((s) => F.dose(s.items))).ham.secs / x.sessions.filter((s) => !s.ref).length;
  if (!(ham(p) < ham(alone))) throw new Error('own routine was not counted');
  const d = { ...W.blank(), plan: p };
  const tidy = (x) => (Array.isArray(x) ? x.map(tidy) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, tidy(x[k])])) : x);
  eq(tidy(W.clean(JSON.parse(JSON.stringify(d))).plan), tidy(p));
  eq(W.clean({ plan: { goals: ['front'], sessions: [{ day: 9 }] } }).plan, null);
  const did = (day) => ({ type: 'stretch', name: p.sessions[0].name, start: at(`${day}T18:00:00`) });
  eq(F.status(p, [did('2026-12-21')], '2026-12-23'), { done: [true, false, false], next: 1 });
  eq(F.status(p, [did('2026-12-21')], '2026-12-28').next, 0);
});
test('skating: one tap a set, drills explained, and feet swap with the direction', () => {
  const p = W.player(W.buildSteps({ items: [{ name: 'Half turns', mode: 'reps', n: 5 }, { name: 'Loop', mode: 'reps', n: 3 }], ready: 0 }), 0);
  W.did(p, 1); W.back(p, 2); W.did(p, 3);
  eq([W.didTotal(p), p.i], [5, 1]);
  W.skip(p, 4);
  eq(W.didTotal(p), 5);
  const S = window.Skate;
  eq([S.words('{Take} to {land}, {way}', 'left'), S.words('{Take} to {land}, {way}', 'right')], ['Left to right, left', 'Right to left, right']);
  eq([S.find('Half turns, the other way').other, S.find('Full turn, hop out').other, S.find('Plank')], [true, false, null]);
  const skate = L.starters().filter((r) => r.type === 'skate');
  eq(skate.map((r) => r.name), S.PATH.map((x) => x[0]));
  for (const r of skate) for (const i of r.items) if (i.mode === 'reps' && !S.find(i.name)) throw new Error(`${i.name} isn't explained`);
  for (const [k, d] of Object.entries(S.DRILLS)) if (!P.ART.includes(d[0]) || d[2].some((x) => /[{}]/.test(S.words(x, 'left')))) throw new Error(k);
});

const failed = results.filter((r) => !r[0]).length;
document.getElementById('summary').textContent = failed ? `${failed} of ${results.length} failed` : `All ${results.length} passed`;
for (const [ok, name] of results) { const li = document.createElement('li'); li.textContent = name; if (!ok) li.className = 'fail'; document.getElementById('results').append(li); }