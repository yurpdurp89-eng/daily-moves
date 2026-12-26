'use strict';
/* ---------- backup and restore ----------
   A backup is one file with everything in it. A restored file is never trusted as it is:
   clean() builds fresh data from it, field by field, and leaves out anything the app wouldn't have written. */
const UNDO = 'daily-moves-undo', FORMAT = 1;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), list = v => Array.isArray(v) ? v : [];
const okNum = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, okInt = (v, lo, hi) => okNum(v, lo, hi) && Number.isInteger(v);
const okDate = v => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !isNaN(day(v)) && key(day(v)) === v;
const okWork = v => okInt(v, 1, 1e9) && Object.hasOwn(PLAN, v), okId = v => typeof v === 'string' && /^\w{1,40}$/.test(v), text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const okImage = v => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v) ? v : null;
const BIG = 1e6, LIFTS = new Set(allLifts.map(x => x.name)), UNIT = Object.fromEntries([...allLifts.map(x => [x.name, unitOf(x)]), ...Object.values(PLAN).map(p => [p.fin.name, p.fin.unit])]);

const okDays = v => [...new Set(list(v))].filter(x => okInt(x, 0, 6));
function cleanSetup(s) {
  const time = v => okInt(v, 0, 1439), base = {wake: s.wake, bed: s.bed, at: s.at, sat: s.sat};
  if (!Object.hasOwn(PLANS, s.plan)) return upgrade(base);
  const days = okDays(s.days), week = Object.fromEntries(Object.entries(isObj(s.week) ? s.week : {}).filter(([d, w]) => days.includes(+d) && okWork(w)));
  return {...SETUP, ...base, plan: s.plan, days, week: {...weekFor(s.plan, days), ...week}, level: s.level === 'easy' ? 'easy' : 'regular', len: LENGTHS.includes(s.len) ? s.len : 0, gym: text(s.gym, 30),
    work: isObj(s.work) && time(s.work.from) && time(s.work.to) ? {from: s.work.from, to: s.work.to, days: okDays(s.work.days)} : null,
    fixed: list(s.fixed).filter(f => isObj(f) && text(f.title, 40).trim() && time(f.t) && okInt(f.mins, 5, 600) && okInt(f.go, 0, 180)).slice(0, 10).map(f => ({title: text(f.title, 40), days: okDays(f.days), t: f.t, mins: f.mins, go: f.go}))};
}
const ticks = (o, ok) => Object.fromEntries(Object.keys(o).filter(k => ok.test(k) && o[k]).slice(0, 20).map(k => [k, 1]));
function clean(d) {
  let skipped = 0;
  const keep = (rows, f) => list(rows).map(r => { const x = isObj(r) ? f(r) : null; if (!x) skipped++; return x; }).filter(Boolean);
  const byKey = (o, ok, f) => { const out = {}; for (const [k, v] of Object.entries(isObj(o) ? o : {})) { const x = ok(k) ? f(v) : undefined; if (x === undefined) skipped++; else out[k] = x; } return out; };
  const own = keep(d.own || [], cleanOwn); own.forEach(o => PLAN[o.id] || joinPlan(o)); // before anything that points at them
  const s = isObj(d.setup) ? d.setup : {}, time = v => okInt(v, 0, 1439);
  if (!['wake', 'bed', 'at', 'sat'].every(k => time(s[k]))) return null;
  const goal = g => {
    if (!isObj(g) || !okDate(g.set) || (g.by && !okDate(g.by))) return null;
    const base = {type: g.type, by: g.by || '', set: g.set};
    if (g.type === 'date') return g.by && text(g.title, 40) ? {...base, title: text(g.title, 40)} : null;
    if (!okNum(g.to, 0, BIG) || !okNum(g.from, 0, BIG) || g.to <= g.from) return null;
    return g.type === 'lift' && LIFTS.has(g.name) ? {...base, to: g.to, from: g.from, name: g.name} : g.type === 'score' && okWork(g.day) ? {...base, to: g.to, from: g.from, day: g.day} : null;
  };
  const active = a => {
    if (!isObj(a) || !okWork(a.day) || !okDate(a.date) || !okNum(a.start, 0, 1e14)) return null;
    const n = list(a.sets).length, val = v => v === '' || (/^\d{1,6}(\.\d+)?$/.test(v) && ['string', 'number'].includes(typeof v));
    if (!okInt(a.i, 0, n) || !n || n > PLAN[a.day].ex.length || !a.sets.every(l => list(l).length && l.every(o => isObj(o) && val(o.w) && val(o.r)))) return null;
    return {day: a.day, ...(okId(a.forId) && {forId: a.forId}), date: a.date, start: a.start, i: a.i, easy: !!a.easy, ...(a.short === true && {short: true}), score: val(a.score) ? a.score : '', sets: a.sets.map(l => l.map(o => ({w: o.w, r: o.r, ok: !!o.ok}))),
      ...(isObj(a.flash) && {flash: Object.fromEntries(Object.entries(a.flash).filter(([k, v]) => LIFTS.has(k) && okNum(v, 0, BIG)))})};
  };
  const data = {
    setup: cleanSetup(s), own,
    items: keep(d.items, i => okId(i.id) && text(i.title, 60).trim() && time(i.t) && okInt(i.mins, 1, 600) && Object.hasOwn(KINDS, i.kind) && list(i.days).every(x => okInt(x, 0, 6)) ? {id: i.id, t: i.t, title: text(i.title, 60), kind: i.kind, mins: i.mins, routine: Object.hasOwn(ROUTINES, i.routine) ? i.routine : '', days: [...new Set(list(i.days))], remind: !!i.remind, ...(okWork(i.gym) && {gym: i.gym})} : null),
    log: byKey(d.log, okDate, v => isObj(v) ? {done: byKey(v.done, okId, x => x ? 1 : undefined), mins: byKey(v.mins, okId, x => okNum(x, 0, 1440) ? x : undefined), ...(v.habit && {habit: 1}), ...(isObj(v.hab) && {hab: ticks(v.hab, /^h\w{1,39}$/)}), ...(isObj(v.eat) && {eat: ticks(v.eat, /^[bld][pvw]$/)}), ...(text(v.note, 140).trim() && {note: text(v.note, 140)}), ...(Object.hasOwn(REASONS, v.skip) && {skip: v.skip})} : undefined),
    hist: keep(d.hist, h => {
      if (!okDate(h.date) || !okWork(h.day) || !okNum(h.mins, 0, 1440) || !isObj(h.sets)) return null;
      const sets = byKey(h.sets, k => LIFTS.has(k), l => list(l).length && l.every(p => list(p).length === 2 && p.every(n => okNum(n, 0, BIG))) ? l.map(p => [p[0], p[1]]) : undefined);
      return {date: h.date, day: h.day, easy: !!h.easy, mins: h.mins, score: okNum(h.score, 0, BIG) ? h.score : 0, sets, recs: keep(h.recs || [], r => Object.hasOwn(UNIT, r.name) && okNum(r.old, 0, BIG) && okNum(r.now, 0, BIG) ? {name: r.name, old: r.old, now: r.now, unit: UNIT[r.name]} : null)};
    }),
    active: active(d.active),
    check: byKey(d.check, okDate, c => isObj(c) && okNum(c.sleep, 0, 14) && ['sore', 'energy', 'stress'].every(k => okInt(c[k], 0, 4)) ? {sleep: c.sleep, sore: c.sore, energy: c.energy, stress: c.stress} : undefined),
    weight: byKey(d.weight, okDate, v => okNum(v, 1, 1500) ? v : undefined),
    habit: text(d.habit, 40), why: text(d.why, 120), ifs: Object.fromEntries(IFS.filter(k => isObj(d.ifs) && text(d.ifs[k], 100).trim()).map(k => [k, text(d.ifs[k], 100)])),
    habits: keep(d.habits || [], h => okId(h.id) && h.id[0] === 'h' && text(h.name, 40).trim() ? {id: h.id, name: text(h.name, 40), cue: text(h.cue, 40)} : null).slice(0, 3),
    shifts: keep(d.shifts || [], s => okId(s.id) && okDate(s.from) && okDate(s.to) && time(s.t) ? {id: s.id, from: s.from, to: s.to, t: s.t} : null).slice(-90),
    reviews: byKey(d.reviews, okDate, r => isObj(r) && Object.hasOwn(HARD, r.hard) ? {hard: r.hard, good: text(r.good, 200)} : undefined),
    path: byKey(d.path, k => /^\d$/.test(k), v => okDate(v) ? v : undefined), hush: byKey(d.hush, k => /^(back|review|why|path)$/.test(k), v => okDate(v) ? v : undefined), start: okDate(d.start) ? key(monday(day(d.start))) : '', goal: goal(d.goal),
    wins: keep(d.wins, g => { const x = goal(g); return x && okDate(g.done) ? {...x, done: g.done} : null; }),
    home: keep(d.home, h => okDate(h.date) && Object.hasOwn(ROUTINES, h.id) && okNum(h.mins, 0, 1440) ? {date: h.date, id: h.id, mins: h.mins} : null),
    name: text(d.name, 24), ready: true, v: VERSION, backup: isObj(d.backup) && okDate(d.backup.d) && okInt(d.backup.n, 0, BIG) ? {d: d.backup.d, n: d.backup.n} : null,
    apps: keep(d.apps || [], cleanApp), nums: byKey(d.nums, okDate, cleanNums)
  };
  if (!Array.isArray(d.items) || !Array.isArray(d.hist) || (d.items.length && !data.items.length)) return null;
  if (!data.start) data.start = key(monday(today()));
  oldHabit(data); if (d.goal && !data.goal) skipped++; if (d.active && !data.active) skipped++;
  return {data, skipped};
}
/* Text from a file in, checked backup out. Throws a plain sentence when the file is no good. */
function openBackup(raw) {
  let f; try { f = JSON.parse(raw); } catch { throw "That file isn't a Daily Moves backup, or it got damaged."; }
  if (!isObj(f) || f.app !== 'daily-moves' || !isObj(f.data)) throw "That file isn't a Daily Moves backup.";
  if (f.format > FORMAT || f.data.v > VERSION) throw 'That backup is from a newer version of the app. Update this one first.';
  const c = clean(f.data); if (!c) throw 'That backup is damaged, so nothing was changed.';
  return {...c, made: isNaN(Date.parse(f.made)) ? null : new Date(f.made), face: okImage(f.face), photo: okImage(f.photo)};
}
const pack = () => JSON.stringify({app: 'daily-moves', format: FORMAT, made: new Date().toISOString(), data: S, face: localStorage.getItem(FACE), photo: localStorage.getItem(PHOTO)});

