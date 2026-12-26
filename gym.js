'use strict';
/* ---------- program week and targets ---------- */
const monday = d => addDays(d, -((d.getDay() + 6) % 7));
const weekNo = (d = today()) => Math.max(0, Math.floor(Math.round((monday(d) - new Date(S.start + 'T12:00')) / 864e5) / 7)) % 4;
/* Lighter mode: recovery week, or a day you chose the lighter workout. */
const isEasy = () => weekNo() === 3 || !!S.active?.easy;
const setsOf = (x, easy = isEasy()) => Math.max(1, x.sets - (easy ? 1 : 0) - (S.setup.level === 'easy' && x.sets > 2 && !x.steps ? 1 : 0));
const range = x => x.lo === x.hi ? x.hi : `${x.lo} to ${x.hi}`;
/* Reps or time with its unit: "8 to 10 reps", "30 to 60 sec", "20 min". */
const amount = x => UNITS[x.type][1] === 'reps' ? `${range(x)} reps` : x.lo >= 120 ? `${x.lo === x.hi ? x.hi / 60 : `${x.lo / 60} to ${x.hi / 60}`} min` : `${range(x)} sec`;
/* Runs get longer: three finished runs at a step move you up. */
function stepUp(x) {
  let i = 0, n = 0;
  for (const h of S.hist) { const l = h.sets[x.name], [sets, sec] = x.steps[i]; if (l && !h.easy && l.length >= sets && l.every(s => s[1] >= sec) && ++n === 3 && i < x.steps.length - 1) { i++; n = 0; } }
  const [sets, sec, rest] = x.steps[i]; return {...x, sets, lo: sec, hi: sec, rest};
}
const lasts = (p, ex) => Math.max(5, Math.round((p.base + ex.reduce((n, x) => n + setsOf(x, false) * ((x.steps || x.lo >= 120 ? x.hi : 40) + x.rest), 0)) / 300) * 5);
/* The exercises you'll really do: running steps filled in, and the last ones dropped when you're short on time. */
function exOf(w) {
  const p = PLAN[w]; let ex = p.ex.map(x => x.steps ? stepUp(x) : x);
  while (S.setup.len && !p.own && ex.length > 3 && lasts(p, ex) > S.setup.len) ex = ex.slice(0, -1);
  return ex;
}
const gymMins = w => lasts(PLAN[w], exOf(w));
const exIn = A => PLAN[A.day].ex.slice(0, A.sets.length).map(x => x.steps ? stepUp(x) : x);
const noFin = A => A.easy || A.short; // no challenge at the end
const usesWeight = w => PLAN[w].ex.some(x => UNITS[x.type][0]);
/* Gentle plans don't have a hard week. */
const GENTLE = [{name: 'Learn the moves', tip: 'Go slowly and stay comfortable.'}, {name: 'Build', tip: 'Add a rep or a few seconds if it feels good.'}, {name: 'Steady', tip: 'Same again, a little smoother. Never push into pain.'}, {name: 'Recover', tip: 'One less set and no challenge. Rest is part of the plan.'}];
const weekInfo = (i = weekNo()) => (myPlan().gentle ? GENTLE : WEEKS)[i];
const lastOf = name => S.hist.findLast(h => h.sets[name] && !h.easy)?.sets[name];
const best = day => Math.max(0, ...S.hist.filter(h => sameFin(h.day, day)).map(h => h.score || 0));
/* The same challenge in two plans is one record. */
const sameFin = (a, b) => PLAN[a].fin.name === PLAN[b].fin.name;
/* Hit the top of the range on every set: go up. Miss the bottom on the first set: go down. */
function target(x, easy = isEasy()) {
  const l = lastOf(x.name); if (!l || !UNITS[x.type][0]) return '';
  let w = l.at(-1)[0];
  if (l.length >= setsOf(x, false) && l.every(s => s[1] >= x.hi)) w = Math.min(...l.map(s => s[0])) + x.step;
  else if (l[0][1] < x.lo) w = Math.max(x.step, l[0][0] - x.step);
  if (easy) w = x.type === 'run' ? Math.round(w * 1.8) / 2 : x.step < 5 ? Math.max(1, Math.round(w * .9)) : Math.max(5, Math.round(w * .9 / 5) * 5);
  return w;
}
const showSets = (x, l) => { const t = l.map(s => UNITS[x.type][0] ? `${s[0]} × ${s[1]}` : `${s[1]}`); return t.length > 2 && new Set(t).size === 1 ? `${t[0]} on all ${t.length} sets` : t.join(', '); };

