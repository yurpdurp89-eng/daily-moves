'use strict';
/* ---------- the training universe ----------
   One star per workout, and nothing else, so there are no background stars.
   Angle = time of year, ring = kind of workout, size = minutes, gold = record day. */
const RINGS = ['Legs', 'Push', 'Speed', 'Pull', 'Athlete day', 'Home'], RING_OF = {1: 0, 4: 0, 2: 1, 3: 2, 5: 3, 6: 4}, FILTERS = ['All', 'Legs', 'Push', 'Speed', 'Pull', 'Records'];
const TAU = Math.PI * 2, SQUASH = .8;
const yearAngle = k => { const d = day(k), a = new Date(d.getFullYear(), 0, 1, 12); return Math.round((d - a) / 864e5) / 366 * TAU; };
function allStars() {
  const y = today().getFullYear();
  return [...S.hist.map((h, i) => ({id: 'g' + i, i, date: h.date, ring: RING_OF[h.day], mins: h.mins, rec: h.recs?.length || 0, name: PLAN[h.day].name})),
    ...S.home.map((h, i) => ({id: 'h' + i, date: h.date, ring: 5, mins: h.mins, rec: 0, name: ROUTINES[h.id].name}))]
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(s => ({...s, a: yearAngle(s.date), old: Math.max(0, y - day(s.date).getFullYear())}));
}
const U = {rot: null, filter: 'All', sel: null, stars: [], v: 0, to: null, born: null, raf: 0, last: 0, seen: true, drag: null};
const fits = s => U.filter === 'All' || (U.filter === 'Records' ? s.rec > 0 : RINGS[s.ring] === U.filter);
const stillness = matchMedia('(prefers-reduced-motion:reduce)');
const glow = rgb => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#fff'); f.addColorStop(.2, `rgba(${rgb},1)`); f.addColorStop(.36, `rgba(${rgb},.32)`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return c; };
let WHITE, GOLD;
function universeCard() {
  U.stars = allStars(); if (!U.stars.some(s => s.id === U.sel)) U.sel = null;
  const n = U.stars.length, recs = U.stars.filter(s => s.rec).length;
  return `<section class="card full" id="universe"><div class="split"><h2>Training universe</h2><span class="soft">${many(n, 'star')}</span></div>
    <div class="uni"><div><canvas id="space" role="img" aria-label="${n ? `${many(n, 'workout')} drawn as stars around the year, ${many(recs, 'record day')} in gold. The same workouts are in the list below.` : 'Six empty orbits. Every workout adds a star.'}"></canvas>
      ${n ? `<div class="filters" role="group" aria-label="Show">${FILTERS.map(f => `<button data-uf="${f}" aria-pressed="${f === U.filter}">${f}</button>`).join('')}</div>` : ''}</div>
      <div><div id="star" aria-live="polite">${starCard()}</div>
      <details class="nums"><summary>What am I looking at?</summary><p class="soft">Rings from the outside in: ${RINGS.map(r => r.toLowerCase()).join(', ')}. Your place on a ring is the time of year. Bigger stars are longer workouts, and gold ones are record days. Drag sideways to spin it.</p></details>
      ${n ? '<details class="nums" id="starlist"><summary>Show as a list</summary><div></div></details>' : ''}</div></div></section>`;
}
function starCard() {
  const list = U.stars.filter(fits), s = U.stars.find(s => s.id === U.sel);
  if (!U.stars.length) return '<p><b>Every workout adds a star.</b> <span class="soft">Finish your first one and it lights up here.</span></p>';
  if (!list.length) return `<p class="soft">${U.filter === 'Records' ? 'No record days yet. Beat an old best and that star turns gold.' : `No ${U.filter.toLowerCase()} workouts yet.`}</p>`;
  const nav = `<div class="row"><button class="btn side" data-ustep="-1" aria-label="Earlier workout">‹</button>${s?.i !== undefined ? `<button class="btn grow" data-hist="${s.i}">See every set</button>` : `<button class="btn grow" data-ustep="0">${s ? 'Newest workout' : 'Open newest'}</button>`}<button class="btn side" data-ustep="1" aria-label="Later workout">›</button></div>`;
  if (!s) return `<p class="soft">${U.stars.length < 10 ? 'Every workout adds a star. ' : ''}${U.filter === 'All' ? 'Tap a star to open that workout.' : `${list.length} of ${many(U.stars.length, 'star')} lit up. Tap one to open it.`}</p>${nav}`;
  const h = S.hist[s.i], lb = h ? moved(h) : 0;
  return `<div class="title">${s.name}</div><p class="soft">${nice_date(s.date, {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'})}. ${s.mins} min${h ? `, ${many(setsIn(h).length, 'set')}` : ''}${lb ? `, ${lb.toLocaleString()} lb` : ''}.${s.rec ? ` <b class="gold">★ ${many(s.rec, 'record')}</b>` : ''}</p>${nav}`;
}
function pickStar(id, turn) {
  U.sel = id; const s = U.stars.find(s => s.id === id); $('#star').innerHTML = starCard();
  if (s && turn) { let to = Math.PI / 2 - s.a; to += Math.round((U.rot - to) / TAU) * TAU; if (stillness.matches || turn === 'now') { U.rot = to; U.to = null; } else U.to = to; U.v = 0; }
  kick();
}

