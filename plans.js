'use strict';
/* ---------- plans for different people ----------
   Workouts 1 to 6 (the athlete plan) are in plan.js. The ones here have their own numbers, and saved workouts point at those numbers,
   so never renumber or reuse one. An exercise has one definition, shared by every plan that uses it.
   MOVES: name: [rest, weight step, type, muscle, times, how, swap] */
const MOVES = {
  // gym
  'Pec deck': [60, 5, 'lb', 'Chest', 1, 'Elbows soft, bring your arms together and pause for a second.', 'Cable fly'],
  'Incline dumbbell press': [90, 5, 'lb', 'Chest', 2, 'Low incline, lower to the sides of your upper chest. Log one dumbbell.', 'Incline chest press machine'],
  'Cable lateral raise': [45, 5, 'lb', 'Shoulders', 2, 'Cable at the bottom, lift out to shoulder height. Reps are for each arm.', 'Lateral raise machine'],
  'Overhead triceps extension': [60, 5, 'lb', 'Arms', 1, 'Rope or one dumbbell behind your head, elbows pointing forward.', 'Triceps press machine'],
  'Rear delt fly': [45, 5, 'lb', 'Shoulders', 1, 'On the reverse fly machine. Lead with your elbows.', 'Face pull'],
  'Chest-supported row': [90, 5, 'lb', 'Back', 1, 'Chest on the pad, pull your elbows back and squeeze.', 'Seated cable row'],
  'Preacher curl': [60, 5, 'lb', 'Arms', 1, 'Upper arms flat on the pad, lower slowly.', 'Dumbbell curl'],
  'Hack squat': [120, 10, 'lb', 'Quads', 1, 'Lower for a slow 3 count, as deep as you can control. Log the plates only.', 'Leg press'],
  'Seated calf raise': [45, 5, 'lb', 'Calves', 1, 'Pause at the top, full stretch at the bottom.', 'Calf raise on the leg press'],
  'Cable crunch': [45, 5, 'lb', 'Core', 1, 'Kneel, curl your ribs toward your hips. Your arms only hold on.', 'Ab machine'],
  'Assisted pull-up': [90, 0, 'bw', 'Back', 1, 'Use enough help to get every rep. Use less help over time.', 'Lat pulldown'],
  'Cable kickback': [45, 5, 'lb', 'Glutes', 2, 'Lean forward a little, push your heel back without arching. Reps are for each leg.', 'Glute machine'],
  'Goblet squat': [75, 5, 'lb', 'Quads', 1, 'Hold one dumbbell at your chest, sit down between your knees, chest up.', 'Squat to a chair'],
  'Dumbbell reverse lunge': [75, 5, 'lb', 'Glutes', 4, 'Step back, lower your back knee, push through your front heel. Reps are for each leg. Log one dumbbell.', 'Split squat holding a chair'],
  'Back extension with glute squeeze': [60, 0, 'bw', 'Glutes', 1, 'Round your upper back a little and lift by squeezing your glutes.', 'Glute bridge'],
  'Shoulder press machine': [75, 5, 'lb', 'Shoulders', 1, 'Back flat on the pad, press up without shrugging.', 'Seated dumbbell shoulder press'],
  'Row machine': [75, 5, 'lb', 'Back', 1, 'Chest on the pad, pull your elbows back, return slowly.', 'Seated cable row'],
  'Incline treadmill walk': [60, 0, 'sec', null, 1, 'Fast enough to breathe hard but still talk. Try not to hold the rails.', 'Bike'],
  // barbell
  'Barbell back squat': [180, 5, 'lb', 'Quads', 1, 'Brace, sit down to at least level thighs, drive up. Set the safety bars. Log the total, bar included.', 'Smith machine squat'],
  'Barbell bench press': [180, 5, 'lb', 'Chest', 1, 'Shoulder blades pinched, feet planted. Use a spotter or safety arms. Log the total, bar included.', 'Dumbbell bench press'],
  'Barbell deadlift': [180, 10, 'lb', 'Hamstrings', 1, 'Bar over your mid foot, flat back, push the floor away. Log the total, bar included.', 'Trap bar deadlift'],
  'Barbell overhead press': [150, 5, 'lb', 'Shoulders', 1, 'Squeeze your glutes, press straight up, head through at the top. Log the total, bar included.', 'Seated dumbbell shoulder press'],
  'Barbell row': [120, 5, 'lb', 'Back', 1, 'Hinge forward, flat back, pull to your lower ribs. Log the total, bar included.', 'Chest-supported row'],
  'Paused squat': [150, 5, 'lb', 'Quads', 1, 'Lighter than your main squat. Hold the bottom for 2 seconds. Log the total, bar included.', 'Leg press'],
  // home, with or without dumbbells
  'Dumbbell floor press': [60, 5, 'lb', 'Chest', 2, 'On your back on the floor, press up, let your elbows touch down softly. Log one dumbbell.', 'Push-ups'],
  'Bent-over dumbbell row': [60, 5, 'lb', 'Back', 2, 'Hinge at your hips, flat back, pull to your hips. Log one dumbbell.', 'Rows with a loaded backpack'],
  'Standing dumbbell press': [60, 5, 'lb', 'Shoulders', 2, 'Squeeze your glutes and press up without leaning back. Log one dumbbell.', 'Pike push-ups'],
  'Dumbbell deadlift': [60, 5, 'lb', 'Hamstrings', 2, 'Push your hips back, dumbbells close to your legs, stand tall. Log one dumbbell.', 'Glute bridge'],
  'Push-ups': [60, 0, 'bw', 'Chest', 1, 'Body in one line. Hands on a counter or bench makes it easier.', 'Knee push-ups'],
  'Bodyweight squat': [45, 0, 'bw', 'Quads', 1, 'Sit back, chest up, heels down. Slow down to make it harder.', 'Squat to a chair'],
  'Bulgarian split squat': [60, 0, 'bw', 'Quads', 1, 'Back foot on a couch or chair. Reps are for each leg.', 'Reverse lunge'],
  'Reverse lunge': [45, 0, 'bw', 'Glutes', 1, 'Step back and lower straight down. Reps are for each leg.', 'Split squat holding a chair'],
  'Pike push-ups': [60, 0, 'bw', 'Shoulders', 1, 'Hips high, lower the top of your head toward the floor.', 'Hands on a chair'],
  'Towel row': [60, 0, 'bw', 'Back', 1, 'Lie face down holding a towel wide and tight. Lift your chest, pull the towel to it, reach out again.', 'Superman'],
  'Superman': [45, 0, 'bw', 'Back', 1, 'Face down, lift your arms and legs a little and hold for 2 seconds.', 'Bird dog'],
  'Single-leg glute bridge': [45, 0, 'bw', 'Glutes', 1, 'One foot down, push your hips up without tipping. Reps are for each leg.', 'Glute bridge'],
  'Mountain climbers': [45, 0, 'sec', 'Core', 1, 'Hands under your shoulders, quick knees, hips low.', 'Slow, one foot at a time'],
  'Fast feet and squat': [45, 0, 'sec', null, 1, 'Run in place for 5 counts, squat, repeat.', 'March in place and squat'],
  'Skater hops': [45, 0, 'sec', null, 1, 'Hop side to side and land softly on one leg.', 'Step side to side'],
  'Squat jumps': [60, 0, 'bw', 'Quads', 1, 'Small quick jumps, quiet landings.', 'Fast bodyweight squats'],
  'Hollow hold': [45, 0, 'sec', 'Core', 1, 'On your back, lower back pressed down, arms and legs hovering.', 'Dead bug'],
  // pilates
  'The hundred': [30, 0, 'sec', 'Core', 1, 'Head and shoulders up, legs in the air, pump your arms. Breathe in for 5 pumps, out for 5.', 'Keep your feet or head down'],
  'Roll-up': [30, 0, 'bw', 'Core', 1, 'From lying to sitting, one bone at a time, then back down slowly.', 'Bend your knees and hold your thighs'],
  'Single-leg stretch': [30, 0, 'bw', 'Core', 1, 'Pull one knee in while the other leg reaches long, then switch. Count each side.', 'Head down'],
  'Criss-cross': [30, 0, 'bw', 'Core', 1, 'Turn your ribs toward the bent knee, slowly. Count each side.', 'Feet on the floor'],
  'Leg scissors': [30, 0, 'bw', 'Core', 1, 'Legs up, lower one at a time as far as your back stays still. Count each side.', 'Bend your knees'],
  'Shoulder bridge': [30, 0, 'bw', 'Glutes', 1, 'Peel your back off the mat, squeeze at the top, roll down slowly.', 'Smaller lift'],
  'Bridge march': [30, 0, 'bw', 'Glutes', 1, 'Hold the bridge and lift one foot at a time. Hips stay level. Count each side.', 'Hold the bridge still'],
  'Side leg lifts': [20, 0, 'bw', 'Glutes', 1, 'On your side, lift your top leg long and low, no rolling back. Reps are for each side.', 'Clamshell'],
  'Clamshell': [20, 0, 'bw', 'Glutes', 1, 'On your side, knees bent, open your top knee without tipping back. Reps are for each side.', 'Smaller range'],
  'Side leg circles': [20, 0, 'bw', 'Glutes', 1, 'On your side, draw small circles with your top leg. Reps are for each side.', 'Side leg lifts'],
  'Swan': [30, 0, 'bw', 'Back', 1, 'Face down, lift your chest with your back, only light pressure in your hands.', 'Smaller lift'],
  'Swimming': [30, 0, 'sec', 'Back', 1, 'Face down, flutter your opposite arm and leg. Keep your neck long.', 'Bird dog'],
  'Spine twist': [20, 0, 'bw', 'Core', 1, 'Sit tall, arms wide, turn from your waist. Count each side.', 'Sit on a cushion'],
  'Plank to pike': [30, 0, 'bw', 'Core', 1, 'From a plank, lift your hips up and back, then return slowly.', 'Knees down plank'],
  'Kneeling side kick': [30, 0, 'bw', 'Glutes', 1, 'One hand and knee down, swing your top leg front and back. Reps are for each side.', 'Lie on your side'],
  'Standing roll-down': [20, 0, 'bw', 'Hamstrings', 1, 'Roll down one bone at a time, hang, roll up slowly.', 'Hands on your thighs'],
  'Wide squat with heel lift': [30, 0, 'bw', 'Quads', 1, 'Toes out, bend low, lift your heels, lower them, stand.', 'Heels stay down'],
  'Standing leg lift, to the side': [20, 0, 'bw', 'Glutes', 1, 'Stand tall on one leg and lift the other out. Reps are for each side.', 'Hold a chair'],
  // gentle: after a baby, or over 60
  'Belly breathing': [15, 0, 'bw', 'Core', 1, 'Breathe in and let your ribs widen. Breathe out and gently lift your pelvic floor, then fully let go.', 'Sitting in a chair'],
  'Pelvic tilt': [20, 0, 'bw', 'Core', 1, 'On your back, knees bent, gently flatten your lower back, then release.', 'Belly breathing'],
  'Heel slides': [20, 0, 'bw', 'Core', 1, 'On your back, slide one heel away and back while you breathe out. Count each side.', 'Pelvic tilt'],
  'Toe taps': [30, 0, 'bw', 'Core', 1, 'Knees up, lower one foot to tap the floor. If your belly pushes up into a ridge, go back to heel slides. Count each side.', 'Heel slides'],
  'Glute bridge': [30, 0, 'bw', 'Glutes', 1, 'Breathe out as you push your hips up, squeeze, lower slowly.', 'Pelvic tilt'],
  'Bird dog': [30, 0, 'bw', 'Core', 1, 'On all fours, reach your opposite arm and leg, keep your hips level. Count each side.', 'Legs only'],
  'Wall push-ups': [30, 0, 'bw', 'Chest', 1, 'Hands on a wall, body straight. Step your feet back to make it harder.', 'Stand closer'],
  'Chair stand': [45, 0, 'bw', 'Quads', 1, 'Stand up from a sturdy chair and sit down slowly. Try not to use your hands.', 'Use your hands'],
  'Band or towel pull-apart': [30, 0, 'bw', 'Back', 1, 'Arms out in front, pull apart and squeeze your shoulder blades.', 'Squeeze your shoulder blades'],
  'Heel raises': [30, 0, 'bw', 'Calves', 1, 'Hold a counter, rise up on your toes, lower slowly.', 'Both hands on the counter'],
  'Side leg raise with support': [30, 0, 'bw', 'Glutes', 1, 'Hold a counter, stand tall, lift one leg to the side. Reps are for each leg.', 'Smaller lift'],
  'Single-leg stand': [20, 0, 'sec', 'Balance', 1, 'Next to a counter so you can grab it. Do both sides and log the shorter one.', 'One fingertip on the counter'],
  'Heel-to-toe walk': [30, 0, 'bw', 'Balance', 1, 'Walk in a line along a counter, heel touching toe. Count steps.', 'Hold the counter'],
  'Step-ups on a stair': [45, 0, 'bw', 'Quads', 1, 'Hold the rail, step up and down slowly. Reps are for each leg.', 'Chair stand'],
  'Light dumbbell curl': [45, 2, 'lb', 'Arms', 2, 'Elbows still, slow both ways. Log one dumbbell.', 'Cans or water bottles'],
  'Light overhead press': [45, 2, 'lb', 'Shoulders', 2, 'Sitting or standing, press up without arching. Log one dumbbell.', 'Cans or water bottles'],
  // yoga and mobility
  'Cat and cow': [10, 0, 'bw', 'Mobility', 1, 'On all fours, round your back, then let it dip. Move with your breath.', 'Sitting in a chair'],
  'Downward dog': [15, 0, 'sec', 'Mobility', 1, 'Hips up and back, knees soft, press the floor away.', 'Hands on a chair'],
  'Low lunge': [15, 0, 'sec', 'Mobility', 1, 'Back knee down, sink your hips forward. Seconds are for each side.', 'Pad under your knee'],
  'Warrior two': [15, 0, 'sec', 'Quads', 1, 'Wide stance, front knee bent, arms long. Seconds are for each side.', 'Shorter stance'],
  'Triangle': [15, 0, 'sec', 'Mobility', 1, 'Legs straight, reach down your front leg, open your chest. Seconds are for each side.', 'Hand on your thigh'],
  'Tree': [15, 0, 'sec', 'Balance', 1, 'Foot on your ankle or thigh, never your knee. Seconds are for each side.', 'Fingertips on a wall'],
  'Pigeon': [15, 0, 'sec', 'Mobility', 1, 'Front shin across, hips square, fold forward. Stop if your knee hurts. Seconds are for each side.', 'Figure four on your back'],
  'Seated forward fold': [15, 0, 'sec', 'Mobility', 1, 'Soft knees, hinge from your hips, let your back relax.', 'Sit on a cushion'],
  'Deep squat hold': [20, 0, 'sec', 'Mobility', 1, 'Feet wide, sit low, elbows inside your knees. Hold a door frame if you need it.', 'Sit on a low stool'],
  'Open book': [15, 0, 'bw', 'Mobility', 1, 'On your side, knees stacked, open your top arm to the floor behind you. Reps are for each side.', 'Smaller range'],
  'Thread the needle': [15, 0, 'sec', 'Mobility', 1, 'On all fours, slide one arm under and rest your shoulder. Seconds are for each side.', 'Open book'],
  'Doorway chest stretch': [15, 0, 'sec', 'Mobility', 1, 'Forearms on a door frame, step through until you feel your chest.', 'One arm at a time'],
  'Wall angels': [20, 0, 'bw', 'Mobility', 1, 'Back on a wall, slide your arms up and down without arching.', 'On your back'],
  'Cobra': [15, 0, 'sec', 'Back', 1, 'Face down, lift your chest, shoulders away from your ears.', 'Rest on your forearms'],
  // sitting down
  'Seated punches': [30, 0, 'sec', null, 1, 'Sit tall, punch forward one arm at a time. Go at a speed that gets you breathing.', 'Arm circles'],
  'Arm circles': [30, 0, 'sec', 'Shoulders', 1, 'Arms out to the sides, small circles, then bigger. Change direction halfway.', 'Hands on your shoulders'],
  'Seated march': [30, 0, 'bw', 'Quads', 1, 'Sit tall and lift one knee at a time. Count each side.', 'Seated punches'],
  'Seated knee extension': [30, 0, 'bw', 'Quads', 1, 'Straighten one knee, hold for a second, lower slowly. Reps are for each leg.', 'Chest squeeze'],
  'Band row, seated': [45, 0, 'bw', 'Back', 1, 'Band around your feet or a fixed post in front of you. Pull your elbows back and squeeze.', 'Squeeze your shoulder blades'],
  'Chest squeeze': [30, 0, 'sec', 'Chest', 1, 'Press your palms together in front of your chest. Keep breathing.', 'Squeeze a pillow'],
  'Seated lean back': [30, 0, 'bw', 'Core', 1, 'Sit forward, arms crossed, lean back a little without touching the chair, then sit tall.', 'Smaller lean'],
  'Seated twist': [20, 0, 'bw', 'Mobility', 1, 'Feet still, arms crossed, turn your upper body and hold for 5 seconds. Reps are for each side.', 'Smaller turn'],
  'Side reach': [20, 0, 'bw', 'Mobility', 1, 'Sit tall, reach one arm up and over. Reps are for each side.', 'Hand on the seat'],
  // walking and running. steps: [sets, seconds, rest]. You move up after 3 finished runs at a step.
  'Run intervals': [90, 0, 'sec', null, 1, 'Easy enough that you could talk. Walk during the rest. Repeat a step as long as you like.', 'Fast walk or bike'],
  'Brisk walk': [30, 0, 'sec', null, 1, 'Fast enough that you can talk but not sing. Add the easy minutes before and after.', 'Bike, pool or treadmill']
};
const WALK_STEPS = [5, 8, 11, 15, 20, 25, 30].map(m => [1, m * 60, 30]);
const RUN_STEPS = [[8, 60, 90], [6, 90, 120], [5, 120, 120], [4, 240, 150], [3, 300, 180], [2, 480, 180], [2, 600, 180], [1, 1200, 60], [1, 1500, 60], [1, 1680, 60], [1, 1800, 60]];
const RINGS = ['Legs', 'Push', 'Cardio', 'Pull', 'Full body', 'Core'];

