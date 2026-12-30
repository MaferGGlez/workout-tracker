// All the workout logic. No screen code and no storage in here, so it can be tested alone.
(function (root) {
  'use strict';

  const MIN = 60000;
  const LB = 0.45359237;    // kilos in a pound. Weights are always stored in kilos.
  const MILE = 1.609344;    // kilometres in a mile. Distances are always stored in kilometres.
  const TYPES = ['strength', 'hiit', 'stretch', 'yoga', 'cardio', 'skate', 'turn', 'trick', 'hand'];
  const SKILLS = TYPES.slice(5); // learned step by step
  const SPOTS = ['neck', 'shoulder', 'elbow', 'wrist', 'upper back', 'lower back', 'hip', 'hamstring', 'knee', 'shin', 'ankle', 'foot'];
  const WALK_MIN = 10;      // minutes of steady walking before the app suggests a session
  const WALK_PACE = 0.05;   // km per minute (3 km/h), slower than this isn't a workout
  const WALK_GAP = 3;       // minutes without distance that end a walk

  // ---------- dates ----------
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const midnight = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
  // Weeks start on Monday.
  const weekOf = (key) => { const [y, m, d] = key.split('-').map(Number); return addDays(key, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7)); };

  function parseDate(text) {
    const m = /^(\d{4})-(\d\d)-(\d\d)[T\s]+(\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?\s*(Z|[+-]\d\d:?\d\d)?$/.exec(String(text).trim());
    if (!m) return NaN;
    const [, y, mo, d, h, mi, s = 0, zone] = m;
    if (!zone) return new Date(+y, mo - 1, +d, +h, +mi, +s).getTime();
    let offset = 0;
    if (zone !== 'Z') {
      const digits = zone.slice(1).replace(':', '');
      offset = (zone[0] === '-' ? -1 : 1) * (+digits.slice(0, 2) * 60 + +digits.slice(2));
    }
    return Date.UTC(+y, mo - 1, +d, +h, +mi, +s) - offset * MIN;
  }

  const round = (n, places) => { const k = 10 ** places; return Math.round(n * k) / k; };
  const slug = (name) => String(name).trim().toLowerCase().replace(/\s+/g, ' ');

  // ---------- strength ----------
  // Epley's estimate of the most you could lift once. Unreliable above 12 reps, so it stops there.
  const oneRep = (kg, reps) => (!kg || !reps || reps > 12 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30));

  const setsOf = (session, ex) => (session.entries || []).filter((e) => e.ex === ex).flatMap((e) => e.sets);

  // The sets from the most recent earlier session that had this exercise.
  function lastSets(sessions, ex, before = Infinity) {
    let best = null;
    for (const s of sessions) if (s.start < before && (!best || s.start > best.start) && setsOf(s, ex).length) best = s;
    return best ? setsOf(best, ex) : [];
  }

  // What each kind of exercise can hold a record in. Bigger is better for all of them.
  const MEASURES = {
    weight: { kg: (s) => (s.reps ? s.kg || 0 : 0), orm: (s) => oneRep(s.kg, s.reps) },
    body: { reps: (s) => s.reps || 0, kg: (s) => (s.reps ? s.kg || 0 : 0) },
    time: { secs: (s) => s.secs || 0, kg: (s) => (s.secs ? s.kg || 0 : 0) },
  };
  const MAIN = { weight: 'kg', body: 'reps', time: 'secs' };

  function bests(sets, kind) {
    const out = {};
    for (const [name, f] of Object.entries(MEASURES[kind])) out[name] = sets.reduce((m, s) => Math.max(m, f(s)), 0);
    return out;
  }

  // Records this set breaks. The first time you do an exercise isn't a record, it's a starting point.
  function broken(set, earlier, kind) {
    if (!earlier.length) return [];
    const old = bests(earlier, kind);
    const now = bests([set], kind);
    return Object.keys(now).filter((k) => old[k] > 0 && now[k] > old[k] + 0.01);
  }

  // A set done one side at a time has right and left. Its reps (or secs) are the weaker side, so a record means both sides did it.
  const split = (s) => s.right != null && s.left != null;
  const whole = (s) => (split(s) ? s.right + s.left : s.reps || 0);
  const sided = (right, left) => ({ right, left, main: right && left ? Math.min(right, left) : right || left });
  // Sets counted the same way, so "20 in total" is never compared with "10 each side". A set where one side sat out is not compared.
  const alike = (sets, each) => sets.filter((s) => (each ? s.right > 0 && s.left > 0 : !split(s)));
  const EACH = /\b(lunges?|split squats?|step[ -]?ups?|dead ?bugs?|bird ?dogs?|side planks?|clam ?shells?|fire hydrants?|donkey kicks?|pistol squats?|cossack squats?|curtsy|copenhagen|single|one[ -]arm(ed)?|one[ -]leg(ged)?|(cable|glute) kickbacks?)\b/i;
  const eachSide = (name, chosen = {}) => { const k = slug(name); return Object.prototype.hasOwnProperty.call(chosen, k) ? chosen[k] : EACH.test(k); };
  const volume = (session) => (session.entries || []).reduce((t, e) => t + e.sets.reduce((v, s) => v + (s.kg || 0) * whole(s), 0), 0);

  // One point per session, oldest first.
  function progress(sessions, ex, kind) {
    return sessions.filter((s) => setsOf(s, ex).length).sort((a, b) => a.start - b.start).map((s) => {
      const sets = setsOf(s, ex);
      return { start: s.start, sets, value: bests(sets, kind)[MAIN[kind]] };
    });
  }

  // ---------- weeks ----------
  function weeks(sessions, today, n) {
    const now = weekOf(today);
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push({ week: addDays(now, -7 * i), count: 0, minutes: 0 });
    const by = Object.fromEntries(out.map((w) => [w.week, w]));
    for (const s of sessions) {
      const w = by[weekOf(dateKey(s.start))];
      if (w) { w.count++; w.minutes += (s.end - s.start) / MIN; }
    }
    return out;
  }

  // Weeks in a row that met the goal. This week only ever adds to it, never breaks it.
  function streak(sessions, today, goal) {
    const count = {};
    for (const s of sessions) { const w = weekOf(dateKey(s.start)); count[w] = (count[w] || 0) + 1; }
    let week = weekOf(today);
    let n = (count[week] || 0) >= goal ? 1 : 0;
    for (;;) {
      week = addDays(week, -7);
      if ((count[week] || 0) < goal) return n;
      n++;
    }
  }

  // ---------- how workouts felt (3 good, 2 okay, 1 rough) ----------
  function feelWeeks(sessions, today, n) {
    const now = weekOf(today);
    const out = Array.from({ length: n }, (_, i) => ({ week: addDays(now, -7 * (n - 1 - i)), feels: [] }));
    const by = Object.fromEntries(out.map((w) => [w.week, w]));
    for (const s of sessions) { const w = s.feel && by[weekOf(dateKey(s.start))]; if (w) w.feels.push(s.feel); }
    for (const w of out) w.feels.sort();
    return out;
  }
  // Compares the latest ratings (up to 3) with the same number just before them. Oldest first; needs at least 4.
  function feelTrend(feels) {
    const k = Math.min(3, Math.floor(feels.length / 2));
    if (k < 2) return null;
    const sum = (a) => a.reduce((t, v) => t + v, 0);
    const change = sum(feels.slice(-k)) - sum(feels.slice(-2 * k, -k));
    return change >= 2 ? 'better' : change <= -2 ? 'harder' : 'same'; // one odd day is not a trend
  }
  // The same workout every time you rated it, latest workout first.
  function feelGroups(sessions) {
    const by = new Map();
    for (const s of [...sessions].sort((a, b) => b.start - a.start)) {
      if (!s.feel) continue;
      const key = `${s.type} ${slug(s.name)}`;
      if (!by.has(key)) by.set(key, { type: s.type, name: s.name, feels: [] });
      by.get(key).feels.unshift(s.feel);
    }
    return [...by.values()].map((g) => ({ ...g, trend: feelTrend(g.feels) }));
  }
  // Places that hurt in the last 8 weeks, latest first. recent counts the last 4 weeks.
  function hurts(sessions, now) {
    const by = {};
    for (const s of [...sessions].sort((a, b) => b.start - a.start)) {
      if (now - s.start > 56 * 864e5) continue;
      for (const spot of s.hurt || []) {
        const x = by[spot] || (by[spot] = { spot, times: 0, recent: 0, last: s.start, sessions: [] });
        x.times++; x.sessions.push(s);
        if (now - s.start <= 28 * 864e5) x.recent++;
      }
    }
    return Object.values(by).sort((a, b) => b.last - a.last);
  }

  // ---------- timed routines (HIIT, stretching, yoga) ----------
  // Practice starts on the right, except Warrior II, which follows on from the left side of Warrior I.
  const leftFirst = (name) => /^virabhadrasana (ii|b|2)$/i.test(name.trim());

  const sidesOf = (it) => (it.sides ? (leftFirst(it.name) ? ['Left side', 'Right side'] : ['Right side', 'Left side']) : it.side === 'right' ? ['Right side'] : it.side === 'left' ? ['Left side'] : ['']);

  // Turns a routine into a flat list of steps. phase: ready, work, gap (between moves), rest (between rounds).
  function buildSteps(routine, breath = 5) {
    const work = [];
    const rounds = Math.max(1, routine.rounds || 1);
    for (let r = 1; r <= rounds; r++) {
      for (const it of routine.items) {
        for (const side of sidesOf(it)) {
          work.push({
            phase: 'work', name: it.name, side, round: r, mode: it.mode, n: it.n,
            secs: it.mode === 'reps' ? 0 : it.mode === 'breaths' ? it.n * breath : it.n,
          });
        }
      }
    }
    const steps = [{ phase: 'ready', secs: routine.ready == null ? 10 : routine.ready }];
    work.forEach((w, i) => {
      const prev = work[i - 1];
      if (prev) steps.push(prev.round !== w.round ? { phase: 'rest', secs: routine.rest || 0 } : { phase: 'gap', secs: routine.gap || 0 });
      steps.push(w);
    });
    return steps.filter((s) => s.phase === 'work' || s.secs > 0);
  }

  // "Leg kicks, 10 times" was once a timer. Now it is a move you count.
  function countMoves(r) {
    if (r.type !== 'stretch') return r;
    return { ...r, items: r.items.map((it) => {
      const m = it.mode === 'time' && /^(.+?),? (\d{1,3}) (times|reps)$/i.exec(it.name);
      return m && +m[2] > 0 ? { ...it, name: m[1], mode: 'reps', n: +m[2] } : it;
    }) };
  }

  // A guess for counted moves (30 seconds a rep suits a sun salutation).
  const totalSecs = (steps, rep = 30) => steps.reduce((t, s) => t + (s.mode === 'reps' ? s.n * rep : s.secs), 0);

  // The player runs on the clock, not on ticks, so it stays right if the phone sleeps for a moment.
  const player = (steps, now) => ({ steps, i: 0, t0: now, pausedAt: null, reps: 0, done: 0 });
  const finished = (p) => p.i >= p.steps.length;
  const counted = (step) => step.mode === 'reps';
  const elapsed = (p, now) => (p.pausedAt == null ? now : p.pausedAt) - p.t0;
  const left = (p, now) => (finished(p) || counted(p.steps[p.i]) ? 0 : Math.max(0, p.steps[p.i].secs - elapsed(p, now) / 1000));

  function next(p, at) {
    if (finished(p)) return;
    if (p.steps[p.i].phase === 'work') p.done++;
    p.i++;
    p.reps = 0;
    p.t0 = at;
    if (p.pausedAt != null) p.pausedAt = at;
  }
  // Moves past every timed step that has run out. Returns true if the step changed.
  function tick(p, now) {
    const from = p.i;
    while (p.pausedAt == null && !finished(p) && !counted(p.steps[p.i]) && now - p.t0 >= p.steps[p.i].secs * 1000) {
      next(p, p.t0 + p.steps[p.i].secs * 1000);
    }
    return p.i !== from;
  }
  function tap(p, now) {
    if (finished(p) || !counted(p.steps[p.i])) return;
    p.reps++;
    if (p.reps >= p.steps[p.i].n) next(p, now);
  }
  // One tap for the whole set, for moves where you can't reach the phone each time. Keeps the count by step, so going back can't count twice.
  function did(p, now) {
    if (finished(p) || !counted(p.steps[p.i])) return;
    p.sets = { ...p.sets, [p.i]: p.steps[p.i].n };
    next(p, now);
  }
  const didTotal = (p) => Object.values(p.sets || {}).reduce((t, n) => t + n, 0);
  function skip(p, now) {
    if (finished(p)) return;
    const done = p.done;
    next(p, now);
    p.done = done; // skipped moves don't count as done
  }
  // Restarts this step, or goes to the previous move if it only just started.
  function back(p, now) {
    if (elapsed(p, now) < 3000 && p.reps === 0 && p.i > 0) {
      let i = p.i - 1;
      while (i > 0 && p.steps[i].phase !== 'work') i--;
      if (p.steps[i].phase === 'work' && p.done > 0) p.done--;
      p.i = i;
    }
    p.reps = 0;
    p.t0 = now;
    if (p.pausedAt != null) p.pausedAt = now;
  }
  function pause(p, now) {
    if (p.pausedAt == null) p.pausedAt = now;
    else { p.t0 += now - p.pausedAt; p.pausedAt = null; }
  }

  // ---------- Strong's CSV ----------
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.slice(0, text.indexOf('\n') < 0 ? undefined : text.indexOf('\n'));
    const cut = first.split(';').length > first.split(',').length ? ';' : ',';
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === cut) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }

  function number(text) {
    let t = String(text == null ? '' : text).replace(/[\s\u00a0]/g, '');
    if (t.includes(',') && t.includes('.')) t = t.replace(/,/g, '');
    else t = t.replace(',', '.');
    const n = parseFloat(t);
    return Number.isFinite(n) ? n : 0;
  }

  function duration(text) {
    const t = String(text || '').trim();
    if (/^\d+(\.\d+)?$/.test(t)) return +t; // plain seconds
    const part = (letter) => { const m = new RegExp(`(\\d+)\\s*${letter}`, 'i').exec(t); return m ? +m[1] : 0; };
    return part('h') * 3600 + part('m') * 60 + part('s');
  }

  // units: 'metric' or 'imperial', used when the file doesn't say.
  function parseStrong(text, units) {
    const rows = parseCSV(text);
    const head = (rows.shift() || []).map((c) => c.trim().toLowerCase());
    const col = (...names) => head.findIndex((c) => names.some((n) => c === n || c.startsWith(`${n} (`)));
    const at = {
      date: col('date'), name: col('workout name'), dur: col('duration', 'workout duration'), ex: col('exercise name'),
      order: col('set order'), kg: col('weight'), kgUnit: col('weight unit'), reps: col('reps'), km: col('distance', 'distance (meters)'), kmUnit: col('distance unit'), secs: col('seconds'),
    };
    if (at.date < 0 || at.ex < 0 || at.reps < 0) return null;
    const pounds = (r) => { const u = (at.kgUnit >= 0 && r[at.kgUnit]) || head[at.kg] || ''; return /lb/i.test(u) || (!/kg/i.test(u) && units === 'imperial'); };
    const toKm = (r) => {
      const u = ((at.kmUnit >= 0 && r[at.kmUnit]) || (head[at.km] || '').replace('distance', '')).toLowerCase();
      const v = number(r[at.km]);
      if (/km|kilo/.test(u)) return v;
      if (/mi/.test(u)) return v * MILE;
      if (/met|\bm\b/.test(u)) return v / 1000;
      return units === 'imperial' ? v * MILE : v;
    };
    const found = new Map();
    const kinds = {};
    let bad = 0;
    for (const r of rows) {
      if (/rest|note/i.test(r[at.order] || '')) continue;
      const start = parseDate(r[at.date]);
      const name = (r[at.ex] || '').trim();
      if (!Number.isFinite(start) || !name) { bad++; continue; }
      const title = (r[at.name] || '').trim() || 'Workout';
      const id = `strong-${start}`;
      if (!found.has(id)) found.set(id, { id, type: 'strength', name: title, start, end: start + Math.max(60, duration(r[at.dur])) * 1000, entries: [] });
      const s = found.get(id);
      const set = {};
      const kg = at.kg < 0 ? 0 : number(r[at.kg]) * (pounds(r) ? LB : 1);
      const reps = Math.round(number(r[at.reps]));
      const secs = at.secs < 0 ? 0 : Math.round(number(r[at.secs]));
      const km = at.km < 0 ? 0 : toKm(r);
      if (kg > 0) set.kg = round(kg, 4);
      if (reps > 0) set.reps = reps;
      if (secs > 0) set.secs = secs;
      if (km > 0) set.km = round(km, 3);
      if (!reps && !secs && !km) continue;
      const kind = reps ? (kg > 0 ? 'weight' : 'body') : 'time';
      if (!kinds[name] || kind === 'weight') kinds[name] = kind;
      let entry = s.entries.find((e) => e.ex === name);
      if (!entry) s.entries.push(entry = { ex: name, sets: [] });
      entry.sets.push(set);
    }
    const sessions = [...found.values()].filter((s) => s.entries.length);
    for (const s of sessions) {
      const all = s.entries.flatMap((e) => e.sets);
      if (all.every((x) => x.km)) { // nothing but distance: it was a run or a treadmill walk
        s.type = 'cardio';
        s.km = round(all.reduce((t, x) => t + x.km, 0), 3);
        const secs = all.reduce((t, x) => t + (x.secs || 0), 0);
        if (secs) s.end = s.start + secs * 1000;
        s.name = s.entries[0].ex;
        delete s.entries;
      } else for (const x of all) delete x.km;
    }
    return { sessions, kinds, bad };
  }

  // Your usual workouts, rebuilt from the latest time you did each one.
  function routinesFrom(sessions) {
    const latest = new Map();
    const times = {};
    for (const s of sessions) {
      if (s.type !== 'strength') continue;
      times[s.name] = (times[s.name] || 0) + 1;
      if (!latest.has(s.name) || latest.get(s.name).start < s.start) latest.set(s.name, s);
    }
    return [...latest.values()].filter((s) => times[s.name] > 1).sort((a, b) => b.start - a.start).map((s) => ({
      type: 'strength', name: s.name, items: s.entries.map((e) => ({ ex: e.ex, sets: e.sets.length })),
    }));
  }

  // ---------- the Health shortcut's text ----------
  // One sample per line: Type|Start|End|Value|Unit|Source
  const WORDS = {
    hr: ['heart rate', 'frecuencia cardiaca', 'ritmo cardiaco'],
    kcal: ['active energy', 'active energy burned', 'active calories', 'energia activa', 'energia activa quemada', 'calorias activas'],
    km: ['walking + running distance', 'walking running distance', 'distancia a pie y corriendo', 'distancia caminando y corriendo', 'distancia caminando + corriendo', 'distancia al caminar y correr'],
    steps: ['steps', 'step count', 'pasos', 'numero de pasos'],
  };
  const LOOKUP = {};
  for (const k in WORDS) for (const w of WORDS[k]) LOOKUP[w] = k;
  const tidy = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  function kindOf(type, unit, custom) {
    const t = tidy(type);
    if (custom && Object.prototype.hasOwnProperty.call(custom, t)) return custom[t];
    if (LOOKUP[t]) return LOOKUP[t];
    const u = tidy(unit);
    if (/^(count\/min|bpm|lpm|ppm)$/.test(u)) return 'hr';
    if (/^(k?cal|kj)$/.test(u)) return 'kcal';
    if (/^(km|mi|m|ft|yd)$/.test(u)) return 'km';
    if (/^(steps?|pasos?)$/.test(u)) return 'steps';
    return null;
  }

  const KM = { km: 1, mi: MILE, m: 0.001, ft: 0.0003048, yd: 0.0009144 };

  function parseHealth(text, custom) {
    const out = { samples: [], unknown: [], bad: 0, badDates: 0 };
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const [type, a, b, value, unit = '', source = ''] = line.split('|').map((c) => c.trim());
      if (value == null) { out.bad++; continue; }
      const start = parseDate(a);
      const end = parseDate(b);
      if (!Number.isFinite(start) || !(end >= start)) { out.badDates++; continue; }
      const kind = kindOf(type, unit, custom);
      if (!kind) { if (!out.unknown.includes(tidy(type))) out.unknown.push(tidy(type)); continue; }
      let v = kind === 'steps' ? number(value.replace(/[.,](?=\d{3}\b)/g, '')) : number(value);
      if (kind === 'km') v *= KM[tidy(unit)] || 1;
      if (kind === 'kcal' && tidy(unit) === 'kj') v /= 4.184;
      if (!(v > 0)) continue;
      out.samples.push({ k: kind, start, end, v, src: source });
    }
    return out;
  }

  // iPhone and Watch both count the same steps, so never add two devices together: use whichever saw more.
  const most = (bySource) => Math.max(0, ...Object.values(bySource));

  function daily(samples) {
    const hours = {};
    for (const s of samples) {
      if (s.k === 'hr') continue;
      const mid = (s.start + s.end) / 2;
      const key = `${dateKey(mid)} ${new Date(mid).getHours()} ${s.k}`;
      const h = hours[key] || (hours[key] = {});
      h[s.src] = (h[s.src] || 0) + s.v;
    }
    const days = {};
    for (const [key, by] of Object.entries(hours)) {
      const [date, , k] = key.split(' ');
      const d = days[date] || (days[date] = { steps: 0, km: 0, kcal: 0 });
      d[k] += most(by);
    }
    for (const d of Object.values(days)) { d.steps = Math.round(d.steps); d.kcal = Math.round(d.kcal); d.km = round(d.km, 2); }
    return days;
  }

  // An export can start halfway through a day, so a later import never lowers a day's numbers.
  function mergeDays(old, fresh) {
    const out = { ...old };
    for (const [k, d] of Object.entries(fresh)) {
      const o = out[k] || { steps: 0, km: 0, kcal: 0 };
      out[k] = { steps: Math.max(o.steps, d.steps), km: Math.max(o.km, d.km), kcal: Math.max(o.kcal, d.kcal) };
    }
    return out;
  }

  // Heart rate, calories and distance during one session.
  function during(samples, start, end) {
    const beats = [];
    const sums = { kcal: {}, km: {} };
    for (const s of samples) {
      if (s.k === 'hr') { if (s.start >= start && s.start <= end) beats.push(s.v); continue; }
      if (s.k === 'steps') continue;
      const span = Math.max(1, s.end - s.start);
      const shared = Math.min(s.end, end) - Math.max(s.start, start);
      const part = s.end === s.start ? (s.start >= start && s.start <= end ? 1 : 0) : Math.max(0, shared) / span;
      if (part) sums[s.k][s.src] = (sums[s.k][s.src] || 0) + s.v * part;
    }
    const out = {};
    if (beats.length) { out.hr = Math.round(beats.reduce((a, b) => a + b, 0) / beats.length); out.hrMax = Math.round(Math.max(...beats)); }
    if (most(sums.kcal) >= 1) out.kcal = Math.round(most(sums.kcal));
    if (most(sums.km) >= 0.05) out.km = round(most(sums.km), 2);
    return out;
  }

  const overlaps = (a, b) => a.start < b.end && b.start < a.end;

  // Steady walks or runs that aren't logged yet.
  function findWalks(samples, sessions, dismissed = []) {
    const by = {};
    for (const s of samples) if (s.k === 'km') (by[s.src] || (by[s.src] = [])).push(s);
    const walks = [];
    for (const list of Object.values(by)) {
      list.sort((a, b) => a.start - b.start);
      let w = null;
      const close = () => {
        if (!w) return;
        const min = (w.end - w.start) / MIN;
        if (min >= WALK_MIN && w.km / min >= WALK_PACE) walks.push(w);
      };
      for (const s of list) {
        if (w && s.start - w.end <= WALK_GAP * MIN) { w.end = Math.max(w.end, s.end); w.km += s.v; }
        else { close(); w = { start: s.start, end: s.end, km: s.v }; }
      }
      close();
    }
    walks.sort((a, b) => (b.end - b.start) - (a.end - a.start));
    const kept = [];
    for (const w of walks) {
      if (sessions.some((s) => overlaps(s, w)) || dismissed.some((d) => overlaps(d, w)) || kept.some((k) => overlaps(k, w))) continue;
      kept.push({ ...w, ...during(samples, w.start, w.end), km: round(w.km, 2) });
    }
    return kept.sort((a, b) => a.start - b.start);
  }

  // ---------- saved data ----------
  const blank = () => ({
    v: 1, units: 'metric', goal: 3, breath: 5, rest: 90, sound: 'mix', voice: false, cat: 'Michi',
    routines: [], sessions: [], exercises: [], days: {}, labels: {}, walks: [], dismissed: [], active: null, lastImport: null, spin: 'left', turn: 'right', split: 'right', plan: null, pack: 4, skip: [], sides: {},
  });

  const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const all = (v) => (Array.isArray(v) ? v : []);
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

  function cleanSet(s) {
    const o = {};
    if (num(s.kg, 0.01, 2000)) o.kg = s.kg;
    if (num(s.reps, 1, 10000)) o.reps = Math.round(s.reps);
    if (num(s.secs, 1, 86400)) o.secs = Math.round(s.secs);
    if (num(s.right, 0, 86400) && num(s.left, 0, 86400) && s.right + s.left >= 1) { o.right = Math.round(s.right); o.left = Math.round(s.left); }
    return o;
  }
  function cleanRoutine(r) {
    if (!TYPES.includes(r.type) || r.type === 'cardio' || !text(r.name)) return null;
    const o = { id: text(r.id) || `r${Math.random().toString(36).slice(2)}`, type: r.type, name: text(r.name) };
    if (r.type === 'strength') o.items = list(r.items).filter((i) => text(i.ex)).map((i) => ({ ex: text(i.ex), sets: num(i.sets, 1, 30) ? Math.round(i.sets) : 3 }));
    else {
      o.items = list(r.items).filter((i) => text(i.name)).map((i) => ({
        name: text(i.name), mode: ['time', 'reps', 'breaths'].includes(i.mode) ? i.mode : 'time', n: num(i.n, 1, 7200) ? Math.round(i.n) : 30, sides: !!i.sides,
        ...(!i.sides && ['right', 'left'].includes(i.side) ? { side: i.side } : {}),
      }));
      for (const [k, def, hi] of [['rounds', 1, 99], ['gap', 0, 600], ['rest', 0, 600], ['ready', 10, 120]]) o[k] = num(r[k], k === 'rounds' ? 1 : 0, hi) ? Math.round(r[k]) : def;
    }
    if (link(r.link)) o.link = link(r.link);
    return o.items.length ? o : null;
  }
  // Only ordinary web addresses, so a routines file can't carry anything else.
  const link = (v) => (/^https:\/\/[^\s"'<>]+$/i.test(text(v, 300)) ? text(v, 300) : '');

  function cleanPlan(p) {
    if (!p || typeof p !== 'object') return null;
    const goals = all(p.goals).filter((g) => typeof g === 'string' && /^[a-z]{2,12}$/.test(g)).slice(0, 8);
    const sessions = list(p.sessions).map((s) => { const r = num(s.day, 0, 6) && cleanRoutine({ ...s, type: 'stretch' }); return r ? { ...r, day: Math.round(s.day), ...(text(s.ref) ? { ref: text(s.ref) } : {}) } : null; }).filter(Boolean).slice(0, 7);
    if (!goals.length || !sessions.length || !num(p.start, 1, 1e14)) return null;
    return { goals, days: all(p.days).filter((d) => num(d, 0, 6)).map(Math.round), mins: num(p.mins, 5, 90) ? Math.round(p.mins) : 20, mine: all(p.mine).map((x) => text(x)).filter(Boolean), start: p.start, sessions };
  }
  function cleanSession(s) {
    if (!TYPES.includes(s.type) || !num(s.start, 1, 1e14) || !num(s.end, s.start, s.start + 864e5)) return null;
    const o = { id: text(s.id) || `s${s.start}`, type: s.type, name: text(s.name) || 'Workout', start: s.start, end: s.end };
    if (s.type === 'strength') o.entries = list(s.entries).filter((e) => text(e.ex)).map((e) => ({ ex: text(e.ex), sets: list(e.sets).map(cleanSet).filter((x) => x.reps || x.secs) })).filter((e) => e.sets.length);
    if (num(s.km, 0.001, 1000)) o.km = s.km;
    if (num(s.count, 1, 100000)) o.count = Math.round(s.count);
    if (num(s.hr, 20, 260)) o.hr = s.hr;
    if (num(s.hrMax, 20, 260)) o.hrMax = s.hrMax;
    if (num(s.kcal, 1, 20000)) o.kcal = s.kcal;
    if (num(s.records, 1, 1000)) o.records = Math.round(s.records);
    if (num(s.feel, 1, 3)) o.feel = Math.round(s.feel);
    if (text(s.note, 500)) o.note = text(s.note, 500);
    if (SPOTS.some((k) => all(s.hurt).includes(k))) o.hurt = SPOTS.filter((k) => s.hurt.includes(k));
    return o;
  }

  // Accepts only the shape this app writes, so a damaged backup can't break it.
  function clean(raw) {
    const o = blank();
    if (!raw || typeof raw !== 'object') return o;
    if (raw.units === 'imperial') o.units = 'imperial';
    if (raw.sound === 'loud' || raw.sound === 'off') o.sound = raw.sound;
    o.voice = raw.voice === true;
    if (raw.spin === 'right') o.spin = 'right';
    if (raw.turn === 'left') o.turn = 'left';
    if (raw.split === 'left') o.split = 'left';
    o.plan = cleanPlan(raw.plan);
    o.pack = num(raw.pack, 1, 4) ? Math.round(raw.pack) : 1; // which starter routines this phone already has
    if (text(raw.cat, 20)) o.cat = text(raw.cat, 20);
    if (num(raw.goal, 1, 14)) o.goal = Math.round(raw.goal);
    if (num(raw.breath, 2, 15)) o.breath = raw.breath;
    if (num(raw.rest, 0, 900)) o.rest = Math.round(raw.rest);
    if (num(raw.lastImport, 1, 1e14)) o.lastImport = raw.lastImport;
    o.routines = list(raw.routines).map(cleanRoutine).filter(Boolean);
    const seen = new Set();
    o.sessions = list(raw.sessions).map(cleanSession).filter((s) => s && !seen.has(s.id) && seen.add(s.id)).sort((a, b) => b.start - a.start);
    o.exercises = list(raw.exercises).filter((e) => text(e.name) && MAIN[e.kind]).map((e) => ({ name: text(e.name), kind: e.kind }));
    for (const [k, v] of Object.entries(raw.sides || {})) if (text(k) && typeof v === 'boolean') o.sides[text(k)] = v; // exercises you chose to count per side, or not
    for (const [k, v] of Object.entries(raw.labels || {})) if (WORDS[v]) o.labels[text(k)] = v;
    for (const [k, d] of Object.entries(raw.days || {})) {
      if (/^\d{4}-\d\d-\d\d$/.test(k) && d) o.days[k] = { steps: num(d.steps, 0, 1e6) ? d.steps : 0, km: num(d.km, 0, 1000) ? d.km : 0, kcal: num(d.kcal, 0, 50000) ? d.kcal : 0 };
    }
    const span = (w) => num(w.start, 1, 1e14) && num(w.end, w.start, w.start + 864e5);
    o.walks = list(raw.walks).filter((w) => span(w) && num(w.km, 0, 1000));
    o.skip = all(raw.skip).map((x) => text(x)).filter(Boolean).slice(0, 100); // kinds of Health workout left out last time
    o.dismissed = list(raw.dismissed).filter(span).map((w) => ({ start: w.start, end: w.end })).slice(-200);
    const a = raw.active;
    if (a && ['strength', 'player', 'counter', 'clock'].includes(a.kind) && TYPES.includes(a.type) && num(a.start, 1, 1e14)) {
      const ok = a.kind === 'strength' ? Array.isArray(a.entries) && a.entries.every((e) => e && text(e.ex) && Array.isArray(e.sets))
        : a.kind === 'player' ? a.player && Array.isArray(a.player.steps) && num(a.player.i, 0, a.player.steps.length) && num(a.player.t0, 1, 1e14) : true;
      if (ok) o.active = a;
    }
    return o;
  }

  root.Workout = {
    MIN, LB, MILE, TYPES, SKILLS, SPOTS, MAIN, dateKey, midnight, addDays, weekOf, parseDate, round, slug, number,
    oneRep, setsOf, lastSets, bests, broken, volume, split, whole, sided, alike, eachSide, progress, weeks, streak, feelWeeks, feelTrend, feelGroups, hurts,
    buildSteps, countMoves, totalSecs, player, finished, counted, elapsed, left, tick, tap, did, didTotal, skip, back, pause,
    parseCSV, duration, parseStrong, routinesFrom,
    kindOf, parseHealth, daily, mergeDays, during, findWalks, overlaps, blank, clean, cleanRoutine,
  };
})(window);
