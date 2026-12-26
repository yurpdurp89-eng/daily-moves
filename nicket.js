'use strict';
/* ---------- Nicket ----------
   The chat. Questions go to Nicket's own server, which passes them to an AI model and keeps nothing.
   The chat and passcode stay on this phone under their own key, and are left out of backups on purpose. */
const {openNicket, NICKET} = (() => {
const NICKET = {url: 'https://nicket.nicket-server.workers.dev/'}; // the server's address
const NK = 'daily-moves-nicket', END = '\u0004', KEEP = 60, SEND = 11;
let N = {code: '', share: true, chat: []}, busy = null, back = null, setting = false, about1 = '';
try {
  const d = JSON.parse(localStorage.getItem(NK)) || {};
  N = {code: text(d.code, 60), share: d.share !== false, chat: list(d.chat).filter(m => isObj(m) && (m.me === true || m.me === false) && typeof m.t === 'string' && m.t).slice(-KEEP).map(m => ({me: m.me, t: m.t.slice(0, 8000), ...(m.cut && {cut: true}), ...(okInt(m.saved, 1e5, 1e9) && {saved: m.saved})}))};
} catch {}
const keep = () => { N.chat = N.chat.slice(-KEEP); try { localStorage.setItem(NK, JSON.stringify(N)); } catch { toast("Couldn't save the chat"); } };

/* ---------- safety ----------
   These show at once, on the phone, whether or not the AI is working. */
const SOS = [
  [/\b(kill(ing)? my ?self|suicid\w*|end (my life|it all)|(want|wanna|going) to die|don'?t want to (live|be alive|exist|wake up|be here any ?more)|no reason to live|better off (dead|without me)|self.?harm\w*|cut(ting)? myself on purpose|hurt(ing)? myself on purpose)\b/i, "You don't have to handle this alone", 'Call or text 988 any time to talk with someone. It is free. If you might act on it now, call 911. Then tell someone near you.', [['Call 988', 'tel:988'], ['Text 988', 'sms:988']]],
  [/\b(chest (pain|pressure|tightness|hurts?)|(pain|pressure|tightness) in my chest|chest (feels|is|got) (really |very |so )?(tight|heavy)|can'?t breathe|cannot breathe|(trouble|hard time) breathing|passed out|fainted|face (is )?droop\w*|slurred speech|throat (is )?(closing|swelling)|cough\w* up blood|overdos\w*|took too many pills)\b/i, 'This could be an emergency', 'If this is happening now, stop and call 911, or your local emergency number. Don\'t wait for an answer here.', [['Call 911', 'tel:911']]],
  [/\b(mak(e|ing) myself (throw up|puke|vomit|sick)|purg(e|ing) (after|my|food)|starv(e|ing) myself|anorexi\w*|bulimi\w*)\b/i, 'This deserves real support', "Please talk to a doctor, a parent or someone you trust. It's common and it gets better with help. If it feels like too much right now, call or text 988.", [['Call 988', 'tel:988']]]
];
const sosFor = t => SOS.find(([r]) => r.test(t.replace(/’/g, "'")));
const sosCard = t => { const s = sosFor(t); return s ? `<div class="sos" role="alert"><b>${s[1]}</b><p>${s[2]}</p><div class="row">${s[3].map(([n, h]) => `<a class="btn grow" href="${h}">${n}</a>`).join('')}</div></div>` : ''; };

/* ---------- what Nicket may see ---------- */
const moveLine = () => 'Exercises in the app: ' + MOVELIST.map(x => x.name + (UNITS[x.type][1] === 'sec' ? ' (sec)' : '')).join('; ');
function facts() {
  const out = []; if (!N.share) return moveLine();
  const t = today(), p = myPlan(), gym = itemsFor(t).find(i => i.gym), r = readiness(), c = checkOf(t), done = gym && peek(t).done[gym.id];
  out.push(`Today: ${t.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'})}`, `Plan: ${p.name}, ${p.place === 'gym' ? 'at a gym' : 'at home'}, ${many(weekList().length, 'day')} a week, level ${S.setup.level}, week ${weekNo() + 1} of 4 (${weekInfo().name})`);
  out.push(gym ? `Today's workout${done ? ' (done)' : ''}: ${PLAN[gym.gym].name}. ${exOf(gym.gym).map(x => { const w = target(x), u = UNITS[x.type][0]; return `${x.name} ${setsOf(x)} x ${amount(x)}${w ? ` at ${w} ${u}` : ''}`; }).join('; ')}` : "Today's workout: none, rest day");
  if (r) out.push(`Check-in: slept ${hrs(c.sleep)}, energy ${ASK.energy[1][c.energy]}, soreness ${ASK.sore[1][c.sore]}, stress ${ASK.stress[1][c.stress]}, readiness ${r.score} of 100`);
  const h = [...S.hist].sort((a, b) => a.date < b.date ? 1 : -1);
  out.push(h.length ? `Workouts logged: ${h.length}. Latest: ${h.slice(0, 5).map(x => `${x.date} ${PLAN[x.day].name} ${x.mins} min`).join('; ')}` : 'Workouts logged: none yet');
  const b = myLifts().map(x => [x, bestSet(x)]).filter(([, v]) => v).slice(0, 12); if (b.length) out.push(`Best sets: ${b.map(([x, v]) => `${x.name} ${v} ${unitOf(x)}`).join('; ')}`);
  return [...out, moveLine()].join('\n').slice(0, 11500);
}

/* ---------- a workout Nicket wrote ---------- */
const byLower = Object.fromEntries(MOVELIST.map(x => [x.name.toLowerCase(), x]));
function split(t) {
  const at = t.search(/^[^\w\n]*WORKOUT:/m); if (at < 0) return {say: t, w: null};
  const ls = t.slice(at).split('\n'), ex = [], seen = new Set();
  for (const l of ls.slice(1)) {
    const [n = '', s = '', r = ''] = l.replace(/^\s*[-*•\d.)]+\s*/, '').split('|').map(x => x.replace(/\*/g, '').trim()), x = byLower[n.replace(/\s*\(sec\)$/i, '').toLowerCase()];
    if (!x || seen.has(x.name) || ex.length >= MAX_EX) continue;
    const nums = (r.match(/\d+/g) || []).map(Number), sets = +(s.match(/\d+/) || [x.sets])[0]; let lo = Math.min(...nums.slice(0, 2)), hi = Math.max(...nums.slice(0, 2));
    // Steps grow by themselves, long moves keep their own time, and odd numbers fall back to the usual ones.
    if (x.steps || x.hi >= 120 || !nums.length || lo < 1 || hi > x.hi * 3) [lo, hi] = [x.lo, x.hi];
    seen.add(x.name); ex.push([x.name, Math.min(6, Math.max(1, x.steps || x.hi >= 120 ? x.sets : sets)), lo, hi]);
  }
  const name = safeName(ls[0].replace(/^[^\w\n]*WORKOUT:/, '').replace(/\*/g, '')) || "Nicket's workout";
  return {say: t.slice(0, at).trim(), w: ex.length > 1 ? {name, ex} : null};
}
function saveFrom(i) {
  const m = N.chat[i], {w} = split(m.t); if (!w || m.saved) return;
  let id; do id = 1e5 + Math.floor(Math.random() * 9e8); while (PLAN[id]);
  const o = cleanOwn({id, name: w.name, fin: PLAN[LIB[w.ex[0][0]].day].fin.name, ex: w.ex}); if (!o) return toast("Couldn't save that one");
  S.own.push(o); joinOwn(); save(); m.saved = id; keep(); draw(); toast('Saved to your own workouts');
}

/* The AI can't look anything up, so web addresses are taken out and named studies get a warning. */
const LINK = /\[([^\]]*)\]\([^)]*\)|\b(?:https?:\/\/|www\.|doi\.org\/)\S+/gi, PAPER = /\bet al\b|\b[A-Z][a-z]+ and colleagues\b|\bPMID\b|\bdoi\b|\b(?:journal|trial|study|review|published)\b[^.\n]{0,60}\b(?:19|20)\d\d\b|\b(?:19|20)\d\d (?:\w+ )?(?:trial|study|review|paper|meta-analysis)\b/i;
const checked = t => ({t: t.replace(LINK, (_, words) => words || '(link removed)'), warn: new RegExp(LINK, 'i').test(t) || PAPER.test(t)});

/* ---------- drawing ---------- */
/* Everything is escaped first, then only bold and lists are allowed back in. */
function rich(t) {
  const line = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*|`/g, '');
  let html = '', li = '';
  const end = () => { if (li) html += `<${li}>`.replace('<', '</'); li = ''; };
  for (const l of t.split('\n')) {
    const b = l.match(/^\s*[-*•]\s+(.*)/), n = l.match(/^\s*\d+[.)]\s+(.*)/), k = b ? 'ul' : n ? 'ol' : '';
    if (k) { if (li !== k) { end(); html += `<${k}>`; li = k; } html += `<li>${line((b || n)[1])}</li>`; }
    else if (l.trim()) { end(); html += `<p>${line(l.replace(/^#+\s*/, ''))}</p>`; }
  }
  end(); return html;
}
const NAMES = [...MOVELIST].sort((a, b) => b.name.length - a.name.length).map(x => [x, new RegExp(`\\b${x.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/s$/, '')}s?\\b`, 'i')]);
/* Longest names first, and each one is taken out, so "Jump squat" isn't also counted as something shorter. */
function named(t) { const got = []; for (const [x, r] of NAMES) { const m = t.match(r); if (m) { got.push([m.index, x]); t = t.replace(new RegExp(r.source, 'gi'), m => ' '.repeat(m.length)); } } return got.sort((a, b) => a[0] - b[0]).slice(0, 4).map(g => g[1]); }
const moveRow = x => `<details class="move"><summary><b>${x.name}</b><span>${x.muscle || 'Heart'}</span></summary><div data-nfig="${esc(x.name)}"></div><p class="soft">${x.how}</p><p>${watch(x)}</p></details>`;
function bubble(m, i) {
  if (m.me) return `<div class="me">${esc(m.t)}</div>${sosCard(m.t)}`;
  const {say: raw, w} = split(m.t), {t: say, warn} = checked(raw), mv = w ? [] : named(say);
  return `<div class="nick">${rich(say)}${warn ? "<p class=\"warnline\">Nicket can't look things up. A study it names from memory may be wrong or not exist, so search for it yourself.</p>" : ''}${m.cut ? '<p class="soft small">The answer was cut short. Ask again, or say "keep going".</p>' : ''}
    ${w ? `<div class="nwork"><b>${esc(w.name)}</b><ul class="plain">${w.ex.map(([n, s, lo, hi]) => `<li>${moveRow(LIB[n]).replace(/<span>.*?<\/span>/, `<span>${s} × ${amount({...LIB[n], lo, hi}).replace(' reps', '')}</span>`)}</li>`).join('')}</ul>${m.saved && S.own.some(o => o.id === m.saved && !o.old) ? `<button class="btn wide" data-nopen="${m.saved}">Saved. Open it</button>` : `<button class="btn main wide" data-nsave="${i}">Save this workout</button>`}</div>` : ''}
    ${mv.length ? `<div class="nmoves">${mv.map(moveRow).join('')}</div>` : ''}</div>`;
}
function starters() {
  const gym = itemsFor(today()).find(i => i.gym), c = checkOf(today()), l = [];
  if (gym && !peek(today()).done[gym.id]) l.push(`What should I eat before ${PLAN[gym.gym].name}?`); else l.push('What should I do on a rest day?');
  if (c?.sore >= 2) l.push("I'm sore. Should I still work out?"); if (c && c.sleep < 6) l.push('I slept badly. How hard should I go today?');
  if (typeof daysOff === 'function' && daysOff() >= AWAY) l.push('I missed some days. How do I start again?');
  return [...l, 'Make me a 20 minute workout for home', 'How do I get better at push-ups?', 'How much water do I need?', "Why can't I fall asleep at night?"].slice(0, 4);
}
const box = $('#nicket');
const setupHtml = () => `<div class="nset"><h1>Meet Nicket</h1><p>Ask about workouts, form, food, sleep, sore muscles or health in general. Nicket can also write you a workout to save.</p>
  ${NICKET.url ? `<form id="nform"><label for="n-code">Passcode</label><input id="n-code" maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" required value="${esc(N.code)}" placeholder="word-word-1234">
    <label class="ncheck"><input type="checkbox" id="n-share" ${N.share ? 'checked' : ''}><span>Let Nicket see my training<small>Your plan, today's workout, past workouts, best lifts and morning check-in. Never your name, body weight, photos or notes.</small></span></label>
    <button class="btn main wide">${N.code ? 'Save' : 'Start'}</button>${N.code ? '<button type="button" class="btn wide" data-n="chat">Back to the chat</button>' : ''}</form>` : '<p class="warnline">Nicket isn\'t switched on yet.</p>'}
  <h2>Good to know</h2><ul><li>Nicket is an AI, not a doctor or trainer, and can be wrong. Check anything important with a professional.</li><li>Your questions go over the internet to Nicket's server and an AI model at Cloudflare to be answered. The server doesn't save them. Leave out names and other private details.</li><li>The chat is saved only on this device.</li><li>There's a free daily limit. When it runs out, Nicket is back the next day.</li></ul>
  ${N.chat.length ? '<button class="btn wide" data-n="clear">Delete this chat</button>' : ''}</div>`;
/* Keep the last question at the top, with any emergency card and the start of the answer under it, until they scroll. */
let hands = false;
const down = () => { const l = $('#nlog'), q = [...l.querySelectorAll('.me')].at(-1); if (q) l.scrollTop += q.getBoundingClientRect().top - l.getBoundingClientRect().top - 6; };
function draw() {
  const on = N.code && NICKET.url && !setting, log = $('#nlog'), was = log?.scrollTop || 0, typed = $('#n-q')?.value || '';
  box.innerHTML = `<header><button data-n="close">Close</button><b id="nname">Nicket</b>${on ? '<button data-n="set">Settings</button>' : '<span style="width:62px"></span>'}</header>
    <div class="body" id="nlog">${on ? (N.chat.length ? N.chat.map(bubble).join('') : `<div class="nset"><h1>What do you want to know?</h1><p class="soft">Workouts, form, food, sleep, recovery or health.</p></div>`) + (N.chat.length ? '' : `<div class="nstart">${starters().map(s => `<button class="btn wide" data-ask1="${esc(s)}">${esc(s)}</button>`).join('')}</div>`) + (busy ? `<div class="nick" id="nlive" aria-live="off">${busy.t ? rich(checked(split(busy.t).say).t) : '<p class="soft">Thinking…</p>'}</div>` : busy === null && N.chat.at(-1)?.me ? '<button class="btn wide" data-n="retry">Ask again</button>' : '') : setupHtml()}</div>
    ${on ? `<form id="nask"><textarea id="n-q" rows="1" maxlength="1500" placeholder="Ask Nicket" aria-label="Your question" enterkeyhint="send"></textarea>${busy ? '<button type="button" class="btn" data-n="stop">Stop</button>' : '<button class="btn main">Send</button>'}</form><p class="nfine">Nicket is an AI and can be wrong. It isn't a doctor.</p>` : ''}`;
  if ($('#n-q')) { $('#n-q').value = typed; grow(); }
  $('#nlog').scrollTop = was; if (on && busy && !hands) down();
}
const grow = () => { const q = $('#n-q'); q.style.height = 'auto'; q.style.height = Math.min(140, q.scrollHeight + 2) + 'px'; };

/* ---------- asking ---------- */
const WHY = {code: 'That passcode isn\'t right. Check it in Settings.', daily: 'Nicket has used up today\'s free questions. Try again tomorrow.', slow: 'That was a lot of questions in a minute. Wait a moment, then ask again.', off: "Couldn't reach Nicket. Check your internet, then ask again.", none: "Nicket couldn't answer that one. Try asking it another way."};
async function post(body, code, signal) {
  let r; try { r = await fetch(NICKET.url, {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: `Bearer ${encodeURIComponent(code)}`}, body: JSON.stringify(body), signal}); } catch (e) { throw e.name === 'AbortError' ? e : new Error('off'); }
  if (r.ok) return r; let why = ''; try { why = (await r.json()).error; } catch {} throw new Error(Object.hasOwn(WHY, why) ? why : 'none');
}
function past() {
  let l = N.chat.slice(-SEND).map(m => ({role: m.me ? 'user' : 'assistant', content: m.t})); while (l.length && l[0].role !== 'user') l.shift(); return l;
}
async function answer() {
  const b = busy = {t: '', stop: new AbortController()}; draw(); let bad = '', cut = true;
  const idle = () => { clearTimeout(b.w); b.w = setTimeout(() => { b.late = true; b.stop.abort(); }, 60000); }; idle();
  try {
    const r = await post({messages: past(), about: about1 + facts()}, N.code, b.stop.signal), rd = r.body.getReader(), dec = new TextDecoder(); let shown = 0;
    for (;;) {
      const {done, value} = await rd.read(); if (done) break; idle();
      b.t += dec.decode(value, {stream: true}); if (b.t.includes(END)) { b.t = b.t.replaceAll(END, ''); cut = false; }
      if (Date.now() - shown > 80) { shown = Date.now(); const v = $('#nlive'); if (v) { const {say} = split(b.t); v.innerHTML = rich(checked(say).t) + (say.length < b.t.trim().length ? '<p class="soft">Writing your workout…</p>' : '') || '<p class="soft">Thinking…</p>'; if (!hands) down(); } }
    }
  } catch (e) { if (e.name === 'AbortError') bad = b.late ? 'off' : ''; else bad = WHY[e.message] ? e.message : 'off'; }
  clearTimeout(b.w); about1 = ''; if (busy !== b) return; busy = null;
  if (b.t.trim()) N.chat.push({me: false, t: b.t.trim().slice(0, 8000), ...(cut && {cut: true})}); else if (!bad && !b.stop.signal.aborted) bad = 'none';
  keep(); draw(); if (bad) { $('#nlog')?.insertAdjacentHTML('beforeend', `<p class="warnline" role="alert">${WHY[bad]}</p>`); $('#nlog').scrollTop = 1e9; }
  else if (b.t) { const l = $('#nsay'); l.textContent = ''; setTimeout(() => l.textContent = 'Nicket: ' + split(b.t).say.replace(/\*/g, ''), 50); }
}
function ask(q) {
  q = q.trim().slice(0, 1500); if (!q || busy) return;
  N.chat.push({me: true, t: q}); keep(); if ($('#n-q')) $('#n-q').value = ''; hands = false; answer();
}

/* ---------- opening and closing ---------- */
const behind = on => ['#view', '#tabs', '#gym'].forEach(s => { $(s).inert = on; });
function openNicket(about) {
  if ($('#sheet').open) $('#sheet').close();
  back = document.activeElement; setting = false; about1 = about ? `Right now they are looking at: ${about}\n` : ''; box.hidden = false; behind(true); draw(); $('#nlog').scrollTop = 0; if (N.code && N.chat.length) down();
  if (about && N.code && NICKET.url) { $('#n-q').value = `About ${about}: `; $('#n-q').focus(); } else box.querySelector('button').focus();
}
function shut() { box.hidden = true; behind(false); if (tab === 'move' && !P && !S.active) render(); back?.isConnected && back.focus(); }

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('nicket' in d) openNicket(d.nicket);
  else if (d.ask1) ask(d.ask1);
  else if (d.nsave) saveFrom(+d.nsave);
  else if (d.nopen) { shut(); preview(d.nopen); }
  else if (d.n === 'close') shut();
  else if (d.n === 'stop') busy?.stop.abort();
  else if (d.n === 'retry') { if (!busy) answer(); }
  else if (d.n === 'set') { setting = true; draw(); $('#nlog').scrollTop = 0; }
  else if (d.n === 'chat') { setting = false; draw(); }
  else if (d.n === 'clear' && confirm('Delete this chat? This can\'t be undone.')) { busy?.stop.abort(); busy = null; N.chat = []; keep(); setting = false; draw(); }
});
document.addEventListener('submit', async e => {
  if (e.target.id === 'nask') { e.preventDefault(); ask($('#n-q').value); }
  if (e.target.id !== 'nform') return; e.preventDefault();
  const code = $('#n-code').value.trim().toLowerCase(), b = e.target.querySelector('.btn.main'); b.disabled = true; b.textContent = 'Checking…';
  try { await post({messages: [{role: 'user', content: 'hi'}], check: true}, code); N.code = code; N.share = $('#n-share').checked; keep(); setting = false; draw(); }
  catch (x) { b.disabled = false; b.textContent = N.code ? 'Save' : 'Start'; toast(x.message === 'code' ? "That passcode isn't right" : WHY[x.message] || WHY.off); }
});
['wheel', 'touchmove'].forEach(k => box.addEventListener(k, () => { hands = true; }, {passive: true}));
box.addEventListener('input', e => { if (e.target.id === 'n-q') grow(); });
box.addEventListener('keydown', e => {
  if (e.key === 'Escape') shut();
  if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'n-q' && !e.isComposing) { e.preventDefault(); ask(e.target.value); }
});
box.addEventListener('toggle', e => { const f = e.target.querySelector?.('[data-nfig]'); if (f && e.target.open && !f.firstChild) f.innerHTML = figure(f.dataset.nfig); }, true);
/* Keep the typing box above the phone keyboard. */
const fit = () => { const v = visualViewport, up = innerHeight - v.height > 120; box.style.height = up ? `${v.height}px` : ''; box.style.top = up ? `${v.offsetTop}px` : ''; box.style.bottom = up ? 'auto' : '';  };
window.visualViewport?.addEventListener('resize', fit);
return {openNicket, NICKET};
})();