/* Opens a video search, because seeing a move once beats reading about it. */
const watch = x => `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent('how to ' + x.name.toLowerCase() + ' proper form')}" target="_blank" rel="noopener noreferrer">Find a video of it</a>`;

/* ---------- workout preview ---------- */
function preview(day) {
  const p = PLAN[day];
  $('#sheet').innerHTML = `<h1>${esc(p.name)}</h1><p class="soft">${[weekList().filter(([, w]) => w == day).map(([d]) => DAYS[d]).join(' and '), `about ${gymMins(day)} min`].filter(Boolean).join(', ').replace(/^a/, 'A')}</p>${planOf(day).note ? `<p class="warnline"><b>First:</b> ${planOf(day).note}</p>` : ''}<p><b>Warm up:</b> ${p.warm}</p><p class="soft small">Tap an exercise to see how to do it.</p>
    <ul class="plain">${exOf(day).map(x => `<li><details class="move"><summary><b>${x.name}</b><span>${setsOf(x)} × ${amount(x).replace(' reps', '')}</span></summary>${figure(x.name)}<p class="soft">${x.how} Or try: ${x.swap}.</p><p>${watch(x)}</p></details></li>`).join('')}</ul>
    ${weekNo() === 3 ? '' : `<p><b>Challenge:</b> ${p.fin.name}${best(day) ? `. Your record is ${best(day)} ${p.fin.unit}` : ''}</p>`}
    <button class="btn main wide" data-gym="${day}">${S.active?.day == day ? 'Continue' : 'Start'}</button>${ownButtons(day)}<button class="btn wide" data-close>Close</button>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}

/* ---------- the live workout ---------- */
let ring = null, ringT, sel = null, tips = {}, flashT; // ring: the rest or challenge clock on screen
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, 0)}`;
const setText = (x, w, r) => { const [wu, ru] = UNITS[x.type]; if (ru === 'sec' && !wu && r >= 120) return `${mmss(r)} min`; return wu ? `${w === '' ? '?' : w} ${wu} × ${r}${ru === 'sec' ? ' sec' : ''}` : `${r} ${ru}`; };
/* Best so far for a lift: heaviest weight done for enough reps, or most reps or seconds. */
function bestSet(x) {
  const all = S.hist.flatMap(h => h.sets[x.name] || []), w = UNITS[x.type][0];
  return Math.max(0, ...(w ? all.filter(s => s[1] >= x.lo).map(s => s[0]) : all.map(s => s[1])));
}
const recordOf = (x, sets) => Math.max(0, ...(UNITS[x.type][0] ? sets.filter(s => s[1] >= x.lo).map(s => s[0]) : sets.map(s => s[1])));

function openGym(day, forId, light, short) {
  if ($('#sheet').open) $('#sheet').close();
  initAudio();
  if (S.active && S.active.day != day) {
    if (!confirm(`You have an unfinished ${PLAN[S.active.day].name} workout. Throw it away and start this one?`)) return;
    S.active = null;
  }
  if (!S.active) {
    forId ||= itemsFor(today()).find(i => i.gym == day)?.id;
    const easy = !!light || weekNo() === 3;
    S.active = {day: +day, forId, date: key(today()), start: Date.now(), i: 0, easy, score: '', ...(short && {short: true}),
      sets: (short ? shortEx(day) : exOf(day)).map(x => Array.from({length: short ? shortSets(x) : setsOf(x, easy)}, () => ({w: target(x, easy), r: '', ok: false})))};
    save();
  }
  sel = null; tips = {}; wake(); drawGym();
}
const current = () => { const all = S.active.sets[S.active.i]; return sel ?? all.findIndex(s => !s.ok); }; // -1: every set is done
function upNext() {
  const A = S.active, p = PLAN[A.day], ex = exIn(A), x = ex[A.i], k = A.sets[A.i].findIndex(s => !s.ok), n = ex[A.i + 1];
  if (k >= 0) return [`Set ${k + 1} of ${A.sets[A.i].length}`, setText(x, A.sets[A.i][k].w, x.hi), x.name];
  if (n) { const s = A.sets[A.i + 1].find(s => !s.ok) || A.sets[A.i + 1][0]; return ['Next exercise', n.name, s.w === '' && UNITS[n.type][0] ? `${A.sets[A.i + 1].length} sets of ${range(n)}` : setText(n, s.w, n.hi)]; }
  return noFin(A) ? ['Next', 'Cool down', 'Walk 5 minutes'] : ['Next', 'The challenge', p.fin.name];
}
function drawGym() {
  const A = S.active, p = PLAN[A.day], ex = exIn(A), n = ex.length, x = ex[A.i], el = $('#gym'); el.hidden = false; el.className = ''; document.body.classList.add('lock');
  const dots = ex.map((_, i) => `<i class="${A.sets[i].every(s => s.ok) ? 'on' : ''} ${i === A.i ? 'here' : ''}"></i>`).join('') + `<i class="${A.i === n ? 'here' : ''}"></i>`;
  const nav = (main, extra = '') => `<div class="row foot"><button class="btn side" data-g="prev" aria-label="Previous exercise" ${A.i ? '' : 'disabled'}>‹</button><button class="btn main grow" data-g="main" ${extra}>${main}</button><button class="btn side" data-g="next" aria-label="Next exercise" ${x ? '' : 'disabled'}>›</button></div>`;
  let body, foot;
  if (ring && !ring.small) {
    const rest = ring.mode === 'rest', [a, b, c] = rest ? upNext() : ['', '', ''];
    body = `<div class="ringview">${rest ? `<p class="did"><span class="pop">✓</span> ${ring.did}</p>` : `<p class="did">${ring.mode === 'hold' ? `${x.name}, set ${current() + 1}` : p.fin.name}</p>`}
      <div class="ring"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="138" pathLength="100"/><circle class="val" cx="150" cy="150" r="138" pathLength="100"/></svg>
      <div><b id="clock" role="timer"></b>${rest ? `<span>${a}</span><strong>${b}</strong><span>${c}</span>` : `<span>${ring.up ? 'Hold on' : 'Keep moving'}</span>`}</div></div>
      ${rest ? '<button class="text" data-g="shrink">Fix that set</button>' : ring.mode === 'hold' ? `<p class="soft">${x.how}</p>` : best(A.day) ? `<p class="soft">Record to beat: ${best(A.day)} ${p.fin.unit}</p>` : ''}</div>`;
    foot = rest ? '<div class="row foot"><button class="btn grow" data-g="more">+15 sec</button><button class="btn main grow" data-g="skiprest">Skip rest</button></div>'
      : `<div class="row foot"><button class="btn grow" data-g="cancel">Cancel</button><button class="btn main grow" data-g="stop">${ring.up ? 'Stop' : 'Done early'}</button></div>`;
  } else if (x) {
    const [wu, ru] = UNITS[x.type], all = A.sets[A.i], k = current(), s = all[k], l = lastOf(x.name), t = target(x), small = x.step > 0 && x.step < 5;
    const note = l ? `Last time: ${showSets(x, l)}. ${wu && !A.easy && t > l.at(-1)[0] ? `<b>You earned ${t} ${wu}.</b>` : ''}` : wu === 'lb' ? 'First time: start light and add weight until you finish with about 3 good reps left.' : wu === 'mph' ? 'First time: pick a speed you can hold with good form.' : 'First time: set a number to beat.';
    const dial = (f, val, unit, name, step) => `<div class="dial"><input type="number" inputmode="decimal" min="0" max="2000" step="any" data-f="${f}" value="${val}" placeholder="?" aria-label="${name}"><span>${unit}</span><div class="row"><button class="btn grow" data-step="-${step}" data-of="${f}" aria-label="Less ${name}">−</button><button class="btn grow" data-step="${step}" data-of="${f}" aria-label="More ${name}">+</button></div></div>`;
    body = `<h1>${x.name}</h1><p class="goal">${many(all.length, 'set')} of ${amount(x)}</p><p class="soft">${note}</p>
      ${A.i || all.some(s => s.ok) ? '' : `<p class="warm"><b>Warm up first.</b> ${p.warm}${wu === 'lb' ? ' Then do 2 light sets of this lift.' : ''}</p>`}
      ${s ? `<div class="now"><div class="split"><h2>Set ${k + 1} of ${all.length}</h2>${s.ok ? '<button class="text" data-g="undo">Mark not done</button>' : ''}</div><div class="dials">${wu ? dial('w', s.w, wu, wu === 'mph' ? 'speed' : 'weight', wu === 'mph' ? .5 : small ? 1 : 5) : ''}${dial('r', s.r === '' ? x.hi : s.r, ru, ru === 'sec' ? 'seconds' : 'reps', x.hi >= 120 ? 30 : ru === 'sec' ? 5 : 1)}</div>${ru === 'sec' && !s.ok ? `<button class="btn wide" data-g="hold">Start the ${mmss(+s.r || x.hi)} timer</button>` : ''}</div>` : '<div class="now"><h2>All sets done</h2><p class="soft">Tap a set below to fix it.</p></div>'}
      <div class="chips">${all.map((o, i) => `<button class="${o.ok ? 'ok' : ''} ${i === k ? 'cur' : ''}" data-pick="${i}" aria-label="Set ${i + 1}${o.ok ? ', done' : ''}"><small>${o.ok ? '✓ ' : ''}Set ${i + 1}</small>${setText(x, o.w, o.r === '' ? x.hi : o.r).replace(' sec', '')}</button>`).join('')}<button data-g="addset"><small>Add</small>+ set</button></div>
      <details ${tips[A.i] ?? !l ? 'open' : ''}><summary>How to do it</summary>${figure(x.name)}<p>${x.how}</p><p class="soft">${planOf(A.day).place === 'gym' ? 'Machine busy? Do this instead' : 'Too hard or not for you? Try this'}: ${x.swap}.</p><p>${watch(x)}</p><button class="btn wide" data-nicket="${esc(x.name)}">Ask Nicket about this</button></details>`;
    const label = !s ? (ex[A.i + 1] ? `Next: ${ex[A.i + 1].name}` : noFin(A) ? 'Cool down' : 'On to the challenge') : s.ok ? 'Save set' : `Set ${k + 1} done`;
    foot = `${ring ? `<div class="rest"><span id="clock"></span><button data-g="grow">Show ring</button></div>` : ''}${nav(label)}`;
  } else {
    body = noFin(A) ? '<h1>Nice work</h1><p>No challenge today. Walk 5 minutes and stretch.</p>'
      : `<p class="goal">The challenge</p><h1>${p.fin.name}</h1><p>${p.fin.how}</p><p class="soft">${best(A.day) ? `Record to beat: ${best(A.day)} ${p.fin.unit}` : 'First time. Whatever you get is the record.'}</p>
        <button class="btn wide" data-g="clock">${p.fin.time ? `Start the ${mmss(p.fin.time)} timer` : 'Start the stopwatch'}</button>
        <div class="now"><div class="dials"><div class="dial"><input id="score" type="number" inputmode="decimal" min="0" max="9999" step="any" value="${A.score}" placeholder="?" aria-label="Your score"><span>${p.fin.unit}</span></div></div></div><p class="soft">Then walk 5 minutes to cool down.</p>`;
    foot = nav('Finish workout');
  }
  el.innerHTML = `<header><button data-g="close">Close</button><span>${A.short ? 'Short version, ' : A.easy && weekNo() !== 3 ? 'Lighter day, ' : ''}${Math.max(0, Math.round((Date.now() - A.start) / 60000))} min in</span><button data-g="finish">Finish</button></header><div class="dots">${dots}</div><div class="body">${body}</div><footer>${foot}</footer>`;
  tickRing();
}

/* ---------- the ring ---------- */
function startRing(r) { ring = r; clearInterval(ringT); ringT = setInterval(tickRing, 250); drawGym(); }
function stopRing() { ring = null; clearInterval(ringT); }
function tickRing() {
  if (!ring) return;
  const s = ring.up ? Math.floor((Date.now() - ring.start) / 1000) : Math.ceil((ring.end - Date.now()) / 1000);
  if (!ring.up && s <= 0) {
    if (s > -4) { beep(880, .4); navigator.vibrate?.([150, 80, 150]); }
    if (ring.mode === 'hold') { const sec = ring.total; stopRing(); return holdDone(sec); }
    return ring.mode === 'rest' ? endRest() : endClock(true);
  }
  const c = $('#clock'), v = $('#gym .ring .val'); if (c) c.textContent = (ring.small ? 'Rest ' : '') + mmss(s);
  if (v) v.style.strokeDashoffset = ring.up ? 0 : 100 - Math.max(0, (ring.end - Date.now()) / 1000 / ring.total * 100);
  if (!ring.up && s <= 3 && s !== ring.last) { ring.last = s; beep(520, .1); }
}
function endRest() {
  const A = S.active, small = ring?.small; stopRing(); if (!A) return;
  if (!small && A.i < A.sets.length && A.sets[A.i].every(s => s.ok)) { A.i++; sel = null; save(); }
  if (!small || !$('#gym input:focus')) drawGym(); else $('#gym .rest')?.remove();
}
/* A timed set logs itself. */
function holdDone(sec) { S.active.sets[S.active.i][current()].r = sec; finishSet(); }
function endClock(timeUp) { stopRing(); drawGym(); if (timeUp) toast('Time! Enter your score.'); }

/* One short moment for a new record. Never blocks a tap. */
function flash(title, from, to, unit) {
  const el = $('#flash'); clearTimeout(flashT); const still = matchMedia('(prefers-reduced-motion:reduce)').matches, step = Number.isInteger(from) && Number.isInteger(to) ? 1 : .5;
  el.innerHTML = `<i></i><div><span>New record</span><b>${still ? to : from}</b><span>${unit}</span><p>${title}</p></div>`; el.hidden = false;
  beep(660, .12); setTimeout(() => beep(990, .3), 130); navigator.vibrate?.([40, 40, 120]);
  if (!still) { const t0 = performance.now(); (function f(t) { const k = Math.min(1, Math.max(0, (t - t0 - 200) / 550)), b = el.querySelector('b'); if (!b) return; b.textContent = Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / step) * step; if (k < 1) requestAnimationFrame(f); else b.textContent = to; })(t0); }
  flashT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 1700);
}

