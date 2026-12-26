'use strict';
/* ---------- morning check-in ---------- */
const ASK = {
  sore: ['How sore are you?', ['Not at all', 'A little', 'Some', 'Sore', 'Very sore'], [100, 85, 65, 40, 15]],
  energy: ['How much energy?', ['Empty', 'Low', 'OK', 'Good', 'Full'], [10, 40, 65, 85, 100]],
  stress: ['How stressed?', ['Calm', 'A little', 'Some', 'Stressed', 'Very'], [100, 85, 65, 40, 20]]
};
let draft = null;
const sleepGoal = () => Math.min(9, Math.max(7, mod(S.setup.wake - S.setup.bed) / 60));
const checkOf = d => S.check[key(d)];
const hrs = h => `${Math.floor(h)}h${h % 1 ? ' 30m' : ''}`;
function checkCard() {
  draft ||= {...(checkOf(today()) || {sleep: Math.round((S.nums[key(today())]?.sleep || sleepGoal()) * 2) / 2})};
  return `<section class="card" id="checkin"><h2>Morning check-in</h2>
    <div class="ask" id="q-sleep">How long did you sleep?</div><div class="sleep" role="group" aria-labelledby="q-sleep"><button class="btn" data-sleep="-0.5" aria-label="Half an hour less">−</button><div class="big" aria-live="polite">${hrs(draft.sleep)}</div><button class="btn" data-sleep="0.5" aria-label="Half an hour more">+</button></div>
    ${Object.entries(ASK).map(([k, [q, words]]) => `<div class="ask" id="q-${k}">${q}</div><div class="scale" role="group" aria-labelledby="q-${k}">${words.map((w, i) => `<button data-ask="${k}" data-v="${i}" aria-pressed="${draft[k] === i}">${w}</button>`).join('')}</div>`).join('')}
    <button class="btn main wide" data-checkin style="margin-top:20px">See my readiness</button></section>`;
}

/* ---------- readiness ----------
   Sleep 35%, energy 20%, soreness 20%, stress 10%, training load 15%.
   Load compares the last 7 days with your normal week, and is left out until there are 2 weeks to compare. */
