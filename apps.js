'use strict';
/* ---------- the app hub ----------
   A web app can't open Apple Health or MyFitnessPal and read them. It can do two things: open other apps with one tap,
   and take in numbers you copy over (an iPhone Shortcut can copy them for you). Nothing here is sent anywhere. */
const APPS = {
  health: ['Apple Health', 'x-apple-health://', 'iPhone only'], mfp: ['MyFitnessPal', 'https://www.myfitnesspal.com/food/diary', 'Food diary'], strava: ['Strava', 'https://www.strava.com/dashboard', 'Runs and rides'],
  garmin: ['Garmin Connect', 'https://connect.garmin.com/', 'Watch data'], cronometer: ['Cronometer', 'https://cronometer.com/', 'Food diary'], loseit: ['Lose It!', 'https://www.loseit.com/', 'Food diary'],
  pf: ['Planet Fitness', 'https://www.planetfitness.com/', 'Your gym'], peloton: ['Peloton', 'https://members.onepeloton.com/', 'Classes'], spotify: ['Spotify', 'https://open.spotify.com/', 'Music'], applemusic: ['Apple Music', 'https://music.apple.com/', 'Music'],
  youtube: ['YouTube', 'https://www.youtube.com/', 'Exercise videos'], instagram: ['Instagram', 'https://www.instagram.com/', 'Ideas'], bible: ['Bible', 'https://www.bible.com/', 'YouVersion'], calendar: ['Google Calendar', 'https://calendar.google.com/', 'Your calendar'], headspace: ['Headspace', 'https://www.headspace.com/', 'Calm down']
};
/* key: [label, unit, lowest, highest, words a Shortcut may use] */
const NUMS = {steps: ['Steps', '', 0, 200000, ['steps', 'step']], kcal: ['Calories eaten', 'cal', 0, 20000, ['calories', 'kcal', 'eaten', 'food']], protein: ['Protein', 'g', 0, 1000, ['protein']], burned: ['Active calories', 'cal', 0, 20000, ['burned', 'active', 'move']], sleep: ['Sleep', 'hours', 0, 24, ['sleep']], weight: ['Weight', 'lb', 1, 1500, ['weight']]};
/* An app is a known id, or your own {name, url}. Only https links are allowed for your own. */
const okLink = u => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname.includes('.') && !x.username ? x.href : ''; } catch { return ''; } };
const cleanApp = a => typeof a.id === 'string' && Object.hasOwn(APPS, a.id) ? {id: a.id} : text(a.name, 24).trim() && typeof a.url === 'string' && a.url.length < 500 && okLink(a.url) ? {name: text(a.name, 24).trim(), url: okLink(a.url)} : null;
const cleanNums = o => { const out = {}; for (const [k, [, , lo, hi]] of Object.entries(NUMS)) if (isObj(o) && okNum(o[k], lo, hi)) out[k] = o[k]; return Object.keys(out).length ? out : undefined; };
const appInfo = a => a.id ? {name: APPS[a.id][0], url: APPS[a.id][1], sub: APPS[a.id][2]} : {name: a.name, url: a.url, sub: new URL(a.url).hostname.replace(/^www\./, '')};