/* ---------- finishing ---------- */
function finishSet() {
  const A = S.active, x = exIn(A)[A.i], all = A.sets[A.i], k = current(), s = all[k], wu = UNITS[x.type][0];
  if (wu && (s.w === '' || isNaN(s.w))) { toast(`Enter the ${wu === 'mph' ? 'speed' : 'weight'} first`); $('#gym [data-f=w]').focus(); return; }
  if (s.r === '') s.r = x.hi;
  const was = s.ok; s.ok = true; sel = null;
  if (wu) all.slice(k + 1).forEach(o => { if (!o.ok) o.w = s.w; });
  const old = Math.max(bestSet(x), A.flash?.[x.name] || 0), now = recordOf(x, [[+s.w || 0, +s.r]]), rec = bestSet(x) > 0 && now > old;
  if (rec) (A.flash ||= {})[x.name] = now;
  save(); navigator.vibrate?.(35); beep(740, .07);
  if (was) { if (ring) ring.small = false; drawGym(); } else startRing({mode: 'rest', end: Date.now() + x.rest * 1000, total: x.rest, did: `Set ${k + 1}: ${setText(x, s.w, s.r)}`});
  if (rec) flash(x.name, old, now, UNITS[x.type][wu ? 0 : 1]);
}
function closeGym() { stopRing(); lock?.release().catch(() => {}); $('#gym').hidden = true; document.body.classList.remove('lock'); render(); }
function finishGym() {
  const A = S.active, p = PLAN[A.day], sets = {}, recs = []; let n = 0;
  exIn(A).forEach((x, i) => { const d = A.sets[i].filter(s => s.ok).map(s => [+s.w || 0, +s.r]); if (d.length) { sets[x.name] = d; n += d.length; } });
  if (!n && !+A.score) { if (confirm('Nothing done yet. Throw this workout away?')) { S.active = null; save(); closeGym(); } return; }
  const total = A.sets.flat().length;
  if (n < total && !confirm(`${n} of ${total} sets done. Finish anyway?`)) return;
  for (const x of p.ex) if (sets[x.name]) { const old = bestSet(x), now = recordOf(x, sets[x.name]); if (old && now > old) recs.push({name: x.name, old, now, unit: UNITS[x.type][UNITS[x.type][0] ? 0 : 1]}); }
  const old = best(A.day), score = +A.score || 0;
  if (old && score > old) recs.push({name: p.fin.name, old, now: score, unit: p.fin.unit});
  const mins = Math.min(120, Math.max(1, Math.round((Date.now() - A.start) / 60000)));
  const h = {date: A.date, day: A.day, easy: A.easy, mins, score, sets, recs}; S.hist.push(h);
  const log = S.log[A.date] ||= {done: {}, mins: {}}, id = A.forId || 'x' + uid();
  log.mins[id] = mins; if (A.forId) log.done[id] = 1;
  S.active = null; stopRing(); save(); lock?.release().catch(() => {});
  summary(h, n, old); if (old && score > old) flash(p.fin.name, old, score, p.fin.unit);
}
/* Weight moved counts both dumbbells and both sides, but not the bar. */
const moved = h => PLAN[h.day].ex.reduce((n, x) => n + (x.type === 'lb' ? (h.sets[x.name] || []).reduce((m, s) => m + s[0] * s[1], 0) * x.times : 0), 0);
const repsIn = h => PLAN[h.day].ex.filter(x => UNITS[x.type][1] === 'reps').reduce((n, x) => n + (h.sets[x.name] || []).reduce((m, s) => m + s[1], 0), 0);
function summary(h, n, old) {
  const p = PLAN[h.day], ups = h.easy ? [] : p.ex.filter(x => h.sets[x.name] && UNITS[x.type][0]).map(x => ({x, was: h.sets[x.name].at(-1)[0], t: target(x, false)})).filter(u => u.t > u.was);
  const soon = (weekNo() + 1) % 4 === 3, el = $('#gym'), lb = moved(h); el.className = 'sum';
  el.innerHTML = `<div class="body"><p class="goal">Workout done</p><h1>${h.recs.length ? (h.recs.length === 1 ? 'You broke a record.' : `You broke ${h.recs.length} records.`) : n < 8 && !h.easy ? 'Short, and done.' : h.easy ? 'Done, and not overdone.' : 'Done. Go eat something.'}</h1>
    <div class="card"><h2>${p.name}</h2><div class="big">${h.mins}<small>min</small></div><div class="stats"><div><b>${n}</b><span>${n === 1 ? 'set' : 'sets'}</span></div><div><b>${lb ? lb.toLocaleString() : repsIn(h)}</b><span>${lb ? 'lb moved' : 'reps'}</span></div><div><b>${h.recs.length}</b><span>${h.recs.length === 1 ? 'record' : 'records'}</span></div></div></div>
    ${h.recs.length ? `<div class="card"><h2>New records</h2><ul class="plain">${h.recs.map(r => `<li><b>${r.name}</b><span>${r.old} → <strong>${r.now}</strong> ${r.unit}</span></li>`).join('')}</ul></div>` : ''}
    ${h.score && !old ? `<div class="card"><h2>First challenge score</h2><p>${p.fin.name}: ${h.score} ${p.fin.unit}. That's the number to beat.</p></div>` : ''}
    <div class="card"><h2>Next time</h2>${ups.length ? `<ul class="plain">${ups.map(u => `<li><b>${u.x.name}</b><span>${u.was} → <strong>${u.t}</strong> ${UNITS[u.x.type][0]}</span></li>`).join('')}</ul>${soon ? '<p class="soft" style="margin-top:8px">Next week is recovery week, so these wait until the week after.</p>' : ''}` : `<p class="soft">${h.easy ? 'Lighter days don\'t change your targets. You pick up right where you left off.' : usesWeight(h.day) ? 'Same weights. Get every set to the top of its rep range and the weight goes up.' : 'Try for one more rep or a few more seconds than today.'}</p>`}</div>
    ${lb ? '<p class="soft small">Weight moved counts what you logged, on both sides.</p>' : ''}</div><footer><div class="row foot"><button class="btn" data-g="tell">Send</button><button class="btn main grow" data-g="leave">Done</button></div></footer>`;
  el.querySelector('.body').scrollTop = 0;
}
/* Your workout becomes a star and flies to its place in the universe. */
function flyStar(from, to) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const s = document.createElement('div'); s.className = 'star'; document.body.append(s);
  const x = from.left + from.width / 2, y = from.top, at = (px, py, k) => `translate(${px}px,${py}px) scale(${k})`;
  s.animate([{transform: at(x, y, .4), opacity: 0}, {transform: at(x + (to.x - x) * .25, y + (to.y - y) * .55, 1.5), opacity: 1, offset: .4}, {transform: at(to.x, to.y, .6), opacity: 1}], {duration: 800, easing: 'cubic-bezier(.4,0,.2,1)'}).onfinish = () => s.remove();
}

$('#gym').addEventListener('input', e => {
  const A = S.active, t = e.target; if (!A) return;
  if (t.id === 'score') A.score = t.value; else if (t.dataset.f) A.sets[A.i][current()][t.dataset.f] = t.value;
  save();
});
$('#gym').addEventListener('focusin', e => { if (e.target.matches('.dial input')) e.target.select(); });
$('#gym').addEventListener('toggle', e => { if (e.target.matches('details') && S.active) tips[S.active.i] = e.target.open; }, true);
$('#gym').addEventListener('click', e => {
  const b = e.target.closest('button'), A = S.active; if (!b) return; const d = b.dataset, g = d.g;
  if (g === 'tell') { const h = S.hist.at(-1); return tell(`Finished ${PLAN[h.day].name} today, ${h.mins} minutes${h.recs?.length ? ` and ${many(h.recs.length, 'new record')}` : ''}.`); }
  if (g === 'leave') { const r = b.getBoundingClientRect(); closeGym(); return flyStar(r, landStar()); }
  if (!A) return; const x = exIn(A)[A.i];
  if (d.step) {
    const s = A.sets[A.i][current()], f = d.of, step = +d.step, base = f === 'r' && s.r === '' ? x.hi : +s[f] || 0;
    s[f] = f === 'w' && s.w === '' && step > 0 ? (x.type === 'run' ? 5 : x.step < 5 ? 2 : 10) : Math.max(0, Math.min(2000, base + step)); // first tap on an empty weight starts light
    $(`#gym [data-f=${f}]`).value = s[f]; save(); return;
  }
  if (d.pick) { sel = +d.pick; drawGym(); }
  else if (g === 'main') { if (!x) finishGym(); else if (current() < 0) { stopRing(); A.i++; sel = null; save(); drawGym(); $('#gym .body').scrollTop = 0; } else { finishSet(); if (S.active) $('#gym .body').scrollTop = 0; } }
  else if (g === 'next' || g === 'prev') { A.i += g === 'next' ? 1 : -1; sel = null; save(); drawGym(); $('#gym .body').scrollTop = 0; }
  else if (g === 'undo') { const s = A.sets[A.i][current()]; s.ok = false; save(); drawGym(); }
  else if (g === 'addset') { const all = A.sets[A.i]; all.push({w: all.at(-1)?.w ?? '', r: '', ok: false}); sel = null; save(); drawGym(); }
  else if (g === 'more') { ring.end += 15000; ring.total = Math.max(ring.total, (ring.end - Date.now()) / 1000); tickRing(); }
  else if (g === 'shrink') { ring.small = true; sel = A.sets[A.i].findLastIndex(s => s.ok); drawGym(); }
  else if (g === 'grow') { ring.small = false; sel = null; drawGym(); }
  else if (g === 'skiprest') { ring.small = false; endRest(); }
  else if (g === 'clock') { const t = PLAN[A.day].fin.time; startRing(t ? {mode: 'clock', end: Date.now() + t * 1000, total: t} : {mode: 'clock', up: true, start: Date.now()}); }
  else if (g === 'hold') { const t = Math.max(1, Math.round(+A.sets[A.i][current()].r || x.hi)); startRing({mode: 'hold', end: Date.now() + t * 1000, total: t}); }
  else if (g === 'cancel') endClock();
  else if (g === 'stop' && ring.mode === 'hold') { const sec = Math.max(1, Math.round(ring.total - (ring.end - Date.now()) / 1000)); stopRing(); holdDone(sec); }
  else if (g === 'stop') { if (ring.up) { A.score = String(Math.floor((Date.now() - ring.start) / 1000)); save(); } endClock(); }
  else if (g === 'close') { closeGym(); toast('Saved. Tap Continue to pick it back up.'); }
  else if (g === 'finish') finishGym();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#gym').hidden && S.active) { wake(); tickRing(); } });
render();