function loadScore(d) {
  const first = Object.keys(S.log).filter(k => Object.keys(S.log[k].mins).length).sort()[0];
  const sum = (a, b) => { let n = 0; for (let i = a; i <= b; i++) n += activeMins(addDays(d, -i)); return n; };
  const age = first ? Math.round((d - new Date(first + 'T12:00')) / 864e5) : 0, now = sum(1, 7);
  if (age < 14) return {now, score: null};
  const span = Math.min(28, age) - 7, usual = sum(8, 7 + span) / span * 7;
  if (usual < 60) return {now, score: null};
  const r = now / usual;
  return {now, score: Math.round(Math.max(20, Math.min(100, 100 - (r - 1.15) * 110)))};
}
function readiness(d = today()) {
  const c = checkOf(d); if (!c) return null;
  const load = loadScore(d), short = Math.max(0, sleepGoal() - c.sleep);
  const parts = [
    {name: 'Sleep', val: hrs(c.sleep), w: 35, s: Math.max(0, 100 - short * 22)},
    {name: 'Energy', val: ASK.energy[1][c.energy], w: 20, s: ASK.energy[2][c.energy]},
    {name: 'Soreness', val: ASK.sore[1][c.sore], w: 20, s: ASK.sore[2][c.sore]},
    {name: 'Stress', val: ASK.stress[1][c.stress], w: 10, s: ASK.stress[2][c.stress]},
    {name: 'Last 7 days', val: `${load.now} min`, w: 15, s: load.score}
  ];
  const used = parts.filter(p => p.s !== null);
  let score = Math.round(used.reduce((n, p) => n + p.s * p.w, 0) / used.reduce((n, p) => n + p.w, 0));
  if (c.sleep < 5 || c.sore === 4) score = Math.min(score, 54); // one big red flag is enough to back off
  return {score, parts, word: score >= 75 ? 'Push' : score >= 55 ? 'Steady' : 'Easy'};
}
const TONE = {Push: 'good', Steady: 'warn', Easy: 'stop'};
function advice(r, gym, done) {
  if (!gym) return r.word === 'Easy' ? 'Rest day, and you need it. Keep it slow and get to bed on time.' : 'Rest day. Save it for tomorrow.';
  if (done) return r.word === 'Easy' ? 'Workout done on a low day. Eat, drink water and sleep early.' : 'Workout done. Now recover.';
  if (weekNo() === 3) return "It's recovery week, so stay light even if you feel great.";
  if (r.word === 'Push') return 'Go after your targets today.';
  if (r.word === 'Steady') return 'Do the full workout. If the first set feels heavy, stay at last time\'s weight.';
  return 'Take one less set and go about 10% lighter. If something hurts, skip that lift.';
}
function readyCard(r, gym, done) {
  const tag = s => s === null ? ['', '·', 'not counted yet'] : s >= 80 ? ['good', '▲', 'helping'] : s >= 60 ? ['warn', '●', 'okay'] : ['stop', '▼', 'holding you back'];
  return `<section class="card t-${TONE[r.word]}" id="ready"><div class="split"><h2>Readiness</h2><button class="text" data-recheck>Change answers</button></div>
    <div class="ready"><div class="gauge"><svg viewBox="0 0 200 160" aria-hidden="true"><circle cx="100" cy="96" r="84" pathLength="100"/><circle class="val" cx="100" cy="96" r="84" pathLength="100" style="--v:${r.score * .667}"/></svg><div><b id="score-num">${r.score}</b><span class="word">${r.word}</span></div></div>
    <ul class="parts">${r.parts.map(p => { const [t, mark, w] = tag(p.s); return `<li><i class="${t}" aria-hidden="true">${mark}</i><b>${p.name}</b><span>${p.val}</span><span class="sr">, ${w}</span></li>`; }).join('')}</ul></div>
    <p>${advice(r, gym, done)}</p>${r.parts.some(p => p.s === null) ? '<p class="soft small">Your training minutes start to count after 2 weeks.</p>' : ''}</section>`;
}
/* Count the score up once, right after checking in. */
function countUp(to) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  $('#ready')?.classList.add('fresh'); const t0 = performance.now();
  (function f(t) { const el = $('#score-num'); if (!el) return; const k = Math.min(1, Math.max(0, (t - t0) / 550)); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); })(t0);
}

