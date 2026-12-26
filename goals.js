'use strict';
/* ---------- numbers behind the Goals page ---------- */
const allLifts = Object.entries(PLAN).flatMap(([d, p]) => p.ex.map(x => ({...x, day: +d})));
/* The lifts in your week, once each, then any others you've done. */
const myLifts = () => { const seen = new Set(), ids = [...new Set([...myWorkouts(), ...S.hist.map(h => h.day)])]; return ids.flatMap(w => exOf(w).map(x => ({...x, day: w}))).filter(x => !seen.has(x.name) && seen.add(x.name)); };
const liftNamed = n => myLifts().find(x => x.name === n) || allLifts.find(x => x.name === n);
const unitOf = x => UNITS[x.type][UNITS[x.type][0] ? 0 : 1];
const daysTo = k => Math.round((day(k) - today()) / 864e5);
const many = (n, one, more = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : more}`;
/* Every record keeps the day it was set. Older ties win, because that's when you really did it. */
function firstBest(list) { return list.reduce((b, x) => x.v > (b?.v || 0) ? x : b, null); }
const hop = () => byDate().reverse().map(o => o.h); // oldest first
const liftBest = x => firstBest(hop().filter(h => h.sets[x.name]).map(h => ({v: recordOf(x, h.sets[x.name]), d: h.date, sets: h.sets[x.name]})));
const finBest = d => firstBest(hop().filter(h => sameFin(h.day, d) && h.score).map(h => ({v: h.score, d: h.date})));
const trained = d => S.hist.some(h => h.date === key(d)) || itemsFor(d).some(i => i.gym && peek(d).done[i.id]);

/* What each lift needs before its weight goes up. Same rule as target(). */
function levels() {
  const out = [];
  for (const x of myLifts()) {
    const l = lastOf(x.name), u = UNITS[x.type]; if (!l || !u[0]) continue;
    const t = target(x, false), was = l.at(-1)[0], next = Math.min(...l.map(s => s[0])) + x.step, gap = l.reduce((n, s) => n + Math.max(0, x.hi - s[1]), 0), miss = Math.max(0, setsOf(x, false) - l.length);
    if (t > was) out.push({x, rank: 0, text: `Earned. ${x.type === 'run' ? 'Run' : 'Lift'} ${t} ${u[0]} next time.`, up: true});
    else if (t < was) out.push({x, rank: 900, text: `Drop to ${t} ${u[0]} and build back up.`});
    else {
      const need = [miss && many(miss, 'more set'), gap && `${gap} more ${u[1] === 'sec' ? 'sec' : gap === 1 ? 'rep' : 'reps'} in total`].filter(Boolean).join(' and ');
      out.push({x, rank: 1 + gap + miss * x.hi, text: `${need || 'One more clean day'}, then ${next} ${u[0]}.`});
    }
  }
  return out.sort((a, b) => a.rank - b.rank);
}

/* ---------- the goal you picked ---------- */
/* S.goal: {type: lift|score|date, name, day, title, to, from, by, set}. Reached goals move to S.wins. */
function goalNow(g = S.goal) {
  if (!g) return null;
  const left = g.by ? daysTo(g.by) : null;
  if (g.type === 'date') { const all = Math.max(1, Math.round((day(g.by) - day(g.set)) / 864e5)); return {title: g.title, left, hit: left <= 0 ? g.by : '', pct: Math.min(1, Math.max(0, (all - left) / all)), since: S.hist.filter(h => h.date >= g.set).length}; }
  const x = g.type === 'lift' ? liftNamed(g.name) : null, unit = x ? unitOf(x) : PLAN[g.day].fin.unit;
  const past = hop().map(h => ({d: h.date, v: x ? (h.sets[x.name] ? recordOf(x, h.sets[x.name]) : 0) : sameFin(h.day, g.day) ? h.score : 0})), now = Math.max(0, ...past.map(p => p.v));
  return {title: x ? x.name : PLAN[g.day].fin.name, x, unit, now, left, hit: past.find(p => p.v >= g.to)?.d || '', pct: Math.min(1, Math.max(0, (now - g.from) / (g.to - g.from)))};
}
const near = n => +(+n).toFixed(1);
const leftText = n => n === 0 ? 'today' : n < 0 ? `${many(-n, 'day')} ago` : `${many(n, 'day')} left`;
function goalCard() {
  const g = S.goal, n = goalNow(); let body;
  if (!g) body = '<p class="soft">Choose a lift, a challenge score or a date, and see how close you are.</p><button class="btn main wide" data-goal="edit">Choose a goal</button>';
  else {
    const change = n.hit ? '<button class="btn main wide" data-goal="next">Choose the next goal</button>' : '<button class="btn wide" data-goal="edit">Change goal</button>', bar = `<div class="bar" aria-hidden="true"><i style="width:${n.pct * 100}%"></i></div>`, on = d => nice_date(d, {weekday: 'short', month: 'short', day: 'numeric'});
    if (g.type === 'date') body = `<div class="title">${esc(n.title)}</div><div class="big">${n.left > 0 ? n.left : n.left ? 'Done' : 'Today'}${n.left > 0 ? `<small>${n.left === 1 ? 'day' : 'days'} left</small>` : ''}</div>${bar}<p class="soft">${on(g.by)}. ${many(n.since, 'workout')} since you set it.</p>${change}`;
    else {
      const lv = n.x && !n.hit && levels().find(l => l.x.name === n.x.name);
      body = `<div class="title">${n.title}</div><div class="big">${near(n.now)}<small>of ${g.to} ${n.unit}</small></div>${bar}
      <p>${n.hit ? `<b>You did it</b> on ${on(n.hit)}.` : `${near(g.to - n.now)} ${n.unit} to go${g.by ? `, ${n.left < 0 ? `and the date passed ${leftText(n.left)}` : n.left ? leftText(n.left) : 'and today is the day'}` : ''}.`} <span class="soft">${g.from ? `You started at ${near(g.from)}.` : n.now ? '' : `Log ${n.x ? 'this lift' : 'this challenge'} once to start the bar.`}</span></p>${lv ? `<p class="soft"><b>Next step:</b> ${lv.text}</p>` : ''}${change}`;
    }
  }
  return `<section class="card"><h2>Next goal</h2>${body}${S.wins.length ? `<details class="nums"><summary>Goals reached: ${S.wins.length}</summary><ul class="plain">${[...S.wins].reverse().map(w => `<li><b>${esc(w.type === 'date' ? w.title : goalNow(w).title)}${w.type === 'date' ? '' : `, ${w.to} ${goalNow(w).unit}`}</b><span>${nice_date(w.done)}</span></li>`).join('')}</ul></details>` : ''}</section>`;
}
let gd = null; // the goal being written
function goalSheet() {
  gd ||= S.goal && !goalNow().hit ? {...S.goal} : {type: 'lift', name: (myLifts()[0] || allLifts[0]).name, day: myWorkouts()[0] || 1, to: '', by: '', title: ''};
  const {type} = gd, x = liftNamed(gd.name) || allLifts[0], w0 = myWorkouts()[0] || 1, f = PLAN[gd.day || w0].fin, mine = myLifts(), groups = [...new Set([...mine.map(x => x.day)])], have = type === 'lift' ? liftBest(x)?.v || 0 : finBest(gd.day || w0)?.v || 0, unit = type === 'lift' ? unitOf(x) : f.unit;
  const pick = type === 'lift' ? `<label for="g-name">Exercise</label><select id="g-name">${groups.map(d => `<optgroup label="${PLAN[d].name}">${mine.filter(e => e.day === d).map(e => `<option ${e.name === x.name ? 'selected' : ''}>${e.name}</option>`).join('')}</optgroup>`).join('')}</select>`
    : `<label for="g-day">Challenge</label><select id="g-day">${myFins(gd.day).map(d => `<option value="${d}" ${d == (gd.day || w0) ? 'selected' : ''}>${PLAN[d].fin.name}</option>`).join('')}</select>`;
  const soon = key(addDays(today(), 1));
  $('#sheet').innerHTML = `<form id="goal"><h1>Next goal</h1><div class="seg" role="group" aria-label="Kind of goal">${[['lift', 'Exercise'], ['score', 'Challenge'], ['date', 'Date']].map(([k, t]) => `<button type="button" data-gtype="${k}" aria-pressed="${k === type}">${t}</button>`).join('')}</div>
    ${type === 'date' ? `<label for="g-title">What is it?</label><input id="g-title" required maxlength="40" placeholder="First game, tryouts, a race" value="${esc(gd.title || '')}"><label for="g-by">When?</label><input id="g-by" type="date" required min="${soon}" value="${gd.by || ''}">`
    : `${pick}<label for="g-to">Target, in ${unit}</label><input id="g-to" type="number" inputmode="decimal" step="any" min="0" max="9999" required value="${gd.to || ''}"><p class="soft small" style="margin-top:6px">${have ? `Your best is ${near(have)} ${unit}.` : 'No score yet, so aim for something you can picture.'}${type === 'lift' && x.how.match(/Log[^.]*\./) ? ` ${x.how.match(/Log[^.]*\./)[0].replace(/^Log/, 'Count')}` : ''}</p><label for="g-by">By when? You can skip this</label><input id="g-by" type="date" min="${soon}" value="${gd.by || ''}">`}
    <button class="btn main wide" style="margin-top:20px">Save goal</button>${S.goal && !goalNow().hit ? '<button type="button" class="btn wide" data-goal="clear">Remove goal</button>' : ''}<button type="button" class="btn wide" data-close>Cancel</button></form>`;
  if (!$('#sheet').open) $('#sheet').showModal();
}
const keepGoal = () => { for (const [id, f] of [['to', 'to'], ['by', 'by'], ['title', 'title'], ['name', 'name'], ['day', 'day']]) { const e = $('#g-' + id); if (e) gd[f] = f === 'day' ? +e.value : e.value; } };
function saveGoal() {
  keepGoal(); const x = liftNamed(gd.name), t = gd.type, have = t === 'lift' ? liftBest(x)?.v || 0 : t === 'score' ? finBest(gd.day)?.v || 0 : 0;
  if (t === 'date') { gd.title = gd.title.trim(); if (!gd.title) return toast('Give it a name'); }
  else if (!(+gd.to > have)) return toast(have ? `Aim higher than ${near(have)}. You already did that.` : 'Enter a target');
  const same = S.goal && S.goal.type === t && (t === 'lift' ? S.goal.name === gd.name : t === 'score' ? S.goal.day === gd.day : true) && !goalNow().hit;
  bankGoal();
  S.goal = {type: t, by: gd.by || '', set: same ? S.goal.set : key(today()), ...(t === 'date' ? {title: gd.title} : {to: +gd.to, from: same ? S.goal.from : have, ...(t === 'lift' ? {name: gd.name} : {day: gd.day})})};
  gd = null; save(); $('#sheet').close(); render(); toast('Goal saved');
}
function bankGoal() { const n = goalNow(); if (n?.hit) { S.wins.push({...S.goal, done: n.hit}); S.goal = null; } }

/* ---------- the other cards ---------- */
function blockCard() {
  const w = weekNo(), t = key(today()), early = t < S.start, from = early ? day(S.start) : addDays(monday(today()), -7 * w), num = early ? 1 : Math.floor(Math.round((from - day(S.start)) / 864e5) / 28) + 1;
  const all = weekList().length || 1, n = [0,1,2,3].map(i => [0,1,2,3,4,5,6].filter(d => { const x = addDays(from, i * 7 + d); return key(x) <= t && trained(x); }).length), wait = early ? daysTo(S.start) : 0;
  return `<section class="card full"><div class="split"><h2>The 4-week block</h2><span class="soft">${nice_date(from)} to ${nice_date(addDays(from, 27))}</span></div>
    ${early ? `<div class="big">${wait}<small>${wait === 1 ? 'day' : 'days'} until block 1 starts</small></div>` : `<div class="big">${n[w]}<small>of ${all} ${all === 1 ? 'workout' : 'workouts'} this week</small></div>`}
    <div class="block">${WEEKS.map((_, i) => weekInfo(i)).map((x, i) => `<div class="${early || i > w ? '' : i === w ? 'here' : 'past'}"><div class="segs" aria-hidden="true">${Array.from({length: all}, (_, k) => all - 1 - k).map(k => `<i class="${k < n[i] ? 'on' : ''}"></i>`).join('')}</div><b>${n[i]} of ${all}</b>${x.name}</div>`).join('')}</div>
    <p class="soft" style="margin-top:14px">${early ? 'Four weeks, then it starts over a little heavier. Anything you train before then still counts.' : `Block ${num}, week ${w + 1}. ${weekInfo(w).tip}`}</p></section>`;
}
let allLevels = false;
function levelCard() {
  const ls = levels(); if (!ls.length) return empty('Level up', 'Log a workout and this shows exactly what each lift needs before the weight goes up.');
  return `<section class="card"><h2>Level up</h2>${weekNo() === 3 ? '<p class="soft">Recovery week. These wait until next week.</p>' : ''}<ul class="levels">${(allLevels ? ls : ls.slice(0, 3)).map(l => `<li class="${l.up ? 'up' : ''}"><i aria-hidden="true">${l.up ? '▲' : l.rank === 900 ? '▼' : ''}</i><div><b>${l.x.name}</b><span>${l.text}</span></div></li>`).join('')}</ul>${ls.length > 3 ? `<button class="btn wide" data-levels>${allLevels ? 'Show less' : `Show all ${ls.length}`}</button>` : ''}</section>`;
}
/* Challenges in your week and ones you've done, one row for each name. */
const myFins = keep => { const seen = new Set(); return [...new Set([keep, ...myWorkouts(), ...S.hist.filter(h => h.score).map(h => h.day)].filter(Boolean))].filter(d => !seen.has(PLAN[d].fin.name) && seen.add(PLAN[d].fin.name)); };
function recordCards() {
  const d8 = d => nice_date(d, {month: 'short', day: 'numeric', ...(day(d).getFullYear() !== today().getFullYear() && {year: 'numeric'})}), fins = myFins().map(d => [d, finBest(d)]), when = d => weekList().find(([, w]) => w === d);
  const lifts = myLifts(), groups = [...new Set(lifts.map(x => x.day))].map(d => [d, lifts.filter(x => x.day === d).map(x => [x, liftBest(x)]).filter(([, b]) => b)]).filter(([, l]) => l.length);
  return `<section class="card"><h2>Challenge records</h2><ul class="plain recs">${fins.map(([d, b]) => `<li><b>${PLAN[d].fin.name}<small>${b ? d8(b.d) : `${when(d) ? `${DAYS[when(d)[0]]}, not` : 'Not'} tried yet`}</small></b><span>${b ? `<strong>${near(b.v)}</strong> ${PLAN[d].fin.unit}` : '–'}</span></li>`).join('')}</ul></section>
    ${groups.length ? `<section class="card"><h2>Best sets</h2>${groups.map(([d, l]) => `<details class="nums group"><summary>${PLAN[d].name}</summary><ul class="plain recs">${l.map(([x, b]) => { const top = UNITS[x.type][0] ? b.sets.filter(s => s[0] === b.v).sort((a, c) => c[1] - a[1])[0] : [0, b.v]; return `<li><b>${x.name}<small>${d8(b.d)}</small></b><span>${setText(x, top[0], top[1])}</span></li>`; }).join('')}</ul></details>`).join('')}<p class="soft small" style="margin-top:8px">The heaviest weight you did for enough reps to count.</p></section>` : empty('Best sets', 'Your best set on every lift, with the day you did it.')}`;
}
const goalsView = () => `${pageTop(HEAD.goals())}<div class="cards">${pathCard()}<div class="cards one">${whyCard()}${habitCard()}</div><div class="cards one">${goalCard()}${levelCard()}</div>${blockCard()}<div class="cards one">${recordCards()}</div></div>`;
HEAD.goals = () => {
  const g = S.goal, n = goalNow(), w = weekNo(), ups = levels().filter(l => l.up).length, fins = myFins(), r = fins.filter(best).length;
  if (n?.hit && g.type !== 'date') return 'You reached your goal. Pick the next one.';
  if (g?.type === 'date' && n.left === 0) return `Today is the day. ${g.title}.`;
  if (n?.hit) return 'That date has passed. Pick what is next.';
  if (n && n.left < 0) return 'Your goal date has passed. Pick a new one.';
  if (n && n.left !== null && n.left <= 14) return `${many(n.left, 'day')} until ${g.type === 'date' ? g.title : `your ${n.title.toLowerCase()} goal`}.`;
  if (n && g.type !== 'date' && n.now && n.pct >= .75) return `Almost there. ${near(g.to - n.now)} ${n.unit} to go.`;
  if (w === 3) return 'Recover now. New block next week.';
  if (ups > 1) return `${ups} lifts are ready to go up.`;
  if (ups) return 'One lift is ready to go up.';
  if (!g) return S.hist.length ? 'Pick something to chase.' : 'Pick one thing to work toward.';
  if (w === 2 && !myPlan().gentle) return 'Push week. Go after a record.';
  return r === fins.length ? 'Every challenge has a record. Beat one.' : `${r} of ${fins.length} challenge records set.`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.goal === 'edit') { gd = null; goalSheet(); }
  else if (d.goal === 'next') { bankGoal(); save(); render(); gd = null; goalSheet(); }
  else if (d.goal === 'clear') { if (confirm('Remove this goal?')) { S.goal = null; save(); $('#sheet').close(); render(); } }
  else if (d.gtype) { keepGoal(); if (d.gtype !== gd.type) gd.to = ''; gd.type = d.gtype; goalSheet(); }
  else if ('levels' in d) { allLevels = !allLevels; render(); }
});
document.addEventListener('change', e => { if (e.target.id === 'g-name' || e.target.id === 'g-day') { keepGoal(); gd.to = ''; goalSheet(); $('#' + e.target.id).focus(); } });
document.addEventListener('submit', e => { if (e.target.id === 'goal') saveGoal(); });
