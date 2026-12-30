// Bringing data in and out: the Health shortcut, Strong's export, backups.
(function (root) {
  'use strict';
  const W = root.Workout;
  const App = root.App;
  const { h, btn, count } = App;
  const SHORTCUT = 'Workout Export';
  const note = (...kids) => h('div', { class: 'note stack' }, kids);
  const persist = () => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); };

  // ---------- Apple Health ----------
  const WHY = {
    cut: "This file isn't complete. Export it again, and wait for it to finish saving.",
    empty: "There's no Health export inside this zip. Pick the one Health made, usually called export.zip.",
    old: 'This iPhone needs one more step: in Files, tap the zip to open it, then pick export.xml from the new folder.',
    other: "That doesn't look like a Health export. Pick the export.zip that Health made.",
  };
  App.healthSheet = () => {
    const message = h('div', { role: 'status' });
    const pick = h('input', { type: 'file', accept: '.zip,.xml,application/zip,application/xml,text/xml', hidden: true, onchange: async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Reading your export' });
      message.replaceChildren(note(h('b', {}, 'Reading your export…'), bar, 'Years of data can take a minute or two. Keep the app open.'));
      choose.disabled = true;
      try {
        const got = await root.Export.read(file, App.data.sessions, (part) => { bar.value = part; return message.isConnected; });
        if (got && message.isConnected) review(got);
      } catch (err) { message.replaceChildren(note(WHY[err.message] || "The file couldn't be read. Nothing was changed. Try exporting it again.")); } finally { choose.disabled = false; }
    } });
    const choose = btn('Choose the export', () => pick.click(), 'main wide');
    App.openSheet('Bring in Apple Health',
      h('p', {}, 'Brings in your past workouts, and adds heart rate and calories to the ones you logged here.'),
      h('ol', { class: 'steps' },
        h('li', {}, 'In the Health app, tap your picture at the top.'),
        h('li', {}, 'Scroll down and tap ', h('b', {}, 'Export All Health Data'), '. It takes a few minutes.'),
        h('li', {}, 'Tap ', h('b', {}, 'Save to Files'), ', then choose it here.')),
      choose, pick, message,
      h('p', { class: 'muted' }, 'Do it again whenever you like. It only adds what is new. The file is read on this phone and goes nowhere else.'),
      btn('Use the shortcut instead', App.importSheet, 'link'));
  };

  function review(got) {
    const d = App.data;
    const { add, extra } = root.Export.compare(got, d.sessions, d.dismissed);
    const groups = {};
    for (const w of add) (groups[w.name] || (groups[w.name] = [])).push(w);
    const names = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
    const boxes = names.map((n) => [n, h('input', { type: 'checkbox', checked: !d.skip.includes(n) })]);
    const first = add.length ? Math.min(...add.map((w) => w.start)) : 0;
    const message = h('div', { role: 'status' });
    App.openSheet(add.length ? `Found ${count(add.length, 'new workout')}` : 'No new workouts',
      add.length ? h('p', {}, `They go back to ${App.day(first, { month: 'long', year: 'numeric' })}. Untick anything you don't want.`) : h('p', {}, 'Every workout in this export is already here.'),
      boxes.map(([n, box]) => h('label', { class: 'check' }, box, h('span', { class: 'stack' }, h('b', {}, n), h('small', {}, count(groups[n].length, 'workout'))))),
      extra.size ? h('p', {}, `It also has Watch numbers for ${count(extra.size, 'workout')} you already logged.`) : null,
      got.ended ? null : h('p', { class: 'note' }, 'The file stops partway through, so some things may be missing.'),
      message,
      btn('Bring it in', () => {
        const old = JSON.stringify(d);
        const chosen = boxes.filter(([, box]) => box.checked).flatMap(([n]) => groups[n]);
        d.skip = [...d.skip.filter((n) => !groups[n]), ...boxes.filter(([, box]) => !box.checked).map(([n]) => n)];
        for (const [x, found] of extra) root.Export.fill(x, found);
        d.sessions.push(...chosen.map(({ src, ...w }) => w));
        d.sessions.sort((a, b) => b.start - a.start);
        d.days = W.mergeDays(d.days, got.days);
        // Walks nobody recorded, from the last two weeks. Unticked ones are already known, so they aren't asked about again.
        const busy = d.active ? [{ start: d.active.start, end: Date.now() }] : [];
        const fresh = W.findWalks(got.near.filter((x) => x.start > Date.now() - 14 * 864e5), [...d.sessions, ...add, ...busy], d.dismissed);
        const waiting = d.walks.filter((w) => ![...d.sessions, ...add, ...fresh].some((x) => W.overlaps(x, w)));
        d.walks = [...waiting, ...fresh].sort((a, b) => b.start - a.start).slice(0, 20);
        d.lastImport = Date.now();
        if (!App.save()) { App.data = W.clean(JSON.parse(old)); App.save(); message.replaceChildren(note("There isn't enough storage on this phone, so nothing was changed.")); return; }
        persist();
        App.closeSheet();
        if (chosen.length) App.go('progress'); else App.render();
        App.toast(chosen.length ? `${count(chosen.length, 'workout')} moved in. Look at you!` : 'All up to date.', 'happy');
      }, 'main wide'));
  }

  // ---------- the shortcut ----------
  App.importSheet = () => {
    const message = h('div', { role: 'status' });
    const box = h('textarea', { 'aria-label': 'Exported text', placeholder: 'Paste the exported text here' });
    App.openSheet('Use the shortcut',
      h('div', { class: 'stack' }, h('h3', {}, '1. Copy your numbers'), h('p', { class: 'muted' }, 'Runs your shortcut. Come back here when it finishes.')),
      h('a', { class: 'btn wide', href: `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}` }, 'Run Workout Export'),
      h('div', { class: 'stack' }, h('h3', {}, '2. Bring them in'), h('p', { class: 'muted' }, 'If your iPhone shows a Paste bubble, tap it.')),
      btn('Import', async () => {
        let text;
        try { text = await navigator.clipboard.readText(); } catch { message.replaceChildren(note("The clipboard wasn't available. Tap Import again and choose Paste, or paste the text below.")); return; }
        take(text, message);
      }, 'main wide'),
      message,
      h('details', {}, h('summary', {}, 'Paste by hand instead'), h('div', { class: 'field' }, box, btn('Import this text', () => take(box.value, message)))),
      btn("I haven't built the shortcut yet", App.setupSheet, 'link'));
  };

  function take(text, message) {
    const tell = (...kids) => message.replaceChildren(note(...kids));
    if (!text || !text.trim()) { tell('The clipboard is empty. Run the shortcut first, then import.'); return; }
    const d = App.data;
    const got = W.parseHealth(text, d.labels);
    if (got.unknown.length && got.unknown.length <= 8) { ask(got.unknown, text, message); return; }
    if (!got.samples.length) {
      tell(got.badDates ? 'The dates came through in the wrong format. In the shortcut, set both dates to ISO 8601 and turn on the time.' : "That doesn't look like a workout export. Run the shortcut, then import straight away.");
      return;
    }
    d.days = W.mergeDays(d.days, W.daily(got.samples));
    let filled = 0;
    for (const x of d.sessions) {
      const found = W.during(got.samples, x.start, x.end);
      if (x.type !== 'cardio' || x.km) delete found.km; // never replace a distance you typed
      if (!Object.keys(found).length) continue;
      if (Object.keys(found).some((k) => x[k] !== found[k])) filled++;
      Object.assign(x, found);
    }
    const busy = d.active ? [{ start: d.active.start, end: Date.now() }] : [];
    const old = d.walks.filter((w) => !d.sessions.some((x) => W.overlaps(x, w)));
    const walks = W.findWalks(got.samples, [...d.sessions, ...busy], d.dismissed);
    d.walks = [...old.filter((w) => !walks.some((x) => W.overlaps(x, w))), ...walks].sort((a, b) => b.start - a.start).slice(0, 20);
    d.lastImport = Date.now();
    const saved = App.save();
    persist();
    App.render();
    if (!saved) { tell("This phone is out of storage for the app, so the import won't be kept."); return; }
    tell(h('b', {}, filled ? `Added Watch numbers to ${count(filled, 'workout')}.` : 'Steps and activity are up to date.'),
      d.walks.length ? `${count(d.walks.length, 'walk')} waiting for you on the Home screen.` : null,
      got.bad + got.badDates ? `${count(got.bad + got.badDates, 'line')} couldn't be read.` : null);
  }

  // Health's names depend on the phone's language, so ask once about any we don't know.
  function ask(unknown, text, message) {
    const options = [['', 'Choose…'], ['hr', 'Heart rate'], ['kcal', 'Active energy'], ['km', 'Walking + running distance'], ['steps', 'Steps']];
    const picks = unknown.map((u) => [u, App.select(options, '')]);
    message.replaceChildren(note(h('p', {}, "Your iPhone uses names I don't know yet. What do they mean?"), picks.map(([u, el]) => App.field(`“${u}”`, el)),
      btn('Save and import', () => {
        if (picks.some(([, el]) => !el.value)) return;
        for (const [u, el] of picks) App.data.labels[u] = el.value;
        App.save();
        take(text, message);
      }, 'main wide')));
  }

  App.setupSheet = () => {
    const b = (t) => h('b', {}, t);
    App.openSheet('Build the shortcut',
      h('p', {}, 'You do this once, on your iPhone, in the Shortcuts app. Names can differ a little between iOS versions.'),
      h('ol', { class: 'steps' },
        h('li', {}, 'Tap + to make a new shortcut and name it exactly ', b(SHORTCUT), '.'),
        h('li', {}, 'Add ', b('Find Health Samples'), ' and set:', h('ul', {}, h('li', {}, 'Type is Heart Rate'), h('li', {}, 'Start Date is in the last 2 days'), h('li', {}, 'Limit off'))),
        h('li', {}, 'Right after it, add ', b('Add to Variable'), ' and name the variable ', b('All'), '.'),
        h('li', {}, 'Do those two steps three more times, always adding to ', b('All'), ', with these types:', h('ul', {}, h('li', {}, 'Active Energy'), h('li', {}, 'Walking + Running Distance'), h('li', {}, 'Steps'))),
        h('li', {}, 'Add ', b('Repeat with Each'), ' and give it the variable ', b('All'), '.'),
        h('li', {}, 'Inside the repeat, add ', b('Text'), '. Insert Repeat Item six times with a | between each, then tap each one and pick:',
          h('ul', {}, ['Type', 'Start Date', 'End Date', 'Value', 'Unit', 'Source'].map((t) => h('li', {}, t))), 'For both dates, set Date Format to ISO 8601 and turn on the time.'),
        h('li', {}, 'After End Repeat, add ', b('Combine Text'), ': Repeat Results, with New Lines.'),
        h('li', {}, 'Add ', b('Copy to Clipboard'), ', using the Combined Text.'),
        h('li', {}, 'Run it once and allow access to Health.')),
      note('If it takes too long, change “2 days” to “1 day”. If it complains about too much data, go to Settings, Apps, Shortcuts, Advanced and turn on Allow Sharing Large Amounts of Data.'),
      btn('Ready, go to Import', App.importSheet, 'main wide'));
  };

  App.walkCard = (w) => {
    const d = App.data;
    const gone = () => { d.walks = d.walks.filter((x) => x !== w); };
    const add = (name) => () => {
      gone();
      App.addSession({ id: App.id(), type: 'cardio', name, start: w.start, end: w.end, km: w.km, ...(w.hr ? { hr: w.hr, hrMax: w.hrMax } : {}), ...(w.kcal ? { kcal: w.kcal } : {}) });
      App.save(); App.render(); App.toast('Added. Every step counts!', 'happy');
    };
    return h('section', { class: 'card blue' }, h('div', { class: 'stack' }, h('h2', {}, `Was this a workout?`), h('p', {}, `${App.when(w.start)}, ${App.time(w.start)}: ${App.mins(w.end - w.start)}, ${App.showKm(w.km)} ${App.kmUnit()}`)),
      h('div', { class: 'wrap' }, btn('Treadmill', add('Treadmill'), 'main'), btn('Outdoor walk', add('Outdoor walk')), btn('No', () => { gone(); d.dismissed.push({ start: w.start, end: w.end }); App.save(); App.render(); }, '')));
  };

  // ---------- Strong ----------
  App.strongSheet = () => {
    const message = h('div', { role: 'status' });
    const units = App.select([['metric', 'Kilos and kilometres'], ['imperial', 'Pounds and miles']], App.data.units);
    const picked = async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      let got = null;
      try { got = W.parseStrong(await file.text(), units.value); } catch { /* handled below */ }
      if (!got || !got.sessions.length) { message.replaceChildren(note("This file doesn't look like Strong's export. Pick the .csv it saved.")); return; }
      const have = new Set(App.data.sessions.map((x) => x.id));
      const fresh = got.sessions.filter((x) => !have.has(x.id));
      const names = new Set(App.data.routines.map((r) => W.slug(r.name)));
      const routines = W.routinesFrom(got.sessions).filter((r) => !names.has(W.slug(r.name))).slice(0, 12);
      if (!fresh.length) { message.replaceChildren(note(h('b', {}, 'Already up to date.'), 'Every workout in this file is here.')); return; }
      const keep = h('input', { type: 'checkbox', checked: true });
      const first = Math.min(...got.sessions.map((x) => x.start));
      message.replaceChildren(note(h('b', {}, `Found ${count(fresh.length, 'new workout')}, going back to ${App.day(first, { month: 'long', year: 'numeric' })}.`),
        got.bad ? `${count(got.bad, 'line')} couldn't be read.` : null,
        routines.length ? h('label', { class: 'check' }, keep, `Also make ${count(routines.length, 'routine')}: ${routines.map((r) => r.name).join(', ')}`) : null,
        btn('Bring them in', () => {
          const old = JSON.stringify(App.data);
          for (const [name, kind] of Object.entries(got.kinds)) App.addExercise(name.slice(0, 80), kind);
          for (const x of fresh) App.addSession(x);
          if (keep.checked) App.data.routines.unshift(...routines.map((r) => W.cleanRoutine({ ...r, id: App.id() })).filter(Boolean));
          App.data = W.clean(JSON.parse(JSON.stringify(App.data)));
          if (!App.save()) { App.data = W.clean(JSON.parse(old)); message.replaceChildren(note("There isn't enough storage on this phone, so nothing was changed.")); return; }
          persist();
          App.render();
          message.replaceChildren(note(h('b', {}, `Done! ${count(fresh.length, 'workout')} moved in.`), 'Your last weights and records are ready.'));
        }, 'main wide')));
    };
    App.openSheet('Bring your history from Strong',
      h('ol', { class: 'steps' }, h('li', {}, 'In Strong, open Settings and look for Export Data.'), h('li', {}, 'Save the .csv file to Files.'), h('li', {}, 'Pick it below.')),
      App.field('Strong is set to', units),
      App.field("Strong's file (.csv)", h('input', { type: 'file', accept: '.csv,text/csv,text/plain', onchange: picked })),
      message, h('p', { class: 'muted' }, 'The file is read on this phone and goes nowhere else. Importing twice is safe: nothing is added twice.'));
  };

  // ---------- backup ----------
  App.backup = async () => {
    const name = `workout-backup-${W.dateKey(Date.now())}.json`;
    const file = new File([JSON.stringify({ ...App.data, active: null })], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(file);
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  App.restore = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let next = null;
    let raw = null;
    try { raw = JSON.parse(await file.text()); next = App.upgrade(W.clean(raw)); } catch { /* handled below */ }
    if (raw && raw.workoutRoutines) { offerRoutines(raw); return; } // a routines file, which must never replace everything
    if (!next || !(next.sessions.length || next.routines.length)) { App.openSheet('Restore a backup', h('p', {}, "That isn't a backup this app can read. Nothing was changed.")); return; }
    App.openSheet('Restore a backup', h('p', {}, `The backup has ${count(next.sessions.length, 'workout')} and ${count(next.routines.length, 'routine')}. It replaces the ${count(App.data.sessions.length, 'workout')} here now.`),
      btn('Replace and restore', () => {
        const old = App.data;
        App.data = next;
        if (!App.save()) { App.data = old; App.openSheet('Restore a backup', h('p', {}, "There isn't enough storage, so nothing was changed.")); return; }
        App.go('home');
      }, 'main wide'));
  };
  // A routines file only ever adds. The same file again updates those routines instead of doubling them.
  function offerRoutines(raw) {
    const got = raw && raw.workoutRoutines ? W.clean({ routines: raw.routines }).routines.map(W.countMoves) : [];
    if (!got.length) { App.openSheet('Add routines', h('p', {}, "That isn't a routines file this app can read. Nothing was changed.")); return; }
    const here = (r) => App.data.routines.findIndex((x) => x.id === r.id);
    App.openSheet('Add these routines?', h('ul', { class: 'moves' }, got.map((r) => h('li', { class: 'stack' }, h('b', {}, r.name), h('small', {}, `${App.routineInfo(r)}${here(r) < 0 ? '' : '. Replaces the one you have'}`)))),
      btn(`Add ${count(got.length, 'routine')}`, () => {
        for (const r of [...got].reverse()) { const i = here(r); if (i < 0) App.data.routines.unshift(r); else App.data.routines[i] = r; }
        App.save(); App.go(got[0].type === 'strength' || got.some((r) => r.type !== got[0].type) ? 'start' : 'type', { type: got[0].type }); App.toast('Added. These look fun!', 'happy');
      }, 'main wide'));
  }
  App.addRoutines = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let raw = null;
    try { raw = JSON.parse(await file.text()); } catch { /* handled in offerRoutines */ }
    offerRoutines(raw);
  };
  App.eraseSheet = () => App.openSheet('Erase everything', h('p', {}, `This deletes all ${count(App.data.sessions.length, 'workout')}, your routines and your settings from this phone. It can't be undone unless you have a backup.`),
    btn('Erase everything', () => { App.data = App.fresh(); App.forget(); App.go('home'); }, 'wide danger'));
})(window);
