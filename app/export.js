// Reads Apple Health's own export (the zip, or the export.xml inside it).
// It can be hundreds of megabytes, so it's read a piece at a time and only what the app needs is kept.
(function (root) {
  'use strict';
  const W = root.Workout;
  const RECENT = 14 * 864e5; // how far back to look for walks nobody recorded

  // ---------- the zip ----------
  // Finds the export inside. Its name depends on the phone's language, so take the biggest .xml that isn't the medical copy.
  async function open(file) {
    const bytes = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
    const head = file.size > 4 ? (await bytes(0, 4)).getUint32(0, true) : 0;
    if (head !== 0x04034b50) return { stream: file.stream(), size: file.size };
    const from = Math.max(0, file.size - 65557);
    const tail = await bytes(from, file.size);
    let e = tail.byteLength - 22;
    while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('cut');
    let size = tail.getUint32(e + 12, true);
    let at = tail.getUint32(e + 16, true);
    const big = (v, p) => Number(v.getBigUint64(p, true));
    if (at === 0xffffffff || size === 0xffffffff) { // over 4 GB
      const l = from + e - 20;
      const loc = await bytes(l, l + 20);
      if (loc.getUint32(0, true) !== 0x07064b50) throw new Error('cut');
      const far = await bytes(big(loc, 8), big(loc, 8) + 56);
      size = big(far, 40); at = big(far, 48);
    }
    const dir = await bytes(at, at + size);
    let best = null;
    for (let p = 0; p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014b50;) {
      const n = dir.getUint16(p + 28, true);
      const x = dir.getUint16(p + 30, true);
      const it = { how: dir.getUint16(p + 10, true), packed: dir.getUint32(p + 20, true), size: dir.getUint32(p + 24, true), at: dir.getUint32(p + 42, true), name: new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, n)) };
      for (let q = p + 46 + n; q + 4 <= p + 46 + n + x; q += 4 + dir.getUint16(q + 2, true)) {
        if (dir.getUint16(q, true) !== 1) continue;
        let r = q + 4;
        for (const k of ['size', 'packed', 'at']) if (it[k] === 0xffffffff) { it[k] = big(dir, r); r += 8; }
      }
      if (/\.xml$/i.test(it.name) && !/cda/i.test(it.name) && (!best || it.size > best.size)) best = it;
      p += 46 + n + x + dir.getUint16(p + 32, true);
    }
    if (!best) throw new Error('empty');
    const h = await bytes(best.at, best.at + 30);
    const start = best.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const stream = file.slice(start, start + best.packed).stream();
    if (best.how === 0) return { stream, size: best.size };
    let unpack;
    try { unpack = new DecompressionStream('deflate-raw'); } catch { throw new Error('old'); }
    return { stream: stream.pipeThrough(unpack), size: best.size };
  }

  // ---------- the numbers ----------
  const KIND = { HeartRate: 'hr', ActiveEnergyBurned: 'kcal', DistanceWalkingRunning: 'km', StepCount: 'steps' };
  const RECORD = '<Record type="HKQuantityTypeIdentifier';
  const PER = { mi: W.MILE, m: 0.001, ft: 0.0003048, yd: 0.0009144, kJ: 1 / 4.184 };
  const attr = (line, name, from = 0) => {
    const a = line.indexOf(` ${name}="`, from);
    return a < 0 ? '' : line.slice(a + name.length + 3, line.indexOf('"', a + name.length + 3));
  };
  // "2026-12-27 18:05:09 -0600", always in this shape. There can be millions, so no pattern matching.
  function when(t) {
    if (t.length < 25) return W.parseDate(t);
    const o = (+t.slice(21, 23) * 60 + +t.slice(23, 25)) * (t[20] === '-' ? -1 : 1);
    return Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10), +t.slice(11, 13), +t.slice(14, 16), +t.slice(17, 19)) - o * W.MIN;
  }
  const endOf = (line) => {
    const e = attr(line, 'endDate');
    if (e) return when(e);
    const first = line.indexOf(' startDate="'); // some iOS 16 exports call both dates startDate
    return when(attr(line, 'startDate', first + 12));
  };

  // What each kind of Health workout becomes here. Anything else is cardio under its own name.
  const NAMED = {
    TraditionalStrengthTraining: ['strength', 'Strength'], FunctionalStrengthTraining: ['strength', 'Functional strength'], CoreTraining: ['strength', 'Core'],
    HighIntensityIntervalTraining: ['hiit', 'HIIT'], CrossTraining: ['hiit', 'Cross training'], JumpRope: ['hiit', 'Jump rope'], MixedMetabolicCardioTraining: ['hiit', 'Mixed cardio'], MixedCardio: ['hiit', 'Mixed cardio'],
    Yoga: ['yoga', 'Yoga'], Pilates: ['yoga', 'Pilates'], Barre: ['yoga', 'Barre'], MindAndBody: ['yoga', 'Mind and body'],
    Flexibility: ['stretch', 'Flexibility'], PreparationAndRecovery: ['stretch', 'Recovery'], Cooldown: ['stretch', 'Cooldown'], SkatingSports: ['cardio', 'Skating'],
  };
  function label(type, indoor) {
    const t = type.replace('HKWorkoutActivityType', '');
    if (t === 'Walking') return ['cardio', indoor == null ? 'Walk' : indoor ? 'Treadmill' : 'Outdoor walk'];
    if (t === 'Running') return ['cardio', indoor == null ? 'Run' : indoor ? 'Treadmill run' : 'Outdoor run'];
    if (NAMED[t]) return NAMED[t];
    const words = t.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    return ['cardio', words ? words[0].toUpperCase() + words.slice(1) : 'Workout'];
  }

  function reader(sessions, now) {
    const hours = new Map();
    const beats = { t: [], v: [] };
    const near = []; // every sample close to a workout already in the app, or recent
    const spans = sessions.map((s) => [s.start, s.end]).sort((a, b) => a[0] - b[0]);
    const workouts = [];
    let w = null;
    let nested = false;
    const out = { ended: false, records: 0 };
    // Does this moment fall inside a workout? spans never run longer than a day.
    const inside = (a, b) => {
      let lo = 0;
      let hi = spans.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (spans[m][0] <= b) lo = m + 1; else hi = m; }
      for (let i = lo - 1; i >= 0 && spans[i][0] > a - 864e5; i--) if (spans[i][1] >= a) return true;
      return false;
    };
    function record(line, at) {
      const q = at + RECORD.length;
      const k = KIND[line.slice(q, line.indexOf('"', q))];
      if (!k) return;
      const start = when(attr(line, 'startDate', q));
      const end = endOf(line);
      const v = +attr(line, 'value', q) * (k === 'hr' || k === 'steps' ? 1 : PER[attr(line, 'unit', q)] || 1);
      if (!(v > 0) || !(end >= start)) return;
      out.records++;
      const src = attr(line, 'sourceName', q);
      if (k === 'hr') { beats.t.push(start); beats.v.push(v); } else {
        const key = `${Math.floor((start + end) / 72e5)} ${k}`;
        let h = hours.get(key);
        if (!h) hours.set(key, h = {});
        h[src] = (h[src] || 0) + v;
      }
      if (k !== 'steps' && (start > now - RECENT || inside(start, end))) near.push({ k, start, end, v, src });
    }
    function done() {
      if (w && w.end - w.start >= W.MIN && w.end - w.start <= 864e5) workouts.push(w);
      w = null; nested = false;
    }
    out.line = (line) => {
      const at = line.indexOf('<');
      if (at < 0) return;
      if (line.startsWith(RECORD, at)) record(line, at);
      else if (line.startsWith('<Workout ', at)) {
        done();
        w = { what: attr(line, 'workoutActivityType'), start: when(attr(line, 'startDate')), end: endOf(line), src: attr(line, 'sourceName') };
        // Older exports keep the totals here.
        const kcal = +attr(line, 'totalEnergyBurned') * (PER[attr(line, 'totalEnergyBurnedUnit')] || 1);
        const km = +attr(line, 'totalDistance') * (PER[attr(line, 'totalDistanceUnit')] || 1);
        if (kcal >= 1) w.kcal = Math.round(kcal);
        if (km >= 0.05) w.km = W.round(km, 2);
        if (line.trimEnd().endsWith('/>')) done();
      } else if (line.startsWith('</Workout>', at)) done();
      else if (line.startsWith('</HealthData>', at)) out.ended = true;
      else if (w && line.startsWith('<WorkoutActivity', at)) nested = !line.trimEnd().endsWith('/>'); // its numbers are already in the totals
      else if (line.startsWith('</WorkoutActivity', at)) nested = false;
      else if (w && !nested && line.startsWith('<WorkoutStatistics ', at)) {
        const type = attr(line, 'type');
        const sum = +attr(line, 'sum') * (PER[attr(line, 'unit')] || 1);
        if (type.endsWith('ActiveEnergyBurned') && sum >= 1) w.kcal = Math.round(sum);
        else if (/IdentifierDistance/.test(type) && sum >= 0.05) w.km = W.round(sum, 2);
        else if (type.endsWith('HeartRate') && +attr(line, 'average') > 0) { w.hr = Math.round(+attr(line, 'average')); w.hrMax = Math.round(+attr(line, 'maximum')) || w.hr; }
      } else if (w && line.startsWith('<MetadataEntry key="HKIndoorWorkout"', at)) w.indoor = attr(line, 'value') === '1';
    };
    out.finish = () => {
      done();
      const days = {};
      for (const [key, by] of hours) {
        const [hour, k] = key.split(' ');
        const d = days[W.dateKey(hour * 36e5)] || (days[W.dateKey(hour * 36e5)] = { steps: 0, km: 0, kcal: 0 });
        d[k] += Math.max(...Object.values(by)); // iPhone and Watch count the same steps
      }
      for (const d of Object.values(days)) { d.steps = Math.round(d.steps); d.kcal = Math.round(d.kcal); d.km = W.round(d.km, 2); }
      // Heart rate for workouts that came without a summary.
      const bare = workouts.filter((x) => !x.hr).sort((a, b) => a.start - b.start);
      const sums = bare.map(() => [0, 0, 0]);
      for (let i = 0; bare.length && i < beats.t.length; i++) {
        const t = beats.t[i];
        let lo = 0;
        let hi = bare.length;
        while (lo < hi) { const m = (lo + hi) >> 1; if (bare[m].start <= t) lo = m + 1; else hi = m; }
        for (let j = lo - 1; j >= 0 && j >= lo - 4; j--) if (bare[j].end >= t) { const s = sums[j]; s[0]++; s[1] += beats.v[i]; s[2] = Math.max(s[2], beats.v[i]); }
      }
      bare.forEach((x, i) => { if (sums[i][0]) { x.hr = Math.round(sums[i][1] / sums[i][0]); x.hrMax = Math.round(sums[i][2]); } });
      return { days, near, ended: out.ended, records: out.records, workouts: tidy(workouts) };
    };
    return out;
  }

  // Do these two look like the same workout? Two apps rarely agree on the exact start.
  const same = (a, b) => Math.min(a.end, b.end) - Math.max(a.start, b.start) >= 0.5 * Math.min(a.end - a.start, b.end - b.start);
  const NUMBERS = ['hr', 'hrMax', 'kcal', 'km'];
  const fill = (x, from) => {
    let n = 0;
    for (const k of NUMBERS) if (!x[k] && from[k] && !(k === 'km' && x.type !== 'cardio') && !(k === 'hrMax' && x.hr && x.hr !== from.hr)) { x[k] = from[k]; n++; }
    return n > 0;
  };

  // Turns them into sessions, once each even when two apps saved the same one.
  function tidy(workouts) {
    const kept = [];
    for (const w of workouts.sort((a, b) => a.start - b.start || b.end - a.end)) {
      const [type, name] = label(w.what, w.indoor);
      const s = { id: `h${w.start}`, type, name, start: w.start, end: w.end, src: w.src, ...(type === 'strength' ? { entries: [] } : {}) };
      fill(s, w);
      let twin = null;
      for (let i = kept.length - 1; i >= 0 && i >= kept.length - 6 && !twin; i--) if (kept[i].src !== s.src && same(kept[i], s)) twin = kept[i];
      if (twin) fill(twin, s); else kept.push(s);
    }
    return kept;
  }

  // Sorts what was read into: workouts to add, and numbers for workouts already here.
  function compare(got, sessions, dismissed) {
    const add = [];
    const extra = new Map();
    for (const w of got.workouts) {
      const mine = sessions.find((x) => x.id === w.id) || sessions.find((x) => same(x, w));
      if (mine) { if (!extra.has(mine)) extra.set(mine, w); } else if (!dismissed.some((d) => same(d, w))) add.push(w);
    }
    // near holds samples for every session, so sort once and only look close to each one
    const near = got.near.sort((a, b) => a.start - b.start);
    const from = (t) => { let lo = 0; let hi = near.length; while (lo < hi) { const m = (lo + hi) >> 1; if (near[m].start < t) lo = m + 1; else hi = m; } return lo; };
    for (const x of sessions) {
      const found = W.during(near.slice(from(x.start - 36e5), from(x.end + 1)), x.start, x.end);
      const all = { ...(extra.get(x) || {}), ...found };
      const o = { ...x };
      if (fill(o, all)) extra.set(x, all); else extra.delete(x);
    }
    return { add, extra };
  }

  async function read(file, sessions, progress, now = Date.now()) {
    const { stream, size } = await open(file);
    const r = reader(sessions, now);
    const input = stream.getReader();
    const decoder = new TextDecoder();
    let rest = '';
    let seen = 0;
    let shown = performance.now();
    for (;;) {
      const { done, value } = await input.read();
      if (done) break;
      seen += value.length;
      const text = rest + decoder.decode(value, { stream: true });
      let a = 0;
      for (let b = text.indexOf('\n'); b >= 0; b = text.indexOf('\n', a)) { r.line(text.slice(a, b)); a = b + 1; }
      rest = text.slice(a);
      if (rest.length > 5e6) { input.cancel().catch(() => {}); throw new Error('other'); }
      if (performance.now() - shown > 100) {
        if (progress(size ? Math.min(1, seen / size) : 0) === false) { input.cancel().catch(() => {}); return null; }
        await new Promise((ok) => setTimeout(ok)); // let the screen draw
        shown = performance.now();
      }
    }
    r.line(rest);
    const got = r.finish();
    if (!got.records && !got.workouts.length) throw new Error('other');
    return got;
  }

  root.Export = { open, read, compare, fill, label };
})(window);
