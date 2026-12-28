// The words and lists: exercises, yoga sequences, starter routines and what the cat says.
(function (root) {
  'use strict';
  const W = root.Workout;

  // kind: weight (kilos and reps), body (reps, extra weight optional), time (seconds)
  const group = (name, kind, list) => list.split(', ').map((n) => ({ name: n, kind, group: name }));
  const EXERCISES = [
    ...group('Legs and glutes', 'weight', 'Squat (Barbell), Goblet Squat, Front Squat, Leg Press, Deadlift (Barbell), Romanian Deadlift, Sumo Deadlift, Hip Thrust, Bulgarian Split Squat, Lunge (Dumbbell), Step Up, Leg Extension, Leg Curl, Hip Abductor, Hip Adductor, Calf Raise, Kettlebell Swing, Cable Kickback'),
    ...group('Legs and glutes', 'body', 'Bodyweight Squat, Glute Bridge, Reverse Lunge, Jump Squat'),
    ...group('Chest', 'weight', 'Bench Press (Barbell), Bench Press (Dumbbell), Incline Bench Press (Dumbbell), Chest Press (Machine), Chest Fly'),
    ...group('Chest', 'body', 'Push Up, Knee Push Up, Incline Push Up, Dip'),
    ...group('Back', 'weight', 'Lat Pulldown, Seated Row (Cable), Bent Over Row (Barbell), Row (Dumbbell), Face Pull, Back Extension'),
    ...group('Back', 'body', 'Pull Up, Chin Up, Inverted Row, Superman'),
    ...group('Shoulders', 'weight', 'Overhead Press (Barbell), Shoulder Press (Dumbbell), Lateral Raise, Front Raise, Rear Delt Fly'),
    ...group('Shoulders', 'body', 'Pike Push Up'),
    ...group('Arms', 'weight', 'Bicep Curl (Dumbbell), Hammer Curl, Bicep Curl (Cable), Triceps Pushdown, Overhead Triceps Extension'),
    ...group('Core', 'body', 'Sit Up, Crunch, Leg Raise, Russian Twist, Dead Bug, Mountain Climber, Burpee'),
    ...group('Core', 'time', 'Plank, Side Plank, Hollow Hold, Wall Sit, Dead Hang, L-Sit'),
  ];

  // ---------- yoga ----------
  const reps = (name, n, sides) => ({ name, mode: 'reps', n, ...(sides ? { sides } : {}) });
  const hold = (name, n = 5) => ({ name, mode: 'breaths', n });
  const both = (name, n = 5) => ({ name, mode: 'breaths', n, sides: true });
  const time = (name, n, sides) => ({ name, mode: 'time', n, sides });

  const SUNS = [reps('Surya Namaskara A', 5), reps('Surya Namaskara B', 5)];
  const STANDING = [
    hold('Padangusthasana'), hold('Padahastasana'), both('Utthita Trikonasana'), both('Parivrtta Trikonasana'),
    both('Utthita Parsvakonasana'), both('Parivrtta Parsvakonasana'),
    hold('Prasarita Padottanasana A'), hold('Prasarita Padottanasana B'), hold('Prasarita Padottanasana C'), hold('Prasarita Padottanasana D'),
    both('Parsvottanasana'),
  ];
  const BALANCES = [both('Utthita Hasta Padangusthasana'), both('Ardha Baddha Padmottanasana'), hold('Utkatasana'), both('Virabhadrasana I'), both('Virabhadrasana II')];
  const SEATED_START = [hold('Dandasana'), hold('Paschimottanasana'), hold('Purvottanasana')];
  const SEATED_HALF = [both('Ardha Baddha Padma Paschimottanasana'), both('Triang Mukha Eka Pada Paschimottanasana'), both('Janu Sirsasana A'), both('Janu Sirsasana B'), both('Janu Sirsasana C'), both('Marichyasana A'), both('Marichyasana B'), both('Marichyasana C'), both('Marichyasana D')];
  const NAVASANA = { name: 'Navasana, lift between each', mode: 'reps', n: 5 };
  const SEATED_REST = [
    hold('Bhujapidasana'), hold('Kurmasana'), hold('Supta Kurmasana'), reps('Garbha Pindasana rolls', 9), hold('Kukkutasana'),
    hold('Baddha Konasana A'), hold('Baddha Konasana B'), hold('Upavistha Konasana A'), hold('Upavistha Konasana B'), hold('Supta Konasana'),
    both('Supta Padangusthasana'), hold('Ubhaya Padangusthasana'), hold('Urdhva Mukha Paschimottanasana'), hold('Setu Bandhasana'),
  ];
  const BACKBENDS = [reps('Urdhva Dhanurasana', 3), hold('Paschimottanasana', 10)];
  const CLOSING = [
    hold('Salamba Sarvangasana', 15), hold('Halasana', 8), hold('Karnapidasana', 8), hold('Urdhva Padmasana', 8), hold('Pindasana', 8),
    hold('Matsyasana', 8), hold('Uttana Padasana', 8), hold('Sirsasana', 15), hold('Balasana', 5),
  ];
  const LAST = [hold('Yoga Mudra', 10), hold('Padmasana', 10), hold('Utpluthih', 10), time('Savasana', 300)];

  // ---------- skating jumps, off the ice ----------
  const WARM = [time('Warm up: march and swing your arms', 90), time('Easy squats', 40), time('Skip rope, real or pretend', 60), time('Calf raises', 30)];
  const COOL = [time('Calf stretch', 30, true), time('Quad stretch', 30, true)];

  // ---------- dance turns ----------
  const TWARM = [time('Warm up: march and swing your arms', 60), time('Ankle circles', 20, true), reps('Pliés', 8), reps('Rises', 10)];
  const TCOOL = [time('Calf stretch', 30, true), time('Ankle circles', 20, true)];
  // ---------- flexibility tricks ----------
  const KWARM = [time('Warm up: march and swing your arms', 90), time('Leg swings', 25, true), time('Low lunge', 40, true), time('Half split', 40, true)];
  const KCOOL = [time('Lying twist', 30, true), time("Child's pose", 45)];
  // ---------- handstands ----------
  const WRISTS = [reps('Wrist rocks', 10), reps('Backward wrist rocks', 10), reps('Palm lifts', 10), reps('Plank push', 10)];
  const HCOOL = [time('Wrist stretch', 20, true), time("Child's pose", 45)];

  const starters = () => [
    { id: 'lift-a', type: 'strength', name: 'Full body A', items: [{ ex: 'Goblet Squat', sets: 3 }, { ex: 'Bench Press (Dumbbell)', sets: 3 }, { ex: 'Seated Row (Cable)', sets: 3 }, { ex: 'Plank', sets: 3 }] },
    { id: 'lift-b', type: 'strength', name: 'Full body B', items: [{ ex: 'Romanian Deadlift', sets: 3 }, { ex: 'Shoulder Press (Dumbbell)', sets: 3 }, { ex: 'Lat Pulldown', sets: 3 }, { ex: 'Hip Thrust', sets: 3 }] },
    { id: 'lift-home', type: 'strength', name: 'At home, no weights', items: [{ ex: 'Push Up', sets: 3 }, { ex: 'Bodyweight Squat', sets: 3 }, { ex: 'Glute Bridge', sets: 3 }, { ex: 'Dead Bug', sets: 3 }] },
    { id: 'hiit-tabata', type: 'hiit', name: 'Tabata', rounds: 8, gap: 0, rest: 10, ready: 10, items: [time('Go!', 20)] },
    { id: 'hiit-body', type: 'hiit', name: 'Bodyweight circuit', rounds: 3, gap: 15, rest: 60, ready: 10, items: ['Jump Squat', 'Push Up', 'Mountain Climber', 'Reverse Lunge', 'High Knees', 'Plank'].map((n) => time(n, 40)) },
    { id: 'flex-full', type: 'stretch', name: 'Full body stretch', gap: 8, ready: 10, items: [time('Cat and cow', 45), time('Downward dog', 40), time('Low lunge', 45, true), time('Half split', 45, true), time('Pigeon', 60, true), time('Seated forward fold', 60), time('Butterfly', 60), time('Lying twist', 45, true)] },
    { id: 'flex-split', type: 'stretch', name: 'Front splits', gap: 10, ready: 10, items: [time('Low lunge', 60, true), time('Half split', 60, true), time('Quad stretch, back knee bent', 45, true), time('Lying hamstring stretch', 60, true), time('Front split', 60, true), time("Child's pose", 45)] },
    { id: 'flex-top', type: 'stretch', name: 'Neck and shoulders', gap: 5, ready: 5, items: [time('Neck tilt', 30, true), time('Arm across the chest', 30, true), time('Overhead triceps stretch', 30, true), time('Doorway chest stretch', 45), time('Thread the needle', 45, true), time('Puppy pose', 60)] },
    { id: 'skate-land', type: 'skate', name: 'Balance and landings', gap: 10, ready: 10, items: [...WARM, time('Landing position', 20), time('Landing position', 20), time('Air position', 20), reps('Snap into air position', 6), reps('Waltz jump steps', 5), time('Landing position', 30), time('One-leg sit to a chair', 30, true), time('Side Plank', 25, true), ...COOL] },
    { id: 'skate-turns', type: 'skate', name: 'First turns', gap: 20, ready: 10, items: [...WARM, reps('Straight jumps', 5), reps('Quarter turns', 8), reps('Quarter turns, the other way', 8), reps('Half turns', 5), reps('Half turns, the other way', 4), reps('Half turns', 5), time('Landing position', 20), time('One-leg sit to a chair', 30, true), time('Plank', 40), ...COOL] },
    { id: 'skate-full', type: 'skate', name: 'Full turns', gap: 25, ready: 10, items: [...WARM, reps('Straight jumps', 5), reps('Half turns', 5), reps('Half turns, the other way', 4), reps('Snap into air position', 6), reps('Full turns', 4), reps('Full turns', 4), reps('Full turn, hop out', 4), time('Landing position', 20), time('Skater hops', 30), time('Plank', 40), ...COOL] },
    { id: 'skate-waltz', type: 'skate', name: 'Waltz jump', gap: 25, ready: 10, items: [...WARM, reps('Straight jumps', 5), reps('Half turns', 5), reps('Waltz jump steps', 5), reps('Waltz jump', 5), reps('Waltz jump', 5), reps('Waltz jump', 5), time('Landing position', 20), time('One-leg sit to a chair', 30, true), time('Side Plank', 25, true), ...COOL] },
    { id: 'skate-single', type: 'skate', name: 'Salchow, toe loop and loop', gap: 30, ready: 10, items: [...WARM, reps('Half turns', 5), reps('Full turn, hop out', 4), reps('Waltz jump', 4), reps('Salchow', 5), reps('Toe loop', 5), reps('Loop', 5), time('Landing position', 20), time('Skater hops', 30), time('Plank', 40), ...COOL] },
    { id: 'turn-balance', type: 'turn', name: 'Balance first', gap: 10, ready: 10, items: [...TWARM, time('High balance', 15), time('High balance', 20), time('Passé balance', 20, true), reps('Spotting steps', 4), reps('Spotting steps, the other way', 4), time('Plank', 30), ...TCOOL] },
    { id: 'turn-quarter', type: 'turn', name: 'Quarter turns', gap: 15, ready: 10, items: [...TWARM, time('Passé balance', 20, true), time('Turn preparation', 15), reps('Up to passé', 6), reps('Quarter turns', 8), reps('Up to passé, the other way', 6), reps('Quarter turns, the other way', 8), reps('Spotting steps', 4), time('High balance', 20), ...TCOOL] },
    { id: 'turn-chaine', type: 'turn', name: 'Chaînés', gap: 20, ready: 10, items: [...TWARM, reps('Spotting steps', 4), reps('Half turn steps', 8), reps('Half turn steps, the other way', 8), reps('Chaînés', 4), reps('Chaînés', 4), reps('Chaînés, the other way', 4), time('Passé balance', 20, true), time('Plank', 30), ...TCOOL] },
    { id: 'turn-half', type: 'turn', name: 'Half pirouettes', gap: 20, ready: 10, items: [...TWARM, time('Passé balance', 25, true), reps('Up to passé', 5), reps('Quarter turns', 4), reps('Half pirouettes', 5), reps('Half pirouettes', 5), reps('Half pirouettes, the other way', 5), reps('Chaînés', 4), time('High balance', 20), ...TCOOL] },
    { id: 'turn-full', type: 'turn', name: 'First pirouette', gap: 25, ready: 10, items: [...TWARM, time('Passé balance', 25, true), reps('Up to passé', 5), reps('Half pirouettes', 4), reps('Pirouette', 4), reps('Pirouette', 4), reps('Pirouette', 4), reps('Pirouette, the other way', 4), reps('Chaînés', 4), time('High balance', 20), ...TCOOL] },
    { id: 'trick-lift', type: 'trick', name: 'Strong, lifted legs', gap: 10, ready: 10, items: [...KWARM, time('Standing balance', 25, true), reps('Front leg lifts', 6, true), reps('Back leg lifts', 8, true), reps('Catch and let go', 4, true), reps('Chest lifts', 8), ...KCOOL] },
    { id: 'trick-scale', type: 'trick', name: 'Standing split and scale', gap: 12, ready: 10, items: [...KWARM, reps('Back leg lifts', 6, true), time('Standing split', 25, true), time('Standing split', 25, true), time('Scale', 12, true), time('Scale', 12, true), reps('Chest lifts', 8), ...KCOOL] },
    { id: 'trick-heel', type: 'trick', name: 'Heel stretch', gap: 12, ready: 10, items: [...KWARM, reps('Front leg lifts', 6, true), time('Heel stretch with a strap', 20, true), time('Heel stretch', 12, true), time('Heel stretch', 12, true), reps('Catch and let go', 4, true), ...KCOOL] },
    { id: 'trick-back', type: 'trick', name: 'Open back and shoulders', gap: 15, ready: 10, items: [time('Warm up: march and swing your arms', 90), time('Cat and cow', 45), time('Low lunge', 40, true), time('Puppy pose', 45), reps('Chest lifts', 8), time('Bridge', 12), time('Bridge', 15), time('Bridge', 15), time('Lunge with foot catch', 25, true), reps('Back leg lifts', 6, true), ...KCOOL] },
    { id: 'trick-scorpion', type: 'trick', name: 'Scorpion', gap: 15, ready: 10, items: [...KWARM, time('Puppy pose', 45), reps('Chest lifts', 8), time('Bridge', 15), time('Lunge with foot catch', 25, true), reps('Back leg lifts', 6, true), time('Scorpion with a strap', 15, true), time('Scorpion', 10, true), ...KCOOL] },
    { id: 'trick-needle', type: 'trick', name: 'Needle', gap: 15, ready: 10, items: [...KWARM, time('Puppy pose', 45), time('Bridge', 15), time('Standing split', 25, true), reps('Back leg lifts', 6, true), time('Scorpion', 10, true), time('Needle with a strap', 15, true), time('Needle', 8, true), ...KCOOL] },
    { id: 'hand-wrists', type: 'hand', name: 'Wrists and shoulders', gap: 12, ready: 10, items: [...WRISTS, time('Fingertip press', 20), time('Pike hold', 25), time('Hollow hold', 20), reps('Plank push', 10), time('Pike hold', 25), time('Hollow hold', 20), ...HCOOL] },
    { id: 'hand-crow', type: 'hand', name: 'Crow', gap: 25, ready: 10, items: [...WRISTS, time('Pike hold', 25), reps('Crow toe lifts', 6), time('Crow', 10), time('Crow', 10), time('Crow', 10), time('Low wall hold', 15), time('Hollow hold', 25), ...HCOOL] },
    { id: 'hand-wall', type: 'hand', name: 'Facing the wall', gap: 40, ready: 10, items: [...WRISTS, time('Hollow hold', 25), time('Low wall hold', 20), reps('Wall walks', 2), time('Wall handstand', 15), time('Wall handstand', 15), time('Wall handstand', 15), ...HCOOL] },
    { id: 'hand-exit', type: 'hand', name: 'Safe exits and kick-ups', gap: 30, ready: 10, items: [...WRISTS, time('Hollow hold', 25), reps('Small cartwheels', 4, true), reps('Cartwheel exit', 4, true), reps('Low kicks', 6), reps('Kick up to the wall', 5), time('Wall handstand', 20), ...HCOOL] },
    { id: 'hand-free', type: 'hand', name: 'Free balance', gap: 35, ready: 10, items: [...WRISTS, time('Wall handstand', 30), reps('Cartwheel exit', 3, true), reps('Toe pulls', 6), reps('Free handstand tries', 5), reps('Free handstand tries', 5), time('Hollow hold', 30), ...HCOOL] },
    { id: 'yoga-suns', type: 'yoga', name: 'Sun salutations', gap: 5, ready: 5, items: [...SUNS, time('Savasana', 180)] },
    { id: 'yoga-short', type: 'yoga', name: 'Ashtanga, short practice', gap: 10, ready: 5, items: [...SUNS, ...STANDING, ...SEATED_START, ...LAST] },
    { id: 'yoga-half', type: 'yoga', name: 'Ashtanga, half primary', gap: 10, ready: 5, items: [...SUNS, ...STANDING, ...BALANCES, ...SEATED_START, ...SEATED_HALF, NAVASANA, ...BACKBENDS, ...CLOSING, ...LAST] },
    { id: 'yoga-full', type: 'yoga', name: 'Ashtanga, full primary', gap: 10, ready: 5, items: [...SUNS, ...STANDING, ...BALANCES, ...SEATED_START, ...SEATED_HALF, NAVASANA, ...SEATED_REST, ...BACKBENDS, ...CLOSING, ...LAST] },
  ].map(W.cleanRoutine);

  // ---------- what the cat says ----------
  const SAY = {
    morning: ['Morning! Big stretch first. I always do one.', 'Good morning, champion.', 'Up already? Impressive.', 'Fresh day. What are we moving?', 'Breakfast, then greatness. Or greatness, then breakfast.'],
    afternoon: ['Hi, you! Ready when you are.', 'A little movement goes a long way.', 'I saved you a spot on the mat.', 'You, me, ten minutes. Deal?', "I've been warming up all day. In a sunbeam."],
    evening: ['Evening! Something gentle, or something spicy?', 'Still time for a good stretch.', 'Let the day go. Move a little.', 'Night is when cats do their best work.', 'Whatever you did today, it counts.'],
    today: ['You already moved today. Look at you!', "Today's workout: done. Pride: enormous.", 'You showed up today. That was the hard part.', 'Done for today! Rest is training too.', 'I told all the other cats about your workout.'],
    goal: ['Weekly goal met! I am purring.', 'You did the whole week. Wow!', 'Goal reached. Everything from here is a treat.', 'You said you would, and you did.'],
    almost: ['One more and the week is yours!', 'So close to your goal. I can smell it.', 'Just one more this week. You have got this.'],
    back: ["You're here! That's all that matters.", 'Missed you! Shall we start small?', 'Welcome back. No catching up needed.', 'Every day is a good day to begin again.'],
    first: ["Hi! I'm so glad you're here. Tap the plus to start.", ],
    set: ['Strong!', 'Clean!', 'Yes! Like that.', 'Lovely set.', 'You make that look easy.', 'Paws up!', 'That one counted.', 'Smooth.', 'Power!', 'Another one done.', 'Look at you go.', 'Beautiful.', 'Nice and steady.', 'I felt that from here.', 'Mighty!'],
    record: ['New record! You just outdid yourself.', "You've never done that before!", 'A personal best! I need to sit down.', "Record broken. I'll clean it up.", 'Stronger than every past you!'],
    ready: ['Here we go!', 'Ready? I am.', 'Deep breath in.', 'Paws in position.', 'This is going to feel good.'],
    rest: ['Breathe. You earned it.', 'Shake it out.', 'Sip of water?', 'Rest is where strength grows.', 'Slow breath in, slow breath out.', 'Loosen your shoulders.', 'Good. Get ready for the next one.', 'Tiny nap? No? OK.'],
    hiit: ['Go go go!', 'You can do hard things!', 'Fast paws!', 'Stay with it!', 'Strong to the end!', 'Fierce!', 'This is your moment!', "Don't stop now!", 'Claws out!'],
    stretch: ['Soften into it.', 'Breathe into the tight part.', 'No forcing. Just breathing.', 'Longer with every exhale.', 'Relax your jaw.', 'Melt like a cat in the sun.', 'A little further than yesterday.', 'Gentle is good.', 'Your future hips say thanks.'],
    yoga: ['Steady breath.', 'Long inhale, long exhale.', 'Soft face, strong legs.', 'Find your drishti.', 'Breath first, shape second.', 'Exactly where you need to be.', 'A little practice, most days.', 'Root down, grow tall.', 'Let the breath lead.'],
    skate: ['Up, then around.', 'Soft knees!', 'Land like a cat. I would know.', 'Tight in the air!', 'Quiet landings are the prettiest.', 'Eyes up, chin up.', 'Always on your feet. Mostly.', 'That one had air!', 'Fly!', 'Hold it... and smile.'],
    turn: ['Up first, then around.', 'Eyes on your spot!', 'Tall like a proud cat.', 'Press down to grow up.', 'Soft landing. Lovely.', 'Quiet shoulders.', 'Wobbles are how balance is made.', 'Head last, head first!', 'So graceful. I am taking notes.', 'Hold it... and smile.'],
    trick: ['Chest up, chin up.', 'Strong and long.', 'Lift it, don\'t swing it.', 'Breathe. Then a little higher.', 'Push against your hands.', 'No pinching, just reaching.', 'Bendy AND strong.', 'I taught you that one, right?', 'Steady standing foot.', 'Gorgeous line!'],
    hand: ['Push the floor away!', 'Straight arms.', 'Down before you\'re tired.', 'Fingertips are your brakes.', 'Tight like a pencil.', 'The world looks fun from here.', 'Slow up, slower down.', 'Shoulders to your ears.', 'Every second counts here.', 'Strong paws!'],
    walk: ['One foot, then the other.', 'Nice pace!', 'Your heart loves this.', 'Prowling along beautifully.', 'Look at you, going places.'],
    done: ['You did it! I never doubted you.', 'That was all you. Be proud.', "Finished! Tomorrow's you says thank you.", 'Workout complete. Treats all round.', 'You kept a promise to yourself.', 'Another one in the book!', 'You were brilliant today.', 'I would clap, but: paws.'],
    short: ['Short still counts. Well done.', 'Something beats nothing, every time.', 'You showed up. That is the habit.'],
  };
  const last = {};
  // A random line, never the same one twice in a row.
  function say(kind) {
    const lines = SAY[kind];
    let i;
    do i = Math.floor(Math.random() * lines.length); while (lines.length > 1 && i === last[kind]);
    last[kind] = i;
    return lines[i];
  }

  root.Library = { EXERCISES, STYLES: ['Ashtanga', 'Vinyasa', 'Hatha', 'Yin', 'Restorative', 'Other yoga'], starters, SAY, say };
})(window);
