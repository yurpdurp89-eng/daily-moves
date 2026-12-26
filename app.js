'use strict';
const $ = s => document.querySelector(s), KEY = 'daily-moves', DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mod = m => ((m % 1440) + 1440) % 1440;
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const hhmm = m => String(Math.floor(m / 60)).padStart(2, 0) + ':' + String(m % 60).padStart(2, 0);
const clock = m => new Date(2000, 0, 1, 0, m).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const KINDS = {move: 'Movement', food: 'Food and water', focus: 'Work or school', rest: 'Rest', task: 'Something else'};

/* ---------- routines: [name, how to do it] ---------- */
const ROUTINES = {
  wake: {name: 'Wake-up stretch', about: 'Gentle, standing', work: 35, rest: 5, rounds: 1, moves: [
    ['Reach up tall', 'Arms overhead, breathe in, then let them drop.'], ['Neck turns', 'Look slowly left, then right.'],
    ['Shoulder rolls', 'Big slow circles backwards.'], ['Side bends', 'Slide one hand down your leg, then swap.'],
    ['Forward fold', 'Soft knees, let your arms hang.'], ['March in place', 'Lift your knees and swing your arms.']]},
  desk: {name: 'Desk break', about: 'Undo some sitting', work: 30, rest: 5, rounds: 1, moves: [
    ['Stand and shake out', 'Hands, arms, then each leg.'], ['Wrist stretch', 'Arm out, gently pull your fingers back. Swap halfway.'],
    ['Chest opener', 'Clasp hands behind you and lift your chest.'], ['Chair squats', 'Tap the seat and stand back up.'], ['Calf raises', 'Up on your toes, slowly down.']]},
  strength: {name: 'Home strength', about: 'Whole body, no equipment', work: 35, rest: 20, rounds: 3, moves: [
    ['Squats', 'Sit back, chest up. Go only as low as feels good.'], ['Push-ups', 'Use a wall or your knees to make it easier.'],
    ['Glute bridge', 'On your back, push your hips up and squeeze.'], ['Reverse lunges', 'Step back, swap legs. Hold a chair if you need it.'],
    ['Plank', 'Straight line from head to heels. Knees down is fine.']]},
  cardio: {name: 'Home cardio', about: 'Gets your heart going', work: 35, rest: 20, rounds: 3, moves: [
    ['Jumping jacks', 'Step side to side instead for low impact.'], ['High knees', 'March if you want it quieter.'],
    ['Skaters', 'Hop or step side to side.'], ['Mountain climbers', 'Hands on a chair makes it easier.'], ['Shadow boxing', 'Light feet, quick punches.']]},
  evening: {name: 'Evening stretch', about: 'Slow, on the floor', work: 45, rest: 5, rounds: 1, moves: [
    ["Child's pose", 'Knees wide, arms forward, slow breaths.'], ['Cat and cow', 'On all fours, arch and round your back.'],
    ['Hip stretch, left', 'Left knee forward, sink your hips gently.'], ['Hip stretch, right', 'Same thing, other side.'],
    ['Lying twist', 'Knees to one side, then the other halfway.'], ['Lie still', 'Long breath out, let everything go heavy.']]},
  five: {name: '5 minutes', about: 'For days when that is all you have', star: true, work: 40, rest: 10, rounds: 1, moves: [
    ['March in place', 'Easy. Swing your arms.'], ['Chair squats', 'Tap the seat and stand up.'], ['Counter push-ups', 'Hands on a counter or a wall.'],
    ['Standing knee lifts', 'Tall back, one knee at a time.'], ['Step back lunges', 'Small steps. Hold a chair if you like.'], ['March again', 'A bit faster this time. Last one.']]},
  breathe: {name: 'Slow breathing', about: 'In for 4, out for 6', calm: true, rounds: 1, moves: [['Breathe in', 'Through your nose, into your belly.'], ['Breathe out', 'Slowly, like through a straw.']]}
};
function steps(id) {
  if (ROUTINES[id].calm) return [{name: 'Get comfortable', cue: 'Drop your shoulders.', s: 5, rest: true}, ...Array.from({length: 18}, () => ROUTINES[id].moves.map(([name, cue], i) => ({name, cue, s: i ? 6 : 4, in: !i}))).flat()];
  const r = ROUTINES[id], easy = S.setup.level === 'easy' && r.rounds > 1;
  const work = easy ? 25 : r.work, rest = easy ? 30 : r.rest, out = [{name: 'Get ready', cue: 'First: ' + r.moves[0][0], s: 5, rest: true}];
  const all = Array.from({length: r.rounds}, () => r.moves).flat();
  all.forEach(([name, cue], i) => {
    out.push({name, cue, s: work});
    if (i < all.length - 1) out.push({name: 'Rest', cue: 'Next: ' + all[i + 1][0], s: rest, rest: true});
  });
  return out;
}
const routineMins = id => Math.round(steps(id).reduce((n, x) => n + x.s, 0) / 60);

