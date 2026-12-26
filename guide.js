'use strict';
/* ---------- the first 10 weeks ----------
   One short read a week. Every number comes from the page it links to, and weak evidence is called weak. */
const GUIDE = [
  {name: 'Make it small', tease: 'How long a habit really takes, and why yours should be tiny.',
    text: ['Researchers asked 96 people to pick one small thing and do it every day after something they already did, like breakfast. The middle person needed about 66 days before it felt automatic. The range ran from 18 to 254.', "So if it still takes effort in week three, that's normal. You just want something small enough to survive a bad day."],
    act: 'Pick one habit you could still do with a cold, a late shift and a messy house.', btn: ['data-habit=""', 'Add a habit'], src: ['Lally and others, 2010', 'https://onlinelibrary.wiley.com/doi/10.1002/ejsp.674']},
  {name: 'Decide before it gets hard', tease: 'A two minute plan for the day you want to skip.',
    text: ['An if-then plan is one sentence: if this happens, I\'ll do that. You make the choice now, while you\'re calm, so you don\'t have to make it at 6 PM on a bad Tuesday.', 'The boost for exercise is small. It mostly helped people who already wanted to change, and it worked better when they practiced the sentence at least once.'],
    act: 'Write one for the thing that stops you most. Read it twice.', btn: ['data-if="time"', 'Write my first one'], src: ['Sheeran and others, 642 tests', 'https://kops.uni-konstanz.de/server/api/core/bitstreams/d703c468-46e9-47fc-8900-d32d7d19c8d9/content']},
  {name: 'Get up at the same time', tease: 'What about 61,000 people wearing sleep trackers showed.',
    text: ['In a study of about 61,000 adults, the people with the most regular sleep times died less often during the study than the least regular ones. How regular they were told researchers more than how long they slept.', "It can't prove that regular sleep was the cause. Still, a steady wake-up time is free, and it makes everything else in your day easier to place."],
    act: 'Keep your wake-up time within 30 minutes all week, weekend included.', src: ['Windred and others, 2024', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10782501/']},
  {name: 'Fix one plate', tease: 'Half, a quarter, a quarter. No counting.',
    text: ["Harvard's nutrition team draws a good meal as a plate. Half is vegetables and fruit, a quarter is whole grains, and a quarter is protein like fish, chicken, beans or nuts. Potatoes don't count as a vegetable here.", "The plate isn't based on calories. It's about what kind of food you eat most."],
    act: 'Pick the meal you eat at home most and fix just that one.', btn: ['data-meals', 'See meal ideas'], src: ['Harvard Healthy Eating Plate', 'https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/']},
  {name: 'Miss one, then come back', tease: 'The idea that did best with 61,000 gym members.',
    text: ['Scientists tested more than 50 ways to get 61,293 gym members to show up more. The one that came out on top paid people a few extra cents for coming back after a missed workout. They made about 27% more visits than people who got nothing special.', 'It was close to several others, and most effects faded once the programs ended. But it points at the right moment to care about: the next one.'],
    act: "If you miss a day this week, do any 5 minutes the day after.", src: ['Milkman and others, 2021', 'https://www.nature.com/articles/s41586-021-04128-4']},
  {name: 'Know your weekly target', tease: '150 minutes and 2 strength days, in pieces if you want.',
    text: ['The CDC suggests 150 minutes a week of moderate activity, like fast walking, or 75 minutes of hard activity. Add strength work for all your main muscles on at least 2 days.', 'You can break the minutes up any way you like. And if 150 is far away, some is still better than none.'],
    act: 'Look at your active minutes on the Body page. Add 10 to last week.', src: ['CDC guidelines for adults', 'https://www.cdc.gov/physical-activity-basics/guidelines/adults.html']},
  {name: 'Count the small stuff', tease: 'Stairs, heavy bags and running for the bus.',
    text: ["In a study of adults who didn't exercise, short bursts of hard effort in normal life added up. People who got around 4 minutes a day had about a third lower risk of dying from heart and blood vessel disease than people who got none.", 'These were things like fast stairs. The study watched people, so it can\'t prove the stairs did it.'],
    act: 'Once a day, take something you do anyway and do it fast for a minute.', src: ['Stamatakis and others, 2022', 'https://www.nature.com/articles/s41591-022-02100-x']},
  {name: 'Calm down on purpose', tease: 'Slow breathing, and how much it really does.',
    text: ['Across 12 trials with 785 adults, breathing exercises lowered stress more than the comparison groups. The effect was small to medium.', "Not every trial agrees, and it doesn't replace help from a person. If you feel low or anxious most days, talk to a doctor. For an ordinary rough evening, three minutes is cheap to try."],
    act: 'Try the 3 minute breathing timer before bed twice this week.', btn: ['data-start="breathe"', 'Try it now'], src: ['Fincham and others, 2023', 'https://www.nature.com/articles/s41598-022-27247-y']},
  {name: 'Tell one person', tease: 'What a workout buddy can and can\'t do.',
    text: ['The proof for workout buddies is thinner than most people think. One small trial with 65 older adults found early signs that short weekly check-ins helped people stick with home exercise.', 'So nobody can promise it. But it costs one message, and being asked how it went is a good feeling.'],
    act: 'Send someone your plan for the week and ask them to check on Sunday.', btn: ['data-tellplan', 'Send my plan'], src: ['Buddy pilot trial, 2022', 'https://pubmed.ncbi.nlm.nih.gov/34825590/']},
  {name: 'Keep what worked', tease: 'Ten weeks in. Decide what stays.',
    text: ['You\'ve had ten weeks to try things. Some fit your life and some didn\'t, and only you know which.', 'Keep the two or three that felt easiest. Drop the rest without feeling bad about it. Then make one thing slightly harder.'],
    act: 'Read your old notes on the Me page. Then change one thing in your plan.', btn: ['data-setup', 'Open my plan'], src: null}
];
/* S.path: {lesson number: the day you read it}. The next one shows up 6 days after the last. Nothing is locked. */
const nextLesson = () => { const n = GUIDE.findIndex((_, i) => !S.path[i]), last = Object.values(S.path).sort().at(-1); return n < 0 || (last && -daysTo(last) < 6) ? -1 : n; };
function pathCard() {
  const n = GUIDE.filter((_, i) => S.path[i]).length, i = GUIDE.findIndex((_, i) => !S.path[i]), g = GUIDE[i];
  return `<section class="card full"><div class="split"><h2>Your first 10 weeks</h2><span class="soft">${n} of 10 read</span></div><div class="ten" aria-hidden="true">${GUIDE.map((_, k) => `<i class="${S.path[k] ? 'on' : k === i ? 'here' : ''}"></i>`).join('')}</div>
    ${g ? `<div class="title">${g.name}</div><p class="soft">${g.tease}</p><button class="btn main wide" data-lesson="${i}">Read week ${i + 1}</button>` : '<p>You read all ten. Come back to any of them below.</p>'}
    <details class="nums"><summary>See all 10</summary><ol class="tenlist">${GUIDE.map((g, k) => `<li><button data-lesson="${k}"><b>${k + 1}. ${g.name}</b>${S.path[k] ? '<span>Read</span>' : ''}</button></li>`).join('')}</ol></details></section>`;
}
function lessonSheet(i) {
  const g = GUIDE[i];
  $('#sheet').innerHTML = `<p class="soft">Week ${i + 1} of 10</p><h1>${g.name}</h1>${g.text.map(t => `<p>${t}</p>`).join('')}<div class="mine"><small>Try this week</small>${g.act}</div>${g.src ? `<p class="soft small">Source: <a href="${g.src[1]}" target="_blank" rel="noopener noreferrer">${g.src[0]}</a></p>` : ''}
    ${g.btn ? `<button class="btn main wide" ${g.btn[0]} data-read="${i}">${g.btn[1]}</button>` : ''}<button class="btn ${g.btn ? '' : 'main'} wide" data-read="${i}" data-close>Done reading</button>`;
  if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}

/* ---------- food, without numbers ----------
   Three meals, three questions. No calories, no scores, no good or bad foods. */
const MEALS = {b: 'Breakfast', l: 'Lunch', d: 'Dinner'}, PARTS = {p: 'Protein', v: 'Veg or fruit', w: 'Water'};
const PLATE = '<svg viewBox="0 0 120 120" class="plate" aria-hidden="true"><circle cx="60" cy="60" r="56" class="rim"/><path d="M58 14a46 46 0 0 0 0 92z"/><path d="M63 14a46 46 0 0 1 43 43H63z"/><path d="M63 63h43a46 46 0 0 1-43 43z"/><text x="36" y="58">Veg and</text><text x="36" y="70">fruit</text><text x="81" y="44">Protein</text><text x="81" y="80">Grains</text></svg>';
function foodCard() {
  const e = peek(today()).eat || {}, ds = lastWeek().map(d => peek(d).eat).filter(x => x && Object.keys(x).length), n = k => ds.reduce((a, x) => a + Object.keys(MEALS).filter(m => x[m + k]).length, 0), low = Object.keys(PARTS).sort((a, b) => n(a) - n(b))[0];
  const tip = {p: 'Protein is the one you miss most. Eggs, beans, yogurt, tuna and chicken are easy ones.', v: 'Veg or fruit is the one you miss most. Frozen and canned count too.', w: 'Water is the one you miss most. Fill a glass before you sit down to eat.'}[low];
  return `<section class="card" id="food"><h2>Food today</h2><div class="eat" role="group" aria-label="What each meal had"><span></span>${Object.values(PARTS).map(p => `<span class="soft">${p}</span>`).join('')}${Object.entries(MEALS).map(([m, name]) => `<b>${name}</b>${Object.entries(PARTS).map(([p, t]) => `<button class="tick" data-eat="${m + p}" aria-pressed="${!!e[m + p]}" aria-label="${name} had ${t.toLowerCase()}"><span>✓</span></button>`).join('')}`).join('')}</div>
    ${ds.length >= 3 ? `<p class="soft">Last ${ds.length} days you filled in: protein ${n('p')} times, veg or fruit ${n('v')}, water ${n('w')}. ${n('p') === n('v') && n('v') === n('w') ? '' : tip}</p>` : ''}
    <div class="platerow">${PLATE}<p class="soft">Half the plate vegetables and fruit, a quarter protein, a quarter whole grains. No counting.</p></div><button class="btn wide" data-meals>Meal ideas</button></section>`;
}
/* [meal, idea, tags]  n: no cooking  q: 10 minutes or less  p: packs well  v: no meat or fish */
const FOOD = [
  ['b', 'Greek yogurt, berries, a handful of oats and nuts', 'nqpv'], ['b', 'Two eggs scrambled with spinach, whole grain toast', 'qv'], ['b', 'Oats cooked in milk with peanut butter and banana', 'qv'], ['b', 'Overnight oats with yogurt and frozen berries', 'npv'], ['b', 'Cottage cheese, sliced tomato and pepper on toast', 'nqv'], ['b', 'Bean and egg burrito with salsa, frozen ahead', 'pv'], ['b', 'Smoothie: milk, frozen fruit, spinach, peanut butter', 'nqpv'], ['b', 'Boiled eggs from Sunday, an apple, a slice of toast', 'nqpv'], ['b', 'Tofu scramble with peppers and black beans', 'qv'], ['b', 'Smoked salmon and cucumber on whole grain bread', 'nq'],
  ['l', 'Tuna and white beans with lemon, tomato and bread', 'nqp'], ['l', 'Rotisserie chicken wrap with bagged salad', 'nqp'], ['l', 'Chickpeas, cucumber, feta and olive oil in a jar', 'nqpv'], ['l', 'Last night\'s dinner in a box', 'nqp'], ['l', 'Turkey and cheese sandwich, carrots, an orange', 'nqp'], ['l', 'Lentil soup from a can with extra frozen veg', 'qv'], ['l', 'Rice bowl: microwave rice, frozen edamame, soy sauce, slaw', 'qpv'], ['l', 'Baked potato with chili beans and a side salad', 'v'], ['l', 'Hummus, boiled eggs, peppers and pita', 'nqpv'], ['l', 'Quesadilla with black beans, corn and spinach', 'qv'],
  ['d', 'Sheet pan chicken thighs, broccoli and potatoes', 'p'], ['d', 'Ground turkey tacos with cabbage and beans', 'p'], ['d', 'Pasta with canned tuna, peas and lemon', ''], ['d', 'Stir-fry: frozen veg, eggs or shrimp, microwave rice', 'q'], ['d', 'Salmon in the oven, green beans, brown rice', ''], ['d', 'Bean chili, one pot, freeze half', 'pv'], ['d', 'Red lentil curry with spinach and rice', 'pv'], ['d', 'Omelet with whatever vegetables are left', 'qv'], ['d', 'Burger patties, corn, big tomato salad', ''], ['d', 'Slow cooker chicken, salsa and black beans', 'p'], ['d', 'Tofu, peppers and peanut sauce over noodles', 'v'], ['d', 'Snack plate: cheese, deli turkey, fruit, raw veg, crackers', 'nq'],
  ['s', 'Apple with peanut butter', 'nqpv'], ['s', 'Cheese stick and grapes', 'nqpv'], ['s', 'Handful of nuts and a mandarin', 'nqpv'], ['s', 'Glass of milk and a banana, good before training', 'nqv'], ['s', 'Yogurt cup', 'nqpv'], ['s', 'Frozen edamame with salt', 'qpv'], ['s', 'Popcorn and a cheese stick', 'qpv'], ['s', 'Carrots and hummus', 'nqpv']
];
const FTAGS = {'': 'All', n: 'No cooking', q: '10 min', p: 'Packs well', v: 'No meat'};
let ftag = '';
function mealSheet() {
  $('#sheet').innerHTML = `<h1>Meal ideas</h1><p class="soft">Ordinary food, no recipes needed. Swap anything you're allergic to or don't like.</p><div class="filters" role="group" aria-label="Show">${Object.entries(FTAGS).map(([k, t]) => `<button data-ftag="${k}" aria-pressed="${k === ftag}">${t}</button>`).join('')}</div>
    ${Object.entries({...MEALS, s: 'Snacks'}).map(([m, t]) => { const l = FOOD.filter(f => f[0] === m && f[2].includes(ftag)); return l.length ? `<h2 style="margin-top:20px">${t}</h2><ul class="ideas">${l.map(f => `<li>${f[1]}</li>`).join('')}</ul>` : ''; }).join('')}<button class="btn wide" data-close style="margin-top:18px">Close</button>`;
  if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
const breatheCard = () => `<section class="card"><h2>Breathe</h2><p class="soft">In for 4, out for 6. Three minutes, sitting or lying down. Go back to normal breathing if you feel dizzy.</p><button class="btn wide" data-start="breathe">Start</button></section>`;

/* ---------- every exercise ---------- */
let libQ = '', libG = '';
const MOVELIST = [...new Map(allLifts.map(x => [x.name, x])).values()].sort((a, b) => a.name < b.name ? -1 : 1);
const libGroups = [...new Set(MOVELIST.map(x => x.muscle).filter(Boolean))].sort();
const libRows = () => { const q = libQ.trim().toLowerCase(), l = MOVELIST.filter(x => (!libG || x.muscle === libG) && (!q || `${x.name} ${x.swap} ${x.muscle || ''}`.toLowerCase().includes(q))); return l.length ? `<ul class="plain">${l.map(x => `<li><details class="move"><summary><b>${x.name}</b><span>${x.muscle || 'Heart'}</span></summary><div data-fig="${esc(x.name)}"></div><p class="soft">${x.how}</p><p class="soft">Or try: ${x.swap}.</p><p>${watch(x)}</p></details></li>`).join('')}</ul>` : '<p class="soft">Nothing by that name. Try a shorter word, like "row".</p>'; };
function librarySheet() {
  libQ = ''; libG = '';
  $('#sheet').innerHTML = `<h1>Exercises</h1><label for="lib-q" class="sr">Search exercises</label><input id="lib-q" type="search" placeholder="Search ${MOVELIST.length} exercises" autocomplete="off"><select id="lib-g" aria-label="Muscle" style="margin-top:8px"><option value="">Every muscle</option>${libGroups.map(g => `<option>${g}</option>`).join('')}</select><div id="lib">${libRows()}</div><button class="btn wide" data-close>Close</button>`;
  $('#sheet').showModal(); $('#sheet').scrollTop = 0;
}
document.addEventListener('input', e => { if (e.target.id === 'lib-q') libQ = e.target.value; else if (e.target.id === 'lib-g') libG = e.target.value; else return; $('#lib').innerHTML = libRows(); });

/* Runs before the other buttons do their job, so a lesson is marked as read whichever way you leave it. */
document.addEventListener('click', e => { const b = e.target.closest?.('[data-read]'); if (b && !S.path[b.dataset.read]) { S.path[b.dataset.read] = key(today()); save(); if ($('#sheet').open) $('#sheet').close(); redraw(); } }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.lesson) lessonSheet(+d.lesson);
  else if ('meals' in d) mealSheet();
  else if ('library' in d) librarySheet();
  else if ('ftag' in d) { ftag = d.ftag; mealSheet(); }
  else if (d.eat) { const l = logFor(today()); l.eat ||= {}; if (l.eat[d.eat]) delete l.eat[d.eat]; else l.eat[d.eat] = 1; save(); redraw(); $(`[data-eat=${d.eat}]`)?.focus({preventScroll: true}); }
  else if ('tellplan' in d) tell(`My workouts this week: ${weekList().map(([n, w]) => `${DAYS[n]} ${PLAN[w].name}`).join(', ')}. Ask me on Sunday how it went.`);
});
