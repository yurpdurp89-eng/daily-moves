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
    ['Lying twist', 'Knees to one side, then the other halfway.'], ['Lie still', 'Long breath out, let everything go heavy.']]}
};
function steps(id) {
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
const VERSION = 2, SETUP = {wake: 420, bed: 1350, at: 1020, sat: 600, days: [1, 2, 3, 4, 5, 6], level: 'regular'};
const BLANK = () => ({setup: SETUP, items: [], log: {}, hist: [], active: null, check: {}, weight: {}, habit: '', start: '', goal: null, wins: [], home: [], name: '', backup: null, ready: false});
let S = BLANK();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
if (S.v !== VERSION) { S.ready = false; S.setup = {...SETUP, ...S.setup, days: SETUP.days, level: 'regular'}; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("Couldn't save. Is private browsing on?"); } }

/* A "day" starts an hour before wake-up (7:30 at the latest, for church), so a 1 AM bedtime still belongs to the evening before. */
const dayStart = () => Math.max(0, Math.min(S.setup.wake, 450) - 60);
const order = t => mod(t - dayStart());
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - dayStart()); d.setHours(12, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const itemsFor = d => S.items.filter(i => i.days.includes(d.getDay())).sort((a, b) => order(a.t) - order(b.t));
const peek = d => S.log[key(d)] || {done: {}, mins: {}};
const logFor = d => S.log[key(d)] ||= {done: {}, mins: {}};
const activeMins = d => Object.values(peek(d).mins).reduce((a, b) => a + b, 0);

function buildPlan() {
  const {wake, bed, at, sat} = S.setup, list = [], all = [0, 1, 2, 3, 4, 5, 6];
  const add = (days, t, title, kind, mins, x = {}) => {
    const same = list.find(i => i.t === mod(t) && i.title === title);
    if (same) same.days.push(...days); else list.push({id: uid(), t: mod(t), title, kind, mins, routine: '', days: [...days], remind: true, ...x});
  };
  for (const [days, gym] of [[[1, 2, 3, 4, 5], at], [[6], sat]]) {
    const early = mod(gym - wake) < 120, len = Math.max(...days.map(gymMins)), after = gym + len + 25;
    const busy = t => mod(t - gym + 40) < len + 65, meal = t => busy(t) ? after : t;
    add(days, wake, 'Get up, drink water, open the curtains', 'rest', 10);
    if (early) add(days, wake + 10, 'Banana or toast before training', 'food', 10);
    else add(days, wake + 10, 'Wake-up stretch', 'move', 4, {routine: 'wake'});
    add(days, early ? after : wake + 30, 'Breakfast with protein', 'food', 20);
    const lunch = early ? Math.max(wake + 300, after + 150) : meal(wake + 300);
    add(days, lunch, 'Lunch with protein', 'food', 30);
    if (!early) { if (Math.abs(gym - 75 - lunch) > 90 && gym - wake > 180) add(days, gym - 75, 'Snack and water before training', 'food', 10); add(days, gym - 25, 'Pack your bag, head to Planet Fitness', 'task', 25); }
    days.forEach(d => add([d], gym, PLAN[d].name, 'move', gymMins(d), {gym: d}));
    add(days, meal(Math.max(wake + 660, lunch + 240)), 'Dinner with protein', 'food', 30);
  }
  const sun = Math.min(wake, 450), S0 = [0];
  add(S0, sun, 'Get up, drink water, open the curtains', 'rest', 10);
  add(S0, sun + 15, 'Breakfast with protein', 'food', 20);
  add(S0, 480, 'Get ready for church', 'task', 30);
  add(S0, 515, 'Leave for church', 'task', 25);
  add(S0, 540, 'Church', 'focus', 90);
  add(S0, 720, 'Lunch with protein', 'food', 30);
  add(S0, 810, 'Easy walk, no gym today', 'move', 20);
  add(S0, 870, 'Plan the week, wash gym clothes, pack your bag', 'task', 30);
  add(S0, 930, 'Recovery stretch', 'move', 5, {routine: 'evening'});
  add(S0, 960, 'Snack before youth group', 'food', 15);
  add(S0, 995, 'Leave for youth group', 'task', 25);
  add(S0, 1020, 'Youth group', 'focus', 120);
  add(S0, 1170, 'Dinner with protein', 'food', 30);
  add(all, bed - 60, 'Screens down, get ready for tomorrow', 'rest', 20);
  add([1, 2, 3, 4, 5, 6], bed - 30, 'Evening stretch', 'move', 5, {routine: 'evening'});
  add(all, bed, 'Lights out', 'rest', 10);
  if (!S.start) { const t = today(); S.start = key(t.getDay() === 1 ? t : addDays(monday(t), 7)); }
  S.items = list; S.ready = true; S.v = VERSION; save();
}

/* ---------- screens ---------- */
let tab = 'today', picked = null;
const daysPicker = on => `<div class="days">${[1,2,3,4,5,6,0].map(d => `<button type="button" data-day="${d}" aria-pressed="${on.includes(d)}">${DAYS[d]}</button>`).join('')}</div>`;
const pickedDays = root => [...root.querySelectorAll('[data-day][aria-pressed=true]')].map(b => +b.dataset.day).sort();

function setupForm() {
  const s = S.setup;
  return `<form id="setup">
    <div class="row"><div class="grow"><label for="wake">I get up at</label><input id="wake" type="time" required value="${hhmm(s.wake)}"></div>
    <div class="grow"><label for="bed">Lights out at</label><input id="bed" type="time" required value="${hhmm(s.bed)}"></div></div>
    <div class="row"><div class="grow"><label for="at">Gym, Mon to Fri</label><input id="at" type="time" required value="${hhmm(s.at)}"></div>
    <div class="grow"><label for="sat">Gym, Saturday</label><input id="sat" type="time" required value="${hhmm(s.sat)}"></div></div>
    <p class="soft small" style="margin-top:12px">Sunday is your rest day, with church at 9 AM and youth group at 5 PM.</p>
    <button class="btn main wide">${S.ready ? 'Rebuild my schedule' : 'Make my schedule'}</button></form>`;
}
const VIEWS = {
  setup: () => `<div class="setup"><h1>Let's set up your week</h1><div class="card"><p>Six training days at Planet Fitness and one rest day. Set your times and you can change anything later.</p>${setupForm()}</div><div class="card" style="margin-top:14px"><h2>Used this app before?</h2><p class="soft">Bring back your schedule and workouts from a backup file.</p>${restoreButton()}</div></div>`,
  today: () => todayView(),
  body: () => bodyView(),
  move: () => trainView(),
  goals: () => goalsView(),
  me: () => meView()
};
const pageTop = (head, d = today()) => `<p class="date">${d.toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'})}</p><h1>${esc(head)}</h1>`;
const lastWeek = () => [6,5,4,3,2,1,0].map(n => addDays(today(), -n));
const activeDays = () => lastWeek().filter(d => activeMins(d) >= 10).length;
/* Sunday is a planned rest day, so an empty one doesn't break the run. It just doesn't add to it. */
function streak() { let n = 0, d = activeMins(today()) ? today() : addDays(today(), -1); for (;; d = addDays(d, -1)) { if (activeMins(d)) n++; else if (d.getDay()) return n; else if (!activeMins(addDays(d, -1))) return n; } }
/* First lift on a given day where you've earned more weight. */
function earned(day) {
  if (weekNo() === 3) return null;
  for (const x of PLAN[day]?.ex || []) { const l = lastOf(x.name), t = target(x); if (l && t > l.at(-1)[0]) return {x, t, u: UNITS[x.type][0]}; }
  return null;
}
/* The headline on each page: the first line that fits what's really going on. */
const HEAD = {
  today() {
    const d = today(), day = d.getDay(), items = itemsFor(d), done = peek(d).done, now = order(nowMin()), p = PLAN[day], g = items.find(i => i.gym), e = earned(day);
    const ahead = t => items.find(i => i.title === t && !done[i.id] && order(i.t) + i.mins > now);
    const r = readiness();
    if (S.active) return `${PLAN[S.active.day].name} is waiting for you.`;
    if (items.length && items.every(i => done[i.id])) return 'Everything is done. Enjoy it.';
    if (now >= order(S.setup.bed) - 60) return `Wind down. Up at ${clock(S.setup.wake)}.`;
    if (!r && now < order(720)) return 'Good morning. How do you feel?';
    if (!day) { const c = ahead('Church'), y = ahead('Youth group'); return c ? `Church at ${clock(c.t)}. Rest is the workout.` : y ? `Youth group at ${clock(y.t)}. Keep it easy.` : 'Rest up. Legs tomorrow.'; }
    if (g && done[g.id]) return `${p.name} is done. Eat and recover.`;
    if (!g) return 'No gym today. Move a little anyway.';
    if (now > order(g.t) + g.mins) return `${p.name} is still open.`;
    if (r?.word === 'Easy' && weekNo() !== 3) return `${p.name}, but go lighter today.`;
    if (e) return `${p.name}. You earned ${e.t} ${e.u}.`;
    if (weekNo() === 3) return `${p.name}, but lighter. Recover this week.`;
    if (r?.word === 'Push') return `${p.name}. You're ready to push.`;
    return S.hist.some(h => h.day === day) ? `${p.name} today. Beat last time.` : `${p.name} today. Find your weights.`;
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
    const from = addDays(today(), -13), n = S.hist.filter(h => h.date >= key(from)).length, d = today().getDay(), next = d === 6 || !d ? 1 : d + 1;
    if (S.active) return 'Workout in progress.';
    if (!S.hist.length) return 'Six workouts. Start with one.';
    if (weekNo() === 3) return 'Recovery week. Lift lighter.';
    if (earned(d || 1)) return 'You earned more weight.';
    if (n >= 2) return `${n} workouts in 14 days.`;
    return `Next up: ${PLAN[next].name}.`;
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
  initAudio();
  const list = steps(id);
  P = {id, forId, list, i: 0, left: list[0].s * 1000, last: performance.now(), paused: false, moved: 0, shown: 0};
  P.timer = setInterval(tick, 200); wake(); drawPlayer();
}
function drawPlayer() {
  const s = P.list[P.i], el = $('#player'); el.hidden = false; document.body.classList.add('lock'); el.className = s.rest ? '' : 'work';
  el.innerHTML = `<div class="prog"><i style="width:${P.i / P.list.length * 100}%"></i></div><div class="mid"><div class="clock">${Math.ceil(P.left / 1000)}</div><h1>${s.name}</h1><p>${s.cue}</p></div><div class="row"><button class="btn" data-p="end">End</button><button class="btn" data-p="pause">${P.paused ? 'Resume' : 'Pause'}</button><button class="btn" data-p="skip">Skip</button></div>`;
}
function tick() {
  const n = performance.now(), dt = n - P.last; P.last = n;
  if (P.paused) return;
  P.left -= dt; P.moved += dt;
  if (P.left <= 0) return nextStep();
  const c = Math.ceil(P.left / 1000);
  if (c !== P.shown) { P.shown = c; $('#player .clock').textContent = c; if (c <= 3) beep(520, .1); }
}
function nextStep() {
  if (++P.i >= P.list.length) return finish(true);
  P.left = P.list[P.i].s * 1000; P.last = performance.now(); beep(880, .3); navigator.vibrate?.(120); drawPlayer();
}
function finish(full) {
  const {id, forId, moved, timer} = P, m = Math.round(moved / 60000); clearInterval(timer); P = null; lock?.release().catch(() => {}); $('#player').hidden = true; document.body.classList.remove('lock');
  const log = logFor(today());
  if (m) log.mins[full && forId ? forId : 'x' + uid()] = m;
  if (full && forId) log.done[forId] = 1;
  if (full && ROUTINES[id].rounds > 1) S.home.push({date: key(today()), id, mins: Math.max(1, m)}); // home workouts get a star, stretches don't
  save(); if (full) beep(1040, .5);
  toast(m ? `${ROUTINES[id].name}: ${m} active min added` : 'Ended. Nothing added.'); render();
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
  if (d.tab) { tab = d.tab; picked = null; draft = null; showAll = false; render(); scrollTo(0, 0); }
  else if ('day' in d) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  else if (d.date) { const t = today(); picked = addDays(t, +d.date - (t.getDay() + 6) % 7); if (key(picked) === key(t)) picked = null; render(); }
  else if (d.tick) {
    const i = S.items.find(x => x.id === d.tick), log = logFor(picked || today());
    if (log.done[i.id]) { delete log.done[i.id]; delete log.mins[i.id]; } else { log.done[i.id] = 1; if (i.kind === 'move') log.mins[i.id] = i.mins; }
    save(); render();
  }
  else if (d.preview) preview(d.preview);
  else if (d.gym) openGym(d.gym, d.for, 'light' in d);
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
    if (S.ready && !confirm('Replace your current schedule?')) return;
    S.setup = {wake: toMin($('#wake').value), bed: toMin($('#bed').value), at: toMin($('#at').value), sat: toMin($('#sat').value), level: 'regular', days: SETUP.days};
    buildPlan(); navigator.storage?.persist?.(); tab = 'today'; picked = null; render(); scrollTo(0, 0); toast('Your schedule is ready');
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
