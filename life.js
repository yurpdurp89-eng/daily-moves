'use strict';
/* ---------- the parts for real life ----------
   Hard days, coming back after a break, your reason, habits, notes and the weekly look back.
   One rule for all of it: a missed day never takes anything away. */
const AWAY = 5; // days without moving before it counts as a break
const REASONS = {
  time: ['No time', 'I run out of time', ['do the short version', 'do 5 minutes before I sit down', 'move it to tomorrow, right away']],
  tired: ["I'm tired", "I'm too tired", ['start with one exercise and then decide', 'do the lighter version', 'go to bed 30 minutes earlier']],
  place: ["I can't get there", "I can't get there", ['do the home workout', 'walk for 20 minutes', 'move it to my next free day']],
  mood: ["I don't feel like it", "I don't feel like it", ['put my shoes on and do 5 minutes', 'play one song and start', 'text a friend that I am going']],
  hurt: ['Something hurts'], sick: ["I'm sick"]
};
const why = r => REASONS[r][1];

/* ---------- days you moved, breaks and comebacks ---------- */
const movedDays = () => [...new Set([...Object.keys(S.log).filter(k => Object.keys(S.log[k].mins).length), ...S.hist.map(h => h.date)])].sort();
const daysOff = () => { const l = movedDays().at(-1); return l ? Math.max(0, -daysTo(l)) : 0; };
const comebacks = () => movedDays().filter((k, i, all) => i && Math.round((day(k) - day(all[i - 1])) / 864e5) > AWAY).length;
/* Two weeks since the last workout: begin again a little lighter. */
const longBreak = () => { const l = hop().at(-1); return !!l && -daysTo(l.date) >= 14; };

