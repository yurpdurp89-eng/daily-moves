'use strict';
/* ---------- chart parts ----------
   White is the data, blue is "now". Tap, hover or tab to any bar to read it in the line above the chart.
   Every chart also has its numbers in a table. */
const nice = v => { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].find(k => k * p >= v) * p; };
const short = (n, max) => max >= 10000 ? `${+(n / 1000).toFixed(1)}K` : n.toLocaleString();
const day = k => new Date(k + 'T12:00');
const nice_date = (d, o = {month: 'short', day: 'numeric'}) => (typeof d === 'string' ? day(d) : d).toLocaleDateString([], o);
const table = (head, rows) => `<details class="nums"><summary>Show numbers</summary><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></details>`;
const empty = (title, text) => `<section class="card"><h2>${title}</h2><p class="soft">${text}</p></section>`;
/* items: {v: number or null, tip, x: label under the bar, now} */
function cols({items, say, max, ticks, ref, gutter = 46, head, rows}) {
  max ||= nice(Math.max(...items.map(i => i.v || 0)));
  ticks ||= [[max, short(max, max)], [max / 2, short(max / 2, max)]];
  return `<figure class="chart" style="--g:${gutter}px"><p class="say" data-say="${esc(say)}">${esc(say)}</p><div class="plot">${ticks.map(([v, t]) => `<span class="grid" style="bottom:${v / max * 100}%"><em>${t}</em></span>`).join('')}
    <div class="cols" style="--n:${items.length}">${items.map(i => `<button type="button" class="col ${i.now ? 'cur' : ''}" data-tip="${esc(i.tip)}" aria-label="${esc(i.tip)}">${i.v === null ? '<u></u>' : `<i style="height:${Math.min(100, i.v / max * 100)}%"></i>`}</button>`).join('')}</div>
    ${ref ? `<span class="ref" style="bottom:${ref[0] / max * 100}%"><em>${ref[1]}</em></span>` : ''}</div>
    <div class="xs" style="--n:${items.length}">${items.map(i => `<span class="${i.now ? 'cur' : ''}">${i.x || ''}</span>`).join('')}</div></figure>${table(head, rows)}`;
}
/* pts: {d: 'YYYY-MM-DD', v, tip} in date order */
function line({pts, say, unit, head, rows}) {
  const vs = pts.map(p => p.v), lo0 = Math.min(...vs), hi0 = Math.max(...vs), step = nice(Math.max(hi0 - lo0, hi0 * .06) / 2), lo = Math.floor(lo0 / step) * step, hi = Math.max(lo + step, Math.ceil(hi0 / step) * step);
  const t0 = +day(pts[0].d), t1 = +day(pts.at(-1).d) || t0 + 1, X = p => pts.length < 2 ? 50 : (day(p.d) - t0) / (t1 - t0) * 100, Y = v => (v - lo) / (hi - lo) * 100;
  const e = pts.at(-1);
  return `<figure class="chart line" tabindex="0" role="img" aria-label="${esc(say)}. Use the arrow keys to read each point." data-pts="${esc(JSON.stringify(pts.map(p => [+X(p).toFixed(2), +Y(p.v).toFixed(2), p.tip])))}"><p class="say" data-say="${esc(say)}">${esc(say)}</p><div class="plot">${[hi, (hi + lo) / 2, lo].map(v => `<span class="grid" style="bottom:${Y(v)}%"><em>${+v.toFixed(1)}</em></span>`).join('')}
    <div class="lineplot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map(p => `${X(p)},${100 - Y(p.v)}`).join(' ')}"/></svg><s hidden></s><b class="dot" style="left:${X(e)}%;bottom:${Y(e.v)}%"></b></div></div>
    <div class="ends"><span>${pts.length > 1 ? nice_date(pts[0].d) : ''}</span><span>${nice_date(e.d)}</span></div></figure>${table(head, rows)}`;
}
const spark = vs => { const lo = Math.min(...vs), r = Math.max(...vs) - lo || 1; return `<svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${vs.length > 1 ? `<polyline points="${vs.map((v, i) => `${i / (vs.length - 1) * 100},${36 - (v - lo) / r * 32}`).join(' ')}"/>` : ''}</svg>`; };

