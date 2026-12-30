// Everything that happens during a workout.
(function (root) {
  'use strict';
  const W = root.Workout;
  const L = root.Library;
  const App = root.App;
  const { h, s, btn, round, icon, clock } = App;
  const live = () => App.data.active;

  // ---------- sound, voice and keeping the screen on ----------
  let ctx = null;
  const Sound = App.Sound = {
    // Must first run from a tap, or the iPhone keeps it silent.
    wake() {
      if (App.data.sound === 'off') return;
      try {
        // ambient mixes with music but follows the silent switch; playback is the other way round
        if (navigator.audioSession) navigator.audioSession.type = App.data.sound === 'loud' ? 'playback' : 'ambient';
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
      } catch { ctx = null; }
    },
    beep(freq, secs = 0.14, wait = 0) {
      if (!ctx || App.data.sound === 'off' || ctx.state !== 'running') return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + wait;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + secs + 0.02);
    },
    tick: () => Sound.beep(660, 0.1),
    go: () => Sound.beep(1046, 0.35),
    rest: () => Sound.beep(523, 0.35),
    end: () => [523, 659, 784, 1046].forEach((f, i) => Sound.beep(f, 0.28, i * 0.14)),
    speak(text) {
      if (!App.data.voice || !window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en';
      speechSynthesis.speak(u);
    },
  };

  let lock = null;
  async function stayAwake() {
    if (!navigator.wakeLock || lock || document.hidden) return;
    try {
      const got = await navigator.wakeLock.request('screen');
      if (!live()) { got.release(); return; }
      lock = got;
      lock.addEventListener('release', () => { lock = null; });
    } catch { /* low power mode can refuse */ }
  }
  const sleepAgain = () => { if (lock) lock.release().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && live()) { stayAwake(); if (ctx) Sound.wake(); } });

  // ---------- starting ----------
  function begin(a) {
    const start = () => {
      App.data.active = { start: Date.now(), ...a };
      App.save();
      Sound.wake();
      stayAwake();
      App.go('live');
    };
    if (!live()) { start(); return; }
    App.openSheet('You have a workout open', h('p', {}, `“${live().name}” is still going. Go back to it, or drop it and start this one?`),
      btn('Go back to it', () => App.go('live'), 'main wide'), btn('Drop it and start new', start, 'wide'));
  }
  const blankSet = () => ({});
  App.startRoutine = (r) => {
    if (r.type === 'strength') begin({ kind: 'strength', type: r.type, name: r.name, routine: r.id, entries: r.items.map((i) => ({ ex: i.ex, sets: Array.from({ length: i.sets }, blankSet) })) });
    else startPlayer(r);
  };
  function startPlayer(r) { begin({ kind: 'player', type: r.type, name: r.name, player: W.player(W.buildSteps(r, App.data.breath), Date.now()), line: L.say('ready') }); }
  App.startEmpty = () => begin({ kind: 'strength', type: 'strength', name: 'Workout', entries: [] });
  App.startCounter = (name) => begin({ kind: 'counter', type: 'yoga', name, count: 0, line: L.say('yoga') });
  App.startClock = (type, name) => begin({ kind: 'clock', type, name, line: L.say(App.TYPE[type].say) });

  function end(session) {
    App.data.active = null;
    if (session) App.addSession(session);
    App.save();
    sleepAgain();
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (session) { Sound.end(); App.go('done', { id: session.id, line: L.say(session.end - session.start < 10 * W.MIN ? 'short' : 'done') }); } else App.go('home');
  }
  const drop = () => btn('Throw it away', () => end(null), 'wide danger');
  const base = (a, stop) => ({ id: App.id(), type: a.type, name: a.name, start: a.start, end: Math.max(a.start + 1000, stop) });

  // ---------- strength ----------
  let parts = {}; // the bits of the screen that change every moment

  const kindOf = (e) => App.kind(e.ex);
  function before(entry) { return W.alike([...App.data.sessions.flatMap((x) => W.setsOf(x, entry.ex)), ...live().entries.filter((e) => e.ex === entry.ex).flatMap((e) => e.sets).filter((x) => x.done)], App.eachSide(entry.ex)); }

  // Grey numbers in an empty box: what you did last time, or in the set above.
  function hint(entry, i) {
    const old = W.lastSets(App.data.sessions, entry.ex);
    const above = i > 0 && entry.sets[i - 1].done ? entry.sets[i - 1] : null;
    return old[i] || above || old[old.length - 1] || {};
  }

  // The grey numbers for right and left. Once you type one side, the other suggests the same.
  function greys(set, guess, main) {
    const old = W.split(guess) ? [guess.right, guess.left] : [guess[main] || 0, guess[main] || 0];
    return [set.left != null ? set.left : old[0], set.right != null ? set.right : old[1]];
  }

  function toggleSet(entry, i, inputs) {
    const a = live();
    const set = entry.sets[i];
    const kind = kindOf(entry);
    if (set.done) { delete set.done; delete set.pr; App.save(); App.render(); return; }
    const main = kind === 'time' ? 'secs' : 'reps';
    const guess = hint(entry, i);
    const filled = { ...set };
    if (filled.kg == null && guess.kg) filled.kg = guess.kg;
    if (App.eachSide(entry.ex)) {
      const [right, left] = greys(set, guess, main);
      const got = W.sided(set.right != null ? set.right : right, set.left != null ? set.left : left);
      if (got.main) Object.assign(filled, { right: got.right, left: got.left, [main]: got.main });
    } else if (!filled[main] && guess[main]) filled[main] = guess[main];
    if (!filled[main]) { inputs[1].focus(); App.toast(kind === 'time' ? 'Type the seconds first.' : 'Type your reps first.'); return; }
    const known = W.alike(W.lastSets(App.data.sessions, entry.ex), App.eachSide(entry.ex)).length > 0; // nothing to beat the first time
    const records = known && !(W.split(filled) && !(filled.right && filled.left)) ? W.broken(filled, before(entry), kind) : [];
    Object.assign(set, filled, { done: true });
    if (records.length) set.pr = true;
    if (App.data.rest) a.rest = { end: Date.now() + App.data.rest * 1000, total: App.data.rest, line: L.say('rest') };
    Sound.wake();
    App.save();
    App.render();
    if (records.length) { Sound.end(); App.toast(L.say('record'), 'record'); } else App.toast(L.say('set'));
  }

  function setRow(entry, i) {
    const set = entry.sets[i];
    const kind = kindOf(entry);
    const main = kind === 'time' ? 'secs' : 'reps';
    const guess = hint(entry, i);
    const last = W.lastSets(App.data.sessions, entry.ex)[i];
    const each = App.eachSide(entry.ex);
    const box = (key, label, value, place, read) => h('input', {
      type: 'text', inputmode: key === 'kg' ? 'decimal' : 'numeric', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': `Set ${i + 1}, ${label}`, value, placeholder: place,
      onfocus: (e) => e.target.select(),
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
      oninput: (e) => { const v = read(W.number(e.target.value)); if (v > 0 || (key !== main && e.target.value.trim() === '0')) set[key] = v; else delete set[key]; delete set.pr; if (each) resplit(); App.save(); },
    });
    const inputs = [
      box('kg', App.kgUnit(), set.kg != null ? String(App.showKg(set.kg)) : '', guess.kg ? String(App.showKg(guess.kg)) : kind === 'weight' ? '0' : '+0', App.toKg),
      ...(each ? ['right', 'left'].map((k, j) => box(k, `${k} side, ${kind === 'time' ? 'seconds' : 'reps'}`, set[k] != null ? String(set[k]) : '', String(greys(set, guess, main)[j]), Math.round))
        : [box(main, kind === 'time' ? 'seconds' : 'reps', set[main] ? String(set[main]) : '', guess[main] ? String(guess[main]) : '0', Math.round)]),
    ];
    function resplit() {
      if (set.done) { set.right = set.right || 0; set.left = set.left || 0; set[main] = W.sided(set.right, set.left).main; if (!set[main]) delete set[main]; }
      greys(set, guess, main).forEach((v, j) => { inputs[j + 1].placeholder = String(v); });
    }
    return h('div', { class: `set${each ? ' each' : ''}${set.done ? ' ticked' : ''}`, role: 'group', 'aria-label': `Set ${i + 1}` },
      h('span', { class: 'n' }, set.pr ? h('b', { class: 'pr', title: 'Record' }, '★') : String(i + 1)),
      h('span', { class: 'last' }, last ? App.setText(last, kind) : '–'),
      inputs,
      h('button', { class: 'tick', 'aria-label': `Set ${i + 1} done`, 'aria-pressed': String(!!set.done), onclick: () => toggleSet(entry, i, inputs) }, icon('check')));
  }

  // Remembered for this exercise from now on. Ticked sets keep their numbers.
  function sideSwitch(entry) {
    const each = !App.eachSide(entry.ex);
    const main = kindOf(entry) === 'time' ? 'secs' : 'reps';
    App.data.sides[W.slug(entry.ex)] = each;
    for (const x of live().entries.filter((e) => W.slug(e.ex) === W.slug(entry.ex)).flatMap((e) => e.sets)) {
      delete x.pr;
      if (each) { if (x[main]) x.right = x.left = x[main]; } else { delete x.right; delete x.left; }
    }
  }

  function exerciseMenu(entry) {
    const a = live();
    const at = a.entries.indexOf(entry);
    const change = (f) => () => { f(); App.save(); App.closeSheet(); App.render(); };
    const swap = (to) => change(() => { a.entries.splice(at, 1); a.entries.splice(to, 0, entry); });
    App.openSheet(entry.ex,
      btn(App.eachSide(entry.ex) ? 'Count both sides together' : 'Count right and left', change(() => sideSwitch(entry)), 'wide'),
      at > 0 ? btn('Move up', swap(at - 1), 'wide') : null,
      at < a.entries.length - 1 ? btn('Move down', swap(at + 1), 'wide') : null,
      entry.sets.length > 1 ? btn('Remove the last set', change(() => entry.sets.pop()), 'wide') : null,
      btn('Remove this exercise', change(() => a.entries.splice(at, 1)), 'wide danger'));
  }

  // Pick from the library, or type a new name.
  App.pickExercise = (onpick) => {
    const box = h('div', { class: 'picks' });
    const search = h('input', { type: 'search', placeholder: 'Search or type a new one', 'aria-label': 'Exercise', autocomplete: 'off', oninput: () => list() });
    const pick = (name) => { App.closeSheet(); onpick(name); };
    const used = {};
    for (const x of App.data.sessions) for (const e of x.entries || []) used[e.ex] = (used[e.ex] || 0) + 1;
    function list() {
      const q = W.slug(search.value);
      const all = App.exercises().filter((e) => W.slug(e.name).includes(q));
      const often = q ? [] : all.filter((e) => used[e.name]).sort((x, y) => used[y.name] - used[x.name]).slice(0, 6);
      const groups = new Map(often.length ? [['Your usuals', often]] : []);
      for (const e of all) { if (!groups.has(e.group)) groups.set(e.group, []); groups.get(e.group).push(e); }
      const row = (e) => h('button', { class: 'pick', onclick: () => pick(e.name) }, e.name);
      const fresh = q && !App.exercises().some((e) => W.slug(e.name) === q) ? h('div', { class: 'note stack' }, h('p', {}, `Add “${search.value.trim()}” as a new exercise. How do you count it?`),
        h('div', { class: 'wrap' }, [['weight', 'Weight and reps'], ['body', 'Reps only'], ['time', 'Seconds']].map(([k, t]) => btn(t, () => { const n = search.value.trim().slice(0, 80); App.addExercise(n, k); App.save(); pick(n); })))) : null;
      box.replaceChildren(...[...groups].flatMap(([g, items]) => [h('h3', {}, g), ...items.map(row)]), ...(fresh ? [fresh] : []));
    }
    list();
    App.openSheet('Add an exercise', h('div', { class: 'field' }, search), box);
  };

  function finishStrength() {
    const a = live();
    const all = a.entries.flatMap((e) => e.sets);
    const ticked = all.filter((x) => x.done);
    if (!ticked.length) {
      App.openSheet('Nothing ticked yet', h('p', {}, 'Tick a set when you finish it, so I know what to save.'), btn('Keep going', App.closeSheet, 'main wide'), drop());
      return;
    }
    const save = () => {
      const x = base(a, Date.now());
      x.entries = a.entries.map((e) => ({ ex: e.ex, sets: e.sets.filter((t) => t.done).map(({ kg, reps, secs, right, left }) => ({ ...(kg ? { kg } : {}), ...(right != null && left != null ? { right, left } : {}), ...(reps ? { reps } : {}), ...(secs ? { secs } : {}) })) })).filter((e) => e.sets.length);
      const pr = ticked.filter((t) => t.pr).length;
      if (pr) x.records = pr;
      const shape = JSON.stringify(a.entries.map((e) => [e.ex, e.sets.length]));
      const r = App.data.routines.find((y) => y.id === a.routine);
      end(x);
      if (!r) App.ui.offer = 'new'; else if (JSON.stringify(r.items.map((i) => [i.ex, i.sets])) !== shape) App.ui.offer = r.id;
      App.render();
    };
    const open = all.length - ticked.length;
    App.openSheet('All done?', open ? h('p', {}, `${App.count(open, 'set')} not ticked. ${open === 1 ? "It won't" : "They won't"} be saved, and that's fine.`) : h('p', {}, 'Every set ticked. Wow.'),
      btn('Finish and save', save, 'main wide'), btn('Keep going', App.closeSheet, 'wide'), drop());
  }

  function strengthView(a) {
    parts = { total: h('span', { class: 'nums' }) };
    const card = (e) => {
      const kind = kindOf(e);
      return h('section', { class: 'card' },
        h('div', { class: 'row' }, h('h2', {}, e.ex), round('more', `Options for ${e.ex}`, () => exerciseMenu(e), 'soft')),
        h('div', { class: `set head${App.eachSide(e.ex) ? ' each' : ''}`, 'aria-hidden': 'true' }, h('span', { class: 'n' }, 'Set'), h('span', {}, 'Last time'), h('span', {}, kind === 'weight' ? App.kgUnit() : `+${App.kgUnit()}`), App.eachSide(e.ex) ? [h('span', {}, 'Right'), h('span', {}, 'Left')] : h('span', {}, kind === 'time' ? 'Secs' : 'Reps'), h('span')),
        e.sets.map((_, i) => setRow(e, i)),
        btn('Add a set', () => { e.sets.push(blankSet()); App.save(); App.render(); }, 'soft wide'));
    };
    const rest = a.rest ? h('div', { class: 'restbar' }, App.cat('happy', 'strength'),
      h('div', { class: 'grow' }, parts.rest = h('b', { class: 'nums' }), h('span', {}, a.rest.line)),
      btn('+15', () => { a.rest.end += 15000; a.rest.total += 15; App.save(); paint(); }), btn('Skip', () => { delete a.rest; App.save(); App.render(); }, 'main')) : null;
    return { color: 'yellow', nav: false, body: [
      h('header', { class: 'bar' }, round('back', 'Back to home, workout keeps going', () => App.go('home')), h('div', { class: 'mid' }, h('h1', {}, a.name), parts.total), btn('Finish', finishStrength, 'main')),
      a.entries.length ? a.entries.map(card) : h('div', { class: 'empty' }, App.cat('look', 'strength'), h('p', {}, 'What are we lifting first?')),
      btn('Add an exercise', () => App.pickExercise((ex) => {
        const n = Math.max(3, W.lastSets(App.data.sessions, ex).length);
        live().entries.push({ ex, sets: Array.from({ length: n }, blankSet) });
        App.save(); App.render(); scrollTo(0, document.body.scrollHeight);
      }), `wide${a.entries.length ? '' : ' main'}`),
      rest ? h('div', { class: 'restgap' }) : null, rest,
    ] };
  }

  // ---------- timed routines ----------
  // On one-legged moves, say which leg to stand on, so "right side" can't be misread.
  const sideName = (x) => (x.side && root.Skills.stands(live().type, x.name) ? `Stand on your ${/left/i.test(x.side) ? 'left' : 'right'} leg` : x.side);
  const times = (x) => (x.mode === 'reps' ? App.count(x.n, 'time') : '');
  const sideText = (x, soon) => { const t = [sideName(x), soon && times(x)].filter(Boolean).join(', '); return t ? h('p', { class: 'side' }, t) : null; };
  function announce(p) {
    const step = p.steps[p.i];
    if (!step) return;
    const a = live();
    if (step.phase === 'work') { a.line = L.say(App.TYPE[a.type].say); Sound.go(); } else { a.line = L.say('rest'); if (p.i) Sound.rest(); }
    const upcoming = step.phase === 'work' ? step : p.steps[p.i + 1];
    if (upcoming) Sound.speak(`${step.phase === 'work' ? '' : 'Next, '}${upcoming.name}${upcoming.side ? `, ${sideName(upcoming)}` : ''}${upcoming.mode === 'reps' ? `, ${times(upcoming)}` : ''}`);
  }

  // Runs any change to the player, then redraws if the step changed.
  function drive(f) {
    const a = live();
    const p = a.player;
    const from = p.i;
    Sound.wake();
    f(p, Date.now());
    moved(p, from);
    App.save();
    if (live() === a) App.render();
  }
  function moved(p, from) {
    if (W.finished(p)) { savePlayer(p.t0); return; }
    if (p.i !== from) { parts.spoken = null; announce(p); }
  }
  function savePlayer(stop) {
    const a = live();
    const x = base(a, stop);
    const count = W.SKILLS.includes(a.type) ? W.didTotal(a.player) : a.player.done;
    if (count) x.count = count;
    end(x);
  }
  function stopPlayer() {
    const a = live();
    const p = a.player;
    if (p.pausedAt == null) { W.pause(p, Date.now()); App.save(); App.render(); }
    App.openSheet('Finish early?', h('p', {}, p.done ? `You've done ${App.count(p.done, 'move')}. That counts.` : "You've only just started. Come back to it any time."),
      btn('Keep going', () => { App.closeSheet(); drive(W.pause); }, 'main wide'),
      p.done ? btn('Save what I did', () => savePlayer(p.pausedAt || Date.now()), 'wide') : null, drop());
  }

  // Pops up the pose. The timer waits while you look, and carries on when you close it.
  function peekPose(name, side) {
    const a = live();
    const running = a.player.pausedAt == null;
    if (running) drive(W.pause);
    if (W.SKILLS.includes(live().type)) root.Skills.sheet(live().type, name, side); else App.poseSheet(name);
    App.$('sheet').addEventListener('close', () => { if (running && live() === a && a.player.pausedAt != null) drive(W.pause); }, { once: true });
  }

  function playerView(a) {
    const p = a.player;
    const step = p.steps[p.i];
    if (!step) return { color: 'cream', body: null };
    const work = step.phase === 'work';
    const show = work ? step : p.steps[p.i + 1];
    const after = p.steps.slice(p.i + 1).filter((x) => x.phase === 'work')[work ? 0 : 1];
    const rounds = p.steps[p.steps.length - 1].round;
    const total = p.steps.filter((x) => x.phase === 'work').length;
    const nth = p.steps.slice(0, p.i + (work ? 1 : 2)).filter((x) => x.phase === 'work').length;
    const pose = W.SKILLS.includes(a.type) ? root.Skills.find(a.type, show.name) && show.name : root.Poses.find(show.name);
    parts = {};
    const label = { ready: 'Get ready for', gap: a.type === 'hiit' ? 'Rest. Next up' : 'Move into', rest: 'Rest between rounds. Next up', work: p.pausedAt != null ? 'Paused' : a.type === 'hiit' ? 'Work' : 'Hold' }[step.phase];
    const stance = !work ? (step.phase === 'ready' ? 'look' : 'happy') : App.TYPE[a.type].pose;
    let middle;
    if (work && step.mode === 'reps' && a.type !== 'yoga') {
      middle = h('button', { class: 'tapper', 'aria-label': `Done with all ${step.n}`, onclick: () => { Sound.wake(); Sound.tick(); drive(W.did); } },
        h('b', {}, String(step.n)), h('span', {}, step.n === 1 ? 'time' : 'times'), h('small', {}, 'Tap when you finish'));
    } else if (work && step.mode === 'reps') {
      middle = h('button', { class: 'tapper', 'aria-label': `Count one. ${p.reps} of ${step.n} done`, onclick: () => { Sound.wake(); Sound.tick(); drive(W.tap); } },
        h('b', {}, String(p.reps)), h('span', {}, `of ${step.n}`), h('small', {}, 'Tap after each one'));
    } else {
      middle = h('div', { class: `dial${work && step.mode === 'breaths' && p.pausedAt == null ? ' breathing' : ''}` },
        parts.ring = s('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }, s('circle', { cx: 100, cy: 100, r: 92, class: 'track' }), s('circle', { cx: 100, cy: 100, r: 92, class: 'fill', pathLength: 100, 'stroke-dasharray': '100 100', transform: 'rotate(-90 100 100)' })),
        h('div', { class: 'num' }, parts.num = h('b', { class: 'nums' }), parts.unit = h('span', {})));
      if (middle.classList.contains('breathing')) middle.style.setProperty('--breath', `${App.data.breath}s`);
    }
    return { color: work ? App.TYPE[a.type].color : a.type === 'cardio' || a.type === 'hiit' ? 'blue' : 'cream', nav: false, body: h('div', { class: 'player' },
      h('header', { class: 'bar' }, round('close', 'Finish early', stopPlayer), h('div', { class: 'mid' }, h('span', {}, a.name), h('span', { class: 'nums' }, rounds > 1 ? `Round ${show.round} of ${rounds}` : `${nth} of ${total}`)), pose ? round('help', `Show me ${show.name}`, () => peekPose(pose, show.side)) : h('span', { class: 'round ghost' })),
      h('div', { class: 'now' }, h('p', { class: 'phase' }, work && step.mode === 'reps' ? 'Repeat' : label), h('h1', {}, show.name), sideText(show, !work)),
      middle,
      h('div', { class: 'coach' }, App.cat(stance, a.type), h('p', {}, a.line)),
      h('p', { class: 'then' }, after ? `Then: ${after.name}${after.side ? `, ${after.side.toLowerCase()}` : ''}` : 'This is the last one!'),
      h('div', { class: 'controls' }, round('prev', 'Back', () => drive(W.back)),
        h('button', { class: 'round huge', 'aria-label': p.pausedAt != null ? 'Resume' : 'Pause', onclick: () => drive(W.pause) }, icon(p.pausedAt != null ? 'play' : 'pause', 34)),
        round('next', 'Skip', () => drive(W.skip)))) };
  }

  // ---------- counter and clock ----------
  function finishClock() {
    const a = live();
    const stop = Date.now();
    const minutes = h('input', { type: 'text', inputmode: 'decimal', value: String(Math.max(1, Math.round((stop - a.start) / W.MIN))) });
    const km = a.type === 'cardio' ? h('input', { type: 'text', inputmode: 'decimal', placeholder: 'From the treadmill screen' }) : null;
    App.openSheet('All done?', App.field('Minutes', minutes), km ? App.field(`Distance (${App.kmUnit()})`, km, 'Leave it empty to fill it in from Apple Health later.') : null,
      btn('Finish and save', () => {
        const min = Math.min(1440, W.number(minutes.value));
        const x = base(a, min > 0 ? a.start + min * W.MIN : stop);
        if (km && W.number(km.value) > 0) x.km = App.toKm(W.number(km.value));
        if (a.count) x.count = a.count;
        end(x);
      }, 'main wide'), btn('Keep going', App.closeSheet, 'wide'), drop());
  }
  function simpleView(a) {
    parts = { total: h('span', { class: 'nums' }) };
    const counter = a.kind === 'counter';
    const bump = (n) => { a.count = Math.max(0, a.count + n); if (n > 0) { a.line = L.say('yoga'); Sound.wake(); Sound.tick(); } App.save(); App.render(); };
    return { color: App.TYPE[a.type].color, nav: false, body: h('div', { class: 'player' },
      h('header', { class: 'bar' }, round('back', 'Back to home, the clock keeps going', () => App.go('home')), h('div', { class: 'mid' }, h('h1', {}, a.name), counter ? parts.total : null), counter ? round('undo', 'Undo one', () => bump(-1)) : h('span', { class: 'round ghost' })),
      counter ? h('button', { class: 'tapper big', 'aria-label': `Count one. ${a.count} so far`, onclick: () => bump(1) }, h('b', {}, String(a.count)), h('small', {}, 'Tap after each round')) : h('div', { class: 'num clock' }, h('b', {}, parts.total)),
      h('div', { class: 'coach' }, App.cat(App.TYPE[a.type].pose, a.type), h('p', {}, a.line)),
      btn('Finish', finishClock, 'main wide')) };
  }

  App.views.live = () => {
    const a = live();
    if (!a) return App.views.home(App.ui);
    if (a.kind === 'player') { W.tick(a.player, Date.now()); if (W.finished(a.player)) { queueMicrotask(() => { if (live() === a) savePlayer(a.player.t0); }); return { color: 'cream', body: null }; } }
    queueMicrotask(paint);
    return a.kind === 'strength' ? strengthView(a) : a.kind === 'player' ? playerView(a) : simpleView(a);
  };

  // Updates only the numbers, several times a second.
  function paint() {
    const a = live();
    if (!a) return;
    const now = Date.now();
    if (parts.total) parts.total.textContent = clock((now - a.start) / 1000);
    if (a.rest && parts.rest) parts.rest.textContent = clock(Math.ceil((a.rest.end - now) / 1000));
    if (a.kind === 'player' && parts.num && !W.finished(a.player)) {
      const p = a.player;
      const step = p.steps[p.i];
      const secs = Math.ceil(W.left(p, now) - 0.02);
      if (step.mode === 'breaths' && step.phase === 'work') {
        const n = Math.max(1, Math.ceil(W.left(p, now) / App.data.breath - 0.01));
        parts.num.textContent = String(n);
        parts.unit.textContent = n === 1 ? 'breath left' : 'breaths left';
      } else { parts.num.textContent = secs < 100 ? String(secs) : clock(secs); parts.unit.textContent = secs < 100 ? 'seconds' : 'minutes'; }
      parts.ring.lastChild.setAttribute('stroke-dashoffset', (100 - (100 * W.left(p, now)) / step.secs).toFixed(2));
      if (p.pausedAt == null && secs <= 3 && secs > 0 && step.secs > 5 && step.mode !== 'breaths' && parts.spoken !== secs) { parts.spoken = secs; Sound.tick(); }
    }
  }

  setInterval(() => {
    const a = live();
    if (!a) return;
    const now = Date.now();
    if (a.rest && now >= a.rest.end) {
      if (now - a.rest.end < 3000) { Sound.go(); App.toast('Rest is over. Next set!'); }
      delete a.rest;
      App.save();
      if (App.ui.view === 'live') {
        // Keep what's being typed: only take the bar away.
        document.querySelectorAll('.restbar, .restgap').forEach((el) => el.remove());
      }
    }
    if (a.kind === 'player') {
      const from = a.player.i;
      if (W.tick(a.player, now)) { moved(a.player, from); App.save(); if (live() === a && App.ui.view === 'live') App.render(); }
    }
    if (App.ui.view === 'live') paint();
  }, 200);
  if (live()) stayAwake();

  // ---------- finished ----------
  App.views.done = (ui) => {
    const x = App.data.sessions.find((y) => y.id === ui.id);
    if (!x) return App.views.home(ui);
    const saveRoutine = () => {
      const items = x.entries.map((e) => ({ ex: e.ex, sets: e.sets.length }));
      if (ui.offer !== 'new') { App.data.routines.find((r) => r.id === ui.offer).items = items; delete ui.offer; App.save(); App.render(); App.toast('Routine updated.'); return; }
      const name = h('input', { type: 'text', value: x.name === 'Workout' ? '' : x.name, placeholder: 'Leg day', maxlength: 80 });
      App.openSheet('Save as a routine', App.field('Name', name), btn('Save', () => {
        const n = name.value.trim();
        if (!n) { name.focus(); return; }
        App.data.routines.push(W.cleanRoutine({ id: App.id(), type: 'strength', name: n, items }));
        x.name = n; delete ui.offer; App.save(); App.closeSheet(); App.render(); App.toast('Saved. See you next time!');
      }, 'main wide'));
    };
    return { color: App.TYPE[x.type].color, nav: false, body: h('div', { class: 'player done' },
      h('div', { class: 'hop' }, App.cat(x.records ? 'record' : 'cheer', x.type)),
      h('h1', { class: 'huge' }, ui.line || 'You did it!'),
      App.stats(x),
      App.feelCard(x, App.saveSoon),
      ui.offer ? btn(ui.offer === 'new' ? 'Save as a routine' : 'Update the routine to match', saveRoutine, 'wide') : null,
      x.hr || x.kcal ? null : btn('Add heart rate and calories', () => App.pastSheet(x.type, x), 'wide'),
      btn('Done', () => App.go('home'), 'main wide')) };
  };

  // The numbers for one session, as tiles.
  App.stats = (x) => {
    const tile = (value, label) => h('div', { class: 'tile' }, h('b', {}, value), h('span', {}, label));
    const kg = W.volume(x);
    const reps = (x.entries || []).reduce((t, e) => t + e.sets.reduce((r, y) => r + (y.reps ? W.whole(y) : 0), 0), 0);
    return h('div', { class: 'tiles' },
      tile(App.mins(x.end - x.start), 'time'),
      x.records ? tile(`★ ${x.records}`, x.records === 1 ? 'record' : 'records') : null,
      x.entries && x.entries.length ? tile(String(x.entries.reduce((t, e) => t + e.sets.length, 0)), 'sets') : null,
      reps ? tile(App.big(reps), 'reps') : null,
      kg ? tile(App.big(App.showKg(kg)), `${App.kgUnit()} lifted`) : null,
      x.count ? tile(String(x.count), x.type === 'yoga' ? 'counted' : App.TYPE[x.type].counted || 'moves') : null,
      x.km ? tile(String(App.showKm(x.km)), App.kmUnit()) : null,
      x.km && x.type === 'cardio' ? tile(clock((x.end - x.start) / 1000 / App.showKm(x.km)), `min per ${App.kmUnit()}`) : null,
      x.hr ? tile(String(x.hr), 'average heart rate') : null,
      x.hrMax ? tile(String(x.hrMax), 'top heart rate') : null,
      x.kcal ? tile(App.big(x.kcal), 'active calories') : null);
  };
})(window);