async function saveBackup() {
  const was = S.backup; S.backup = {d: key(today()), n: S.hist.length + S.home.length};
  const sent = await sendFile(new File([pack()], `daily-moves-${key(new Date())}.json`, {type: 'application/json'}), 'Backup saved to your downloads');
  if (!sent) { S.backup = was; return; }
  save(); render();
}

/* ---------- restoring ---------- */
let incoming = null;
async function pickBackup(file) {
  try { if (file.size > 2e7) throw "That file is too big to be a backup."; incoming = openBackup(await file.text()); restoreSheet(); }
  catch (e) { toast(typeof e === 'string' ? e : "Couldn't read that file."); }
}
const facts = s => { const h = s.hist.map(x => x.date).sort(); return [['Workouts', s.hist.length + s.home.length], ['Last gym day', h.length ? nice_date(h.at(-1), {month: 'short', day: 'numeric', year: 'numeric'}) : 'None'], ['Check-ins', Object.keys(s.check).length], ['Schedule items', s.items.length]]; };
function restoreSheet(undo) {
  const b = incoming, now = facts(S), sig = h => JSON.stringify([h.date, h.day, h.id, h.mins, h.sets]), has = new Set([...b.data.hist, ...b.data.home].map(sig)), lost = [...S.hist, ...S.home].filter(h => !has.has(sig(h))).length;
  $('#sheet').innerHTML = `<h1>${undo ? 'Go back to before?' : 'Restore this backup?'}</h1><p class="soft">${undo ? 'This is what the app had before your last restore.' : b.made ? `Saved ${nice_date(b.made, {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'})}.` : 'The file has no save date.'}</p>
    <div class="nums compare"><table><thead><tr><th scope="col"></th><th scope="col">${undo ? 'Before' : 'Backup'}</th>${S.ready ? '<th scope="col">Now</th>' : ''}</tr></thead><tbody>${facts(b.data).map(([n, v], i) => `<tr><th scope="row">${n}</th><td>${v}</td>${S.ready ? `<td>${now[i][1]}</td>` : ''}</tr>`).join('')}</tbody></table></div>
    ${b.skipped ? `<p><b>${b.skipped === 1 ? "1 entry in the file can't be read" : `${b.skipped} entries in the file can't be read`}</b> and will be left out.</p>` : ''}
    ${lost ? `<p class="warnline"><b>${many(lost, 'workout')} here ${lost === 1 ? "isn't" : "aren't"} in ${undo ? 'that copy' : 'the backup'}.</b> Restoring removes ${lost === 1 ? 'it' : 'them'}.</p>` : ''}
    <p class="soft">${S.ready ? 'This replaces everything in the app now: schedule, workouts, check-ins, goals and photos.' : 'This brings back your schedule, workouts, check-ins, goals and photos.'}</p>
    <button class="btn main wide" data-restore="yes">${undo ? 'Go back' : S.ready ? 'Replace with the backup' : 'Restore'}</button><button class="btn wide" data-close>Cancel</button>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
/* All or nothing: if the phone runs out of room, the old data goes straight back. */
function restore() {
  const b = incoming, keys = [KEY, FACE, PHOTO], had = S.ready, undo = had && pack(), oldUndo = localStorage.getItem(UNDO), old = keys.map(k => localStorage.getItem(k));
  const put = vals => { keys.forEach(k => localStorage.removeItem(k)); keys.forEach((k, i) => { if (vals[i] !== null) localStorage.setItem(k, vals[i]); }); };
  try { localStorage.removeItem(UNDO); put([JSON.stringify(b.data), b.face, b.photo]); }
  catch { put(old); try { if (oldUndo) localStorage.setItem(UNDO, oldUndo); } catch {} return toast('Not enough room, so nothing was changed.'); }
  let kept = false; try { if (undo) { localStorage.setItem(UNDO, undo); kept = true; } } catch {}
  S = {...BLANK(), ...b.data}; joinOwn(); incoming = null; draft = null; picked = null; showAll = false; gd = null; U.sel = null; U.filter = 'All'; sd = null; tab = 'today';
  navigator.storage?.persist?.(); $('#sheet').close(); updateScene(true); render(); scrollTo(0, 0); toast(kept ? 'Restored. You can undo it on the Me page.' : 'Your backup is restored');
}
const restoreButton = () => '<input id="restore" type="file" accept=".json,application/json,text/plain" hidden><button type="button" class="btn wide" data-restore="pick">Restore from a backup</button>';
function dataCard() {
  const n = S.backup ? S.hist.length + S.home.length - S.backup.n : 0, ago = S.backup ? -daysTo(S.backup.d) : 0;
  return `<section class="card"><h2>Backup</h2><p class="soft">Your data is only on this device. Clearing your browser data or losing it erases everything, so save a copy now and then. Keep the file private, because it has all your check-ins and photos.</p>
    <p>${S.backup ? `<b>Last backup:</b> ${ago <= 0 ? 'today' : ago === 1 ? 'yesterday' : `${ago} days ago`}${n > 0 ? `, ${many(n, 'workout')} since` : ''}.` : '<b>No backup yet.</b>'}</p>
    <button class="btn main wide" data-backup>Save a backup</button>${restoreButton()}${localStorage.getItem(UNDO) ? '<button class="text undo" data-restore="undo">Undo my last restore</button>' : ''}</section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('backup' in d) saveBackup();
  else if (d.restore === 'pick') $('#restore').click();
  else if (d.restore === 'yes') restore();
  else if (d.restore === 'undo') { try { incoming = openBackup(localStorage.getItem(UNDO)); restoreSheet(true); } catch (x) { toast(typeof x === 'string' ? x : "Couldn't undo that."); } }
});
document.addEventListener('change', e => { if (e.target.id === 'restore' && e.target.files[0]) { pickBackup(e.target.files[0]); e.target.value = ''; } });
/* Same app open twice: pick up what the other one saved instead of writing over it. */
addEventListener('storage', e => { if (e.key === KEY && e.newValue && $('#gym').hidden && !P) { S = {...BLANK(), ...JSON.parse(e.newValue)}; S.setup = upgrade(S.setup); oldHabit(S); joinOwn(); if (checkOf(today())) draft = null; if (!$('#sheet').open) render(); } });