/* ---------- reading the charts ---------- */
function read(fig, tip, mark) {
  fig.querySelectorAll('.on').forEach(x => x.classList.remove('on')); mark?.classList.add('on');
  const s = fig.querySelector('.say'); s.textContent = tip ?? s.dataset.say; s.classList.toggle('live', !!tip);
}
function readLine(fig, i) {
  const pts = JSON.parse(fig.dataset.pts); i = Math.max(0, Math.min(pts.length - 1, i)); fig.dataset.i = i;
  const [x, y, tip] = pts[i], s = fig.querySelector('s'), dot = fig.querySelector('.dot'); s.hidden = false; s.style.left = dot.style.left = x + '%'; dot.style.bottom = y + '%'; read(fig, tip);
}
function resetChart(fig) {
  read(fig); if (!fig.dataset.pts) return;
  const p = JSON.parse(fig.dataset.pts).at(-1), dot = fig.querySelector('.dot'); dot.style.left = p[0] + '%'; dot.style.bottom = p[1] + '%'; fig.querySelector('s').hidden = true; delete fig.dataset.i;
}
for (const ev of ['pointerover', 'focusin', 'click']) document.addEventListener(ev, e => { const m = e.target.closest?.('[data-tip]'); if (m) read(m.closest('.chart'), m.dataset.tip, m); });
for (const ev of ['pointermove', 'pointerdown']) document.addEventListener(ev, e => {
  const fig = e.target.closest?.('.chart.line'); if (!fig || !e.target.closest('.plot')) return;
  const r = fig.querySelector('.lineplot').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, pts = JSON.parse(fig.dataset.pts);
  readLine(fig, pts.reduce((b, p, i) => Math.abs(p[0] - x) < Math.abs(pts[b][0] - x) ? i : b, 0));
});
document.addEventListener('pointerout', e => { const f = e.target.closest?.('.chart'); if (f && e.pointerType === 'mouse' && !f.contains(e.relatedTarget)) resetChart(f); });
document.addEventListener('focusout', e => { const f = e.target.closest?.('.chart'); if (f && !f.contains(e.relatedTarget)) resetChart(f); });
document.addEventListener('keydown', e => { const f = e.target; if (!f.matches?.('.chart.line') || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); const n = JSON.parse(f.dataset.pts).length; readLine(f, (f.dataset.i === undefined ? n - 1 : +f.dataset.i + (e.key === 'ArrowLeft' ? -1 : 1))); });

/* ---------- training numbers ---------- */
const setsIn = h => Object.values(h.sets).flat();
const byDate = () => S.hist.map((h, i) => ({h, i})).sort((a, b) => a.h.date < b.h.date ? 1 : a.h.date > b.h.date ? -1 : b.i - a.i); // newest first
const weeks12 = () => Array.from({length: 12}, (_, i) => addDays(monday(today()), (i - 11) * 7));
/* Estimated one-rep max. Only sets of 12 or fewer, because the formula drifts above that. */
const est = sets => Math.max(0, ...sets.filter(s => s[0] > 0 && s[1] > 0 && s[1] <= 12).map(([w, r]) => r === 1 ? w : w * (1 + r / 30)));
const MAIN = {'Smith machine squat': 'plates only', 'Leg press': 'plates only', 'Hip thrust': 'plates only', 'Dumbbell bench press': 'one dumbbell', 'Seated dumbbell shoulder press': 'one dumbbell', 'Lat pulldown': '', 'Seated cable row': '', 'Barbell back squat': 'bar included', 'Barbell bench press': 'bar included', 'Barbell deadlift': 'bar included', 'Barbell overhead press': 'bar included', 'Hack squat': 'plates only', 'Chest press machine': '', 'Goblet squat': ''};
const maxes = name => byDate().reverse().filter(({h}) => h.sets[name] && !h.easy).map(({h}) => ({d: h.date, v: Math.round(est(h.sets[name])), s: h.sets[name]})).filter(p => p.v);
let allHist = false;