/* ---------- saved data ---------- */
/* setup: plan, days and week (weekday: workout number) say what you train; work and fixed are the things the schedule bends around.
   level easy = one less set. len = longest workout in minutes, 0 for no limit. */
const VERSION = 2, SETUP = {wake: 420, bed: 1350, at: 1020, sat: 600, days: [1, 3, 5], level: 'regular', plan: '', week: {}, len: 0, gym: '', work: null, fixed: []};
/* Schedules made before there were plans: the athlete plan at Planet Fitness, with church and youth group on Sunday. */
const upgrade = s => s.plan ? s : {...SETUP, ...s, level: 'regular', plan: 'athlete', days: [1, 2, 3, 4, 5, 6], week: weekFor('athlete', [1, 2, 3, 4, 5, 6]), gym: 'Planet Fitness',
  fixed: [{title: 'Church', days: [0], t: 540, mins: 90, go: 25}, {title: 'Youth group', days: [0], t: 1020, mins: 120, go: 25}]};
const BLANK = () => ({setup: SETUP, items: [], log: {}, hist: [], active: null, check: {}, weight: {}, habit: '', habits: [], own: [], why: '', ifs: {}, shifts: [], reviews: {}, path: {}, hush: {}, start: '', goal: null, wins: [], home: [], name: '', backup: null, apps: [], nums: {}, ready: false});
let S = BLANK();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
if (S.v !== VERSION) { S.ready = false; S.setup = {...SETUP}; }
else S.setup = upgrade(S.setup);
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("Couldn't save. Is private browsing on?"); } }

/* A "day" starts an hour before wake-up (7:30 at the latest, for an early Sunday), so a 1 AM bedtime still belongs to the evening before.
   People who get up after noon start their day then. */