/* Workouts: name, short name, ring, warm-up, [exercise, sets, low, high], challenge. base: seconds for the warm-up, challenge and cool-down. */
const HOME = 480, GYM = 1080, W = (name, nick, ring, warm, ex, fin, base) => ({name, nick, ring: RINGS.indexOf(ring), warm, ex, fin, base});
const secs = (name, how, time) => ({name, how, unit: 'seconds', ...(time && {time})});
const EXTRA = {
  // Muscle builder
  21: W('Chest, shoulders, triceps', 'Push', 'Push', '5 min bike, then 10 arm circles each way and 10 easy push-ups.', [['Dumbbell bench press', 4, 8, 10], ['Incline dumbbell press', 3, 8, 12], ['Shoulder press machine', 3, 8, 12], ['Pec deck', 3, 10, 15], ['Cable lateral raise', 4, 12, 15], ['Triceps rope pushdown', 4, 10, 15]], {name: 'Push-ups, one set', how: 'As many good push-ups as you can without stopping.', unit: 'push-ups'}, GYM),
  22: W('Back and biceps', 'Pull', 'Pull', '5 min row or bike, then 10 light pulldowns.', [['Lat pulldown', 4, 8, 12], ['Chest-supported row', 4, 8, 12], ['Seated cable row', 3, 10, 12], ['Rear delt fly', 3, 12, 15], ['Preacher curl', 3, 8, 12], ['Hammer curl', 3, 10, 12]], {name: 'Dead hang', how: 'One try, hanging from a bar. How many seconds?', unit: 'seconds'}, GYM),
  23: W('Legs', 'Legs', 'Legs', '5 min bike, then 10 bodyweight squats and 10 leg swings each side.', [['Hack squat', 4, 8, 10], ['Dumbbell Romanian deadlift', 4, 8, 12], ['Leg extension', 3, 12, 15], ['Leg curl machine', 4, 10, 12], ['Seated calf raise', 4, 12, 15], ['Cable crunch', 3, 12, 15]], secs('Wall sit', 'One try, thighs level with the floor. How many seconds?'), GYM),
  27: W('Upper body', 'Upper', 'Push', '5 min bike, then arm circles and a light set of the first lift.', [['Chest press machine', 4, 8, 12], ['Lat pulldown', 4, 8, 12], ['Shoulder press machine', 3, 10, 12], ['Row machine', 3, 10, 12], ['Dumbbell curl', 3, 10, 12], ['Overhead triceps extension', 3, 10, 12]], {name: 'Push-ups, one set', how: 'As many good push-ups as you can without stopping.', unit: 'push-ups'}, GYM),
  28: W('Legs and glutes', 'Lower', 'Legs', '5 min bike, then 10 glute bridges and 10 lunges.', [['Leg press', 4, 10, 12], ['Hip thrust', 4, 8, 12], ['Dumbbell split squat', 3, 8, 12], ['Leg curl machine', 3, 10, 12], ['Calf raise', 4, 12, 15], ['Knee raises', 3, 10, 15]], secs('Wall sit', 'One try, thighs level with the floor. How many seconds?'), GYM),
  // Pilates
  31: W('Core and breath', 'Core', 'Core', '1 min of slow breathing on your back, then 8 pelvic tilts and 8 cat and cows.', [['The hundred', 2, 30, 60], ['Roll-up', 3, 6, 10], ['Single-leg stretch', 3, 8, 12], ['Leg scissors', 3, 8, 12], ['Criss-cross', 2, 8, 12], ['Swan', 3, 6, 10], ['Side plank', 2, 15, 40]], secs('Longest plank', 'One try, straight line from head to heels. How many seconds?'), HOME),
  32: W('Hips and glutes', 'Hips', 'Core', '8 cat and cows, 8 pelvic tilts, 10 slow bridges.', [['Shoulder bridge', 3, 10, 15], ['Bridge march', 3, 8, 12], ['Side leg lifts', 3, 12, 20], ['Side leg circles', 2, 10, 15], ['Clamshell', 3, 12, 20], ['Swimming', 3, 20, 40], ['Spine twist', 2, 6, 10]], secs('Single-leg bridge hold', 'Hips level, both sides. Log the shorter one.'), HOME),
  33: W('Full body flow', 'Flow', 'Full body', '5 standing roll-downs, then 8 cat and cows.', [['The hundred', 2, 30, 60], ['Plank to pike', 3, 6, 12], ['Shoulder bridge', 3, 10, 15], ['Kneeling side kick', 2, 10, 15], ['Leg scissors', 3, 8, 12], ['Swan', 3, 6, 10], ['Spine twist', 2, 6, 10]], secs('Longest plank', 'One try, straight line from head to heels. How many seconds?'), HOME),
  34: W('Standing and balance', 'Stand', 'Legs', 'March in place for 1 min, then 5 standing roll-downs.', [['Wide squat with heel lift', 3, 10, 15], ['Standing leg lift, to the side', 3, 12, 15], ['Standing roll-down', 2, 5, 8], ['Heel raises', 3, 12, 20], ['Single-leg stand', 3, 20, 45], ['Side plank', 2, 15, 40]], secs('Balance, eyes on one spot', 'One leg, both sides. Log the shorter one.'), HOME),
  // Busy parent
  41: W('Quick full body A', 'Full A', 'Full body', 'March in place for 1 min, then 10 squats and 10 arm circles.', [['Goblet squat', 3, 10, 15], ['Push-ups', 3, 6, 12], ['Bent-over dumbbell row', 3, 10, 12], ['Glute bridge', 2, 12, 20], ['Dead bug', 2, 8, 12]], {name: 'Squats, 1 minute', time: 60, how: 'How many good squats in 1 minute?', unit: 'squats'}, HOME),
  42: W('Quick full body B', 'Full B', 'Full body', 'March in place for 1 min, then 10 good mornings and 10 arm circles.', [['Dumbbell deadlift', 3, 10, 12], ['Standing dumbbell press', 3, 8, 12], ['Dumbbell reverse lunge', 3, 8, 10], ['Bird dog', 2, 8, 12], ['Side plank', 2, 15, 40]], secs('Longest plank', 'One try, straight line from head to heels. How many seconds?'), HOME),
  43: W('Quick full body C', 'Full C', 'Full body', 'March in place for 1 min, then 10 squats and 5 slow lunges each side.', [['Dumbbell floor press', 3, 8, 12], ['Goblet squat', 3, 10, 15], ['Bent-over dumbbell row', 3, 10, 12], ['Mountain climbers', 3, 20, 40], ['Single-leg glute bridge', 2, 8, 12]], {name: '5-minute rounds', time: 300, how: '5 push-ups, 10 squats, 10 mountain climbers. How many full rounds in 5 minutes?', unit: 'rounds'}, HOME),
  // After a baby
  51: W('Core and floor', 'Core', 'Core', '2 min of easy walking around the house.', [['Belly breathing', 2, 6, 10], ['Pelvic tilt', 2, 8, 12], ['Heel slides', 2, 6, 10], ['Glute bridge', 2, 8, 12], ['Clamshell', 2, 8, 12], ['Bird dog', 2, 5, 8]], {name: 'Easy walk', time: 600, how: 'Walk for as long as feels good, up to 10 minutes. Log the minutes.', unit: 'minutes'}, HOME),
  52: W('Gentle full body', 'Full', 'Full body', '2 min of easy walking, then 6 belly breaths.', [['Chair stand', 2, 8, 12], ['Wall push-ups', 2, 8, 12], ['Band or towel pull-apart', 2, 10, 15], ['Toe taps', 2, 5, 8], ['Glute bridge', 2, 8, 12], ['Side leg lifts', 2, 8, 12]], {name: 'Easy walk', time: 600, how: 'Walk for as long as feels good, up to 10 minutes. Log the minutes.', unit: 'minutes'}, HOME),
  // Getting started
  61: W('Full body A', 'Full A', 'Full body', '5 min easy walk, then 10 squats to a bench.', [['Leg press', 2, 10, 12], ['Chest press machine', 2, 10, 12], ['Row machine', 2, 10, 12], ['Leg curl machine', 2, 10, 12], ['Plank', 2, 15, 40]], {name: 'Treadmill walk, 10 minutes', time: 600, how: 'How far can you walk in 10 minutes?', unit: 'miles'}, GYM),
  62: W('Full body B', 'Full B', 'Full body', '5 min easy bike, then 10 arm circles each way.', [['Goblet squat', 2, 10, 12], ['Lat pulldown', 2, 10, 12], ['Shoulder press machine', 2, 10, 12], ['Hip abduction machine', 2, 12, 15], ['Dead bug', 2, 6, 10]], {name: 'Bike, 10 minutes', time: 600, how: 'How far can you go? Use the same bike and level each time.', unit: 'miles'}, GYM),
  63: W('Full body C', 'Full C', 'Full body', '5 min easy walk, then 10 squats to a bench.', [['Leg press', 2, 10, 12], ['Seated cable row', 2, 10, 12], ['Chest press machine', 2, 10, 12], ['Leg extension', 2, 10, 12], ['Incline treadmill walk', 3, 120, 180]], {name: 'Push-ups on a bench', how: 'Hands on a bench. As many good ones as you can.', unit: 'push-ups'}, GYM),
  // First 5K
  71: W('Run', 'Run', 'Cardio', 'Walk fast for 5 minutes.', [['Run intervals', 8, 60, 60]], {name: 'Distance', how: 'How far did you go in total? Leave it empty if you are not sure.', unit: 'miles'}, 600),
  72: W('Runner strength', 'Strong', 'Legs', 'March in place for 1 min, then 10 leg swings each side.', [['Bodyweight squat', 3, 10, 15], ['Reverse lunge', 3, 8, 12], ['Heel raises', 3, 12, 20], ['Single-leg glute bridge', 3, 8, 12], ['Side plank', 2, 15, 40], ['Dead bug', 2, 8, 12]], secs('Single-leg wall sit', 'Both sides. Log the shorter one.'), HOME),
  // No equipment
  81: W('Legs and core', 'Legs', 'Legs', 'Jog in place for 1 min, then 10 squats and 10 leg swings each side.', [['Bulgarian split squat', 3, 8, 15], ['Bodyweight squat', 3, 15, 25], ['Single-leg glute bridge', 3, 10, 15], ['Heel raises', 3, 15, 25], ['Hollow hold', 3, 15, 40]], secs('Wall sit', 'One try, thighs level with the floor. How many seconds?'), HOME),
  82: W('Upper body and core', 'Upper', 'Push', 'Jumping jacks for 1 min, then 10 arm circles each way.', [['Push-ups', 4, 6, 15], ['Towel row', 4, 10, 15], ['Pike push-ups', 3, 5, 10], ['Superman', 3, 10, 15], ['Plank', 3, 30, 60]], {name: 'Push-ups, 3 minutes', time: 180, how: 'Total good push-ups in 3 minutes. Rest whenever you need to.', unit: 'push-ups'}, HOME),
  83: W('Home conditioning', 'Cardio', 'Cardio', 'Jog in place for 2 min, then 10 squats.', [['Fast feet and squat', 4, 20, 40], ['Skater hops', 4, 20, 40], ['Mountain climbers', 4, 20, 40], ['Squat jumps', 3, 6, 12], ['Side plank', 2, 20, 40]], {name: '10-minute home rounds', time: 600, how: '5 push-ups, 10 squats, 15 jumping jacks. How many full rounds in 10 minutes?', unit: 'rounds'}, HOME),
  // Glutes and legs
  91: W('Glute strength', 'Glutes', 'Legs', '5 min incline walk, then 10 glute bridges and 10 clamshells each side.', [['Hip thrust', 4, 6, 10], ['Dumbbell Romanian deadlift', 3, 8, 10], ['Leg press', 3, 8, 12], ['Hip abduction machine', 3, 12, 20], ['Cable kickback', 3, 12, 15]], {name: 'Glute bridge hold', how: 'Hips high and squeeze. How many seconds?', unit: 'seconds'}, GYM),
  92: W('Upper body and core', 'Upper', 'Push', '5 min row or bike, then 10 arm circles each way.', [['Lat pulldown', 3, 10, 12], ['Shoulder press machine', 3, 10, 12], ['Seated cable row', 3, 10, 12], ['Chest press machine', 3, 10, 12], ['Lateral raise', 3, 12, 15], ['Dead bug', 3, 8, 12]], secs('Longest plank', 'One try, straight line from head to heels. How many seconds?'), GYM),
  93: W('Glutes and hamstrings', 'Hams', 'Legs', '5 min incline walk, then 10 bodyweight good mornings and 10 lunges.', [['Dumbbell split squat', 3, 8, 12], ['Hip thrust', 3, 10, 15], ['Leg curl machine', 3, 10, 12], ['Back extension with glute squeeze', 3, 12, 15], ['Hip abduction machine', 3, 15, 20]], {name: 'Stair climber, 8 minutes', time: 480, how: 'How many floors can you climb? Hands light on the rails.', unit: 'floors'}, GYM),
  94: W('Legs and calves', 'Quads', 'Legs', '5 min bike, then 10 bodyweight squats.', [['Smith machine squat', 4, 8, 10], ['Dumbbell step-ups', 3, 8, 12], ['Leg extension', 3, 12, 15], ['Calf raise', 3, 12, 15], ['Knee raises', 3, 8, 15]], secs('Wall sit', 'One try, thighs level with the floor. How many seconds?'), GYM),
  // Get strong
  101: W('Squat day', 'Squat', 'Legs', '5 min bike, 10 bodyweight squats, then work up from the empty bar in 3 or 4 easy sets.', [['Barbell back squat', 4, 4, 6], ['Dumbbell Romanian deadlift', 3, 8, 10], ['Leg press', 3, 8, 10], ['Plank', 3, 30, 60]], secs('Wall sit', 'One try, thighs level with the floor. How many seconds?'), GYM),
  102: W('Bench day', 'Bench', 'Push', '5 min bike, 10 easy push-ups, then work up from the empty bar in 3 or 4 easy sets.', [['Barbell bench press', 4, 4, 6], ['Chest-supported row', 4, 6, 10], ['Incline dumbbell press', 3, 8, 10], ['Triceps rope pushdown', 3, 10, 12]], {name: 'Push-ups, one set', how: 'As many good push-ups as you can without stopping.', unit: 'push-ups'}, GYM),
  103: W('Deadlift day', 'Dead', 'Pull', '5 min row, 10 glute bridges, then work up in 3 or 4 easy sets.', [['Barbell deadlift', 3, 3, 5], ['Paused squat', 3, 4, 6], ['Lat pulldown', 3, 8, 10], ['Back extension', 3, 10, 15]], {name: 'Farmer hold', how: 'Two heavy dumbbells, same weight each time. How many seconds?', unit: 'seconds'}, GYM),
  104: W('Press day', 'Press', 'Push', '5 min bike, 10 arm circles each way, then work up from the empty bar in 3 easy sets.', [['Barbell overhead press', 4, 4, 6], ['Barbell row', 4, 6, 8], ['Dumbbell bench press', 3, 8, 10], ['Face pull', 3, 12, 15], ['Dumbbell curl', 3, 10, 12]], {name: 'Dead hang', how: 'One try, hanging from a bar. How many seconds?', unit: 'seconds'}, GYM),
  // Strong over 60
  131: W('Brisk walk', 'Walk', 'Cardio', 'Walk easily for 5 minutes.', [['Brisk walk', 1, 300, 300]], {name: 'Walk distance', how: 'How far did you go in total? Leave it empty if you are not sure.', unit: 'miles'}, 600),
  132: W('Walker strength', 'Strong', 'Legs', 'March in place for 2 minutes.', [['Chair stand', 2, 8, 12], ['Wall push-ups', 2, 8, 15], ['Heel raises', 2, 10, 15], ['Glute bridge', 2, 8, 12], ['Band or towel pull-apart', 2, 10, 15], ['Bird dog', 2, 5, 8]], {name: 'Chair stands, 30 seconds', time: 30, how: 'Arms crossed, a sturdy chair against a wall. How many full stands in 30 seconds?', unit: 'stands'}, HOME),
  141: W('Seated whole body', 'Seated', 'Full body', 'Sit tall. Roll your shoulders for 1 minute, then punch slowly for 1 minute.', [['Seated punches', 3, 20, 40], ['Band row, seated', 2, 10, 15], ['Light overhead press', 2, 8, 12], ['Seated march', 2, 10, 20], ['Seated lean back', 2, 6, 10], ['Seated twist', 1, 5, 5]], {name: 'Seated punches, 1 minute', time: 60, how: 'Sit tall. How many punches in one minute, both arms together?', unit: 'punches'}, HOME),
  142: W('Seated upper body', 'Upper', 'Push', 'Sit tall. Slow arm circles for 1 minute each way.', [['Chest squeeze', 3, 10, 20], ['Band row, seated', 3, 10, 15], ['Light overhead press', 2, 8, 12], ['Light dumbbell curl', 2, 10, 12], ['Arm circles', 2, 20, 40], ['Side reach', 1, 5, 5]], {name: 'Seated punches, 1 minute', time: 60, how: 'Sit tall. How many punches in one minute, both arms together?', unit: 'punches'}, HOME),
  143: W('Seated cardio', 'Cardio', 'Cardio', 'Sit tall. Breathe and roll your shoulders for 2 minutes.', [['Seated punches', 4, 30, 60], ['Seated march', 3, 10, 20], ['Arm circles', 3, 20, 40], ['Seated knee extension', 2, 8, 12], ['Seated twist', 1, 5, 5]], {name: 'Seated punches, 1 minute', time: 60, how: 'Sit tall. How many punches in one minute, both arms together?', unit: 'punches'}, HOME),
  111: W('Legs and balance', 'Legs', 'Legs', 'March in place for 2 minutes, holding a counter if you need it.', [['Chair stand', 3, 8, 12], ['Heel raises', 3, 10, 15], ['Side leg raise with support', 2, 8, 12], ['Single-leg stand', 3, 10, 30], ['Heel-to-toe walk', 3, 10, 20]], {name: 'Chair stands, 30 seconds', time: 30, how: 'Arms crossed, a sturdy chair against a wall. How many full stands in 30 seconds?', unit: 'stands'}, HOME),
  112: W('Upper body and posture', 'Upper', 'Push', 'March in place for 2 minutes and roll your shoulders.', [['Wall push-ups', 3, 8, 15], ['Band or towel pull-apart', 3, 10, 15], ['Light overhead press', 2, 8, 12], ['Light dumbbell curl', 2, 10, 12], ['Bird dog', 2, 5, 8]], secs('Single-leg balance', 'Next to a counter. Both sides, log the shorter one.'), HOME),
  113: W('Whole body and steps', 'Full', 'Full body', 'Walk for 5 minutes, indoors or out.', [['Step-ups on a stair', 2, 8, 12], ['Wall push-ups', 2, 8, 15], ['Glute bridge', 2, 8, 12], ['Single-leg stand', 3, 10, 30], ['Heel raises', 2, 10, 15]], {name: 'Chair stands, 30 seconds', time: 30, how: 'Arms crossed, a sturdy chair against a wall. How many full stands in 30 seconds?', unit: 'stands'}, HOME),
  // Yoga and mobility
  121: W('Hips and legs', 'Hips', 'Core', '8 cat and cows, then shake out your legs.', [['Low lunge', 2, 30, 60], ['Deep squat hold', 2, 20, 60], ['Pigeon', 2, 30, 60], ['Seated forward fold', 2, 30, 60], ['Glute bridge', 2, 10, 15]], secs('Deep squat', 'One try, heels down. How many seconds?'), HOME),
  122: W('Back and shoulders', 'Back', 'Core', '10 shoulder rolls and 8 cat and cows.', [['Thread the needle', 2, 30, 45], ['Open book', 2, 6, 10], ['Doorway chest stretch', 2, 30, 60], ['Wall angels', 2, 8, 12], ['Cobra', 3, 15, 30], ['Bird dog', 2, 6, 10]], secs('Longest plank', 'One try, straight line from head to heels. How many seconds?'), HOME),
  123: W('Standing flow', 'Flow', 'Full body', '5 standing roll-downs and 1 min of slow breathing.', [['Downward dog', 3, 20, 45], ['Low lunge', 2, 30, 45], ['Warrior two', 2, 30, 60], ['Triangle', 2, 20, 45], ['Tree', 2, 20, 45], ['Seated forward fold', 2, 30, 60]], secs('Tree balance', 'Both sides. Log the shorter one.'), HOME)
};

