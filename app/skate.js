// Off-ice skating jumps: what each drill is, and the pop-up that explains it.
(function (root) {
  'use strict';
  const App = root.App;
  const { h, btn } = App;

  // {land} is the foot you land on, {take} the other one. {way} is the way you turn.
  const DRILLS = {
    'Landing position': ['skateLand', 'Every jump ends here, so it comes first.', ['Stand on your {land} foot with the knee softly bent.', 'Stretch the {take} leg behind you, a little to the side.', 'Arms out, chest up, eyes forward. Hold it still.']],
    'Air position': ['skateAir', 'The shape you spin in. Tight means fast.', ['Stand tall with your weight on the {land} leg.', 'Cross the {take} ankle in front and squeeze your legs together.', 'Pull your hands in to the {land} side of your chest. Shoulders level.']],
    'Snap into air position': ['skateAir', 'Open, then tight, all at once.', ['Start open: {take} knee lifted, arms rounded in front.', 'Pull arms and ankles in at the same moment.', 'Open again: the knee goes first, then the arms.']],
    'Straight jumps': ['skateLand2', 'Up and down on the spot, no turn.', ['Bend your knees with a tall back.', 'Push through your toes and squeeze your legs together in the air.', 'Land softly, toes then heels, knees bent. Hold for a moment.']],
    'Quarter turns': ['skatePrep', 'A small hop, a quarter of the pie.', ['{Take} arm in front, {land} arm to the side, knees bent.', 'Jump and bring the {land} arm in to meet the other.', 'Shoulders, hips, knees and toes all turn together. Land on two feet.']],
    'Half turns': ['skatePrep', 'Jump, and land facing the other way.', ['Same start: {take} arm in front, {land} arm to the side.', 'Jump up first, then turn to the {way}.', 'Land on two soft feet, facing backwards. No extra steps.']],
    'Full turns': ['skateAir', 'All the way around, back to where you started.', ['Bend, jump straight up, then pull in tight.', 'Arms to the {land} side of your chest, ankles together.', 'Land on two feet facing front. Tilting? Go back to half turns.']],
    'Full turn, hop out': ['skateLand', 'A full turn that ends in the landing position.', ['Do a full turn and land on two feet.', 'Hop onto your {land} foot, turned backwards.', 'Open your arms and stretch the {take} leg behind. Hold it.']],
    'Waltz jump steps': ['skateStep', 'The waltz jump without leaving the floor.', ['Step forward onto your {take} foot, knee bent.', 'Swing the {land} leg and both arms through together.', 'Step onto the {land} foot, now facing backwards, and hold your landing.']],
    'Waltz jump': ['skateStep', 'Half a turn. The first real skating jump.', ['Step forward onto a bent {take} knee.', 'Swing the {land} leg and both arms up together, and jump.', 'Turn half way to the {way} and land backwards on your {land} foot.', 'Close the shoulders a little so you stop turning. Hold it.'], 'take', 'half'],
    Salchow: ['skateAir', 'A full turn, from one foot to the other.', ['Start backwards on your {take} foot, {land} leg stretched behind.', 'Swing the {land} leg around and forward as the {take} knee bends.', 'Jump up off the {take} foot, turn once to the {way}, and land backwards on the {land} foot.'], 'take', 'one'],
    'Toe loop': ['skateAir', 'A full turn, with a little help from the other toe.', ['Start backwards on your {land} foot, knee bent.', 'Reach the {take} toe behind you and press it into the floor.', 'Jump, turn once to the {way}, and land backwards on the {land} foot.'], 'land', 'one'],
    Loop: ['skateAir', 'Up and down on the same foot.', ['Start backwards on your {land} foot, {take} foot crossed lightly in front.', 'Sit into the {land} knee and jump straight up from it.', 'Turn once to the {way} and land backwards on the same foot.'], 'land', 'one'],
    'Skater hops': ['skateLand', 'Side to side, soft and quiet.', ['Hop sideways from one foot to the other.', 'Land on a bent knee with the knee over your toes.', 'Pause on each side before the next one.']],
    'One-leg sit to a chair': ['skateLand2', 'The strength behind a soft landing.', ['Stand on one foot in front of a chair.', 'Lower slowly until you touch it, then stand up again.', 'Knee over your toes. Use both feet if it wobbles.']],
  };
  const KEYS = Object.fromEntries(Object.keys(DRILLS).map((k) => [k.toLowerCase(), k]));
  // "Half turns, the other way" is about half turns, mirrored.
  function find(name) {
    const [head, ...rest] = String(name).split(',').map((x) => x.trim().toLowerCase());
    const whole = KEYS[String(name).trim().toLowerCase()];
    const k = whole || KEYS[head];
    return k ? { name: k, other: !whole && rest.some((x) => x.includes('other way')) } : null;
  }

  // Turning left you land on the right foot, and the other way round.
  function words(text, spin) {
    const right = spin === 'right';
    const w = { land: right ? 'left' : 'right', take: right ? 'right' : 'left', way: right ? 'right' : 'left' };
    return text.replace(/\{(\w)(\w+)\}/g, (_, a, b) => { const v = w[(a + b).toLowerCase()]; return a === a.toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v; });
  }
  const spinFor = (other) => (other ? (App.data.spin === 'right' ? 'left' : 'right') : App.data.spin);

  function sheet(name) {
    const { name: k, other } = find(name);
    const [art, line, how, off, turn] = DRILLS[k];
    const spin = spinFor(other);
    App.openSheet(other ? `${k}, the other way` : k, h('p', { class: 'muted' }, line),
      h('div', { class: `posebox ice${spin === 'right' ? ' mirror' : ''}` }, root.Poses.draw(art)),
      off ? h('p', {}, h('b', {}, words(`Take off: {${off}} foot. Land: {land} foot. ${turn === 'half' ? 'Half a turn' : 'One turn'} in the air.`, spin))) : null,
      h('ol', { class: 'how' }, how.map((x) => h('li', {}, words(x, spin)))));
  }

  const PATH = [
    ['Balance and landings', 'You can hold the landing for 10 seconds without a wobble.'],
    ['First turns', 'Five half turns in a row land quietly, with no extra step.'],
    ['Full turns', 'Five full turns in a row finish facing front, and you can hop out and hold it.'],
    ['Waltz jump', 'You land on one foot and hold it for 3 seconds, most times.'],
    ['Salchow, toe loop and loop', 'Clean, quiet landings. After this, a coach is worth it.'],
  ];
  const pathSheet = () => App.openSheet('When to move on', h('p', {}, 'Stay with each one as long as you like. Move on when this feels easy:'),
    h('ol', { class: 'moves' }, PATH.map(([name, when]) => h('li', { class: 'stack' }, h('b', {}, name), h('span', {}, when)))));
  const safeSheet = () => App.openSheet('Jump safely',
    h('ul', { class: 'how' }, [
      'Use a floor with some give, like wood, a mat or a gym floor. Not concrete or tile.',
      'Wear supportive sneakers and clear the space around you, above you too.',
      'Warm up first, every time.',
      'Two or three jump days a week is plenty, with a day off between them.',
      'Stop the set when landings get loud or wobbly. Tired jumps teach bad habits.',
      'Stop for the day if a joint, shin or foot hurts. If it keeps hurting, have it checked.',
    ].map((x) => h('li', {}, x))),
    h('p', { class: 'muted' }, 'This is for learning on the floor. Skates and ice change how it all feels, so learn those with a coach.'));

  App.skateCard = () => {
    const last = App.data.sessions.find((x) => x.type === 'skate' && x.count);
    const soon = last && Date.now() - last.start < 36 * 36e5;
    return h('section', { class: 'card' }, h('h2', {}, 'Which way do you turn?'),
      App.seg('Which way do you turn?', [['left', 'To the left'], ['right', 'To the right']], App.data.spin, (v) => { App.data.spin = v; App.save(); App.render(); }),
      h('p', { class: 'muted' }, 'Most skaters turn left. Not sure? Try a few quarter turns each way and pick the one that feels natural.'),
      soon ? h('p', {}, 'You jumped not long ago, so Balance and landings is a kind choice today.') : null,
      h('div', { class: 'wrap' }, btn('When to move on', pathSheet, 'soft'), btn('Jump safely', safeSheet, 'soft')));
  };

  root.Skate = { DRILLS, find, words, sheet, PATH };
})(window);
