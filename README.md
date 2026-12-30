# Workout

A personal tracker for strength, HIIT, flexibility, yoga, treadmill time and learning new tricks, with a black cat. It's a web app for the iPhone Home Screen.
Workout data is stored only on the phone; the app has no server and sends nothing anywhere.

## Getting it on the phone

1. The app is at https://mafergglez.github.io/workout-tracker/. Every push to `main` publishes the `app/` folder there. It contains code only, no workout data.
2. Open that address in Safari, tap Share, then Add to Home Screen.
3. Always open it from the Home Screen icon. Safari and the icon keep separate data.

## What it does

- **Strength**: routines, last time's numbers beside each set, a rest timer, records and a chart for each exercise. Bodyweight exercises count reps, holds count seconds. Lunges, dead bugs and the like log right and left; any exercise can be switched.
- **HIIT and flexibility**: interval timer with your own moves, both sides, rounds and rests. There's also a quick timer.
- **Flexibility program**: pick goals and days, and it plans the week towards about 10 minutes per muscle, counting your own routines too.
- **New tricks**: step-by-step paths for off-ice skating jumps, beginner dance turns, standing flexibility tricks (scale, heel stretch, scorpion, needle) and handstands. Each has short workouts, when to move on, safety notes, and a pop-up explaining every move for your side.
- **Yoga**: a pose-by-pose guide (sun salutations and Ashtanga included), a tap counter, or a plain clock. A button during practice pops up a drawing of the pose, and the Yoga page has the whole primary series.
- **Treadmill**: a clock, a hand-typed log, or found in Apple Health data.
- **How it felt**: rate any workout good, okay or rough, mark what hurt and add a note. Progress, Feeling compares them by week and by workout. Your last note shows under each routine, and a reminder appears for a week after something hurt.

## Bringing data in

- **Apple Health**: Settings, Import from Apple Health, then pick the `export.zip` the Health app makes. It adds past workouts and fills in heart rate and calories on ones already logged. Importing again only adds what is new. Heart rate and calories can also be typed on any workout.
- **Health shortcut** (optional): for people who want to copy numbers without a full export. It can be slow, because it goes through every reading one at a time.
- **Strong**: export the .csv from Strong's settings, then Settings, Import from Strong. Doing it twice adds nothing twice.
- **Routines from a file**: Settings, Add routines from a file. It only adds, or updates routines it added before. The file is `{ "workoutRoutines": 1, "routines": [...] }`. Keep personal ones in `private/`, which Git ignores.

The shortcut must copy one line per Health sample. Dates are ISO 8601 with the time:

    type | start | end | value | unit | source
    Heart Rate|2026-12-27T18:03:00-06:00|2026-12-27T18:03:00-06:00|128|count/min|Apple Watch

If the phone names a type in a way the app doesn't know, the app asks once what it means.

## The numbers

- **Records** need an earlier session to beat, so the first time is never a record.
- **Sets with two sides** count the weaker side for records and charts, and both sides for reps and weight lifted. They are only compared with other two-sided sets.
- **Estimated one-rep max** is Epley's formula, only for sets of 12 reps or fewer.
- **Weeks in a row** counts weeks that met your goal. The current week can add to it but not break it.
- **Steps** from the iPhone and Watch overlap, so each hour uses whichever counted more.
- **Feeling better or harder** compares the latest 3 ratings of a workout with the 3 before (2 and 2 until there are 6). One odd day is not enough to change it.
- **Found walks** are at least 10 minutes at 3 km/h or faster.
- **10 minutes a week per muscle** is where long-term flexibility gains level off in [Ingram et al., Sports Medicine, 2025](https://pubmed.ncbi.nlm.nih.gov/39614059/). Time is counted per leg, judged from the name of each move.
- **When to move on**, and how many times to do each move, are cautious judgement calls. The handstand steps lean on [this coaching guide](https://getfitcraft.com/guides/how-to-do-a-handstand), and the spotting tips on [Dance Teacher](https://dance-teacher.com/spotting-101/).
- **Tricks train strength as well as stretch**: in [a trial with dance students](https://paulogentil.com/pdf/A%20Comparison%20of%20Strength%20and%20Stretch%20Interventions%20on%20Active%20and%20Passive%20Ranges%20of%20Movement%20in%20Dancers%20-%20A%20Randomized%20Controlled%20Trial.pdf), strengthening the lifting muscles helped both active and passive range.

## Limits

- An iPhone web app can't beep while the phone is locked. The app keeps the screen on during a workout instead (iOS 18.4 or later).
- It can't read the Watch live. Data arrives when you import it.

## Files

- `app/core.js` the logic, `app/library.js` exercises, yoga sequences and everything the cat says, `app/export.js` the Health export reader, `app/flex.js` the program builder, `app/cat.js` the cat, `app/poses.js` the pose drawings and cues
- `app/app.js` shared pieces, `app/train.js` screens during a workout, `app/guide.js` the pose pop-ups, `app/skills.js` the new tricks and their moves, `app/plan.js` the program screens, `app/feel.js` ratings and the Feeling page, `app/health.js` imports and backups, `app/screens.js` the other screens, `app/demo.js` sample data
- `dev/serve.ps1` runs it on this PC at http://localhost:8124/app/ (add `?demo=1` for sample data)
- `dev/tests.html` runs the tests, `dev/cat.html` shows every cat pose, `dev/poses.html` shows every yoga pose, `dev/phones.html` shows four phones side by side, `dev/icon.html` draws the icon

To run it on the PC:

```powershell
powershell -ExecutionPolicy Bypass -File dev/serve.ps1 -Port 8124
```