/* ---------- drawing ---------- */
function geo() { const c = $('#space'), w = c.clientWidth, h = c.clientHeight, R = Math.min(w / 2 - 22, (h / 2 - 16) / SQUASH); return {w, h, cx: w / 2, cy: h / 2, R, ring: i => R * (.33 + (5 - i) * .112)}; }
function place(s, g) { const r = g.ring(s.ring) - Math.min(s.old, 2) * 4, p = s.a + U.rot; return {x: g.cx + r * Math.cos(p), y: g.cy + r * Math.sin(p) * SQUASH, z: Math.sin(p)}; }
function drawSpace(t) {
  const c = $('#space'), g = geo(), x = c.getContext('2d'), k = Math.min(devicePixelRatio || 1, 2); if (!g.w) return;
  if (c.width !== Math.round(g.w * k) || c.height !== Math.round(g.h * k)) { c.width = Math.round(g.w * k); c.height = Math.round(g.h * k); }
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, g.w, g.h);
  const lit = RINGS.indexOf(U.filter);
  RINGS.forEach((_, i) => { x.beginPath(); x.ellipse(g.cx, g.cy, g.ring(i), g.ring(i) * SQUASH, 0, 0, TAU); x.lineWidth = i === lit ? 1.5 : 1; x.strokeStyle = i === lit ? '#a3c4ffb0' : '#cfe0ff2e'; x.stroke(); });
  x.font = `500 14px ${getComputedStyle(c).fontFamily}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let m = 0; m < 12; m++) { const p = yearAngle(`2028-${String(m + 1).padStart(2, 0)}-15`) + U.rot; x.fillStyle = `rgba(205,214,228,${.78 + .22 * Math.sin(p)})`; x.fillText(new Date(2028, m, 15).toLocaleDateString([], {month: 'short'}), g.cx + g.R * Math.cos(p), g.cy + g.R * SQUASH * Math.sin(p)); }
  const dots = U.stars.map(s => ({s, ...place(s, g)})).sort((a, b) => a.z - b.z);
  const dot = ({s, x: px, y: py, z}) => {
    let r = (2.7 + Math.min(90, s.mins) / 90 * 3.8) * (.88 + z * .16); const ok = fits(s);
    if (U.born?.id === s.id) { const f = Math.min(1, Math.max(0, (t - U.born.t) / 450)); if (!f) return; r *= f < 1 ? f * (1 + 1.6 * Math.sin(f * Math.PI)) : 1; }
    x.globalAlpha = ok ? .8 + z * .2 : .13; const q = r * 5.2; x.drawImage(s.rec ? GOLD : WHITE, px - q / 2, py - q / 2, q, q);
    if (s.id === U.sel) { x.globalAlpha = 1; x.beginPath(); x.arc(px, py, r + 5, 0, TAU); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); }
    x.globalAlpha = 1;
  };
  dots.filter(d => d.z < 0).forEach(dot);
  const rr = g.R * .27, f = x.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, rr); f.addColorStop(0, '#fff'); f.addColorStop(.13, '#fff3d6'); f.addColorStop(.26, 'rgba(255,205,130,.5)'); f.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = f; x.fillRect(g.cx - rr, g.cy - rr, rr * 2, rr * 2);
  dots.filter(d => d.z >= 0).forEach(dot);
}
/* One frame, then another only while something is moving and you can see it. */
function kick() { U.raf ||= requestAnimationFrame(frame); }
function frame(t) {
  U.raf = 0; if (!$('#space') || document.hidden || !U.seen || document.body.classList.contains('lock')) { U.last = 0; return; }
  const dt = U.last ? Math.min(60, t - U.last) : 16, turning = !stillness.matches && !U.sel && !U.drag && !$('#sheet').open, busy = U.drag || U.to !== null || Math.abs(U.v) > .00002 || U.born;
  if (!busy && turning && U.last && t - U.last < 32) return kick(); // slow drift only needs 30 frames a second
  U.last = t;
  if (U.to !== null) { const d = U.to - U.rot; U.rot += d * Math.min(1, dt / 90); if (Math.abs(d) < .003) { U.rot = U.to; U.to = null; } }
  else if (!U.drag) { U.rot += U.v * dt; U.v *= .95 ** (dt / 16); if (turning) U.rot += dt * .000028; }
  if (U.born && t > U.born.t + 500) U.born = null;
  drawSpace(t);
  if (busy || turning) kick(); else U.last = 0;
}
let spaceSize, spaceSeen;
function mountSpace() {
  spaceSize?.disconnect(); spaceSeen?.disconnect(); const c = $('#space'); if (!c) return;
  WHITE ||= glow('190,214,255'); GOLD ||= glow('255,190,70'); U.rot ??= Math.PI / 2 - yearAngle(key(today())); U.seen = true; U.drag = null;
  (spaceSize = new ResizeObserver(() => { drawSpace(performance.now()); kick(); })).observe(c);
  (spaceSeen = new IntersectionObserver(([e]) => { U.seen = e.isIntersecting; if (U.seen) kick(); })).observe(c);
  c.addEventListener('pointerdown', e => { U.drag = {x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false}; U.v = 0; U.to = null; try { c.setPointerCapture(e.pointerId); } catch {} });
  c.addEventListener('pointermove', e => {
    const d = U.drag; if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) < 7) return;
    if (d.moved) { const turn = -dx / geo().R; U.rot += turn; U.v = turn / Math.max(8, e.timeStamp - d.t); } d.moved = true; d.x = e.clientX; d.t = e.timeStamp; kick();
  });
  c.addEventListener('pointerup', e => {
    const d = U.drag; U.drag = null; if (!d) return; if (stillness.matches || e.timeStamp - d.t > 90) U.v = 0;
    if (!d.moved) {
      const b = c.getBoundingClientRect(), g = geo(), px = e.clientX - b.left, py = e.clientY - b.top; let hit = null, near2 = 26;
      for (const s of U.stars) if (fits(s)) { const p = place(s, g), q = Math.hypot(p.x - px, p.y - py) - p.z; if (q < near2) { near2 = q; hit = s.id; } }
      pickStar(hit);
    }
    kick();
  });
  c.addEventListener('pointercancel', () => { U.drag = null; kick(); });
  $('#starlist')?.addEventListener('toggle', e => { const box = e.target.querySelector('div'); if (e.target.open && !box.firstChild) box.innerHTML = [...U.stars].reverse().map(s => { const inside = `<span><b>${s.name}</b><small>${nice_date(s.date, {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'})}${s.rec ? `, ${many(s.rec, 'record')}` : ''}</small></span><span class="r">${s.mins} min</span>`; return s.i === undefined ? `<div class="histrow">${inside}</div>` : `<button class="histrow" data-hist="${s.i}">${inside}</button>`; }).join(''); });
  drawSpace(performance.now()); kick();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
$('#sheet').addEventListener('close', () => { if ($('#space')) kick(); });
/* After a workout: open the universe on the newest star and hand back where it sits on screen. */
function landStar() {
  U.filter = 'All'; tab = 'me'; render(); const s = U.stars.find(s => s.i === S.hist.length - 1), c = $('#space'); pickStar(s.id, 'now');
  $('#universe').scrollIntoView({block: 'start'}); scrollBy(0, -16);
  if (!stillness.matches) U.born = {id: s.id, t: performance.now() + 780};
  const p = place(s, geo()), b = c.getBoundingClientRect(); return {x: b.left + p.x, y: b.top + p.y};
}

/* ---------- the Me page ---------- */
const FACE = 'daily-moves-face';
function whoCard() {
  const face = localStorage.getItem(FACE), n = U.stars.length, lb = S.hist.reduce((a, h) => a + moved(h), 0), sets = S.hist.reduce((a, h) => a + setsIn(h).length, 0), recs = S.hist.reduce((a, h) => a + (h.recs?.length || 0), 0), first = U.stars[0];
  return `<section class="card full"><div class="who"><span class="face" ${face ? `style="background-image:url(${face})"` : ''}>${face ? '' : S.name ? esc([...S.name][0].toUpperCase()) : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/></svg>'}</span><div><div class="title">${S.name ? esc(S.name) : 'You'}</div><span class="soft">${first ? `Training since ${nice_date(first.date, {month: 'long', day: 'numeric', year: 'numeric'})}` : 'Your first workout starts the count'}</span></div><button class="text" data-who>${S.name || face ? 'Edit' : 'Add name'}</button></div>
    <div class="big lbs">${lb.toLocaleString()}<small>lb moved</small></div><div class="stats four"><div><b>${n.toLocaleString()}</b><span>${n === 1 ? 'workout' : 'workouts'}</span></div><div><b>${sets.toLocaleString()}</b><span>${sets === 1 ? 'set' : 'sets'}</span></div><div><b>${recs}</b><span>${recs === 1 ? 'record' : 'records'}</span></div><div><b>${streak()}</b><span>${streak() === 1 ? 'day' : 'days'} in a row</span></div></div></section>`;
}
function whoSheet(name = S.name) {
  const face = localStorage.getItem(FACE);
  $('#sheet').innerHTML = `<form id="who"><h1>About you</h1><label for="w-name">Name</label><input id="w-name" maxlength="24" autocomplete="off" value="${esc(name)}"><input id="face" type="file" accept="image/*" hidden><label>Photo</label><div class="who">${face ? `<span class="face" style="background-image:url(${face})"></span>` : ''}<button type="button" class="btn grow" data-face="pick">${face ? 'Change photo' : 'Choose a photo'}</button>${face ? '<button type="button" class="btn" data-face="clear">Remove</button>' : ''}</div><p class="soft small" style="margin-top:10px">Both stay on this phone.</p><button class="btn main wide">Save</button><button type="button" class="btn wide" data-close>Cancel</button></form>`;
  if (!$('#sheet').open) $('#sheet').showModal();
}
async function setFace(file) {
  try {
    const img = await createImageBitmap(file), n = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 256, 256); localStorage.setItem(FACE, c.toDataURL('image/jpeg', .85)); whoSheet($('#w-name').value); render();
  } catch { toast("Couldn't use that photo. Try another one."); }
}
function meView() {
  const photo = localStorage.getItem('daily-moves-photo'), uni = universeCard();
  return `${pageTop(HEAD.me())}<div class="cards">${whoCard()}${uni}
    <section class="card"><h2>Reminders</h2><p class="soft">Puts your schedule in your phone's calendar with an alert for each item, so you get reminded even when this app is closed.</p>
    <button class="btn main wide" data-ics>Add reminders to my calendar</button><p class="soft small" style="margin-top:12px">If you change your schedule later, delete the old calendar events and add them again. Putting them in their own calendar makes that easy.</p></section>
    <section class="card"><h2>Background</h2><p class="soft">${photo ? "You're using your own photo." : 'The mountains follow your day, from sunrise at wake-up to stars at lights out.'}</p><input id="photo" type="file" accept="image/*" hidden><button class="btn wide" data-photo="pick">${photo ? 'Choose a different photo' : 'Use my own photo'}</button>${photo ? '<button class="btn wide" data-photo="clear">Back to the mountains</button>' : ''}</section>
    <section class="card"><h2>Your routine</h2><p class="soft">Rebuilding replaces your schedule, including your own edits. Your progress stays.</p>${setupForm()}</section>
    ${dataCard()}</div>`;
}
HEAD.me = () => {
  const all = allStars(), n = all.length, last = all.at(-1), hi = S.name ? `, ${S.name}` : '', gap = last ? -daysTo(last.date) : 0, next = [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000].find(m => m >= n);
  if (!n) return S.name ? `Welcome, ${S.name}. Add your first star.` : 'Log your first workout.';
  if (n === 1) return `One workout in${hi}.`;
  if (gap >= 5) return `${gap} days since your last star.`;
  if (last.rec && gap <= 1) return `New record${last.rec > 1 ? 's' : ''}${hi}. Look for the gold star.`;
  if (next === n) return `${n} workouts${hi}. That's a milestone.`;
  if (next && next - n <= 3) return `${many(next - n, 'more workout')} to reach ${next}.`;
  if (streak() >= 5) return `${streak()} days in a row${hi}.`;
  return `${n} workouts and counting.`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.uf) { U.filter = d.uf; U.sel = null; document.querySelectorAll('[data-uf]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#star').innerHTML = starCard(); kick(); }
  else if (d.ustep) {
    const list = U.stars.filter(fits), at = list.findIndex(s => s.id === U.sel), i = d.ustep === '0' || at < 0 ? list.length - 1 : Math.max(0, Math.min(list.length - 1, at + +d.ustep));
    if (i === at) toast(i ? 'That is your newest one' : 'That is your first one'); pickStar(list[i].id, true); $(`#star [data-ustep="${d.ustep}"]`)?.focus({preventScroll: true});
  }
  else if ('who' in d) whoSheet();
  else if (d.face === 'pick') $('#face').click();
  else if (d.face === 'clear') { localStorage.removeItem(FACE); whoSheet($('#w-name').value); render(); }
});
document.addEventListener('change', e => { if (e.target.id === 'face' && e.target.files[0]) setFace(e.target.files[0]); });
document.addEventListener('submit', e => { if (e.target.id === 'who') { S.name = $('#w-name').value.trim(); save(); $('#sheet').close(); render(); } });