/* ---------- today's mission ---------- */
const box = (on, attr, text, extra = '') => `<li class="${on ? 'done' : ''}"><button class="tick" ${attr} aria-pressed="${!!on}" aria-label="Done: ${esc(text)}"><span>✓</span></button><b>${esc(text)}</b>${extra}</li>`;
function missionCard(items, log, r) {
  const day = today().getDay(), g = items.find(i => i.gym), find = re => items.find(i => re.test(i.title));
  const link = (i, text) => i ? box(log.done[i.id], `data-tick="${i.id}"`, text) : '';
  const bed = find(/^lights out/i);
  const habit = S.habit ? box(log.habit, 'data-habit="tick"', S.habit, '<button class="text" data-habit="edit">Change</button>') : '<li><button class="btn wide" data-habit="edit" style="margin:6px 0">Pick one daily habit</button></li>';
  if (!g) {
    const set = S.setup.fixed.map(f => items.find(i => i.title === f.title)).filter(Boolean).sort((a, b) => order(a.t) - order(b.t)), w = find(/walk/i), p = find(/pack your bag/i), next = workoutOn((day + 1) % 7);
    return `<section class="card"><h2>Today's mission</h2><div class="title">${set.some(i => /church/i.test(i.title)) ? 'Rest, church and people' : 'Recover and move a little'}</div>
      <ul class="checks">${set.map(i => link(i, `${i.title}, ${clock(i.t)}`)).join('')}${link(w, 'Easy walk')}${next ? link(p, `Pack for ${PLAN[next].name}`) : ''}${link(bed, bed && `In bed by ${clock(bed.t)}`)}${habit}</ul></section>`;
  }
  const p = PLAN[g.gym], ex = exOf(g.gym), done = log.done[g.id], going = S.active?.day === g.gym, light = !done && r?.word === 'Easy' && weekNo() !== 3, easy = going ? S.active.easy : light || weekNo() === 3;
  const h = S.hist.findLast(h => h.day === g.gym && h.date === key(today()));
  const lift = x => { const t = target(x, easy), u = UNITS[x.type]; return `<li><b>${x.name}<small>${many(setsOf(x, easy), 'set')} of ${amount(x).replace(' reps', '')}</small></b><span>${!u[0] ? '' : t === '' ? 'Find it today' : `<strong>${t}</strong> ${u[0]}`}</span></li>`; };
  const start = (cls, text, l) => `<button class="btn ${cls} wide" data-gym="${g.gym}" data-for="${g.id}" ${l ? 'data-light' : ''}>${text}</button>`;
  return `<section class="card"><h2>Today's mission</h2><div class="title">${p.name}</div><p class="soft">${done ? (h ? `Done in ${h.mins} min, ${Object.values(h.sets).flat().length} sets logged.` : 'Done.') : `${clock(g.t)}, about ${gymMins(g.gym)} min. ${light ? 'Lighter version for today.' : `Week ${weekNo() + 1}: ${weekInfo().name.toLowerCase()}.`}`}</p>
    ${done ? '' : `<ul class="plain lifts">${ex.slice(0, 3).map(lift).join('')}</ul><button class="text" data-preview="${g.gym}">See ${ex.length > 1 ? `all ${ex.length} exercises` : 'the workout'}</button>
    ${going ? start('main', 'Continue workout') : light ? start('main', 'Start lighter workout', 1) + start('', 'Do the full workout') : start('main', 'Start workout')}`}
    <ul class="checks">${link(g, `${p.name} workout`)}${link(bed, bed && `In bed by ${clock(bed.t)}`)}${habit}</ul></section>`;
}
const HABITS = ['Drink 8 glasses of water', 'Read my Bible', 'Read for 10 minutes', 'No phone in bed', 'Eat protein at every meal'];
function habitSheet() {
  $('#sheet').innerHTML = `<form id="habit"><h1>One daily habit</h1><p class="soft">Keep it small enough to do on your worst day.</p>${HABITS.map(h => `<button type="button" class="btn wide" data-pickhabit="${h}">${h}</button>`).join('')}
    <label for="h-text">Or write your own</label><input id="h-text" maxlength="40" value="${esc(HABITS.includes(S.habit) ? '' : S.habit)}"><button class="btn main wide">Save</button><button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal();
}
function setHabit(h) { if (h !== S.habit) delete logFor(today()).habit; S.habit = h; save(); $('#sheet').close(); render(); }

/* ---------- schedule: now and next first ---------- */
let showAll = false;
function scheduleCard(items, log, d, isToday) {
  const now = order(nowMin()), left = items.filter(i => !log.done[i.id]);
  const cur = isToday && left.filter(i => order(i.t) <= now && now < order(i.t) + Math.max(i.mins, 15)).pop(), nx = cur || left.find(i => order(i.t) > now);
  let marked = false;
  const row = i => {
    const line = isToday && showAll && !marked && order(i.t) > now && (marked = true), done = log.done[i.id];
    return `<li class="k-${i.kind} ${done ? 'done' : ''} ${line ? 'now' : ''}"><time>${clock(i.t)}</time><button class="item" data-edit="${i.id}">${esc(i.title)}<small>${i.mins} min</small></button><button class="tick" data-tick="${i.id}" aria-pressed="${!!done}" aria-label="Done: ${esc(i.title)}"><span>✓</span></button></li>`;
  };
  const head = `<div class="split"><h2>Schedule</h2><span class="soft">${items.length - left.length} of ${items.length} done</span></div>`, add = '<button class="btn grow" data-edit="">Add</button>';
  if (!isToday) return `<section class="card">${head}<ul class="line">${items.map(row).join('') || '<li style="display:block;padding:14px 0">Nothing was planned.</li>'}</ul></section>`;
  let top = '';
  if (nx) {
    const wait = order(nx.t) - now;
    top = `<div class="nowline"><span class="small">${cur ? 'Now' : wait < 60 ? `In ${wait} min` : `Next, at ${clock(nx.t)}`}</span><div class="title">${esc(nx.title)}</div><div class="row">${nx.routine ? `<button class="btn main grow" data-start="${nx.routine}" data-for="${nx.id}">Start</button>` : ''}<button class="btn grow" data-tick="${nx.id}">Done</button></div></div>`;
  } else top = `<p>${items.length ? (left.length ? 'Nothing else today.' : 'Everything is done.') : 'Nothing planned yet.'}</p>`;
  const soon = nx ? items.filter(i => order(i.t) > order(nx.t)).slice(0, 2) : [];
  return `<section class="card">${head}${showAll ? '' : top}<ul class="line">${(showAll ? items : soon).map(row).join('')}</ul><div class="row" style="margin-top:12px"><button class="btn grow" data-all aria-expanded="${showAll}">${showAll ? 'Show less' : 'Full schedule'}</button>${add}</div></section>`;
}

/* ---------- the Today page ---------- */
const canCheck = () => order(nowMin()) < order(S.setup.bed) - 60;
function todayView() {
  const t = today(), d = picked || t, isToday = key(d) === key(t), items = itemsFor(d), log = peek(d), mon = monday(t), r = readiness(d), gym = items.find(i => i.gym);
  const strip = `<div class="card strip full">${[0,1,2,3,4,5,6].map(n => { const x = addDays(mon, n); return `<button data-date="${n}" aria-pressed="${key(x) === key(d)}" ${key(x) > key(t) ? 'disabled' : ''}>${DAYS[x.getDay()]}<b>${x.getDate()}</b><i class="${activeMins(x) ? 'on' : ''}"></i></button>`; }).join('')}</div>`;
  const left = items.filter(i => !log.done[i.id]).length;
  if (!isToday) return `${pageTop(`${items.length - left} of ${items.length} done.`, d)}<div class="cards">${strip}<section class="card"><h2>That day</h2><div class="stats" style="margin-top:6px"><div><b>${activeMins(d)}</b><span>active min</span></div>${r ? `<div><b>${r.score}</b><span>${r.word}</span></div><div><b>${hrs(checkOf(d).sleep)}</b><span>sleep</span></div>` : ''}</div>${r ? '' : '<p class="soft" style="margin-top:12px">No check-in that day.</p>'}</section>${scheduleCard(items, log, d, false)}</div>`;
  const ask = draft || (!r && canCheck());
  return `${pageTop(HEAD.today())}<div class="cards">${strip}<div class="cards one">${ask ? checkCard() : r ? readyCard(r, gym, gym && log.done[gym.id]) : '<section class="card"><h2>Readiness</h2><p class="soft">Check in tomorrow morning to get your score. It takes about 10 seconds.</p></section>'}</div><div class="cards one">${S.active && S.active.day !== gym?.gym ? `<section class="card"><h2>Workout in progress</h2><div class="title">${PLAN[S.active.day].name}</div><button class="btn main wide" data-gym="${S.active.day}">Continue workout</button></section>` : ''}${missionCard(items, log, r)}${scheduleCard(items, log, d, true)}</div></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.sleep) { draft.sleep = Math.min(14, Math.max(0, draft.sleep + +d.sleep)); $('#checkin .big').textContent = hrs(draft.sleep); }
  else if (d.ask) { draft[d.ask] = +d.v; document.querySelectorAll(`[data-ask=${d.ask}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if ('checkin' in d) {
    const miss = Object.keys(ASK).find(k => draft[k] === undefined);
    if (miss) { $('#q-' + miss).scrollIntoView({block: 'center'}); return toast('Answer this one first: ' + ASK[miss][0].toLowerCase()); }
    S.check[key(today())] = draft; draft = null; save(); render(); scrollTo(0, 0); countUp(readiness().score);
  }
  else if ('recheck' in d) { draft = {...checkOf(today())}; render(); }
  else if ('all' in d) { showAll = !showAll; render(); }
  else if (d.habit === 'edit') habitSheet();
  else if (d.habit === 'tick') { const l = logFor(today()); if (l.habit) delete l.habit; else l.habit = 1; save(); render(); }
  else if (d.pickhabit) setHabit(d.pickhabit);
});
document.addEventListener('submit', e => { if (e.target.id === 'habit') { const v = $('#h-text').value.trim(); if (v) setHabit(v); else toast('Pick one or write your own'); } });
