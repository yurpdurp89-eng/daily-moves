'use strict';
/* ---------- choosing a plan and fitting it into your week ----------
   sd is the setup being written. Nothing is saved until you press the button at the end. */
const LENGTHS = [0, 20, 30, 45, 60], ALL_DAYS = [1, 2, 3, 4, 5, 6, 0], PLACES = {gym: 'Gym', home: 'Home', any: 'Anywhere'};
let sd = null, choosing = false, showPlace = 'All';
const copy = o => JSON.parse(JSON.stringify(o));
const dayButtons = (attr, on) => `<div class="days">${ALL_DAYS.map(d => `<button type="button" ${attr}="${d}" aria-pressed="${on.includes(d)}">${DAYS[d]}</button>`).join('')}</div>`;
const planFits = p => showPlace === 'All' || (showPlace === 'Gentle' ? p.gentle : p.place === 'any' || PLACES[p.place] === showPlace);

function setupView() {
  sd ||= {...copy(S.setup), step: S.ready ? 1 : 0};
  if (!sd.plan || choosing) return chooser();
  const p = PLANS[sd.plan], time = (id, label, v) => `<div class="grow"><label for="${id}">${label}</label><input id="${id}" type="time" required value="${hhmm(v)}"></div>`, weekday = sd.days.some(d => d % 6), weekend = sd.days.some(d => !(d % 6));
  return `<div class="setup"><h1>${S.ready ? 'Your plan' : "Let's set up your week"}</h1><form id="setup">
    <div class="card"><h2>Plan</h2><div class="title">${p.name}</div><p>${p.about}</p>${p.note ? `<p class="warnline"><b>First:</b> ${p.note}</p>` : ''}<p class="soft">${p.why}</p><button type="button" class="btn wide" data-choose>Choose a different plan</button></div>
    <div class="card"><h2>Workout days</h2><p class="soft">Most people on this plan do ${p.days} days.</p>${dayButtons('data-sday', sd.days)}
      <div class="row">${weekday ? time('at', 'Monday to Friday', sd.at) : ''}${weekend ? time('sat', 'Weekend', sd.sat) : ''}</div>
      <label for="s-len">Longest workout</label><select id="s-len">${LENGTHS.map(n => `<option value="${n}" ${n === sd.len ? 'selected' : ''}>${n ? `About ${n} minutes` : 'As long as it takes'}</option>`).join('')}</select>
      <label>Experience</label><div class="seg two">${[['easy', 'New to this'], ['regular', "I've trained before"]].map(([k, t]) => `<button type="button" data-level="${k}" aria-pressed="${sd.level === k}">${t}</button>`).join('')}</div>
      ${p.place === 'gym' ? `<label for="s-gym">Which gym? You can skip this</label><input id="s-gym" maxlength="30" placeholder="Planet Fitness" value="${esc(sd.gym)}">` : ''}
      ${sd.days.length ? `<details class="nums" ${sd.open ? 'open' : ''} id="s-week"><summary>What's on each day</summary><p class="soft">Swap in any workout, even from another plan.</p>${ALL_DAYS.filter(d => sd.days.includes(d)).map(d => `<div class="swap"><label for="w-${d}">${DAYS[d]}</label><select id="w-${d}" data-week="${d}">${myOwn().length ? `<optgroup label="My own">${myOwn().map(o => `<option value="${o.id}" ${o.id === sd.week[d] ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</optgroup>` : ''}${Object.values(PLANS).map(q => `<optgroup label="${q.name}">${q.w.map(w => `<option value="${w}" ${w === sd.week[d] ? 'selected' : ''}>${PLAN[w].name}</option>`).join('')}</optgroup>`).join('')}</select></div>`).join('')}</details>` : ''}</div>
    <div class="card"><h2>Your day</h2><div class="row">${time('wake', 'I get up at', sd.wake)}${time('bed', 'Lights out at', sd.bed)}</div>
      <label class="check"><input id="s-job" type="checkbox" ${sd.work ? 'checked' : ''}> I have work or school at set times</label>
      ${sd.work ? `<div class="row">${time('w-from', 'Starts', sd.work.from)}${time('w-to', 'Ends', sd.work.to)}</div><label>On these days</label>${dayButtons('data-wday', sd.work.days)}` : ''}</div>
    <div class="card"><h2>Things that never move</h2><p class="soft">Church, practice, class, school pickup. Your workouts and meals fit around them.</p>
      ${sd.fixed.map((f, i) => `<fieldset class="fixed"><legend class="sr">${esc(f.title) || 'New event'}</legend><label for="f-title-${i}">What</label><input id="f-title-${i}" data-fx="title" data-i="${i}" required maxlength="40" placeholder="Practice" value="${esc(f.title)}">
        <div class="row three"><div class="grow"><label for="f-t-${i}">Starts</label><input id="f-t-${i}" data-fx="t" data-i="${i}" type="time" required value="${hhmm(f.t)}"></div><div class="grow"><label for="f-m-${i}">Minutes long</label><input id="f-m-${i}" data-fx="mins" data-i="${i}" type="number" inputmode="numeric" min="5" max="600" required value="${f.mins}"></div><div class="grow"><label for="f-g-${i}">Travel minutes</label><input id="f-g-${i}" data-fx="go" data-i="${i}" type="number" inputmode="numeric" min="0" max="180" required value="${f.go}"></div></div>
        <label>Days</label><div class="days">${ALL_DAYS.map(d => `<button type="button" data-fday="${d}" data-i="${i}" aria-pressed="${f.days.includes(d)}">${DAYS[d]}</button>`).join('')}</div><button type="button" class="text" data-fixdel="${i}">Remove</button></fieldset>`).join('')}
      ${sd.fixed.length < 10 ? '<button type="button" class="btn wide" data-fixadd>Add an event</button>' : ''}</div>
    ${S.ready ? '<p class="soft onsky">This replaces your schedule, including your own edits. Your workouts, records and check-ins stay.</p>' : ''}
    <button class="btn main wide">${S.ready ? 'Save and rebuild my schedule' : 'Make my schedule'}</button>${S.ready ? '<button type="button" class="btn wide" data-setup="cancel">Cancel</button>' : ''}</form>
    ${S.ready ? '' : restoreCard()}</div>`;
}
const restoreCard = () => `<div class="card" style="margin-top:14px"><h2>Used this app before?</h2><p class="soft">Bring back your schedule and workouts from a backup file.</p>${restoreButton()}</div>`;
function chooser() {
  return `<div class="setup"><h1>What fits you?</h1><p class="onsky">Pick a plan to start with. You can change it any time, and you can mix in workouts from other plans.</p><button type="button" class="btn wide helpme" data-quiz>Not sure? Answer 2 questions</button>
    <div class="filters pick" role="group" aria-label="Show">${['All', 'Gym', 'Home', 'Gentle'].map(f => `<button type="button" data-place="${f}" aria-pressed="${f === showPlace}">${f}</button>`).join('')}</div>
    <div class="plans">${Object.entries(PLANS).filter(([, p]) => planFits(p)).map(([id, p]) => `<button type="button" class="card plan ${id === sd.plan ? 'cur' : ''}" data-plan="${id}"><span class="split"><b>${p.name}</b><small>${PLACES[p.place]}, ${p.days} days</small></span><span>${p.who}</span><span class="soft">${p.about}</span></button>`).join('')}</div>
    <p class="soft small onsky">If you're pregnant, injured, or have a health condition, ask your doctor which kind of exercise is right for you first.</p>
    ${S.ready ? '<button type="button" class="btn wide" data-setup="cancel">Cancel</button>' : restoreCard()}</div>`;
}
/* Two questions, then two plans that fit. The first one listed is the closest. */
const WANTS = {
  health: ['Feel healthier and have energy', {gym: ['start', 'walk'], home: ['walk', 'parent']}], run: ['Run 5K', {gym: ['run'], home: ['run']}], muscle: ['Build muscle', {gym: ['muscle', 'glutes'], home: ['parent', 'home']}], strong: ['Get strong', {gym: ['strong', 'start'], home: ['parent', 'home']}],
  sport: ['Get better at my sport', {gym: ['athlete', 'strong'], home: ['home', 'run']}], stiff: ['Move better, feel less stiff', {gym: ['yoga', 'start'], home: ['yoga', 'pilates']}], core: ['A strong core and good posture', {gym: ['pilates', 'start'], home: ['pilates', 'yoga']}],
  balance: ['Stay steady on my feet as I get older', {gym: ['older', 'start'], home: ['older', 'yoga']}], seat: ['Exercise sitting down', {gym: ['seated'], home: ['seated']}], baby: ['Ease back in after a baby', {gym: ['baby', 'pilates'], home: ['baby', 'pilates']}]
};
function quizSheet(want, at) {
  const card = id => { const p = PLANS[id]; return `<button type="button" class="card plan" data-plan="${id}"><span class="split"><b>${p.name}</b><small>${PLACES[p.place]}, ${p.days} days</small></span><span>${p.who}</span><span class="soft">${p.about}</span></button>`; };
  $('#sheet').innerHTML = !want ? `<h1>What do you want most?</h1><p class="soft">Pick the closest one.</p>${Object.entries(WANTS).map(([k, [t]]) => `<button type="button" class="btn wide" data-want="${k}">${t}</button>`).join('')}<button type="button" class="btn wide" data-close>Cancel</button>`
    : !at ? `<h1>Where will you train?</h1><p class="soft">Think of a normal week.</p><button type="button" class="btn wide" data-want="${want}" data-where="gym">At a gym</button><button type="button" class="btn wide" data-want="${want}" data-where="home">At home or outside</button><button type="button" class="btn wide" data-quiz>Back</button>`
    : `<h1>${WANTS[want][1][at].length > 1 ? 'Try one of these' : 'Try this one'}</h1><p class="soft">${WANTS[want][1][at].length > 1 ? 'The first is the closest fit. ' : ''}You can change it later and keep your history.</p><div class="plans">${WANTS[want][1][at].map(card).join('')}</div><button type="button" class="btn wide" data-quiz>Start over</button><button type="button" class="btn wide" data-close>See all plans</button>`;
  if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
const planCard = () => `<section class="card"><h2>Your plan</h2><div class="title">${myPlan().name}</div><p class="soft">${weekList().map(([d, w]) => `${DAYS[d]} ${PLAN[w].nick.toLowerCase()}`).join(', ') || 'No workouts planned'}.</p><button class="btn main wide" data-setup>Change plan, days or times</button></section>`;

/* Copy what's typed into the draft before anything redraws. */
function keepSetup() {
  const get = (id, f) => { const e = $('#' + id); if (e && e.value !== '') f(e.value); };
  for (const k of ['wake', 'bed', 'at', 'sat']) get(k, v => { sd[k] = toMin(v); });
  get('s-len', v => { sd.len = +v; }); if ($('#s-gym')) sd.gym = $('#s-gym').value.trim();
  if (sd.work) { get('w-from', v => { sd.work.from = toMin(v); }); get('w-to', v => { sd.work.to = toMin(v); }); }
  document.querySelectorAll('[data-week]').forEach(e => { sd.week[e.dataset.week] = +e.value; });
  document.querySelectorAll('[data-fx]').forEach(e => { const f = sd.fixed[e.dataset.i], k = e.dataset.fx; f[k] = k === 'title' ? e.value.trim() : k === 't' ? (e.value ? toMin(e.value) : f.t) : Math.round(+e.value) || 0; });
  sd.open = !!$('#s-week')?.open;
}
const flip = (list, d) => list.includes(d) ? list.filter(x => x !== d) : [...list, d].sort();
function saveSetup() {
  keepSetup();
  if (!sd.days.length) return toast('Pick at least one workout day');
  if (sd.work && !sd.work.days.length) return toast('Pick your work or school days');
  if (sd.work && sd.work.from === sd.work.to) return toast('Work needs a start and an end');
  const no = sd.fixed.find(f => !f.days.length); if (no) return toast(`Pick a day for ${no.title}`);
  if (S.active && !Object.values(sd.week).includes(S.active.day) && !confirm(`You have an unfinished ${PLAN[S.active.day].name} workout. It stays open until you finish it. Go on?`)) return;
  if (S.ready && !confirm('Replace your current schedule?')) return;
  const {step, open, ...next} = sd, fresh = S.ready && next.plan !== S.setup.plan;
  if (fresh && S.start <= key(today())) S.start = key(monday(today())); // a new plan starts at week 1
  S.setup = next; const shifted = buildPlan();
  navigator.storage?.persist?.(); sd = null; choosing = false; tab = 'today'; picked = null; render(); scrollTo(0, 0);
  toast(shifted.length ? `Schedule ready. Moved to fit: ${shifted.slice(0, 3).join(', ')}${shifted.length > 3 ? ' and more' : ''}` : 'Your schedule is ready');
}
const redraw = () => { const y = scrollY; render(); scrollTo(0, y); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('setup' in d) { if ($('#sheet').open) $('#sheet').close(); sd = null; choosing = false; tab = d.setup === 'cancel' ? 'me' : 'setup'; render(); scrollTo(0, 0); }
  else if ('choose' in d) { keepSetup(); choosing = true; showPlace = 'All'; render(); scrollTo(0, 0); }
  else if ('quiz' in d) quizSheet();
  else if (d.want) quizSheet(d.want, d.where);
  else if (d.place) { showPlace = d.place; redraw(); }
  else if (d.plan) {
    if ($('#sheet').open) $('#sheet').close();
    if (d.plan !== sd.plan) { const p = PLANS[d.plan]; sd.plan = d.plan; sd.days = {1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6]}[p.days]; sd.week = weekFor(sd.plan, sd.days); }
    choosing = false; render(); scrollTo(0, 0);
  }
  else if (d.sday) { keepSetup(); sd.days = flip(sd.days, +d.sday); const mine = Object.entries(sd.week).filter(([x, w]) => PLAN[w]?.own && sd.days.includes(+x)); sd.week = {...weekFor(sd.plan, sd.days), ...Object.fromEntries(mine)}; redraw(); $(`[data-sday="${d.sday}"]`).focus(); }
  else if (d.wday) { keepSetup(); sd.work.days = flip(sd.work.days, +d.wday); redraw(); $(`[data-wday="${d.wday}"]`).focus(); }
  else if (d.level) { keepSetup(); sd.level = d.level; redraw(); }
  else if (d.fday) { keepSetup(); const f = sd.fixed[d.i]; f.days = flip(f.days, +d.fday); redraw(); $(`[data-fday="${d.fday}"][data-i="${d.i}"]`).focus(); }
  else if ('fixadd' in d) { keepSetup(); sd.fixed.push({title: '', days: [], t: 1080, mins: 60, go: 15}); redraw(); $(`#f-title-${sd.fixed.length - 1}`).focus(); }
  else if (d.fixdel) { keepSetup(); sd.fixed.splice(+d.fixdel, 1); redraw(); }
});
document.addEventListener('change', e => { if (e.target.id === 's-job') { keepSetup(); sd.work = e.target.checked ? {from: 540, to: 1020, days: [1, 2, 3, 4, 5]} : null; redraw(); } });