/* ---------- putting it together ---------- */
for (const x of Object.values(PLAN).flatMap(p => p.ex)) MOVES[x.name] ||= [x.rest, x.step, x.type, x.muscle, x.times, x.how, x.swap];
[['Leg strength', 'Legs', 0], ['Push strength', 'Push', 1], ['Speed and core', 'Speed', 2], ['Power legs', 'Power', 0], ['Pull strength', 'Pull', 3], ['Athlete day', 'Full', 4]].forEach(([, nick, ring], i) => Object.assign(PLAN[i + 1], {nick, ring, base: GYM}));
for (const [w, p] of Object.entries(EXTRA)) PLAN[w] = {...p, ex: p.ex.map(([name, sets, lo, hi]) => { const [rest, step, type, muscle, times, how, swap] = MOVES[name]; return {name, sets, lo, hi, rest, step, type, how, swap, times, muscle, ...(name === 'Run intervals' && {steps: RUN_STEPS}), ...(name === 'Brisk walk' && {steps: WALK_STEPS})}; })};
GROUPS.push('Balance', 'Mobility');

/* who: one line. week: which workouts for each number of days. why: the research behind it, in plain words. */
const PLANS = {
  athlete: {name: 'Athlete', place: 'gym', who: 'You play a sport, or want to move like you do.', about: 'Strength, speed, jumps and conditioning.', w: [1, 2, 3, 4, 5, 6], week: {3: [1, 2, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 4], 6: [1, 2, 3, 4, 5, 6]}, days: 6, why: 'Jumps stay low and spread out, and landing quietly is part of the training.'},
  muscle: {name: 'Muscle builder', place: 'gym', who: 'You want size, like a bodybuilder.', about: 'More sets for each muscle, mostly 8 to 15 reps.', w: [21, 22, 23, 27, 28], week: {3: [21, 22, 23], 4: [21, 22, 23, 27], 5: [21, 22, 23, 27, 28], 6: [21, 22, 23, 21, 22, 28]}, days: 5, why: 'Around 10 or more hard sets a week for a muscle is the usual target for growth. How you split them matters much less.'},
  strong: {name: 'Get strong', place: 'gym', who: 'You want big numbers on the main barbell lifts.', about: 'Squat, bench, deadlift and press. Needs a barbell and a rack.', w: [101, 102, 103, 104], week: {3: [101, 102, 103], 4: [101, 102, 103, 104]}, days: 4, why: 'Strength grows best with heavy weight, few reps, and the big lift done first.'},
  glutes: {name: 'Glutes and legs', place: 'gym', who: 'You want a stronger lower body first.', about: 'Hip thrusts, squats and hinges, plus an upper body day.', w: [91, 92, 93, 94], week: {3: [91, 92, 93], 4: [91, 92, 93, 94], 5: [91, 92, 93, 92, 94]}, days: 4, why: 'Hip thrusts and squats grew glutes about the same in a study, so you do both.'},
  start: {name: 'Getting started', place: 'gym', gentle: true, who: "You're new to the gym, or coming back.", about: 'Simple machines, whole body, and some walking.', w: [61, 62, 63], week: {2: [61, 62], 3: [61, 62, 63], 4: [61, 62, 63, 61]}, days: 3, why: 'Beginners get stronger on just a few sets. Showing up matters most.'},
  pilates: {name: 'Pilates', place: 'home', gentle: true, who: 'You want a strong core, good posture and control.', about: 'Mat work at home. No equipment.', w: [31, 32, 33, 34], week: {2: [31, 33], 3: [31, 32, 33], 4: [31, 32, 34, 33], 5: [31, 32, 33, 34, 31]}, days: 3, why: 'Most Pilates studies used 2 or 3 sessions a week for about 8 to 12 weeks.'},
  parent: {name: 'Busy mom or dad', place: 'home', who: 'You have about 20 to 30 minutes, maybe during a nap.', about: 'Whole body with a pair of dumbbells.', w: [41, 42, 43], week: {2: [41, 42], 3: [41, 42, 43], 4: [41, 42, 43, 41]}, days: 3, why: 'Short, regular strength sessions still make you stronger.'},
  baby: {name: 'After a baby', place: 'home', gentle: true, who: 'You had a baby and want to ease back in.', about: 'Breathing, core, hips and easy walks.', w: [51, 52], week: {2: [51, 52], 3: [51, 52, 51], 4: [51, 52, 51, 52]}, days: 3, note: 'Ask your doctor or midwife before you start, especially after a C-section or a hard birth. Stop and call them if you have bleeding, pain, dizziness or leaking.', why: 'You start with breathing and gentle core work, then build up slowly.'},
  home: {name: 'No equipment', place: 'home', who: 'You train at home and own nothing.', about: 'Push-ups, legs, core and cardio.', w: [81, 82, 83], week: {3: [81, 82, 83], 4: [81, 82, 83, 82], 5: [81, 82, 83, 81, 82]}, days: 4, why: 'In small studies, hard push-ups built chest muscle about as well as light bench pressing.'},
  run: {name: 'First 5K', place: 'any', who: 'You want to run 30 minutes without stopping.', about: 'Run and walk intervals that build up, plus strength.', w: [71, 72], week: {3: [71, 72, 71], 4: [71, 72, 71, 71], 5: [71, 72, 71, 72, 71]}, days: 4, why: 'It follows the run and walk idea behind Couch to 5K. You move up after 3 finished runs.'},
  walk: {name: 'Walking', place: 'any', gentle: true, who: 'You want to start with something you already know how to do.', about: 'Brisk walks that grow from 5 to 30 minutes, plus easy strength.', w: [131, 132], week: {3: [131, 132, 131], 4: [131, 132, 131, 131], 5: [131, 132, 131, 132, 131], 6: [131, 132, 131, 131, 132, 131]}, days: 5, why: 'You move up after 3 finished walks. In a 2025 review, most of the benefit of walking was reached around 7,000 steps a day, not 10,000.'},
  seated: {name: 'Seated', place: 'home', gentle: true, who: "You use a wheelchair, or standing exercise doesn't work for you right now.", about: 'Everything from a chair. A band and two light weights or water bottles help.', w: [141, 142, 143], week: {2: [141, 142], 3: [141, 143, 142], 4: [141, 143, 142, 143], 5: [141, 143, 142, 143, 141]}, days: 3, note: 'Use a sturdy chair without wheels, or lock your brakes. If you have a health condition, ask your doctor or physical therapist which moves suit you. Swap any move that needs your legs.', why: 'The weekly goals are the same for adults with disabilities who are able: 2 strength days and 150 active minutes, built up slowly.'},
  older: {name: 'Strong over 60', place: 'home', gentle: true, who: 'You want strong legs and good balance.', about: 'A chair, a counter and light weights.', w: [111, 112, 113], week: {2: [111, 112], 3: [111, 112, 113], 4: [111, 112, 113, 111]}, days: 3, note: "Check with your doctor first if you've fallen lately, get dizzy, or have a heart condition. Always train next to something you can grab.", why: 'Leg strength and balance practice together are what fall prevention programs use.'},
  yoga: {name: 'Yoga and mobility', place: 'home', gentle: true, who: 'You feel stiff, sit a lot, or want to slow down.', about: 'Stretches, holds and balance.', w: [121, 122, 123], week: {2: [121, 122], 3: [121, 122, 123], 4: [121, 122, 123, 121], 5: [121, 122, 123, 121, 122], 6: [121, 122, 123, 121, 122, 123]}, days: 4, why: 'Holding stretches 30 to 60 seconds, most days, loosens you up best.'}
};
const planOf = w => Object.values(PLANS).find(p => p.w.includes(+w)) || PLAN[w]; // your own workouts know their place too
/* Spread the workouts over the days you picked. Days run Monday to Sunday. */
function weekFor(id, days) {
  const p = PLANS[id], n = days.length, have = Object.keys(p.week).map(Number), use = p.week[n] || p.week[Math.min(Math.max(...have), Math.max(Math.min(...have), n))];
  return Object.fromEntries([...days].sort((a, b) => (a || 7) - (b || 7)).map((d, i) => [d, use[i % use.length]]));
}
