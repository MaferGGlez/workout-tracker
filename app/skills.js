// New tricks: skating jumps, dance turns, flexibility tricks and handstands. Each is a path of small steps,
// with a pop-up that explains every move.
(function (root) {
  'use strict';
  const App = root.App;
  const { h, btn } = App;
  const opposite = (side) => (side === 'right' ? 'left' : 'right');

  // A move: [drawing, one line, how to do it, extra note].
  // Words in {braces} change with the side; each path says what they mean.
  const SKILLS = {
    skate: {
      blurb: 'Jump, turn in the air, land softly',
      key: 'spin', drawn: 'left', ask: 'Which way do you turn?', options: [['left', 'To the left'], ['right', 'To the right']],
      hint: 'Most skaters turn left. Not sure? Try a few quarter turns each way and pick the one that feels natural.',
      words: (way) => ({ way, land: opposite(way), take: way }),
      soon: 'You jumped not long ago, so Balance and landings is a kind choice today.',
      drills: {
        'Landing position': ['skateLand', 'Every jump ends here, so it comes first.', ['Stand on your {land} foot with the knee softly bent.', 'Stretch the {take} leg behind you, a little to the side.', 'Arms out, chest up, eyes forward. Hold it still.']],
        'Air position': ['skateAir', 'The shape you spin in. Tight means fast.', ['Stand tall with your weight on the {land} leg.', 'Cross the {take} ankle in front and squeeze your legs together.', 'Pull your hands in to the {land} side of your chest. Shoulders level.']],
        'Snap into air position': ['skateAir', 'Open, then tight, all at once.', ['Start open: {take} knee lifted, arms rounded in front.', 'Pull arms and ankles in at the same moment.', 'Open again: the knee goes first, then the arms.']],
        'Straight jumps': ['skateLand2', 'Up and down on the spot, no turn.', ['Bend your knees with a tall back.', 'Push through your toes and squeeze your legs together in the air.', 'Land softly, toes then heels, knees bent. Hold for a moment.']],
        'Quarter turns': ['skatePrep', 'A small hop, a quarter of the pie.', ['{Take} arm in front, {land} arm to the side, knees bent.', 'Jump and bring the {land} arm in to meet the other.', 'Shoulders, hips, knees and toes all turn together. Land on two feet.']],
        'Half turns': ['skatePrep', 'Jump, and land facing the other way.', ['Same start: {take} arm in front, {land} arm to the side.', 'Jump up first, then turn to the {way}.', 'Land on two soft feet, facing backwards. No extra steps.']],
        'Full turns': ['skateAir', 'All the way around, back to where you started.', ['Bend, jump straight up, then pull in tight.', 'Arms to the {land} side of your chest, ankles together.', 'Land on two feet facing front. Tilting? Go back to half turns.']],
        'Full turn, hop out': ['skateLand', 'A full turn that ends in the landing position.', ['Do a full turn and land on two feet.', 'Hop onto your {land} foot, turned backwards.', 'Open your arms and stretch the {take} leg behind. Hold it.']],
        'Waltz jump steps': ['skateStep', 'The waltz jump without leaving the floor.', ['Step forward onto your {take} foot, knee bent.', 'Swing the {land} leg and both arms through together.', 'Step onto the {land} foot, now facing backwards, and hold your landing.']],
        'Waltz jump': ['skateStep', 'Half a turn. The first real skating jump.', ['Step forward onto a bent {take} knee.', 'Swing the {land} leg and both arms up together, and jump.', 'Turn half way to the {way} and land backwards on your {land} foot.', 'Close the shoulders a little so you stop turning. Hold it.'], 'Take off: {take} foot. Land: {land} foot. Half a turn in the air.'],
        Salchow: ['skateAir', 'A full turn, from one foot to the other.', ['Start backwards on your {take} foot, {land} leg stretched behind.', 'Swing the {land} leg around and forward as the {take} knee bends.', 'Jump up off the {take} foot, turn once to the {way}, and land backwards on the {land} foot.'], 'Take off: {take} foot. Land: {land} foot. One turn in the air.'],
        'Toe loop': ['skateAir', 'A full turn, with a little help from the other toe.', ['Start backwards on your {land} foot, knee bent.', 'Reach the {take} toe behind you and press it into the floor.', 'Jump, turn once to the {way}, and land backwards on the {land} foot.'], 'Take off: {land} foot. Land: {land} foot. One turn in the air.'],
        Loop: ['skateAir', 'Up and down on the same foot.', ['Start backwards on your {land} foot, {take} foot crossed lightly in front.', 'Sit into the {land} knee and jump straight up from it.', 'Turn once to the {way} and land backwards on the same foot.'], 'Take off: {land} foot. Land: {land} foot. One turn in the air.'],
        'Skater hops': ['skateLand', 'Side to side, soft and quiet.', ['Hop sideways from one foot to the other.', 'Land on a bent knee with the knee over your toes.', 'Pause on each side before the next one.']],
        'One-leg sit to a chair': ['skateLand2', 'The strength behind a soft landing.', ['Stand on one foot in front of a chair.', 'Lower slowly until you touch it, then stand up again.', 'Knee over your toes. Use both feet if it wobbles.']],
      },
      path: [
        ['Balance and landings', 'You can hold the landing for 10 seconds without a wobble.'],
        ['First turns', 'Five half turns in a row land quietly, with no extra step.'],
        ['Full turns', 'Five full turns in a row finish facing front, and you can hop out and hold it.'],
        ['Waltz jump', 'You land on one foot and hold it for 3 seconds, most times.'],
        ['Salchow, toe loop and loop', 'Clean, quiet landings. After this, a coach is worth it.'],
      ],
      safe: [
        'Use a floor with some give, like wood, a mat or a gym floor. Not concrete or tile.',
        'Wear supportive sneakers and clear the space around you, above you too.',
        'Warm up first, every time.',
        'Two or three jump days a week is plenty, with a day off between them.',
        'Stop the set when landings get loud or wobbly. Tired jumps teach bad habits.',
        'Stop for the day if a joint, shin or foot hurts. If it keeps hurting, have it checked.',
      ],
      after: 'This is for learning on the floor. Skates and ice change how it all feels, so learn those with a coach.',
    },

    turn: {
      blurb: 'Balance, spot, and your first pirouette',
      key: 'turn', drawn: 'right', ask: 'Which way do you turn?', options: [['right', 'To the right'], ['left', 'To the left']],
      hint: 'Pick the way that feels easier. You practise the other way too, so neither side gets left behind.',
      words: (way) => ({ way, work: way, stand: opposite(way) }),
      drills: {
        'Pliés': ['turnPlie', 'Every turn starts with a good bend.', ['Heels together, feet turned out only as far as your hips allow.', 'Bend with a tall back, knees going out over your toes.', 'Heels stay down. Press the floor away to stand up.']],
        Rises: ['turnRise', 'Up on your toes, slowly down again.', ['Feet under your hips, toes forward.', 'Rise straight up over your big and second toes.', "Don't let your ankles roll outwards. Take twice as long to come down."]],
        'High balance': ['turnRise', 'Stay up there.', ['Rise onto the balls of both feet, legs together.', 'Arms round in front of you, as if hugging a big ball.', 'Belly gently in, neck long. Press down into the floor to grow taller.']],
        'Passé balance': ['turnPasse', 'The shape of a pirouette, standing still.', ['Stand tall on your {stand} leg, near a wall or chair.', 'Bring the {work} toes to the side of the standing knee, not on the kneecap. Open the knee to the side.', 'Keep your hips level. Start flat, and rise onto your toes when it feels steady.'], 'The side on the timer is the leg you stand on.', 'stand'],
        'Spotting steps': ['turnSpot', 'Teach your head to turn last and arrive first.', ['Pick one thing to look at, at eye level.', 'Turn on two feet with tiny steps to the {way}, eyes on your spot as long as you can.', 'Then turn your head quickly and find the same spot again. Chin level.', 'Slow is good. Speed comes later.'], 'It feels odd at first, and it can take weeks. That is normal.'],
        'Turn preparation': ['turnPrep', 'Where a pirouette begins.', ['{Stand} foot in front, {work} foot a small step behind. Bend both knees.', 'Round your {work} arm in front, and open the {stand} arm to the side.', 'Weight mostly over the front foot, hips and shoulders facing front.']],
        'Up to passé': ['turnPasse', 'The start of a pirouette, with no turn.', ['Begin in your turn preparation and bend a little deeper.', 'Push off the back foot and arrive in passé straight away, on your {stand} leg.', 'Close both arms in front at the same moment. Hold for two counts, then step down.']],
        'Quarter turns': ['turnPasse', 'Up to passé, with a small turn.', ['Do the same as Up to passé, and turn a quarter to the {way}.', 'Your body turns as one piece. The arms close, they don\'t swing.', 'Finish still, then do the next quarter.']],
        'Half turn steps': ['turnStep', 'Chaînés, in slow motion.', ['Step out to the {way} onto high feet, facing front.', 'Turn half way and place the other foot beside it, facing back.', 'Turn the other half in the same direction and step again. Travel in a straight line.']],
        'Chaînés': ['turnStep', 'A chain of quick little turns across the room.', ['Look where you are going, and keep that spot.', 'Two small steps make one full turn, to the {way}. Feet close together, legs straight.', 'Keep your arms round and low, and whip your head to the spot every turn.'], 'One count is one full turn. Finish by standing still with your eyes on your spot.'],
        'Half pirouettes': ['turnPasse', 'Half way around in one go.', ['Turn preparation, bend, then straight up to passé.', 'Turn half way to the {way} and finish facing the back, still balanced.', 'If you tip over, go up more and turn less.']],
        Pirouette: ['turnPasse', 'One full turn on one leg.', ['Pick your spot before you start. Turn preparation, then bend.', 'Push straight up onto your {stand} leg. Passé and arms arrive together.', 'Head last, head first: find your spot again before your body gets there.', 'Land softly in your preparation, {work} foot behind, and hold it.'], 'Stand on: {stand} leg. Turn: to the {way}.'],
      },
      path: [
        ['Balance first', 'You can rise on two feet for 20 seconds, and hold a flat passé for 15 on each leg.'],
        ['Quarter turns', 'Up to passé feels steady, and each quarter finishes without a hop.'],
        ['Chaînés', 'You can cross a room in a fairly straight line and stop without wobbling.'],
        ['Half pirouettes', 'Four in a row finish still, most times.'],
        ['First pirouette', 'Three out of four land softly and under control. After this, a beginner class is worth it.'],
      ],
      safe: [
        'Use a smooth, clear floor with some give. Ballet or jazz shoes are best. Plain socks can slip, and grippy sneakers can twist your knee.',
        "Turn your legs out from the hips. Never push your feet wider than your knees can follow.",
        'Feeling dizzy? Stop, look at one spot, and wait until it passes.',
        'Practise near a wall or chair until balances feel steady.',
        'Short practices work best, two to four days a week.',
        'Stop for the day if a foot, ankle or knee hurts. If it keeps hurting, have it checked.',
      ],
      after: 'A teacher can see things you can\'t feel, so even one beginner class helps a lot.',
    },

    trick: {
      blurb: 'Scale, heel stretch, scorpion, needle',
      key: 'split', drawn: 'right', ask: 'Which is your best split?', options: [['right', 'Right leg'], ['left', 'Left leg']],
      hint: (best) => `Pick the leg that goes in front. For a scale, scorpion or needle, stand on your ${best} leg on your easier side. For a heel stretch, lift the ${best} leg. Train both, and give the harder side one extra try.`,
      words: (side) => ({ stand: side, lift: opposite(side) }),
      drills: {
        'Leg swings': ['trickFront', 'Wake up your hips.', ['Hold a wall and stand on your {stand} leg.', 'Swing the {lift} leg forward and back, small at first.', 'Stay tall. The leg swings, your back stays quiet.'], '', 'stand'],
        'Standing balance': ['trickBalance', 'Quiet foot, quiet mind.', ['Stand on your {stand} leg, {lift} knee lifted in front.', 'Spread your toes and press down through the big toe, little toe and heel.', 'Too easy? Turn your head slowly from side to side.'], '', 'stand'],
        'Front leg lifts': ['trickFront', 'Strength for a heel stretch.', ['Stand tall on your {stand} leg, a hand on a wall if you need it.', 'Lift the {lift} leg straight in front, only as high as you can without leaning back.', 'Hold for 3 seconds, then lower slowly.'], '', 'stand'],
        'Back leg lifts': ['trickArab', 'Strength for a scale, scorpion and needle.', ['Stand on your {stand} leg, hands on a chair or wall.', 'Lift the {lift} leg straight behind you. Your chest can come forward a little.', 'Keep your hips facing front. Hold for 3 seconds, then lower slowly.'], '', 'stand'],
        'Catch and let go': ['trickHeel', 'Turns a stretch you have into a leg you can hold.', ['Lift your {lift} leg in front with your hands, as high as is comfortable.', 'Squeeze the front of the thigh, then let go.', 'Keep it up for 3 to 5 seconds. It will drop a bit, and that is fine.'], '', 'stand'],
        'Chest lifts': ['trickChest', 'A strong upper back protects the lower one.', ['Lie on your front, hands by your ears.', 'Lift your chest by squeezing between your shoulder blades. Look at the floor.', 'Small and slow. Keep your legs down.']],
        'Standing split': ['trickSplit', 'Your split, with one leg in the air.', ['Fold over your {stand} leg with your hands on the floor or on books.', 'Lift the {lift} leg behind you, hips level first, then higher.', 'Pull it up with your own strength. Swinging doesn\'t count.'], '', 'stand'],
        Scale: ['trickScale', 'A long line on one leg, no hands.', ['Stand on your {stand} leg and lift the {lift} leg behind you.', 'Let your chest come forward only as much as the leg goes up.', 'Keep looking ahead and lift your chest. Hold the leg with your back and bottom.'], '', 'stand'],
        'Heel stretch with a strap': ['trickHeel', 'All the height, none of the wobble.', ['Loop a strap or towel around your {lift} foot and stand on your {stand} leg near a wall.', 'Bend the knee first, then straighten the leg up in front or a little to the side.', 'Stand tall. If your back rounds or your standing knee bends, lower the leg.'], '', 'stand'],
        'Heel stretch': ['trickHeel', 'One leg up by your ear.', ['Stand on your {stand} leg. Hold your {lift} heel or the inside of the foot.', 'Straighten the leg up, hips as level as you can.', 'Push your heel into your hand and pull with your hand. That tension keeps you still.'], '', 'stand'],
        Bridge: ['wheel', 'Opens your back and shoulders together.', ['Lie down, feet close to your bottom, hands by your ears.', 'Push up and move your chest towards the wall behind your head.', 'Aim for shoulders over your wrists. Feel it along your whole back, not one spot low down.'], 'Walk your feet away if your lower back pinches, or stay with a small bridge.'],
        'Lunge with foot catch': ['trickLunge', 'A scorpion, safely on the ground.', ['Kneel in a low lunge with your {stand} foot in front, something soft under the back knee.', 'Reach back and hold the {lift} foot, or use a strap.', 'Lift your chest first, then draw the foot in. Squeeze the bottom on the back leg.'], 'The side on the timer is the leg in front.'],
        'Scorpion with a strap': ['trickScorpion', 'The shape, with longer arms.', ['Loop a strap around your {lift} foot and stand on your {stand} leg beside a wall.', 'Hold it over your head with both hands, elbows pointing up.', 'Lift your chest, then walk your hands down the strap. Stop where you can still breathe easily.'], '', 'stand'],
        Scorpion: ['trickScorpion', 'Foot to head, back knee bent.', ['Stand on your {stand} leg beside a wall. Catch the inside of your {lift} foot behind you.', 'Turn that elbow up to the ceiling, then bring the other hand to meet it.', 'Press the foot back into your hands and keep your chest up.'], 'Keep the foot and hands pushing against each other. That is what makes it steady.', 'stand'],
        'Needle with a strap': ['trickNeedle', 'Straighten a little more each week.', ['Start in your scorpion with a strap, standing on your {stand} leg.', 'Press the {lift} foot up and back so the knee starts to straighten.', 'Walk your hands along the strap. Chest up, standing leg straight.'], '', 'stand'],
        Needle: ['trickNeedle', 'A standing split behind you, held overhead.', ['Go through your scorpion first, standing on your {stand} leg beside a wall.', 'Walk your hands from the foot to the ankle or shin, one at a time.', 'Push the {lift} leg up and straight against your hands. Look forward and keep your chest up.', 'Come down the same way: bend the knee, let go with control.'], 'If the chest drops, the balance goes. Less height with a lifted chest is better.', 'stand'],
      },
      path: [
        ['Strong, lifted legs', 'You can let go of a lifted leg and keep it up for 5 seconds without swinging.'],
        ['Standing split and scale', 'You can hold a scale for 10 seconds on each leg, at about hip height.'],
        ['Heel stretch', 'You can hold it for 10 seconds with a tall chest and a straight standing leg.'],
        ['Open back and shoulders', 'You can hold a bridge for 20 seconds and breathe, with nothing pinching.'],
        ['Scorpion', 'You can hold it for 10 seconds beside a wall without grabbing it.'],
        ['Needle', 'Five calm seconds. Enjoy it, this is a big one.'],
      ],
      safe: [
        'Only go deep when you are warm. Do the whole warm-up, every time.',
        'Being flexible and holding a trick are different. If your leg drops when you let go, it needs strength, not more stretching.',
        'Share the bend between hips, upper back and shoulders. A pinch low in your back means come out.',
        'Stand beside a wall, on a mat or a floor that isn\'t slippery. Use a strap instead of yanking.',
        'Two to four days a week, with a day off after deep backbends.',
        'Stop if you feel sharp pain, tingling or numbness. If it stays, have it checked.',
      ],
      after: 'If you used to be able to do something, start one step below where you left off.',
    },

    hand: {
      blurb: 'Crow, wall holds, and a full handstand',
      soon: 'Your wrists worked not long ago. If they feel tired, rest today.',
      words: () => ({}),
      drills: {
        'Wrist rocks': ['handWrist', 'Gets your wrists ready to carry you.', ['On hands and knees, fingers spread wide.', 'Rock slowly forward and back over your hands.', 'Go only as far as feels comfortable.']],
        'Backward wrist rocks': ['handWrist', 'The same, with your fingers pointing to your knees.', ['Turn your hands so your fingers point towards your knees.', 'Rock back gently until you feel a stretch.', 'Keep your weight light.']],
        'Palm lifts': ['handWrist', 'Strength for balancing.', ['On hands and knees, press your fingers into the floor.', 'Lift the heels of your hands, then lower slowly.', 'These are the muscles that stop you tipping over.']],
        'Fingertip press': ['handPlank', 'Your brakes in a handstand.', ['Hold a plank, on your knees if you like.', 'Press your fingertips into the floor as if gripping it.', 'Press for 3 seconds, relax, and repeat until the time is up.']],
        'Plank push': ['handPlank', 'Learn to push the floor away.', ['Hold a plank with straight arms.', 'Let your chest sink a little, then push the floor away so your upper back rounds.', 'Your elbows stay straight the whole time.']],
        'Pike hold': ['downDog', 'Half way to upside down.', ['From a plank, walk your feet in and lift your hips high.', 'Push tall through your shoulders, ears between your arms.', 'Bend your knees if your legs are tight.']],
        'Hollow hold': ['handHollow', 'The body shape of a handstand, lying down.', ['Lie on your back and press your lower back into the floor.', 'Lift your shoulders and legs a little, arms by your ears.', 'If your back lifts off the floor, bend your knees or raise your legs.']],
        'Crow toe lifts': ['handCrow', 'Meet your balance point.', ['Squat with your hands on the floor, a cushion in front of your head.', 'Rest your knees high on the backs of your arms and lean forward.', 'Lift one foot, then the other. Look ahead, not down.']],
        Crow: ['handCrow', 'Your first arm balance.', ['Same start: hands down, knees on your arms, cushion in front.', 'Lean forward slowly until your feet feel light. Don\'t jump into it.', 'Grip with your fingertips and push the floor away. To come down, sit back.']],
        'Low wall hold': ['handLow', 'Feel your weight on your hands, near the ground.', ['Start in a plank with your feet at the bottom of a wall.', 'Walk your feet up until they are at hip height, hips over your shoulders.', 'Push tall and hold. Walk your feet back down.']],
        'Wall walks': ['handLow', 'Up a little, and down with control.', ['Plank with your feet against the wall, chest towards it.', 'Walk your feet up and your hands in, only as far as you can walk back.', 'Going down: hands walk away first, then the feet. Save some strength for it.']],
        'Wall handstand': ['handWall', 'Facing the wall, where good handstands are made.', ['Walk up until your hands are 10 to 20 cm from the wall, or as close as you can walk back from.', 'Only your toes touch. Straight arms, shoulders pushed up to your ears.', 'Ribs in, bottom squeezed, eyes between your hands.', 'Walk down before you are tired.'], 'The rest before each hold is for walking up, and the rest after it is for walking down.'],
        'Small cartwheels': ['handCart', 'Your safe way out, so learn it before kicking up.', ['Draw a line on the floor. Put one hand on it, then the other.', 'Let your legs go around low and bent. It doesn\'t need to look nice.', 'Land one foot at a time, facing where you came from.']],
        'Cartwheel exit': ['handCart', 'What to do when you tip over.', ['Away from the wall, put your hands down and kick up low.', 'Move your weight onto one hand and step the other hand around.', 'Turn your hips and let your feet come down to the side, one at a time.', 'Do it until you don\'t have to think about it.']],
        'Low kicks': ['handKick', 'Find out how little you need.', ['Hands down, shoulders over your hands, one leg stretched behind.', 'Swing that leg up and let the other just leave the floor.', 'Land softly on the same foot. Arms stay straight.']],
        'Kick up to the wall': ['handKick', 'Arrive like a feather.', ['Face the wall and put your hands down about a hand\'s length from it.', 'Swing one straight leg up and push gently with the other.', 'Bring your legs together and let your heels touch softly.', 'A loud thump means too much kick.']],
        'Toe pulls': ['handPull', 'Little moments of balance.', ['In your wall handstand, take one foot off the wall.', 'Pull the other toe away by pressing your fingertips down. Don\'t push off with your foot.', 'Float for 1 to 3 seconds, then come back.']],
        'Free handstand tries': ['handFree', 'No wall, just you.', ['Only with a clear 2 metres all around, on grass or a mat.', 'Use your softest kick. Tipping over? Press your fingertips. Falling back? Press the heels of your hands.', 'Going too far? Cartwheel out, straight away.']],
      },
      path: [
        ['Wrists and shoulders', 'A plank feels fine on your wrists, and you can hold a hollow for 30 seconds.'],
        ['Crow', 'You can stay up for 10 calm seconds and come down softly.'],
        ['Facing the wall', 'You can hold a wall handstand for 30 to 45 seconds with straight arms, and walk down with control.'],
        ['Safe exits and kick-ups', 'You can cartwheel out to either side without thinking, and 8 of 10 kicks touch the wall softly.'],
        ['Free balance', 'You can balance for 5 to 10 seconds. From here it is only practice.'],
      ],
      safe: [
        'Learn the way out before the way up: walk down from the wall, and cartwheel out when you kick up.',
        'Use a mat that doesn\'t slide or grass, with nothing near you and a bare wall.',
        'Stop the set when your elbows bend or your shoulders sink. That is when falls happen.',
        'Ten to fifteen minutes, three to five days a week, beats one long practice.',
        'Sharp wrist pain means stop for today. A folded mat under the heels of your hands makes the angle easier.',
        'Ask a doctor first if you have high blood pressure, glaucoma or another eye problem, dizziness or fainting, a neck, shoulder or wrist injury, or if you\'re pregnant.',
      ],
      after: 'Turn on the voice in Settings, so you don\'t have to look at the screen while you\'re upside down.',
    },
  };

  const DRILLS = Object.fromEntries(Object.entries(SKILLS).map(([type, x]) => [type, Object.fromEntries(Object.keys(x.drills).map((k) => [k.toLowerCase(), k]))]));
  // "Half turns, the other way" is about half turns, mirrored.
  function find(type, name) {
    if (!SKILLS[type]) return null;
    const [head, ...rest] = String(name).split(',').map((x) => x.trim().toLowerCase());
    const whole = DRILLS[type][String(name).trim().toLowerCase()];
    const k = whole || DRILLS[type][head];
    return k ? { name: k, other: !whole && rest.some((x) => x.includes('other way')) } : null;
  }
  function words(text, map) {
    return text.replace(/\{(\w)(\w+)\}/g, (_, a, b) => { const v = map[(a + b).toLowerCase()]; if (!v) return '{?}'; return a === a.toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v; });
  }
  // Moves where the timer's side is the leg you stand on.
  const stands = (type, name) => { const f = find(type, name); return !!f && SKILLS[type].drills[f.name][4] === 'stand'; };

  function art(type, id, side) {
    const x = SKILLS[type];
    return h('div', { class: `posebox ${App.TYPE[type].color}${x.drawn && side !== x.drawn ? ' mirror' : ''}` }, root.Poses.draw(id));
  }
  // side: "Right side" or "Left side" when a timer is showing one.
  function sheet(type, name, side, fromAll) {
    const x = SKILLS[type];
    const { name: k, other } = find(type, name);
    const [id, line, how, extra] = x.drills[k];
    const mine = x.key ? App.data[x.key] : 'right';
    let now = other ? opposite(mine) : mine;
    // Skating and turning have a direction; the rest follow the side on the timer.
    if (side) { const s = /left/i.test(side) ? 'left' : 'right'; now = type === 'turn' ? opposite(s) : type === 'trick' ? s : now; }
    const map = x.words(now);
    App.openSheet(other ? `${k}, the other way` : k, h('p', { class: 'muted' }, line), art(type, id, now),
      extra ? h('p', {}, h('b', {}, words(extra, map))) : null,
      h('ol', { class: 'how' }, how.map((t) => h('li', {}, words(t, map)))),
      fromAll ? btn('Back to all moves', () => allSheet(type, k), 'wide') : null);
  }

  function allSheet(type, from) {
    const x = SKILLS[type];
    App.openSheet('Every move', h('div', { class: `poses skill ${App.TYPE[type].color}` }, Object.entries(x.drills).map(([k, d]) => h('button', { 'data-pose': k, onclick: () => sheet(type, k, null, true) },
      root.Poses.draw(d[0]), h('span', {}, k)))));
    const at = from && [...document.querySelectorAll('#sheet [data-pose]')].find((el) => el.dataset.pose === from);
    if (at) at.scrollIntoView({ block: 'center' });
  }
  const pathSheet = (type) => App.openSheet('When to move on', h('p', {}, 'Stay with each one as long as you like. Move on when this feels easy:'),
    h('ol', { class: 'moves' }, SKILLS[type].path.map(([name, when]) => h('li', { class: 'stack' }, h('b', {}, name), h('span', {}, when)))));
  const safeSheet = (type) => App.openSheet('Stay safe', h('ul', { class: 'how' }, SKILLS[type].safe.map((t) => h('li', {}, t))), h('p', { class: 'muted' }, SKILLS[type].after));

  App.skillCard = (type) => {
    const x = SKILLS[type];
    const last = App.data.sessions.find((s) => s.type === type && s.count);
    const soon = x.soon && last && Date.now() - last.start < 36 * 36e5;
    return h('section', { class: 'card' }, h('h2', {}, x.ask || 'New here? Start at the top'),
      x.ask ? App.seg(x.ask, x.options, App.data[x.key], (v) => { App.data[x.key] = v; App.save(); App.render(); }) : h('p', {}, 'Already strong? Try the first one anyway. If it feels easy, move on the same day.'),
      x.hint ? h('p', { class: 'muted' }, typeof x.hint === 'function' ? x.hint(App.data[x.key]) : x.hint) : null,
      soon ? h('p', {}, x.soon) : null,
      h('div', { class: 'wrap' }, btn('When to move on', () => pathSheet(type), 'soft'), btn('Stay safe', () => safeSheet(type), 'soft'), btn('Every move', () => allSheet(type), 'soft')));
  };

  App.views.skills = () => ({ color: 'cream', body: [
    h('header', { class: 'bar loose' }, App.round('back', 'Back', () => App.go('start'))),
    h('h1', { class: 'huge pad' }, 'New tricks', h('br'), h('span', { class: 'light' }, 'step by step')),
    Object.entries(SKILLS).map(([type, x]) => h('button', { class: `trick ${App.TYPE[type].color}`, onclick: () => App.go('type', { type }) },
      h('span', { class: 'stack' }, h('b', {}, App.TYPE[type].label), h('small', {}, x.blurb)), App.cat(App.TYPE[type].pose, type))),
  ] });

  root.Skills = { SKILLS, find, words, sheet, stands };
})(window);
