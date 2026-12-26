'use strict';
/* Release number. On every publish, change it here, in sw.js and all through index.html.
   Just after a publish a phone can get the old page with the new code. Stop before anything runs, and load the page again. */
const RELEASE = '5';
if (document.documentElement.dataset.v !== RELEASE) {
  window.stop();
  let tried = true;
  try { tried = sessionStorage.getItem('dm-reload') === RELEASE; sessionStorage.setItem('dm-reload', RELEASE); } catch {}
  if (tried) document.body.innerHTML = '<p style="padding:80px 24px;font:18px/1.5 system-ui;color:#fff;background:#0b1220;margin:0;min-height:100vh">Daily Moves is updating. Your data is safe. Close the app and open it again in 10 minutes.</p>';
  else fetch('./', {cache: 'reload'}).catch(() => {}).then(() => location.reload());
  throw new Error('Page and code are from different releases');
}
/* The training program. Each exercise: name, sets, low reps, high reps, rest (sec), weight step, type, how, swap.
   Types: lb = weight x reps, bw = reps only, sec = hold for time, run = mph x seconds, carry = weight x seconds. */
const UNITS = {lb: ['lb', 'reps'], bw: ['', 'reps'], sec: ['', 'sec'], run: ['mph', 'sec'], carry: ['lb', 'sec']};
const WEEKS = [
  {name: 'Find your weights', tip: 'Stop each set when you could still do 3 more good reps.'},
  {name: 'Build', tip: 'Stop each set when you could still do 2 more good reps.'},
  {name: 'Push', tip: 'The hard week. Stop with 1 good rep left.'},
  {name: 'Recover', tip: 'Lighter weights, one less set, no challenge. This is when you get stronger.'}
];
const PLAN = {
  1: {name: 'Leg strength', warm: '5 min incline walk, then 10 bodyweight squats and 10 leg swings each side.', ex: [
    ['Smith machine squat', 4, 6, 8, 120, 10, 'lb', 'Feet slightly forward, sit down between your hips, push the floor away. Set the safety stops. Log the plates only, not the bar.', 'Goblet squat with a dumbbell'],
    ['Leg press', 3, 8, 10, 90, 10, 'lb', 'Lower until your knees are near 90 degrees. Keep your lower back on the pad and never lock your knees hard.', 'Hack squat machine'],
    ['Dumbbell Romanian deadlift', 3, 8, 10, 90, 5, 'lb', 'Soft knees, push your hips back, flat back. Stop when your hamstrings feel tight. Log one dumbbell.', 'Back extension bench'],
    ['Leg curl machine', 3, 10, 12, 60, 5, 'lb', 'Curl fast, lower for a slow 3 count.', 'Stability ball leg curl'],
    ['Calf raise', 3, 12, 15, 45, 10, 'lb', 'On the leg press or calf machine. Pause at the top and stretch at the bottom.', 'Standing with dumbbells'],
    ['Plank', 3, 30, 60, 45, 0, 'sec', 'Straight line from head to heels, squeeze your glutes.', 'Plank on your knees']],
    fin: {name: 'Stair climber, 8 minutes', time: 480, how: 'How many floors can you climb? Hands light on the rails.', unit: 'floors'}},
  2: {name: 'Push strength', warm: '5 min bike, then 10 arm circles each way and 10 easy push-ups.', ex: [
    ['Dumbbell bench press', 4, 6, 8, 120, 5, 'lb', 'Shoulder blades pinched, elbows about 45 degrees from your sides. Log one dumbbell.', 'Chest press machine'],
    ['Seated dumbbell shoulder press', 3, 8, 10, 90, 5, 'lb', 'Back on the pad, press up without arching. Log one dumbbell.', 'Shoulder press machine'],
    ['Smith machine incline press', 3, 8, 10, 90, 5, 'lb', 'Bench on a low incline, bar to your upper chest. Set the safety stops. Log the plates only.', 'Incline dumbbell press'],
    ['Chest fly machine', 3, 10, 12, 60, 5, 'lb', 'Hug a big tree. Slow on the way back.', 'Cable fly'],
    ['Lateral raise', 3, 12, 15, 45, 5, 'lb', 'Lift to shoulder height, no swinging. Go light.', 'Lateral raise machine'],
    ['Triceps rope pushdown', 3, 10, 12, 45, 5, 'lb', 'Elbows pinned to your sides, spread the rope at the bottom.', 'Triceps press machine']],
    fin: {name: 'Push-ups, 3 minutes', time: 180, how: 'Total good push-ups in 3 minutes. Rest whenever you need to.', unit: 'push-ups'}},
  3: {name: 'Speed and core', warm: '5 min easy jog, then leg swings, high knees and butt kicks.', ex: [
    ['Treadmill runs', 8, 30, 30, 90, 0.5, 'run', 'Run hard but in control for 30 seconds. Slow the belt to a walk between runs, and wear the safety clip.', 'Bike sprints'],
    ['Cable woodchop', 3, 10, 12, 45, 5, 'lb', 'Turn from your hips and keep your arms long. Do both sides.', 'Torso rotation machine'],
    ['Back extension', 3, 12, 15, 45, 0, 'bw', 'Rise until your body is straight, no higher.', 'Superman holds on a mat'],
    ['Dead bug', 3, 10, 12, 45, 0, 'bw', 'Lower back glued to the mat, opposite arm and leg. Count each side.', 'Bird dog'],
    ['Side plank', 3, 20, 40, 30, 0, 'sec', 'Hips high. Do both sides and log the shorter one.', 'Side plank on your knees']],
    fin: {name: 'Bike, 10 minutes', time: 600, how: 'How far can you go? Use the same bike and level each time.', unit: 'miles'}},
  4: {name: 'Power legs', warm: '5 min bike, then 10 glute bridges, 10 lunges and 5 small jumps.', ex: [
    ['Jump squat', 4, 5, 5, 75, 0, 'bw', 'Jump as high as you can and land soft and quiet. Reset before each one.', 'Fast step-ups'],
    ['Hip thrust', 4, 8, 10, 90, 10, 'lb', 'Smith machine with a pad, or the glute machine. Chin tucked, squeeze at the top. Log the plates only.', 'Dumbbell glute bridge'],
    ['Dumbbell split squat', 3, 8, 10, 90, 5, 'lb', 'Back foot on a bench, or on the floor if that is too much. Reps are for each leg. Log one dumbbell.', 'Reverse lunges'],
    ['Leg extension', 3, 10, 12, 60, 5, 'lb', 'Pause at the top, slow on the way down.', 'Wall sit, 40 seconds'],
    ['Hip abduction machine', 3, 12, 15, 45, 10, 'lb', 'Push out and control it back in. Helps your knees when you cut and land.', 'Banded side steps'],
    ['Knee raises', 3, 8, 15, 45, 0, 'bw', 'On the captain\'s chair. Curl your hips up, no swinging.', 'Lying leg raises']],
    fin: {name: 'Wall sit', how: 'One try, thighs level with the floor. How many seconds?', unit: 'seconds'}},
  5: {name: 'Pull strength', warm: '5 min easy row or bike, then 10 arm circles and 10 light pulldowns.', ex: [
    ['Lat pulldown', 4, 8, 10, 90, 5, 'lb', 'Chest tall, pull your elbows to your back pockets.', 'Assisted pull-up machine'],
    ['Seated cable row', 4, 8, 10, 90, 5, 'lb', 'Sit tall and squeeze your shoulder blades. No rocking.', 'Row machine'],
    ['One-arm dumbbell row', 3, 8, 10, 60, 5, 'lb', 'Hand on the bench, flat back, pull to your hip. Reps are for each arm.', 'Row machine, one arm'],
    ['Face pull', 3, 12, 15, 45, 5, 'lb', 'Rope to your forehead, elbows high. Keeps your shoulders healthy.', 'Rear delt machine'],
    ['Dumbbell curl', 3, 10, 12, 45, 5, 'lb', 'Elbows still, slow on the way down. Log one dumbbell.', 'Biceps curl machine'],
    ['Hammer curl', 3, 10, 12, 45, 5, 'lb', 'Thumbs up the whole time. Log one dumbbell.', 'Rope cable curl']],
    fin: {name: 'Dead hang', how: 'One try, hanging from a bar. How many seconds? No bar? Hold two heavy dumbbells, same weight each time.', unit: 'seconds'}},
  6: {name: 'Athlete day', warm: '5 min any cardio, then 10 squats, 10 push-ups and 10 lunges.', ex: [
    ['Dumbbell squat to press', 4, 8, 10, 90, 5, 'lb', 'Squat, then drive up and press in one move. Log one dumbbell.', 'Goblet squat, then a press'],
    ['Chest press machine', 3, 8, 10, 75, 5, 'lb', 'Push fast, return slow.', 'Push-ups'],
    ['Close-grip pulldown', 3, 8, 10, 75, 5, 'lb', 'Lean back a little and pull to your upper chest.', 'Row machine'],
    ['Dumbbell step-ups', 3, 8, 10, 75, 5, 'lb', 'Whole foot on the box and drive through your heel. Reps are for each leg. Log one dumbbell.', 'Walking lunges'],
    ['Farmer carry', 4, 30, 45, 60, 5, 'carry', 'Heavy dumbbells, tall chest, quick small steps. Set them down gently. Log one dumbbell.', 'Hold them and stand still']],
    fin: {name: '10-minute rounds', time: 600, how: '10 goblet squats, 10 push-ups, 20 mountain climbers. How many full rounds in 10 minutes?', unit: 'rounds'}}
};
/* How many times the logged weight really moves per rep: both dumbbells, and both sides when reps are per side. */
const TIMES = {'Dumbbell Romanian deadlift': 2, 'Dumbbell bench press': 2, 'Seated dumbbell shoulder press': 2, 'Lateral raise': 2, 'Cable woodchop': 2, 'Dumbbell split squat': 4, 'One-arm dumbbell row': 2, 'Dumbbell curl': 2, 'Hammer curl': 2, 'Dumbbell squat to press': 2, 'Dumbbell step-ups': 4};
const GROUPS = ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Chest', 'Shoulders', 'Back', 'Arms'];
const MUSCLE = {Quads: ['Smith machine squat', 'Leg press', 'Jump squat', 'Dumbbell split squat', 'Leg extension', 'Dumbbell squat to press'], Hamstrings: ['Dumbbell Romanian deadlift', 'Leg curl machine'], Glutes: ['Hip thrust', 'Hip abduction machine', 'Dumbbell step-ups'], Calves: ['Calf raise'],
  Core: ['Plank', 'Cable woodchop', 'Dead bug', 'Side plank', 'Knee raises'], Chest: ['Dumbbell bench press', 'Smith machine incline press', 'Chest fly machine', 'Chest press machine'], Shoulders: ['Seated dumbbell shoulder press', 'Lateral raise', 'Face pull'],
  Back: ['Back extension', 'Lat pulldown', 'Seated cable row', 'One-arm dumbbell row', 'Close-grip pulldown'], Arms: ['Triceps rope pushdown', 'Dumbbell curl', 'Hammer curl', 'Farmer carry']};
for (const d in PLAN) PLAN[d].ex = PLAN[d].ex.map(([name, sets, lo, hi, rest, step, type, how, swap]) => ({name, sets, lo, hi, rest, step, type, how, swap, times: TIMES[name] || 1, muscle: GROUPS.find(g => MUSCLE[g].includes(name))}));