/* ---------- a hard day ---------- */
const shortSets = x => x.steps ? Math.ceil(x.sets / 2) : Math.min(2, setsOf(x));
const shortEx = w => exOf(w).slice(0, 3);
const shortMins = w => Math.max(5, Math.round((300 + shortEx(w).reduce((n, x) => n + shortSets(x) * ((x.steps || x.lo >= 120 ? x.hi : 40) + x.rest), 0)) / 300) * 5);
/* A time on that day that misses work and events, as close to the usual one as possible. */
function openTime(d, len, want, from) {
  const go = atGym() ? 25 : 5, busy = itemsFor(d).filter(i => i.kind === 'focus').map(i => [order(i.t) - go, order(i.t) + i.mins + go]), end = order(S.setup.bed) - 45, w = order(want);
  const ok = t => t >= from && t + len <= end && !busy.some(([a, b]) => t < b && t + len > a);
  for (let n = 0; n < 1440; n += 15) { if (ok(w + n)) return mod(w + n + dayStart()); if (ok(w - n)) return mod(w - n + dayStart()); }
  return null;
}
function movesFor(g) {
  const out = [], t = today(), now = Math.ceil((order(nowMin()) + 45) / 15) * 15, late = openTime(t, g.mins, mod(Math.max(now, order(g.t) + 60) + dayStart()), now);
  if (late !== null && order(late) > order(g.t)) out.push({to: key(t), t: late, text: `Later today, ${clock(late)}`});
  for (let n = 1; n < 7 && out.length < 3; n++) { const d = addDays(t, n); if (itemsFor(d).some(i => i.gym)) continue; const at = openTime(d, g.mins, d.getDay() % 6 ? S.setup.at : S.setup.sat, order(S.setup.wake) + 30); if (at !== null) out.push({to: key(d), t: at, text: `${n === 1 ? 'Tomorrow' : nice_date(d, {weekday: 'long'})}, ${clock(at)}`}); }
  return out;
}
function hardSheet(r) {
  const g = itemsFor(today()).find(i => i.gym); if (!g) return; const p = PLAN[g.gym];
  const opt = (attr, title, sub, main) => `<button type="button" class="btn wide opt ${main ? 'main' : ''}" ${attr}><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  let body;
  if (!r) body = `<h1>What's in the way?</h1><p class="soft">You can shrink today, move it or skip it. Your records and habits stay where they are.</p>${S.why ? `<p class="mine"><small>Why you started</small>To ${esc(S.why)}.</p>` : ''}${Object.entries(REASONS).map(([k, v]) => `<button type="button" class="btn wide" data-hard="${k}">${k === 'place' && !atGym() ? "I'm not at home" : v[0]}</button>`).join('')}`;
  else {
    const mine = S.ifs[r], sm = shortMins(g.gym), go = S.active?.day === g.gym;
    const short = !go && sm < g.mins * .75 ? n => opt(`data-gym="${g.gym}" data-for="${g.id}" data-short`, 'Short version', `The ${shortEx(g.gym).length === 1 ? 'main part' : `first ${shortEx(g.gym).length} exercises`}, about ${sm} min`, n) : () => '';
    const light = n => go || weekNo() === 3 ? '' : opt(`data-gym="${g.gym}" data-for="${g.id}" data-light`, 'Lighter version', 'One less set and about 10% less weight', n);
    const five = n => opt('data-start="five"', '5 minutes', 'Standing, no equipment, any clothes', n), home = n => opt('data-start="strength"', 'Home strength', `${routineMins('strength')} min, no equipment`, n);
    const move = movesFor(g).map(m => opt(`data-moveto="${m.to}" data-at="${m.t}"`, `Move it: ${m.text}`)).join(''), skip = opt(`data-skip="${r}"`, r === 'hurt' || r === 'sick' ? 'Rest today' : 'Skip it today', '');
    const text = {time: "Something short still counts, and it keeps the time in your day.", tired: 'Tired and worn out are different. Try one easy exercise. If you still feel bad after it, stop.', place: atGym() ? "Train where you are, or pick another day." : 'Do something where you are, or pick another day.', mood: "You don't have to feel like it to start. Do the first few minutes, then you're free to stop.",
      hurt: "Don't train through sharp or new pain. Rest it, and see a doctor or physical therapist if it lasts more than a few days.", sick: 'Rest. Start again when you feel normal, and take the first day easy.'}[r];
    const order2 = {time: short(1) + five() + move + skip, tired: light(1) + five() + move + skip, place: (atGym() ? home(1) : five(1)) + move + skip, mood: five(1) + short() + move + skip, hurt: skip.replace('opt ', 'opt main ') + move, sick: skip.replace('opt ', 'opt main ') + move}[r];
    body = `<h1>${REASONS[r][0] === "I can't get there" && !atGym() ? "I'm not at home" : REASONS[r][0]}</h1>${mine ? `<p class="mine"><small>You planned for this</small>If ${why(r)}, I'll ${esc(mine)}.</p>` : ''}<p class="soft">${text}</p>
      ${r === 'hurt' || r === 'sick' ? '<p class="warnline"><b>Call emergency services</b> for chest pain, trouble breathing, fainting, or a racing heartbeat that won\'t settle.</p>' : ''}${order2}<button type="button" class="btn wide" data-hard="">Back</button>`;
  }
  $('#sheet').innerHTML = body + '<button type="button" class="btn wide" data-close>Close</button>';
  if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
/* One workout to another time, just this once. The bag and the snack before it go along. */
function moveWorkout(to, t) {
  const from = key(today()), items = itemsFor(today()), g = items.find(i => i.gym), by = t - g.t;
  const set = [g, ...items.filter(i => /^(Pack your bag, head|Snack and water before)/.test(i.title) && order(i.t) < order(g.t) && !peek(today()).done[i.id])];
  for (const i of set) { const was = S.shifts.find(s => s.id === i.id && s.to === from), at = mod(i.t + by); if (was) Object.assign(was, {to, t: at}); else S.shifts.push({id: i.id, from, to, t: at}); }
  S.shifts = S.shifts.slice(-90); delete logFor(today()).skip; save(); $('#sheet').close(); render(); toast(`${PLAN[g.gym].name} moved to ${to === from ? '' : nice_date(to, {weekday: 'long'}) + ', '}${clock(t)}`);
}
/* What the mission card says once you've skipped. */
function skippedCard(g, log) {
  const t = today(), n = [1, 2, 3, 4, 5, 6, 7].map(i => addDays(t, i)).find(d => itemsFor(d).some(i => i.gym)), w = n && itemsFor(n).find(i => i.gym);
  return `<div class="title">${log.skip === 'sick' ? 'Get better first.' : 'Resting today.'}</div><p class="soft">${PLAN[g.gym].name} is off your list.${w ? ` Next is ${PLAN[w.gym].name} ${key(n) === key(addDays(t, 1)) ? 'tomorrow' : 'on ' + nice_date(n, {weekday: 'long'})} at ${clock(w.t)}.` : ''}</p><button class="text" data-unskip>Put it back</button>`;
}

/* ---------- one card at a time on Today ---------- */
const hushed = id => S.hush[id] && -daysTo(S.hush[id]) < 7;
const nudge = (id, title, text, btn) => `<section class="card nudge"><h2>${title}</h2><p>${text}</p><div class="row">${btn}${id ? `<button class="btn" data-hush="${id}">Not now</button>` : ''}</div></section>`;
function nudgeCard() {
  const l = peek(today()), late = order(nowMin()) >= order(S.setup.bed) - 180, off = daysOff();
  if (off >= AWAY && !hushed('back')) return nudge('back', 'Welcome back', `${longBreak() ? "It's been a couple of weeks or more, so today's workout starts with one less set and lighter weights." : 'Nothing was lost. Your records, stars and habits are all here.'}${S.why ? ` You said you're doing this to <b>${esc(S.why)}</b>.` : ''} Start as small as you like.`, '<button class="btn main grow" data-start="five">Do 5 minutes</button>');
  const w = reviewWeek(); if (w && !S.reviews[w] && !hushed('review')) return nudge('review', 'Look back at your week', 'Two questions, about a minute. It helps you fix next week before it starts.', '<button class="btn main grow" data-review>Look back</button>');
  if (late && l.note === undefined) return `<section class="card nudge"><h2>One line about today</h2><form id="note"><input id="n-note" maxlength="140" autocomplete="off" aria-label="One line about today" placeholder="${['What went well?', 'What do you want to remember?', 'Who helped you today?', 'What was hard?', 'What are you thankful for?'][today().getDate() % 5]}"><div class="row" style="margin-top:10px"><button class="btn main grow">Save</button><button type="button" class="btn" data-start="breathe">Breathe, 3 min</button></div></form></section>`;
  if (!S.why && !hushed('why')) return nudge('why', 'What is this for?', 'Write down your reason. The app reminds you of it on the days you want to quit.', '<button class="btn main grow" data-why>Write it down</button>');
  const n = nextLesson(); if (n >= 0 && !hushed('path')) return nudge('path', `Week ${n + 1} of 10: ${GUIDE[n].name}`, GUIDE[n].tease, `<button class="btn main grow" data-lesson="${n}">Read it, 1 min</button>`);
  return '';
}

/* ---------- your reason and your backup plans ---------- */
const WHYS = ['have energy for my kids', 'get strong', 'sleep better', 'feel good in my own body', 'be ready for my season', 'get my health back'];
const oneLine = s => s.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '');
function whySheet() {
  $('#sheet').innerHTML = `<form id="whyform"><h1>I'm doing this to</h1><div class="chipset">${WHYS.map(w => `<button type="button" data-fill="${w}">${w}</button>`).join('')}</div><label for="y-text">In your own words</label><textarea id="y-text" rows="2" maxlength="120" required>${esc(S.why)}</textarea><p class="soft small" style="margin-top:8px">A reason that's yours works better than one that sounds good. It stays on this phone.</p><button class="btn main wide">Save</button>${S.why ? '<button type="button" class="btn wide" data-why="clear">Remove it</button>' : ''}<button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
const IFS = ['time', 'tired', 'place', 'mood'];
function ifSheet(k) {
  $('#sheet').innerHTML = `<form id="ifform" data-k="${k}"><h1>If ${why(k)}, I'll</h1><div class="chipset">${REASONS[k][2].map(w => `<button type="button" data-fill="${w}">${w}</button>`).join('')}</div><label for="y-text">In your own words</label><textarea id="y-text" rows="2" maxlength="100" required>${esc(S.ifs[k] || '')}</textarea><p class="soft small" style="margin-top:8px">Read it once in your head and picture doing it.</p><button class="btn main wide">Save</button>${S.ifs[k] ? '<button type="button" class="btn wide" data-ifclear>Remove it</button>' : ''}<button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
const whyCard = () => `<section class="card"><div class="split"><h2>Why I'm doing this</h2>${S.why ? '<button class="text" data-why>Edit</button>' : ''}</div>${S.why ? `<p class="title">To ${esc(S.why)}.</p>` : '<p class="soft">Goals say what. This says why. You see it when a day gets hard.</p><button class="btn wide" data-why>Write it down</button>'}
  <h2 style="margin-top:20px">When it gets hard</h2><ul class="ifs">${IFS.map(k => `<li><button data-if="${k}"><span>If ${why(k)}</span><b class="${S.ifs[k] ? '' : 'none'}">${S.ifs[k] ? `I'll ${esc(S.ifs[k])}` : 'Decide now'}</b></button></li>`).join('')}</ul></section>`;

/* ---------- habits ----------
   Up to 3. The count only goes up. 66 days is the middle of what one study found, not a finish line. */
const HABIT_DAYS = 66, IDEAS = [['Drink a glass of water', 'I get up'], ['Walk for 10 minutes', 'lunch'], ['Read my Bible', 'breakfast'], ['Read 5 pages', 'I get in bed'], ['Put my phone in another room', 'I brush my teeth'], ['Stretch for 2 minutes', 'I get home'], ['Write down tomorrow\'s top job', 'dinner']];
/* The app used to keep one habit as plain text. */
function oldHabit(s) {
  if (s.habit) { if (!s.habits.length) s.habits = [{id: 'h0', name: s.habit, cue: ''}]; s.habit = ''; }
  for (const l of Object.values(s.log)) if (l.habit) { l.hab = {h0: 1, ...l.hab}; delete l.habit; }
  return s;
}
const habitCount = id => Object.values(S.log).filter(l => l.hab?.[id]).length;
const cueText = h => h.cue ? `After ${h.cue}` : '';
const habitRows = log => S.habits.map(h => box(log.hab?.[h.id], `data-hab="${h.id}"`, h.name, `<small class="cue">${esc(cueText(h))}</small>`)).join('') + (S.habits.length ? '' : '<li><button class="btn wide" data-habit="" style="margin:6px 0">Add a small daily habit</button></li>');
function habitSheet(id) {
  const h = S.habits.find(h => h.id === id) || {name: '', cue: ''};
  $('#sheet').innerHTML = `<form id="habit" data-id="${id || ''}"><h1>${id ? 'Your habit' : 'A small habit'}</h1><p class="soft">Small enough for your worst day. Tie it to something you already do.</p>${id ? '' : `<div class="chipset">${IDEAS.map(([n, c]) => `<button type="button" data-idea="${esc(n)}" data-cue="${esc(c)}">${n}</button>`).join('')}</div>`}
    <label for="h-text">I will</label><input id="h-text" maxlength="40" required autocomplete="off" value="${esc(h.name)}"><label for="h-cue">Right after (you can skip this)</label><input id="h-cue" maxlength="40" autocomplete="off" placeholder="breakfast" value="${esc(h.cue)}">
    <button class="btn main wide" style="margin-top:18px">Save</button>${id ? '<button type="button" class="btn wide" data-habdel>Stop tracking it</button>' : ''}<button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
function habitCard() {
  const w = lastWeek();
  return `<section class="card"><h2>Habits</h2>${S.habits.map(h => { const n = habitCount(h.id); return `<div class="hab"><div class="split"><b>${esc(h.name)}</b><button class="text" data-habit="${h.id}" aria-label="Edit ${esc(h.name)}">Edit</button></div>${h.cue ? `<p class="soft small">${esc(cueText(h))}</p>` : ''}<div class="week7" role="img" aria-label="Done ${w.filter(d => peek(d).hab?.[h.id]).length} of the last 7 days">${w.map(d => `<i class="${peek(d).hab?.[h.id] ? 'on' : ''}"><u>${DAYS[d.getDay()][0]}</u></i>`).join('')}</div>
    <div class="bar" aria-hidden="true"><i style="width:${Math.min(100, n / HABIT_DAYS * 100)}%"></i></div><p class="soft small">${n >= HABIT_DAYS ? `${n} days done. This one is probably part of you now.` : `${many(n, 'day')} done. Many habits start to feel automatic around ${HABIT_DAYS}.`}</p></div>`; }).join('')}
    ${S.habits.length ? '<p class="soft small">Missing a day doesn\'t reset anything. In the study behind that number, one miss made no real difference.</p>' : '<p class="soft">One small thing, tied to something you already do. Tick it off on the Today page.</p>'}${S.habits.length < 3 ? `<button class="btn wide" data-habit="">${S.habits.length ? 'Add another' : 'Add a habit'}</button>` : ''}</section>`;
}

/* ---------- the weekly look back ---------- */
/* Open from Sunday to Tuesday. The key is the Monday of the week you're looking at. */
function reviewWeek() {
  const t = today(), d = t.getDay(); if (d > 2) return null; const m = d ? addDays(monday(t), -7) : monday(t);
  return movedDays().some(k => k >= key(m) && k <= key(addDays(m, 6))) || S.hist.some(h => h.date < key(m)) ? key(m) : null;
}
function weekFacts(m) {
  const ds = [0, 1, 2, 3, 4, 5, 6].map(n => addDays(day(m), n)).filter(d => key(d) <= key(today())), z = ds.map(checkOf).filter(Boolean).map(c => c.sleep);
  return {plan: ds.filter(d => itemsFor(d).some(i => i.gym)).length, done: ds.filter(trained).length, mins: ds.reduce((n, d) => n + activeMins(d), 0), sleep: z.length ? z.reduce((a, b) => a + b, 0) / z.length : 0, habit: ds.reduce((n, d) => n + S.habits.filter(h => peek(d).hab?.[h.id]).length, 0), recs: S.hist.filter(h => h.date >= m && h.date <= key(addDays(day(m), 6))).reduce((n, h) => n + (h.recs?.length || 0), 0)};
}
const factTiles = f => `<div class="stats"><div><b>${f.done}${f.plan ? `<small> of ${Math.max(f.plan, f.done)}</small>` : ''}</b><span>workouts</span></div><div><b>${f.mins}</b><span>active min</span></div><div><b>${f.sleep ? hm(f.sleep) : f.recs}</b><span>${f.sleep ? 'sleep a night' : f.recs === 1 ? 'record' : 'records'}</span></div></div>`;
const HARD = {none: 'Nothing much', ...Object.fromEntries(Object.entries(REASONS).map(([k, v]) => [k, v[0]]))};
let rv = null;
function reviewSheet() {
  const m = reviewWeek(); if (!m) return; rv = {m, hard: ''};
  $('#sheet').innerHTML = `<form id="review"><h1>Your week</h1><p class="soft">${nice_date(m)} to ${nice_date(addDays(day(m), 6))}</p>${factTiles(weekFacts(m))}
    <div class="ask" id="q-hard" style="margin-top:22px">What got in the way most?</div><div class="chipset" role="group" aria-labelledby="q-hard">${Object.entries(HARD).map(([k, t]) => `<button type="button" data-rhard="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
    <label for="r-good">What went well? One thing is enough</label><textarea id="r-good" rows="2" maxlength="200"></textarea><button class="btn main wide">Save</button><button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
/* One change to try, based on what they said and what really happened. */
function fixFor(hard, f) {
  const half = f.plan && f.done < f.plan / 2, fewer = S.setup.days.length > 2;
  if (hard === 'hurt') return ['Leave out what hurt this week. If it still hurts in a few days, get it looked at.'];
  if (hard === 'sick') return ['Start the week light. You pick up where you left off.'];
  if (half && fewer) return [`You planned ${f.plan} and did ${f.done}. A smaller plan you finish beats a big one you don't. Try ${S.setup.days.length - 1} days.`, 'data-tune="days"', 'Change my days'];
  if (hard === 'time' && S.setup.len !== 20 && S.setup.len !== 30) return ['Try capping workouts at about 30 minutes for a week.', 'data-tune="len"', 'Set a 30 minute limit'];
  if (IFS.includes(hard) && !S.ifs[hard]) return [`Decide now what you'll do the next time ${why(hard)}.`, `data-if="${hard}"`, 'Make a plan for it'];
  if (hard === 'tired') return [`Try lights out at ${clock(mod(S.setup.bed - 30))} this week, 30 minutes sooner.`];
  if (hard === 'place') return ['Move one workout to a day that works better, or keep a home workout ready.', 'data-tune="days"', 'Change my days'];
  if (hard === 'mood') return ['Aim for 5 minutes on the days you feel like that. You can stop after.'];
  if (hard === 'time') return ['Your workouts are already short, so protect the time. Tell someone when you train.'];
  return [f.done >= f.plan && f.plan ? 'You did everything you planned. Keep next week the same.' : 'Keep going with the same plan.'];
}
function reviewDone(m) {
  const r = S.reviews[m], f = weekFacts(m), [text, attr, btn] = fixFor(r.hard, f);
  $('#sheet').innerHTML = `<h1>${f.done ? 'Saved.' : 'Saved. New week.'}</h1><h2 style="margin-top:14px">For next week</h2><p>${text}</p>${btn ? `<button class="btn main wide" ${attr}>${btn}</button>` : ''}<button class="btn wide" data-tell="${m}">Send my week to someone</button><button class="btn wide" data-close>Done</button>`;
  if (!$('#sheet').open) $('#sheet').showModal();
}
/* Only ever sent by you, to who you pick, with what you see here. */
async function tell(text) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({text}); } catch {} return; }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message.'); } catch { toast("Couldn't copy it on this device."); }
}
const weekText = m => { const f = weekFacts(m); return `My week: ${many(f.done, 'workout')}${f.mins ? ` and ${f.mins} active minutes` : ''}${f.recs ? `, with ${many(f.recs, 'new record')}` : ''}. Ask me next Sunday how the next one went.`; };

/* ---------- then and now ----------
   Your first 2 weeks next to your last 2. Needs 6 weeks in between so it means something, and shows only what you logged in both. */
function thenCard() {
  const first = [...movedDays(), ...Object.keys(S.check)].sort()[0]; if (!first) return '';
  const age = -daysTo(first); if (age < 42) return empty('Then and now', `In ${many(42 - age, 'day')}, this puts your first 2 weeks next to your last 2.`);
  const span = from => Array.from({length: 14}, (_, i) => addDays(from, i)), a = span(day(first)), b = span(addDays(today(), -13)), avg = (ds, f) => { const v = ds.map(checkOf).filter(Boolean).map(f); return v.length >= 3 ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const word = k => v => ASK[k][1][Math.round(v)], rows = [['Active days', a.filter(d => activeMins(d)).length, b.filter(d => activeMins(d)).length, String], ['Active minutes', a.reduce((n, d) => n + activeMins(d), 0), b.reduce((n, d) => n + activeMins(d), 0), v => v.toLocaleString()], ['Sleep a night', avg(a, c => c.sleep), avg(b, c => c.sleep), hm], ['Energy', avg(a, c => c.energy), avg(b, c => c.energy), word('energy')], ['Stress', avg(a, c => c.stress), avg(b, c => c.stress), word('stress')]];
  const inSpan = (ds, x) => Math.max(0, ...S.hist.filter(h => h.date >= key(ds[0]) && h.date <= key(ds[13]) && h.sets[x.name]).map(h => recordOf(x, h.sets[x.name])));
  const up = myLifts().map(x => [x, inSpan(a, x), inSpan(b, x)]).filter(([, p, q]) => p && q > p).sort((x, y) => y[2] / y[1] - x[2] / x[1]).slice(0, 2);
  return `<section class="card"><h2>Then and now</h2><div class="nums compare then"><table><thead><tr><th scope="col"><span class="sr">What</span></th><th scope="col">First 2 weeks</th><th scope="col">Last 2 weeks</th></tr></thead><tbody>${rows.filter(r => r[1] !== null && r[2] !== null).map(([n, p, q, f]) => `<tr><th scope="row">${n}</th><td>${f(p)}</td><td>${f(q)}</td></tr>`).join('')}${up.map(([x, p, q]) => `<tr><th scope="row">${x.name}</th><td>${p} ${unitOf(x)}</td><td>${q} ${unitOf(x)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

/* ---------- looking back ---------- */
let allNotes = false;
function backCard() {
  const rows = [...Object.entries(S.log).filter(([, l]) => l.note).map(([k, l]) => [k, l.note, '']), ...Object.entries(S.reviews).filter(([, r]) => r.good).map(([k, r]) => [key(addDays(day(k), 6)), r.good, 'Week that went well'])].sort((a, b) => a[0] < b[0] ? 1 : -1);
  if (!rows.length) return empty('Your notes', 'In the evening, Today asks for one line about your day. They collect here, for you to read later.');
  return `<section class="card"><div class="split"><h2>Your notes</h2><span class="soft">${rows.length}</span></div><ul class="notes">${(allNotes ? rows : rows.slice(0, 4)).map(([k, t, w]) => `<li><small>${nice_date(k, {weekday: 'short', month: 'short', day: 'numeric', ...(day(k).getFullYear() !== today().getFullYear() && {year: 'numeric'})})}${w ? ', what went well' : ''}</small>${esc(t)}</li>`).join('')}</ul>${rows.length > 4 ? `<button class="btn wide" data-notes>${allNotes ? 'Show less' : `Show all ${rows.length}`}</button>` : ''}</section>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, shut = () => { if ($('#sheet').open) $('#sheet').close(); };
  if ('hard' in d) hardSheet(d.hard);
  else if (d.moveto) moveWorkout(d.moveto, +d.at);
  else if (d.skip) { logFor(today()).skip = d.skip; save(); shut(); render(); }
  else if ('unskip' in d) { delete logFor(today()).skip; save(); render(); }
  else if (d.hush) { S.hush[d.hush] = key(today()); save(); render(); }
  else if (d.why === 'clear') { S.why = ''; save(); shut(); render(); }
  else if ('why' in d) { shut(); whySheet(); }
  else if (d.if) { shut(); ifSheet(d.if); }
  else if ('ifclear' in d) { delete S.ifs[$('#ifform').dataset.k]; save(); shut(); render(); }
  else if (d.fill) { $('#y-text').value = d.fill; $('#y-text').focus(); }
  else if (d.idea) { $('#h-text').value = d.idea; $('#h-cue').value = d.cue; }
  else if (d.hab) { const l = logFor(today()); l.hab ||= {}; if (l.hab[d.hab]) delete l.hab[d.hab]; else l.hab[d.hab] = 1; save(); redraw(); }
  else if ('habit' in d) { shut(); habitSheet(d.habit); }
  else if ('habdel' in d) { if (confirm('Stop tracking this habit? Its count goes away.')) { const id = $('#habit').dataset.id; S.habits = S.habits.filter(h => h.id !== id); for (const l of Object.values(S.log)) if (l.hab) delete l.hab[id]; save(); shut(); redraw(); } }
  else if ('review' in d) reviewSheet();
  else if (d.rhard) { rv.hard = d.rhard; document.querySelectorAll('[data-rhard]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (d.tune) { shut(); sd = {...copy(S.setup), step: 1, ...(d.tune === 'len' && {len: 30})}; choosing = false; tab = 'setup'; render(); scrollTo(0, 0); }
  else if (d.tell) tell(weekText(d.tell));
  else if ('notes' in d) { allNotes = !allNotes; redraw(); }
});
document.addEventListener('submit', e => {
  const f = e.target, done = m => { save(); if ($('#sheet').open) $('#sheet').close(); redraw(); if (m) toast(m); };
  if (f.id === 'whyform') { const v = oneLine($('#y-text').value).replace(/^to /i, ''); if (!v) return toast('Write a few words'); S.why = v; done(); }
  else if (f.id === 'ifform') { const v = oneLine($('#y-text').value).replace(/^i('|’)?ll /i, ''); if (!v) return toast('Write a few words'); S.ifs[f.dataset.k] = v; done(); }
  else if (f.id === 'habit') {
    const name = oneLine($('#h-text').value), cue = oneLine($('#h-cue').value).replace(/^after /i, ''); if (!name) return toast('Write what you will do');
    const h = S.habits.find(h => h.id === f.dataset.id); if (h) Object.assign(h, {name, cue}); else if (S.habits.length < 3) S.habits.push({id: 'h' + uid(), name, cue}); done();
  }
  else if (f.id === 'note') { const v = $('#n-note').value.trim(); if (!v) return toast('Write a few words'); logFor(today()).note = v; done('Saved to your notes on the Me page'); }
  else if (f.id === 'review') { if (!rv.hard) { $('#q-hard').scrollIntoView({block: 'center'}); return toast('Pick what got in the way'); } S.reviews[rv.m] = {hard: rv.hard, good: $('#r-good').value.trim()}; save(); render(); reviewDone(rv.m); }
});
oldHabit(S); // before the first screen is drawn