const dayStart = () => S.setup.wake > 720 ? S.setup.wake - 60 : Math.max(0, Math.min(S.setup.wake, 450, ...S.setup.fixed.map(f => f.t - 90).filter(t => t > 0)) - 60);
const order = t => mod(t - dayStart());
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - dayStart()); d.setHours(12, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
/* A shift moves one item to another day or time, just once. */
function itemsFor(d) {
  const k = key(d), sh = S.shifts.filter(s => s.from === k || s.to === k);
  return S.items.flatMap(i => { const s = sh.find(s => s.id === i.id); return s ? (s.to === k ? [{...i, t: s.t}] : []) : i.days.includes(d.getDay()) ? [i] : []; }).sort((a, b) => order(a.t) - order(b.t));
}
const peek = d => S.log[key(d)] || {done: {}, mins: {}};
const logFor = d => S.log[key(d)] ||= {done: {}, mins: {}};
const activeMins = d => Object.values(peek(d).mins).reduce((a, b) => a + b, 0);

/* The schedule is the one place that says what you train on a weekday. */
const workoutOn = dow => S.items.find(i => i.gym && i.days.includes(dow))?.gym;
const weekList = () => [1, 2, 3, 4, 5, 6, 0].map(d => [d, workoutOn(d)]).filter(([, w]) => w);
const myWorkouts = () => [...new Set(weekList().map(([, w]) => w))];
const myPlan = () => PLANS[S.setup.plan] || PLANS.athlete;
const atGym = () => myPlan().place === 'gym';

/* Builds each day around the things that can't move. Times inside are minutes since you got up. Returns the workouts it had to move. */
function buildPlan() {
  const s = S.setup, list = [], shifted = [], gymName = s.gym || 'the gym';
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const fixed = s.fixed.filter(f => f.days.includes(d)), wo = s.week[d], home = !wo || planOf(wo).place !== 'gym';
    const early = fixed.map(f => mod(s.wake - (f.t - 90))).filter(n => n < 240), up = mod(s.wake - Math.max(0, ...early)); // up sooner for an early event
    const r = t => mod(t - up), bed = r(s.bed) || 1440;
    const add = (t, title, kind, mins, x = {}) => {
      const at = mod(t + up), same = list.find(i => i.t === at && i.title === title && i.gym === x.gym && i.mins === mins);
      if (same) same.days.push(d); else list.push({id: uid(), t: at, title, kind, mins, routine: '', days: [d], remind: true, ...x});
    };
    const hold = fixed.map(f => [r(f.t) - f.go, r(f.t) + f.mins + f.go]), job = s.work?.days.includes(d) ? [[r(s.work.from) - 30, r(s.work.from) + mod(s.work.to - s.work.from) + 20]] : [];
    const hit = (t, len, all) => all.find(([a, b]) => t < b && t + len > a);
    const clear = (t, len, all) => { for (let n = 0, h; n < 12 && (h = hit(t, len, all)); n++) t = h[1]; return t; };
    let gym = null, len = 0, after = 0;
    if (wo) {
      const go = home ? 5 : 25, want = r(d % 6 ? s.at : s.sat), busy = [...hold, ...job]; len = gymMins(wo); gym = want;
      const free = t => t >= 10 && t + len + go <= bed - 30 && !hit(t - go, len + go * 2, busy);
      if (!free(gym)) for (let n = 15; n < 1440; n += 15) { if (free(want + n)) { gym = want + n; break; } if (free(want - n)) { gym = want - n; break; } }
      if (gym !== want) shifted.push(`${DAYS[d]} ${clock(mod(gym + up))}`);
      hold.push([gym - go, gym + len + go]); after = gym + len + go;
    }
    const soon = wo && gym < 120, meal = (t, m) => Math.min(clear(t, m, hold), Math.max(bed - 70, 30));
    add(0, 'Get up, drink water, open the curtains', 'rest', 10);
    if (soon && !home) add(10, 'Banana or toast before training', 'food', 10); else if (wo && !soon) add(10, 'Wake-up stretch', 'move', 4, {routine: 'wake'});
    add(soon ? after : meal(wo ? 30 : 15, 20), 'Breakfast with protein', 'food', 20);
    const lunch = meal(soon ? Math.max(300, after + 150) : Math.max(270, r(720) < 420 ? r(720) : 300), 30);
    add(lunch, 'Lunch with protein', 'food', 30);
    if (s.work?.days.includes(d)) add(r(s.work.from), 'Work or school', 'focus', Math.min(600, mod(s.work.to - s.work.from)));
    for (const f of fixed) { if (f.go) add(r(f.t) - f.go, `Leave for ${f.title}`, 'task', f.go); add(r(f.t), f.title, 'focus', f.mins); }
    if (wo) {
      if (!soon && Math.abs(gym - 75 - lunch) > 90 && gym > 180 && !hit(gym - 75, 10, hold.slice(0, -1))) add(gym - 75, 'Snack and water before training', 'food', 10);
      if (!home && !soon) add(gym - 25, `Pack your bag, head to ${gymName}`, 'task', 25);
      add(gym, PLAN[wo].name, 'move', len, {gym: wo});
    } else {
      const walk = clear(lunch + 60, 20, [...hold, ...job]); if (walk < bed - 90) add(walk, 'Easy walk, rest day', 'move', 20);
      if (!d) add(clear(walk + 40, 30, hold), atGym() ? 'Plan the week, wash gym clothes, pack your bag' : 'Plan the week', 'task', 30);
    }
    add(meal(Math.max(660, lunch + 240), 30), 'Dinner with protein', 'food', 30);
    add(bed - 60, 'Screens down, get ready for tomorrow', 'rest', 20);
    add(bed - 30, 'Evening stretch', 'move', 5, {routine: 'evening'});
    add(bed, 'Lights out', 'rest', 10);
  }
  if (!S.start) { const t = today(); S.start = key(t.getDay() === 1 ? t : addDays(monday(t), 7)); }
  S.items = list; S.shifts = []; S.ready = true; S.v = VERSION; save(); return shifted;
}