/* "steps=8421 sleep 7.5 protein: 140" in any order. Words it doesn't know are skipped. */
function readNums(raw) {
  const out = {};
  for (const [, word, n] of String(raw).slice(0, 2000).matchAll(/([a-z]+)[^\S\n]*[:=]?[^\S\n]*(\d[\d,]*(?:\.\d+)?)/gi)) {
    const k = Object.keys(NUMS).find(k => NUMS[k][4].includes(word.toLowerCase())), v = Math.round(+n.replace(/,/g, '') * 10) / 10;
    if (k && v >= NUMS[k][2] && v <= NUMS[k][3] && v) out[k] = v;
  }
  return out;
}
function saveNums(got) {
  const k = key(today()), n = Object.keys(got).length; if (!n) return false;
  S.nums[k] = {...S.nums[k], ...got}; if (got.weight) S.weight[k] = got.weight;
  if (got.sleep && !checkOf(today())) draft = null; // the check-in starts from this sleep number
  save(); return n;
}
const show = (k, v) => `${v.toLocaleString()}${NUMS[k][1] ? ` ${NUMS[k][1]}` : ''}`;
function numsCard() {
  const t = S.nums[key(today())] || {}, ds = lastWeek(), steps = ds.map(d => S.nums[key(d)]?.steps || null), some = steps.filter(Boolean);
  return `<section class="card"><h2>Today's numbers</h2>${Object.keys(t).length ? `<ul class="plain">${Object.keys(NUMS).filter(k => t[k] !== undefined).map(k => `<li><b>${NUMS[k][0]}</b><span>${show(k, t[k])}</span></li>`).join('')}</ul>` : '<p class="soft">Bring in steps, food, sleep and weight from your other apps. Paste them from your Shortcut, or type them in.</p>'}
    <button class="btn main wide" data-nums="paste">Paste from my Shortcut</button><button class="btn wide" data-nums="type">Type them in</button>
    ${some.length ? cols({say: `${Math.round(some.reduce((a, b) => a + b, 0) / some.length).toLocaleString()} steps a day on average`, items: ds.map((d, i) => ({v: steps[i] || 0, now: i === 6, x: DAYS[d.getDay()], tip: `${nice_date(d, {weekday: 'long'})}: ${steps[i] ? `${steps[i].toLocaleString()} steps` : 'no steps saved'}`})), head: ['Day', 'Steps'], rows: ds.map((d, i) => [nice_date(d, {weekday: 'short', month: 'short', day: 'numeric'}), steps[i]?.toLocaleString() || '–']).reverse()}) : ''}</section>`;
}
function appsView() {
  return `${pageTop(HEAD.apps())}<div class="cards"><section class="card full"><div class="split"><h2>My apps</h2>${S.apps.length ? '<button class="text" data-apps="edit">Edit</button>' : ''}</div>
    ${S.apps.length ? `<div class="hub">${S.apps.map(appInfo).map(a => `<a href="${esc(a.url)}" ${/^https/.test(a.url) ? 'target="_blank" rel="noopener noreferrer"' : ''}><i aria-hidden="true">${esc([...a.name][0].toUpperCase())}</i><b>${esc(a.name)}</b><small>${esc(a.sub)}</small></a>`).join('')}</div><p class="soft small" style="margin-top:14px">Your phone decides whether a tap opens the app or its website.</p>` : '<p class="soft">Put the apps you use here and open them with one tap.</p><button class="btn main wide" data-apps="edit">Choose my apps</button>'}</section>
    ${numsCard()}
    <section class="card"><h2>Connect Apple Health and MyFitnessPal</h2><p class="soft">Apple and MyFitnessPal don't let a web app read your data directly. On an iPhone, a Shortcut can copy it for you. You make it once.</p>
      <details class="nums"><summary>Show me how</summary><ol class="how"><li>To include food, open MyFitnessPal's settings and turn on sharing with Apple Health.</li><li>Open the Shortcuts app and tap + for a new shortcut.</li><li>Add <b>Find Health Samples</b>. Set the type to Steps and the start date to today.</li><li>Add <b>Calculate Statistics</b> and set it to Sum.</li><li>Do steps 3 and 4 again for Dietary Energy and Protein if you want food.</li><li>Add <b>Text</b>. Type <code>steps=</code> and insert the first Sum after it. On new lines, do the same for <code>calories=</code> and <code>protein=</code>.</li><li>Add <b>Copy to Clipboard</b>. Name the shortcut Daily Moves.</li><li>Run it, come back here, and tap <b>Paste from my Shortcut</b>.</li></ol><p class="soft small">It also understands <code>burned=</code>, <code>sleep=</code> in hours and <code>weight=</code> in pounds. If you wear a watch too, steps can be counted twice, so compare the first time.</p></details>
      <p class="soft small">On Android, open your health app and type the numbers in.</p></section></div>`;
}
HEAD.apps = () => { const t = S.nums[key(today())]; return t?.steps ? `${t.steps.toLocaleString()} steps so far.` : S.apps.length ? 'Everything in one place.' : 'Bring your apps together.'; };
function appsSheet() {
  const own = S.apps.filter(a => !a.id);
  $('#sheet').innerHTML = `<form id="appform"><h1>My apps</h1><div class="picklist">${Object.entries(APPS).map(([id, a]) => `<label class="check"><input type="checkbox" name="app" value="${id}" ${S.apps.some(x => x.id === id) ? 'checked' : ''}> ${a[0]}</label>`).join('')}${own.map((a, i) => `<label class="check"><input type="checkbox" name="own" value="${i}" checked> ${esc(a.name)}</label>`).join('')}</div>
    <h2 style="margin-top:18px">Add another one</h2><label for="a-name">Name</label><input id="a-name" maxlength="24" autocomplete="off"><label for="a-url">Web address</label><input id="a-url" inputmode="url" autocapitalize="none" autocomplete="off" placeholder="example.com">
    <button class="btn main wide" style="margin-top:18px">Save</button><button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
function saveApps() {
  const on = [...document.querySelectorAll('#appform [name=app]:checked')].map(e => e.value), own = S.apps.filter(a => !a.id), keep = [...document.querySelectorAll('#appform [name=own]:checked')].map(e => own[e.value]);
  const name = $('#a-name').value.trim(), raw = $('#a-url').value.trim(); let extra = [];
  if (name || raw) { const url = okLink(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : 'https://' + raw); if (!name) return toast('Give it a name'); if (!url) return toast("That web address doesn't work. Try one like example.com"); extra = [{name, url}]; }
  S.apps = [...S.apps.filter(a => a.id && on.includes(a.id)), ...on.filter(id => !S.apps.some(a => a.id === id)).map(id => ({id})), ...keep, ...extra]; save(); $('#sheet').close(); render();
}
function numsSheet(paste) {
  const t = S.nums[key(today())] || {};
  $('#sheet').innerHTML = paste ? `<form id="numpaste"><h1>Paste your numbers</h1><p class="soft">Press and hold in the box, then tap Paste.</p><label for="n-raw">From your Shortcut</label><textarea id="n-raw" rows="5" required placeholder="steps=8421&#10;protein=140"></textarea><button class="btn main wide">Add them</button><button type="button" class="btn wide" data-close>Cancel</button></form>`
    : `<form id="numform"><h1>Today's numbers</h1><p class="soft">Fill in what you have.</p>${Object.entries(NUMS).map(([k, [name, unit, lo, hi]]) => `<label for="n-${k}">${name}${unit ? `, in ${unit}` : ''}</label><input id="n-${k}" type="number" inputmode="decimal" step="any" min="${lo}" max="${hi}" value="${t[k] ?? ''}">`).join('')}<button class="btn main wide" style="margin-top:18px">Save</button><button type="button" class="btn wide" data-close>Cancel</button></form>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
const added = n => { render(); toast(`${many(n, 'number')} added`); };
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.apps === 'edit') appsSheet();
  else if (d.nums === 'type') numsSheet();
  else if (d.nums === 'paste') { let raw = ''; try { raw = await navigator.clipboard.readText(); } catch {} const n = saveNums(readNums(raw)); if (n) added(n); else numsSheet(true); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'appform') saveApps();
  else if (e.target.id === 'numpaste') { const n = saveNums(readNums($('#n-raw').value)); if (!n) return toast("Couldn't find any numbers I know. Try steps=8421"); $('#sheet').close(); added(n); }
  else if (e.target.id === 'numform') {
    const got = {}, k = key(today()), old = {...S.nums[k]}; for (const n of Object.keys(NUMS)) { const v = $('#n-' + n).value; if (v !== '') got[n] = Math.round(+v * 10) / 10; }
    for (const n of Object.keys(old)) if (!(n in got)) delete S.nums[k][n]; // an emptied box clears that number
    const n = saveNums(got); if (!n) { delete S.nums[k]; save(); } $('#sheet').close(); if (n) added(n); else render();
  }
});