function weekTiles() {
  const mon = monday(today()), t = key(today());
  const tiles = [0,1,2,3,4,5,6].map(n => {
    const d = addDays(mon, n), k = key(d), w = d.getDay(), g = itemsFor(d).find(i => i.gym), o = g?.gym, done = S.hist.some(h => h.date === k) || (g && peek(d).done[g.id]);
    const [mark, word] = done ? ['✓', 'done'] : !o ? ['–', 'rest day'] : k === t ? ['', 'today'] : k > t ? ['', 'planned'] : k < S.start ? ['·', 'before you started'] : ['·', 'not done'];
    return `<button class="tile ${done ? 'fin' : ''} ${k === t ? 'cur' : ''}" ${o ? `data-preview="${o}"` : 'disabled'} aria-label="${DAYS[w]}, ${o ? PLAN[o].name : 'rest'}, ${word}"><span>${DAYS[w]}</span><i>${mark}</i><span>${o ? PLAN[o].nick : 'Rest'}</span></button>`;
  }).join('');
  return `<section class="card full"><div class="split"><h2>This week</h2><span class="soft">Week ${weekNo() + 1} of 4</span></div><div class="tiles">${tiles}</div><p style="margin-top:14px"><b>${weekInfo().name}.</b> <span class="soft">${weekInfo().tip}</span></p>
    <details class="nums" ${S.hist.length ? '' : 'open'}><summary>Your ${many(weekList().length, 'workout')}</summary>${weekList().map(([d, w]) => `<button class="routine" data-preview="${w}"><span class="day">${DAYS[d]}</span><span><b>${PLAN[w].name}</b><span class="soft">${many(exOf(w).length, 'exercise')}, about ${gymMins(w)} min</span></span></button>`).join('')}</details><button class="btn wide" data-setup>Plan: ${myPlan().name}. Change it</button></section>`;
}
function lastCard() {
  const last = byDate()[0]; if (!last) return empty('Last workout', 'Finish a workout and its weight, sets and top lifts show up here.');
  const {h, i} = last, sets = setsIn(h), reps = repsIn(h), lb = moved(h);
  const tops = PLAN[h.day].ex.filter(x => h.sets[x.name]).slice(0, 3);
  return `<section class="card"><div class="split"><h2>Last workout</h2><span class="soft">${nice_date(h.date, {weekday: 'short', month: 'short', day: 'numeric'})}</span></div><div class="big">${lb ? lb.toLocaleString() : h.mins}<small>${lb ? 'lb moved' : 'min'}</small></div>
    <div class="stats"><div><b>${sets.length}</b><span>sets</span></div><div><b>${reps}</b><span>reps</span></div><div><b>${h.mins}</b><span>min</span></div></div>
    <ul class="plain" style="margin-top:12px">${tops.map(x => `<li><b>${x.name}</b><span>${topSet(x, h.sets[x.name])}</span></li>`).join('')}</ul><button class="btn wide" data-hist="${i}">See every set</button></section>`;
}
const topSet = (x, sets) => { const s = [...sets].sort((a, b) => b[0] - a[0] || b[1] - a[1])[0]; return setText(x, s[0], s[1]); };
function volumeCard() {
  if (!S.hist.some(moved)) return empty('Weekly volume', 'See how much weight you move each week. Starts with your first workout that uses weights.');
  const ws = weeks12(), sum = {}, n = {}; for (const h of S.hist) { const k = key(monday(day(h.date))); sum[k] = (sum[k] || 0) + moved(h); n[k] = (n[k] || 0) + 1; }
  const vals = ws.map(w => sum[key(w)] || 0), full = vals.slice(0, 11).filter(Boolean), avg = full.length ? Math.round(full.reduce((a, b) => a + b, 0) / full.length) : 0;
  return `<section class="card"><h2>Weekly volume, 12 weeks</h2>${cols({say: `${vals[11].toLocaleString()} lb so far${avg ? `. Usual: ${avg.toLocaleString()}` : ' this week'}`,
    items: ws.map((w, i) => ({v: vals[i], now: i === 11, x: i % 4 === 3 || !i ? (i === 11 ? 'Now' : nice_date(w)) : '', tip: `${nice_date(w)}: ${vals[i].toLocaleString()} lb, ${n[key(w)] || 0} ${n[key(w)] === 1 ? 'workout' : 'workouts'}`})),
    head: ['Week of', 'lb moved', 'Workouts'], rows: ws.map((w, i) => [nice_date(w), vals[i].toLocaleString(), n[key(w)] || 0]).reverse()})}</section>`;
}
function gridCard() {
  const ws = weeks12(), t = key(today()), lvl = m => m >= 45 ? 3 : m >= 20 ? 2 : m > 0 ? 1 : 0; let on = 0;
  const cells = [0,1,2,3,4,5,6].map(r => `<em>${r % 2 ? '' : ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][r]}</em>` + ws.map(w => { const d = addDays(w, r), k = key(d), m = activeMins(d); if (k > t) return '<span></span>'; if (m) on++; return `<span class="cell l${lvl(m)} ${k === t ? 'cur' : ''}" data-tip="${nice_date(d, {weekday: 'short', month: 'short', day: 'numeric'})}: ${m ? `${m} active min` : 'rest'}"></span>`; }).join('')).join('');
  if (!on) return empty('Consistency', 'Every active day lights up a square here. 12 weeks fit on the screen.');
  const say = `${on} active ${on === 1 ? 'day' : 'days'} in 12 weeks`;
  return `<section class="card"><h2>Consistency, 12 weeks</h2><figure class="chart"><p class="say" data-say="${say}">${say}</p><div class="heat">${cells}</div><div class="ends"><span>${nice_date(ws[0])}</span><span>This week</span></div>
    <div class="legend"><span><i class="cell l1"></i>Under 20 min</span><span><i class="cell l2"></i>20 to 44</span><span><i class="cell l3"></i>45 or more</span></div></figure>
    ${table(['Week of', 'Active days', 'Minutes'], ws.map(w => { const m = [0,1,2,3,4,5,6].map(r => activeMins(addDays(w, r))); return [nice_date(w), m.filter(Boolean).length, m.reduce((a, b) => a + b, 0)]; }).reverse())}</section>`;
}
function muscleCard() {
  const from = key(addDays(today(), -27)), n = Object.fromEntries(GROUPS.map(g => [g, 0]));
  for (const h of S.hist) if (h.date >= from) for (const x of PLAN[h.day].ex) if (x.muscle && h.sets[x.name]) n[x.muscle] += h.sets[x.name].length;
  const rows = Object.entries(n).sort((a, b) => b[1] - a[1]), max = rows[0][1]; if (!max) return empty('Sets by muscle', 'See which muscles you train most and which need more work.');
  return `<section class="card"><h2>Sets by muscle, last 4 weeks</h2><ul class="hbars">${rows.map(([g, v]) => `<li><span>${g}</span><i><u style="width:${v / max * 100}%"></u></i><b>${v}</b></li>`).join('')}</ul><p class="soft small" style="margin-top:12px">Each set counts once, for the main muscle it works.</p></section>`;
}
function maxCard() {
  const got = Object.keys(MAIN).map(n => [n, maxes(n)]).filter(([, p]) => p.length);
  if (!got.length) return empty('Estimated max', 'A guess at the most you could lift once, worked out from your normal sets. You never have to test it.');
  return `<section class="card"><h2>Estimated max</h2>${got.map(([n, p]) => { const v = p.at(-1).v, up = v - p[0].v; return `<button class="maxrow" data-lift="${n}"><span><b>${n}</b><small>${[MAIN[n], p.length > 1 ? `${up > 0 ? '+' : up < 0 ? '−' : ''}${up ? Math.abs(up) + ' lb' : 'same'} since ${nice_date(p[0].d)}` : 'first estimate'].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())}</small></span>${spark(p.map(x => x.v))}<strong>${v}<small> lb</small></strong></button>`; }).join('')}
    <p class="soft small" style="margin-top:10px">An estimate from sets of 12 reps or fewer. Don't try to lift it without a coach or spotter.</p></section>`;
}
function histCard() {
  const all = byDate(); if (!all.length) return empty('History', 'Every workout you finish is kept here. Tap one to see each set.');
  return `<section class="card"><div class="split"><h2>History</h2><span class="soft">${all.length} ${all.length === 1 ? 'workout' : 'workouts'}</span></div>${(allHist ? all : all.slice(0, 6)).map(({h, i}) => `<button class="histrow" data-hist="${i}"><span><b>${PLAN[h.day].name}</b><small>${nice_date(h.date, {weekday: 'short', month: 'short', day: 'numeric', ...(day(h.date).getFullYear() !== today().getFullYear() && {year: 'numeric'})})}${h.easy ? ', lighter' : ''}${h.recs?.length ? `, ${h.recs.length} ${h.recs.length === 1 ? 'record' : 'records'}` : ''}</small></span><span class="r">${setsIn(h).length} sets<small>${h.mins} min</small></span></button>`).join('')}${all.length > 6 ? `<button class="btn wide" data-allhist>${allHist ? 'Show less' : `Show all ${all.length}`}</button>` : ''}</section>`;
}
function histSheet(i) {
  const h = S.hist[i], p = PLAN[h.day], lb = moved(h);
  $('#sheet').innerHTML = `<h1>${p.name}</h1><p class="soft">${nice_date(h.date, {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'})}. ${h.mins} min${lb ? `, ${lb.toLocaleString()} lb moved` : ''}${h.easy ? ', lighter day' : ''}.</p>
    ${p.ex.filter(x => h.sets[x.name]).map(x => `<div class="setlist"><b>${x.name}</b><div>${h.sets[x.name].map(s => `<span>${setText(x, s[0], s[1])}</span>`).join('')}</div></div>`).join('')}
    ${h.score ? `<div class="setlist"><b>${p.fin.name}</b><div><span>${h.score} ${p.fin.unit}</span></div></div>` : ''}<button class="btn wide" data-close>Close</button>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
function liftSheet(name) {
  const p = maxes(name), v = p.at(-1).v, x = liftNamed(name);
  $('#sheet').innerHTML = `<h1>${name}</h1><p class="soft">Estimated max${MAIN[name] ? `, ${MAIN[name]}` : ''}</p>${line({say: `${v} lb now${p.length > 1 ? `, from ${p[0].v} lb` : ''}`, pts: p.map(q => ({d: q.d, v: q.v, tip: `${nice_date(q.d)}: ${q.v} lb, from ${topSet(x, q.s)}`})), head: ['Date', 'Est. max', 'Top set'], rows: p.map(q => [nice_date(q.d), `${q.v} lb`, topSet(x, q.s)]).reverse()})}<button class="btn wide" data-close>Close</button>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
const homeCards = () => `<section class="card"><h2>${atGym() ? "Can't make it to the gym?" : 'Quick extras'}</h2>${Object.entries(ROUTINES).filter(([, r]) => !r.calm).map(([id, r]) => `<button class="routine" data-start="${id}"><span class="mins">${routineMins(id)}<small>min</small></span><span><b>${r.name}</b><span class="soft">${r.about}</span></span></button>`).join('')}</section>
  <section class="card"><h2>Exercise list</h2><p class="soft">Every exercise in the app, how to do it, and an easier or different option.</p><button class="btn wide" data-library>Look one up</button></section>
  <section class="card"><h2>Did something else?</h2><p class="soft">A walk, basketball, a bike ride. It all counts.</p><form id="extra" class="row"><input id="xm" type="number" inputmode="numeric" min="1" max="600" required placeholder="Minutes" aria-label="Active minutes"><button class="btn main">Add</button></form></section>
  <section class="card"><p class="soft small">Hard is good, sharp pain is not. Stop if something hurts. Ask the gym staff to check your form on new lifts, and see a doctor first if you have an injury or health condition.</p></section>`;
const trainView = () => `${pageTop(HEAD.move())}<div class="cards">${weekTiles()}<div class="cards one">${ownCard()}${lastCard()}${volumeCard()}${gridCard()}${muscleCard()}</div><div class="cards one">${maxCard()}${histCard()}${homeCards()}</div></div>`;

/* ---------- the Body page ---------- */
const nights = n => Array.from({length: n}, (_, i) => addDays(today(), i - n + 1));
function sleepAvg() { const v = nights(7).map(checkOf).filter(Boolean).map(c => c.sleep); return v.length ? {avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length} : null; }
const hm = h => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`; };
function sleepCard() {
  const a = sleepAvg(), goal = sleepGoal(); if (!a) return empty('Sleep', 'Check in each morning on the Today page and your last 7 nights show up here.');
  const ds = nights(7), max = Math.max(10, ...ds.map(d => checkOf(d)?.sleep || 0));
  return `<section class="card"><h2>Sleep, last 7 nights</h2><div class="big">${hm(a.avg)}<small>average</small></div>${cols({max, ticks: [[max, `${max}h`], [max / 2, `${max / 2}h`]], ref: [goal, `Goal ${hm(goal)}`], say: a.n < 7 ? `From ${a.n} ${a.n === 1 ? 'check-in' : 'check-ins'}` : a.avg >= goal ? 'You hit your goal on average' : `${hm(goal - a.avg)} short of your goal each night`,
    items: ds.map((d, i) => { const c = checkOf(d); return {v: c ? c.sleep : null, now: i === 6, x: DAYS[d.getDay()], tip: `${nice_date(d, {weekday: 'long'})}: ${c ? hrs(c.sleep) : 'no check-in'}`}; }), head: ['Morning', 'Sleep'], rows: ds.map(d => [nice_date(d, {weekday: 'short', month: 'short', day: 'numeric'}), checkOf(d) ? hrs(checkOf(d).sleep) : 'No check-in']).reverse()})}</section>`;
}
function feelCard(k, title) {
  const ds = nights(14), words = ASK[k][1], got = ds.map(checkOf), last = got.findLast(Boolean);
  if (!last) return empty(title, `How ${k === 'sore' ? 'sore you are' : 'much energy you have'} over 2 weeks, from your morning check-ins.`);
  return `<section class="card"><h2>${title}, 2 weeks</h2>${cols({max: 5, gutter: 74, ticks: [[5, words[4]], [1, words[0]]], say: got[13] ? `Today: ${words[last[k]]}` : `Last check-in: ${words[last[k]]}`,
    items: ds.map((d, i) => ({v: got[i] ? got[i][k] + 1 : null, now: i === 13, x: i === 13 ? 'Now' : i % 4 === 1 ? '' + d.getDate() : '', tip: `${nice_date(d, {weekday: 'short', month: 'short', day: 'numeric'})}: ${got[i] ? words[got[i][k]] : 'no check-in'}`})), head: ['Day', title], rows: ds.map((d, i) => [nice_date(d), got[i] ? words[got[i][k]] : 'No check-in']).reverse()})}</section>`;
}
function weightCard() {
  const ks = Object.keys(S.weight).sort(), t = key(today()), pts = ks.slice(-60).map(k => ({d: k, v: S.weight[k], tip: `${nice_date(k)}: ${S.weight[k]} lb`}));
  return `<section class="card"><h2>Body weight <span class="soft">(optional)</span></h2>${ks.length ? line({say: `${S.weight[ks.at(-1)]} lb on ${nice_date(ks.at(-1))}`, pts, head: ['Date', 'Weight'], rows: ks.map(k => [nice_date(k), `${S.weight[k]} lb`]).reverse()}) : ''}
    <p class="soft small">Weight moves up and down every day, and getting stronger can add some. How you feel and lift matters more.</p><form id="weigh" class="row"><input id="lb" type="number" inputmode="decimal" min="50" max="700" step="0.1" required placeholder="Pounds" aria-label="Weight in pounds"><button class="btn">${S.weight[t] ? 'Update today' : 'Add today'}</button></form>${S.weight[t] ? '<button class="text" data-unweigh>Remove today\'s entry</button>' : ''}</section>`;
}
function bodyView() {
  const week = lastWeek(), mins = week.map(activeMins), sum = mins.reduce((a, b) => a + b, 0), goal = S.setup.days.length, active = activeDays();
  const act = sum ? `<section class="card"><h2>Active minutes, last 7 days</h2><div class="big">${sum}<small>min</small></div>${cols({say: `${active} of ${goal} active days`, items: week.map((d, i) => ({v: mins[i], now: i === 6, x: DAYS[d.getDay()], tip: `${nice_date(d, {weekday: 'long'})}: ${mins[i]} min`})), head: ['Day', 'Minutes'], rows: week.map((d, i) => [nice_date(d, {weekday: 'short', month: 'short', day: 'numeric'}), mins[i]]).reverse()})}</section>` : empty('Active minutes', 'Workouts, walks and stretches add up here.');
  return `${pageTop(HEAD.body())}<div class="cards"><div class="cards one">${foodCard()}${sleepCard()}${breatheCard()}${feelCard('energy', 'Energy')}${feelCard('sore', 'Soreness')}</div><div class="cards one">${act}
    <section class="card"><h2>Showing up</h2><div class="stats" style="grid-template-columns:1fr 1fr;margin-top:6px"><div><b>${active} of ${goal}</b><span>active days, last 7</span></div><div><b>${comebacks()}</b><span>${comebacks() === 1 ? 'time' : 'times'} you came back</span></div></div><p class="soft small" style="margin-top:12px">A day counts with 10 minutes or more. Coming back counts when you move again after more than ${AWAY} days off.</p></section>${weightCard()}</div></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.hist) histSheet(+d.hist); else if (d.lift) liftSheet(d.lift);
  else if ('allhist' in d) { allHist = !allHist; render(); }
  else if ('unweigh' in d) { delete S.weight[key(today())]; save(); render(); }
});
document.addEventListener('submit', e => { if (e.target.id === 'weigh') { S.weight[key(today())] = +(+$('#lb').value).toFixed(1); save(); render(); toast('Saved'); } });