/* ---------- screens ---------- */
let tab = 'today', picked = null;
const daysPicker = on => `<div class="days">${[1,2,3,4,5,6,0].map(d => `<button type="button" data-day="${d}" aria-pressed="${on.includes(d)}">${DAYS[d]}</button>`).join('')}</div>`;
const pickedDays = root => [...root.querySelectorAll('[data-day][aria-pressed=true]')].map(b => +b.dataset.day).sort();

const VIEWS = {
  setup: () => setupView(),
  apps: () => appsView(),
  today: () => todayView(),
  body: () => bodyView(),
  move: () => trainView(),
  goals: () => goalsView(),
  me: () => meView()
};
const pageTop = (head, d = today()) => `<button class="asknick" data-nicket>Ask Nicket</button><p class="date">${d.toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'})}</p><h1>${esc(head)}</h1>`;
const lastWeek = () => [6,5,4,3,2,1,0].map(n => addDays(today(), -n));
const activeDays = () => lastWeek().filter(d => activeMins(d) >= 10).length;
/* Planned rest days don't break the run when they're empty. They just don't add to it. */
function streak() { let n = 0, gap = 0, d = activeMins(today()) ? today() : addDays(today(), -1); for (;; d = addDays(d, -1)) { if (activeMins(d)) { n++; gap = 0; } else if (workoutOn(d.getDay()) || ++gap > 6) return n; } }
/* First lift on a given day where you've earned more weight. */
function earned(day) {
  if (weekNo() === 3) return null;
  for (const x of PLAN[day] ? exOf(day) : []) { const l = lastOf(x.name), t = target(x); if (l && t > l.at(-1)[0]) return {x, t, u: UNITS[x.type][0]}; }
  return null;
}
/* The headline on each page: the first line that fits what's really going on. */
const HEAD = {
  today() {
    const d = today(), day = d.getDay(), items = itemsFor(d), done = peek(d).done, now = order(nowMin()), g = items.find(i => i.gym), p = PLAN[g?.gym], e = earned(g?.gym);
    const ahead = t => items.find(i => i.title === t && !done[i.id] && order(i.t) + i.mins > now);
    const r = readiness();
    if (S.active) return `${PLAN[S.active.day].name} is waiting for you.`;
    if (daysOff() >= AWAY && now < order(S.setup.bed) - 60) return `Good to see you${S.name ? `, ${S.name}` : ''}.`;
    if (items.length && items.every(i => done[i.id])) return 'Everything is done. Enjoy it.';
    if (now >= order(S.setup.bed) - 60) return `Wind down. Up at ${clock(S.setup.wake)}.`;
    if (!r && now < order(720)) return 'Good morning. How do you feel?';
    if (!g) { const f = S.setup.fixed.filter(f => f.days.includes(day)).map(f => ahead(f.title)).filter(Boolean).sort((a, b) => order(a.t) - order(b.t))[0], w = workoutOn((day + 1) % 7); return f ? `${f.title} at ${clock(f.t)}. ${order(f.t) < order(720) ? 'No workout today.' : 'Keep it easy.'}` : w ? `Rest up. ${PLAN[w].name} tomorrow.` : 'Rest day. Move a little anyway.'; }
    if (peek(d).skip && !done[g.id]) return peek(d).skip === 'sick' ? 'Get well soon.' : 'Rest today. That is allowed.';
    if (g && done[g.id]) return `${p.name} is done. Eat and recover.`;
    if (now > order(g.t) + g.mins) return `${p.name} is still open.`;
    if (r?.word === 'Easy' && weekNo() !== 3) return `${p.name}, but go lighter today.`;
    if (e) return `${p.name}. You earned ${e.t} ${e.u}.`;
    if (weekNo() === 3) return `${p.name}, but lighter. Recover this week.`;
    if (r?.word === 'Push') return `${p.name}. You're ready to push.`;
    return S.hist.some(h => h.day === g.gym) ? `${p.name} today. ${myPlan().gentle ? 'Nice and steady.' : 'Beat last time.'}` : `${p.name} today. ${usesWeight(g.gym) ? 'Find your weights.' : 'Learn the moves.'}`;
  },
  body() {
    const n = activeDays(), run = streak(), goal = S.setup.days.length, m = activeMins(today()), y = activeMins(addDays(today(), -1)), z = sleepAvg(), c = checkOf(today());
    if (z?.n >= 3 && z.avg < sleepGoal() - .75) return `Sleep is the gap. ${hm(z.avg)} a night.`;
    if (c?.sore >= 3) return 'Your body is still recovering.';
    if (z?.n >= 5 && z.avg >= sleepGoal()) return 'Sleep is on point.';
    if (!n) return 'Fresh start. Move 10 minutes today.';
    if (n >= goal) return `${n} active days. Goal hit.`;
    if (run >= 3) return `${run} days in a row. Keep it going.`;
    if (!m && !y) return "Two quiet days. Let's move today.";
    if (m >= 45) return 'Big day. Sleep is the job tonight.';
    return `${goal - n} more active ${goal - n === 1 ? 'day' : 'days'} to hit your goal.`;
  },
  move() {
    const from = addDays(today(), -13), n = S.hist.filter(h => h.date >= key(from)).length, d = today().getDay(), next = [1, 2, 3, 4, 5, 6, 7].map(i => workoutOn((d + i) % 7)).find(Boolean), all = weekList().length;
    if (S.active) return 'Workout in progress.';
    if (!S.hist.length) return all ? `${many(all, 'workout')} a week. Start with one.` : 'No workouts planned yet.';
    if (weekNo() === 3) return 'Recovery week. Lift lighter.';
    if (earned(workoutOn(d) || next)) return 'You earned more weight.';
    if (n >= 2) return `${n} workouts in 14 days.`;
    return next ? `Next up: ${PLAN[next].name}.` : 'No workouts planned yet.';
  }
  /* goals and me are in goals.js and universe.js */
};
let shown = '';
function render() {
  const v = S.ready ? tab : 'setup';
  $('#view').innerHTML = VIEWS[v]();
  $('#view').classList.toggle('enter', v !== shown); shown = v;
  window.updateScene?.(); mountSpace();
  $('#tabs').hidden = !S.ready;
  document.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

/* ---------- edit sheet ---------- */
let editing = null;
function openSheet(id) {
  editing = S.items.find(i => i.id === id);
  const i = editing || {title: '', t: Math.ceil(nowMin() / 15) * 15 % 1440, mins: 15, kind: 'task', routine: '', days: [(picked || today()).getDay()], remind: true};
  $('#sheet').innerHTML = `<form id="edit"><h1>${editing ? 'Edit' : 'Add to schedule'}</h1>
    <label for="e-title">What</label><input id="e-title" required maxlength="60" value="${esc(i.title)}">
    <div class="row"><div class="grow"><label for="e-t">Time</label><input id="e-t" type="time" required value="${hhmm(i.t)}"></div><div class="grow"><label for="e-m">Minutes</label><input id="e-m" type="number" inputmode="numeric" min="1" max="600" required value="${i.mins}"></div></div>
    <label for="e-k">Type</label><select id="e-k">${Object.entries(KINDS).map(([k, n]) => `<option value="${k}" ${k === i.kind ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <label for="e-r">Guided timer</label><select id="e-r"><option value="">None</option>${Object.entries(ROUTINES).map(([k, r]) => `<option value="${k}" ${k === i.routine ? 'selected' : ''}>${r.name}</option>`).join('')}</select>
    <label>Repeats on</label>${daysPicker(i.days)}
    <label class="check"><input id="e-n" type="checkbox" ${i.remind ? 'checked' : ''}> Include in calendar reminders</label>
    <button class="btn main wide">Save</button><div class="row" style="margin-top:10px">${editing ? '<button type="button" class="btn grow" data-del>Delete</button>' : ''}<button type="button" class="btn grow" data-close>Cancel</button></div></form>`;
  $('#sheet').showModal();
}

/* ---------- guided timer ---------- */
let P = null, audio, lock;
function beep(f = 660, len = .15) {
  try { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + len); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + len); } catch {}
}
async function wake() { try { lock = await navigator.wakeLock.request('screen'); if (!P && $('#gym').hidden) lock.release(); } catch {} }
function initAudio() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }
function start(id, forId) {
  initAudio(); if ($('#sheet').open) $('#sheet').close();
  const list = steps(id);
  P = {id, forId, list, i: 0, left: list[0].s * 1000, last: performance.now(), paused: false, moved: 0, shown: 0};
  P.timer = setInterval(tick, 200); wake(); drawPlayer();
}
function drawPlayer() {
  const s = P.list[P.i], el = $('#player'); el.hidden = false; document.body.classList.add('lock'); const calm = ROUTINES[P.id].calm; el.className = calm ? 'calm' : s.rest ? '' : 'work';
  el.innerHTML = `<div class="prog"><i style="width:${P.i / P.list.length * 100}%"></i></div><div class="mid">${calm ? `<span class="lung ${s.rest ? '' : s.in ? 'in' : 'out'} ${P.paused ? 'still' : ''}" style="--s:${s.s}s" aria-hidden="true"></span>` : ''}<div class="clock">${Math.ceil(P.left / 1000)}</div><h1>${s.name}</h1><p>${s.cue}</p></div><div class="row"><button class="btn" data-p="end">End</button><button class="btn" data-p="pause">${P.paused ? 'Resume' : 'Pause'}</button><button class="btn" data-p="skip">Skip</button></div>`;
}
function tick() {
  const n = performance.now(), dt = n - P.last; P.last = n;
  if (P.paused) return;
  P.left -= dt; P.moved += dt;
  if (P.left <= 0) return nextStep();
  const c = Math.ceil(P.left / 1000);
  if (c !== P.shown) { P.shown = c; $('#player .clock').textContent = c; if (c <= 3 && !ROUTINES[P.id].calm) beep(520, .1); }
}
function nextStep() {
  if (++P.i >= P.list.length) return finish(true);
  P.left = P.list[P.i].s * 1000; P.last = performance.now(); if (ROUTINES[P.id].calm) beep(P.list[P.i].in ? 262 : 196, .5); else { beep(880, .3); navigator.vibrate?.(120); } drawPlayer();
}
function finish(full) {
  const {id, forId, moved, timer} = P, m = Math.round(moved / 60000); clearInterval(timer); P = null; lock?.release().catch(() => {}); $('#player').hidden = true; document.body.classList.remove('lock');
  const log = logFor(today()), {calm, star, rounds} = ROUTINES[id], back = daysOff() >= AWAY;
  if (m && !calm) log.mins[full && forId ? forId : 'x' + uid()] = m;
  if (full && forId) log.done[forId] = 1;
  if (full && (rounds > 1 || star)) S.home.push({date: key(today()), id, mins: Math.max(1, m)}); // home workouts get a star, stretches don't
  save(); if (full) beep(1040, .5);
  toast(calm ? (full ? 'Three minutes done.' : 'Ended.') : m ? back ? "You're back. That was the hard part." : `${ROUTINES[id].name}: ${m} active min added` : 'Ended. Nothing added.'); render();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (P) P.paused = true; }
  else if (P) { P.last = performance.now(); wake(); drawPlayer(); }
  else refresh();
});

/* ---------- calendar reminders ---------- */
function ics() {
  const p = n => String(n).padStart(2, 0), stamp = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const code = ['SU','MO','TU','WE','TH','FR','SA'], text = s => s.replace(/([\\;,])/g, '\\$1'), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily Moves//EN', 'X-WR-CALNAME:Daily Moves'];
  for (const i of S.items.filter(i => i.remind && i.days.length)) {
    const days = i.days.map(d => (d + (i.t < dayStart() ? 1 : 0)) % 7), d = new Date(); d.setHours(0, i.t, 0, 0);
    while (!days.includes(d.getDay()) || d < new Date()) d.setDate(d.getDate() + 1);
    out.push('BEGIN:VEVENT', `UID:${i.id}@daily-moves`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${stamp(d)}`, `DURATION:PT${i.mins}M`, `RRULE:FREQ=WEEKLY;BYDAY=${days.map(x => code[x]).join()}`, `SUMMARY:${text(i.title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(i.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  return out.concat('END:VCALENDAR', '').join('\r\n');
}
const sendIcs = () => sendFile(new File([ics()], 'daily-moves.ics', {type: 'text/calendar'}), 'Open the downloaded file to add your reminders');
/* The share menu on a phone, a normal download anywhere else. False when you back out. */
async function sendFile(f, done) {
  if (navigator.canShare?.({files: [f]}) && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({files: [f]}); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(done); return true;
}

/* ---------- taps ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) { tab = d.tab; picked = null; sd = null; draft = null; showAll = false; render(); scrollTo(0, 0); }
  else if ('day' in d) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  else if (d.date) { const t = today(); picked = addDays(t, +d.date - (t.getDay() + 6) % 7); if (key(picked) === key(t)) picked = null; render(); }
  else if (d.tick) {
    const i = S.items.find(x => x.id === d.tick), log = logFor(picked || today());
    if (log.done[i.id]) { delete log.done[i.id]; delete log.mins[i.id]; } else { log.done[i.id] = 1; if (i.kind === 'move') log.mins[i.id] = i.mins; }
    save(); render();
  }
  else if (d.preview) preview(d.preview);
  else if (d.gym) openGym(d.gym, d.for, 'light' in d, 'short' in d);
  else if (d.start) start(d.start, d.for);
  else if ('edit' in d) openSheet(d.edit);
  else if ('close' in d) $('#sheet').close();
  else if ('del' in d) { if (confirm(`Delete "${editing.title}" from your schedule?`)) { S.items = S.items.filter(i => i !== editing); save(); $('#sheet').close(); render(); } }
  else if ('ics' in d) sendIcs();
  else if (d.photo === 'pick') $('#photo').click();
  else if (d.photo === 'clear') { localStorage.removeItem('daily-moves-photo'); render(); toast('The mountains are back'); }
  else if (d.p === 'end') finish(false);
  else if (d.p === 'skip') nextStep();
  else if (d.p === 'pause') { P.paused = !P.paused; P.last = performance.now(); drawPlayer(); }
});
document.addEventListener('change', e => { if (e.target.id === 'photo' && e.target.files[0]) setPhoto(e.target.files[0]); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'extra') { logFor(today()).mins['x' + uid()] = +$('#xm').value; save(); toast(`${$('#xm').value} active min added`); render(); return; }
  if (f.id !== 'setup' && f.id !== 'edit') return;
  const days = pickedDays(f); if (f.id !== 'setup' && !days.length) return toast('Pick at least one day');
  if (f.id === 'setup') {
    saveSetup();
  } else {
    const v = {title: $('#e-title').value.trim(), t: toMin($('#e-t').value), mins: +$('#e-m').value, kind: $('#e-k').value, routine: $('#e-r').value, days, remind: $('#e-n').checked};
    if (!v.title) return toast('Give it a name');
    if (editing) Object.assign(editing, v); else S.items.push({id: uid(), ...v});
    save(); $('#sheet').close(); render();
  }
});
/* Keep "now" current, without wiping a form someone is filling in. */
function refresh() { if (S.ready && tab === 'today' && !P && !$('#sheet').open) render(); }
setInterval(refresh, 60000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
