'use strict';
/* ---------- workouts you build yourself ----------
   S.own: [{id, name, fin, ex: [[name, sets, low, high]], old}]. Each one joins PLAN under its own big number, so targets, records,
   history and stars work the same as for the built-in ones. Old = changed or deleted, but past workouts still point at it. */
const FINS = Object.fromEntries(Object.values(PLAN).map(p => [p.fin.name, p.fin])), LIB = Object.fromEntries(MOVELIST.map(x => [x.name, x]));
const HOME_MOVES = new Set(Object.values(PLANS).filter(p => p.place !== 'gym').flatMap(p => p.w.flatMap(w => PLAN[w].ex.map(x => x.name))));
const ZONE = {Quads: 'Legs', Hamstrings: 'Legs', Glutes: 'Legs', Calves: 'Legs', Chest: 'Push', Shoulders: 'Push', Back: 'Pull', Core: 'Core'};
const MAX_EX = 12;
/* Workout names are shown all over the app, so nothing that could act as code gets in. */
const safeName = s => text(s, 60).replace(/[<>&"]/g, '').trim().slice(0, 30);
function joinPlan(o) {
  const ex = o.ex.map(([name, sets, lo, hi]) => ({...LIB[name], sets, lo, hi})), n = {}; ex.forEach(x => { const z = x.muscle ? ZONE[x.muscle] || 'Full body' : 'Cardio'; n[z] = (n[z] || 0) + 1; });
  const [zone, top] = Object.entries(n).sort((a, b) => b[1] - a[1])[0], place = ex.every(x => HOME_MOVES.has(x.name)) ? 'home' : 'gym';
  PLAN[o.id] = {name: o.name, nick: o.name, own: true, place, ring: RINGS.indexOf(top / ex.length > .6 ? zone : 'Full body'), warm: `5 easy minutes of walking or marching, then 8 slow reps of ${ex[0].name.toLowerCase()} with little or no weight.`, ex, fin: FINS[o.fin], base: place === 'gym' ? GYM : HOME};
}
const joinOwn = () => S.own.forEach(joinPlan);
joinOwn();
const myOwn = () => S.own.filter(o => !o.old);
function cleanOwn(o) {
  if (!okInt(o.id, 1e5, 1e9) || !safeName(o.name) || !Object.hasOwn(FINS, o.fin)) return null;
  const ex = list(o.ex).filter(x => Array.isArray(x) && typeof x[0] === 'string' && Object.hasOwn(LIB, x[0]) && okInt(x[1], 1, 10) && okInt(x[2], 1, 7200) && okInt(x[3], x[2], 7200)).slice(0, MAX_EX).map(x => x.slice(0, 4));
  return ex.length ? {id: o.id, name: safeName(o.name), fin: o.fin, ex, ...(o.old && {old: true})} : null;
}

function ownCard() {
  const l = myOwn(), days = id => weekList().filter(([, w]) => w === id).map(([d]) => DAYS[d]).join(', ');
  return `<section class="card"><h2>My own workouts</h2>${l.map(o => `<button class="histrow" data-preview="${o.id}"><span><b>${esc(o.name)}</b><small>${many(o.ex.length, 'exercise')}${days(o.id) ? `, ${days(o.id)}` : ''}</small></span><span class="r">${gymMins(o.id)} min</span></button>`).join('') || '<p class="soft">Build one from scratch, or open any workout and make your own version of it.</p>'}<button class="btn wide" data-own="new">Build a workout</button></section>`;
}
/* The buttons under a workout preview. */
const ownButtons = w => PLAN[w].own ? `<div class="row" style="margin-top:10px"><button class="btn grow" data-own="edit" data-w="${w}">Edit</button><button class="btn grow" data-own="delete" data-w="${w}">Delete</button></div>` : `<button class="btn wide" data-own="copy" data-w="${w}">Make my own version</button>`;

let od = null; // the workout being built
const usual = name => { const x = LIB[name]; return {name, sets: x.sets, hi: x.hi}; };
const jump = x => x.hi >= 120 ? 60 : UNITS[x.type][1] === 'sec' ? 5 : 1;
function ownSheet() {
  const kinds = [...libGroups, ''], used = new Set(od.ex.map(x => x.name)), at = $('#sheet').open ? $('#sheet').scrollTop : 0;
  $('#sheet').innerHTML = `<form id="ownform"><h1>${od.id ? 'Edit workout' : od.from ? 'My version' : 'Build a workout'}</h1><label for="o-name">Name</label><input id="o-name" maxlength="30" required autocomplete="off" placeholder="Garage day" value="${esc(od.name)}">
    ${od.ex.map((x, i) => { const l = LIB[x.name], dial = (f, v, unit) => `<div class="mini"><button type="button" data-odial="${f}" data-i="${i}" data-n="-1" aria-label="Fewer ${unit}, ${x.name}">−</button><span><b>${v}</b> ${unit}</span><button type="button" data-odial="${f}" data-i="${i}" data-n="1" aria-label="More ${unit}, ${x.name}">+</button></div>`;
      return `<div class="oex"><div class="split"><b>${x.name}</b><span class="obtns"><button type="button" class="text" data-oup="${i}" ${i ? '' : 'disabled'} aria-label="Move ${x.name} up">↑</button><button type="button" class="text" data-odel="${i}" aria-label="Remove ${x.name}">Remove</button></span></div>${l.steps ? '<p class="soft small">Gets longer by itself as you finish more of them.</p>' : `<div class="minis">${dial('sets', x.sets, x.sets === 1 ? 'set' : 'sets')}${dial('hi', l.hi >= 120 ? Math.round(x.hi / 60) : x.hi, l.hi >= 120 ? 'min' : UNITS[l.type][1])}</div>`}</div>`; }).join('')}
    ${od.ex.length < MAX_EX ? `<label for="o-add">Add an exercise</label><select id="o-add"><option value="">Choose one</option>${kinds.map(g => `<optgroup label="${g || 'Heart'}">${MOVELIST.filter(x => (x.muscle || '') === g && !used.has(x.name)).map(x => `<option>${x.name}</option>`).join('')}</optgroup>`).join('')}</select>` : ''}
    <label for="o-fin">Challenge at the end</label><select id="o-fin">${Object.values(FINS).map(f => `<option ${f.name === od.fin ? 'selected' : ''}>${f.name}</option>`).join('')}</select>
    <button class="btn main wide" style="margin-top:18px">Save workout</button><button type="button" class="btn wide" data-close>Cancel</button></form>`;
  if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = at;
}
const keepOwn = () => { if ($('#o-name')) { od.name = $('#o-name').value; od.fin = $('#o-fin').value; } };
function editOwn(w, copyIt) { const p = PLAN[w]; od = {...(copyIt ? {from: +w, name: `My ${p.name}`.slice(0, 30)} : {id: +w, name: p.name}), fin: p.fin.name, ex: p.ex.map(x => ({name: x.name, sets: x.sets, hi: x.hi}))}; ownSheet(); }
/* Put one workout where another was, in the schedule and in the plan. */
function swapInWeek(from, to) {
  for (const i of S.items) if (i.gym === from) Object.assign(i, {gym: to, title: PLAN[to].name, mins: gymMins(to)});
  for (const d in S.setup.week) if (S.setup.week[d] === from) S.setup.week[d] = to;
}
const inWeek = w => S.items.some(i => i.gym === w), wasDone = w => S.hist.some(h => h.day === w);
function saveOwn() {
  keepOwn(); const name = safeName(od.name); if (!name) return toast('Give it a name'); if (!od.ex.length) return toast('Add at least one exercise');
  const ex = od.ex.map(x => { const l = LIB[x.name], hi = x.hi, lo = l.steps ? l.lo : Math.max(1, hi - (l.hi - l.lo)); return [x.name, x.sets, lo, hi]; });
  let id = od.id, was = id && S.own.find(o => o.id === id);
  if (!was || wasDone(id)) { do id = 1e5 + Math.floor(Math.random() * 9e8); while (PLAN[id]); if (was) was.old = true; S.own.push({id, name, fin: od.fin, ex}); } else Object.assign(was, {name, fin: od.fin, ex});
  joinOwn(); const old = was ? was.id : od.from;
  if (was || (old && inWeek(old) && confirm(`Use it instead of ${PLAN[old].name} in your week?`))) swapInWeek(old, id);
  od = null; save(); $('#sheet').close(); redraw(); toast(inWeek(id) ? 'Saved and in your week' : 'Saved. Put it on a day from the Me page.');
}
function deleteOwn(w) {
  if (S.active?.day === w) return toast('Finish that workout first');
  if (!confirm(`Delete ${PLAN[w].name}?${inWeek(w) ? ' Its days become rest days.' : ''} Past workouts stay in your history.`)) return;
  S.items = S.items.filter(i => i.gym !== w); for (const d in S.setup.week) if (S.setup.week[d] === w) { delete S.setup.week[d]; S.setup.days = S.setup.days.filter(x => x !== +d); }
  if (wasDone(w)) S.own.find(o => o.id === w).old = true; else S.own = S.own.filter(o => o.id !== w);
  save(); $('#sheet').close(); redraw();
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.own === 'new') { od = {name: '', fin: Object.keys(FINS)[0], ex: []}; ownSheet(); }
  else if (d.own === 'edit') { if (S.active?.day === +d.w) return toast('Finish that workout first'); editOwn(d.w); }
  else if (d.own === 'copy') editOwn(d.w, true);
  else if (d.own === 'delete') deleteOwn(+d.w);
  else if (d.odial) { keepOwn(); const x = od.ex[d.i], l = LIB[x.name]; if (d.odial === 'sets') x.sets = Math.min(10, Math.max(1, x.sets + +d.n)); else x.hi = Math.min(l.hi >= 120 ? 5400 : 300, Math.max(jump(l), x.hi + d.n * jump(l))); ownSheet(); $(`[data-odial=${d.odial}][data-i="${d.i}"][data-n="${d.n}"]`).focus({preventScroll: true}); }
  else if (d.oup) { keepOwn(); od.ex.splice(d.oup - 1, 0, ...od.ex.splice(+d.oup, 1)); ownSheet(); }
  else if (d.odel) { keepOwn(); od.ex.splice(+d.odel, 1); ownSheet(); }
});
document.addEventListener('change', e => { if (e.target.id === 'o-add' && e.target.value) { keepOwn(); const n = e.target.value; if (!od.ex.length) od.fin = PLAN[LIB[n].day].fin.name; od.ex.push(usual(n)); ownSheet(); $('#o-add')?.focus({preventScroll: true}); } });
document.addEventListener('submit', e => { if (e.target.id === 'ownform') saveOwn(); });
