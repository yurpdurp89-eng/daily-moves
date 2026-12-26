'use strict';
/* ---------- moving figures ----------
   A small person drawn from two poses. A pose gives the hip, the torso (angle or shoulder), the hands and the feet;
   elbows and knees are worked out from fixed limb lengths, so nobody's arm ever stretches. Side view, facing right, floor at y 92.
   p hip, t torso angle (90 is upright), s shoulder, h/a near hand and foot, h2/a2 the far ones, eb/kb which way elbows and knees bend, n head angle. */
const {figure, FIG, FIG_OF, DRAWN} = (() => {
const UPPER = 13.5, FORE = 13.5, THIGH = 19.5, SHIN = 18.5, TORSO = 26;
const joint = ([x, y], [tx, ty], l1, l2, bend) => {
  const d0 = Math.hypot(tx - x, ty - y) || .01, d = Math.min(d0, l1 + l2 - .05), ux = (tx - x) / d0, uy = (ty - y) / d0, k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * bend;
  return [[x + ux * k - uy * q, y + uy * k + ux * q], [x + ux * d, y + uy * d]];
};
function bones(o) {
  const r = v => v * Math.PI / 180, t = o.t ?? 90, p = o.p, s = o.s || [p[0] + TORSO * Math.cos(r(t)), p[1] - TORSO * Math.sin(r(t))], ta = Math.atan2(p[1] - s[1], s[0] - p[0]), na = ta + r(o.n || 0);
  const arm = h => [s, ...joint(s, h, UPPER, FORE, o.eb ?? 1)], leg = (a, f, kb) => { const l = [p, ...joint(p, a, THIGH, SHIN, kb ?? o.kb ?? -1)], e = l[2]; return [...l, f ? [e[0] + f[0], e[1] + f[1]] : e]; };
  return {body: [p, s], head: [s[0] + 11.5 * Math.cos(na), s[1] - 11.5 * Math.sin(na)], arm: arm(o.h), arm2: arm(o.h2 || o.h), leg: leg(o.a, o.f ?? [7, 1]), leg2: leg(o.a2 || o.a, o.f2 ?? o.f ?? [7, 1], o.kb2)};
}
const STAND = {p: [58, 54], h: [60, 53], a: [58, 91]}, SIT = {p: [46, 66], a: [66, 91]}, HINGE = {p: [48, 56], t: 14, a: [58, 91]}, LYING = {s: [32, 87], p: [58, 88], a: [78, 91], h: [58, 89.5], n: 0};
const HANDS_KNEES = {s: [74, 62], p: [48, 62], h: [75, 88], a: [31, 90], f: [-6, 1], eb: -1, n: 10};
const chair = '<path d="M36 40v52M36 71h22v21"/>', bench = '<path d="M20 78h46M26 78v14M60 78v14"/>', wall = '<path d="M86 6v86"/>', counter = '<path d="M78 58h22M96 58v34"/>', box = '<path d="M62 79h30v13H62z"/>', bar = '<path d="M46 8h28"/>', seat = '<path d="M34 71h24v21M34 71v21"/>', rail = '<path d="M80 52v40"/>';
/* [pose, pose, what stays still, weight in the hands]. One pose: a hold. */
const FIG = {
  squat: [{...STAND, h: [80, 34]}, {p: [44, 73], t: 62, h: [82, 50], a: [58, 91]}],
  goblet: [{...STAND, h: [67, 38]}, {p: [44, 73], t: 66, h: [64, 58], a: [58, 91]}, '', 1],
  back: [{...STAND, h: [50, 31], eb: -1}, {p: [44, 73], t: 60, h: [48, 53], a: [58, 91], eb: -1}, '', 2],
  thruster: [{p: [44, 73], t: 70, h: [63, 46], a: [58, 91], eb: 1}, {...STAND, h: [60, 2]}, '', 1],
  jump: [{p: [46, 68], t: 60, h: [48, 62], a: [58, 91], eb: -1}, {p: [60, 42], h: [78, -1], a: [59, 79], f: [5, 6]}],
  hinge: [{...STAND, h: [62, 53], eb: -1}, {...HINGE, h: [72, 76], eb: -1}, '', 1],
  goodback: [{...HINGE, p: [50, 56], t: -20, h: [70, 72], eb: -1}, {p: [56, 55], t: 60, h: [72, 42], a: [58, 91], eb: 1}, '<path d="M62 64l5-9M65 60v32"/>'],
  lunge: [{...STAND, h: [60, 53]}, {p: [56, 71], h: [58, 70], a: [74, 91], a2: [32, 87], f2: [4, 5]}],
  lungew: [{...STAND, h: [60, 53]}, {p: [56, 71], h: [58, 70], a: [74, 91], a2: [32, 87], f2: [4, 5]}, '', 1],
  split: [{p: [54, 57], h: [56, 57], a: [68, 91], a2: [32, 86], f2: [4, 5]}, {p: [54, 71], h: [56, 70], a: [68, 91], a2: [30, 87], f2: [4, 5]}, '', 1],
  bulgar: [{p: [56, 56], t: 82, h: [58, 56], a: [66, 91], a2: [28, 72], f2: [-3, 5], kb2: -1}, {p: [52, 70], t: 76, h: [58, 70], a: [66, 91], a2: [26, 72], f2: [-3, 5], kb2: -1}, '<path d="M12 78h22M16 78v14M30 78v14"/>'],
  step: [{p: [48, 56], t: 80, h: [54, 56], a: [70, 78], a2: [48, 91]}, {p: [70, 42], h: [72, 42], a: [70, 78], a2: [68, 78]}, box],
  pushup: [{p: [51, 75], t: 20, h: [77, 90], a: [16, 88], f: [-2, 4], eb: -1}, {p: [52, 83], t: 8, h: [77, 90], a: [16, 88], f: [-2, 4], eb: -1}],
  wallpush: [{p: [44, 57], t: 70, h: [85, 35], a: [32, 91], eb: -1}, {p: [50, 59], t: 62, h: [85, 40], a: [32, 91], eb: -1}, wall],
  plank: [{p: [50, 80], t: 9, h: [89, 90], a: [14, 88], f: [-2, 4], eb: -1}],
  side: [{p: [50, 78], t: 18, h: [84, 91], h2: [74, 43], a: [14, 90], f: [0, 0], eb: -1}],
  pike: [{p: [54, 55], s: [74, 72], h: [92, 91], a: [42, 91], eb: -1, n: 0}, {p: [58, 56], s: [77, 79], h: [92, 91], a: [42, 91], eb: -1}],
  dog: [{p: [54, 55], s: [74, 72], h: [92, 91], a: [42, 91], eb: -1}],
  plankpike: [{p: [51, 75], t: 20, h: [77, 90], a: [16, 88], f: [-2, 4], eb: -1}, {p: [53, 55], s: [67, 76], h: [77, 91], a: [32, 89], f: [0, 4], eb: -1}],
  climb: [{p: [51, 73], t: 16, h: [77, 90], a: [16, 88], a2: [54, 89], f: [-2, 4], eb: -1}, {p: [51, 73], t: 16, h: [77, 90], a: [54, 89], a2: [16, 88], f: [-2, 4], eb: -1}],
  bridge: [{...LYING}, {...LYING, p: [55, 73], n: -31}],
  bridge1: [{...LYING, a2: [92, 74]}, {...LYING, p: [55, 73], n: -31, a2: [90, 60]}],
  bridgem: [{...LYING, p: [55, 73], n: -31}, {...LYING, p: [55, 73], n: -31, a2: [74, 68]}],
  thrust: [{s: [30, 68], p: [50, 84], a: [76, 91], h: [50, 78], eb: -1}, {s: [30, 67], p: [56, 68], a: [76, 91], h: [54, 64], eb: -1}, '<path d="M12 72h20M16 72v20M28 72v20"/>', 2],
  press: [{...SIT, h: [58, 34]}, {...SIT, h: [47, 14]}, chair, 1],
  pressup: [{...STAND, h: [69, 24]}, {...STAND, h: [59, 2]}, '', 1],
  bench: [{s: [32, 72], p: [58, 73], a: [76, 91], h: [38, 60], eb: -1}, {s: [32, 72], p: [58, 73], a: [76, 91], h: [33, 46], eb: -1}, bench, 1],
  floor: [{...LYING, h: [38, 74], eb: -1}, {...LYING, h: [33, 61], eb: -1}, '', 1],
  incline: [{s: [30, 52], p: [48, 71], a: [68, 91], h: [42, 47], eb: 1}, {s: [30, 52], p: [48, 71], a: [68, 91], h: [40, 27]}, '<path d="M20 48l22 28h14M44 76v16"/>', 1],
  chest: [{...SIT, h: [56, 46], eb: 1}, {...SIT, h: [72, 43]}, chair],
  fly: [{...SIT, h: [50, 44]}, {...SIT, h: [72, 41]}, chair],
  row: [{...SIT, h: [72, 50], a: [74, 86]}, {...SIT, h: [52, 53], a: [74, 86], eb: 1}, seat],
  rowband: [{...SIT, h: [71, 52]}, {...SIT, h: [52, 53], eb: 1}, chair + '<path class="cable" d="M71 52L70 90"/>'],
  bentrow: [{...HINGE, h: [74, 76], eb: 1}, {...HINGE, h: [64, 57], eb: 1}, '', 1],
  pulldown: [{...SIT, h: [52, 14]}, {...SIT, h: [57, 38]}, seat],
  kneeraise: [{p: [60, 61], h: [60, 9], a: [59, 95]}, {p: [59, 61], h: [60, 9], a: [74, 72]}, bar],
  curl: [{...STAND, h: [63, 54]}, {...STAND, h: [68, 31]}, '', 1],
  pushdown: [{...STAND, t: 86, h: [73, 37]}, {...STAND, t: 86, h: [68, 53]}, '<path d="M76 4v20"/>'],
  overtri: [{...STAND, h: [48, 20], eb: 1}, {...STAND, h: [59, 2], eb: 1}, '', 1],
  pullapart: [{...STAND, h: [85, 32]}, {...STAND, h: [70, 25]}],
  lateral: [{...STAND, h: [50, 54], h2: [66, 54], a: [52, 91], a2: [64, 91], f: [-3, 1], f2: [3, 1]}, {...STAND, h: [32, 30], h2: [84, 30], a: [52, 91], a2: [64, 91], f: [-3, 1], f2: [3, 1]}, '', 1],
  sideleg: [{...STAND, h: [48, 44], h2: [82, 53], a: [54, 91], a2: [62, 91], f: [-3, 1], f2: [3, 1]}, {...STAND, h: [48, 44], h2: [82, 53], a: [54, 91], a2: [86, 80], f: [-3, 1], f2: [4, 0]}, rail],
  calf: [{...STAND, h: [80, 54]}, {...STAND, p: [59, 48], h: [80, 54], a: [59, 85], f: [7, 7]}, rail],
  calfsit: [{...SIT, h: [58, 62]}, {...SIT, h: [58, 60], a: [67, 86], f: [5, 6]}, seat],
  legext: [{...SIT, h: [44, 66], a: [62, 90]}, {...SIT, h: [44, 66], a: [83, 63], f: [2, -7]}, chair],
  legcurl: [{...SIT, h: [44, 66], a: [83, 66], f: [2, -7]}, {...SIT, h: [44, 66], a: [58, 86]}, chair],
  legpress: [{s: [20, 60], p: [40, 77], a: [62, 63], h: [38, 78], f: [3, -7]}, {s: [20, 60], p: [40, 77], a: [75, 57], h: [38, 78], f: [3, -7]}, '<path d="M12 52l22 30h12M40 82v10"/>'],
  kickback: [{p: [56, 55], t: 66, h: [84, 48], a: [57, 91], a2: [58, 90]}, {p: [56, 55], t: 60, h: [84, 48], a: [57, 91], a2: [28, 77], f2: [2, 6]}, rail],
  balance: [{...STAND, h: [72, 46], a2: [66, 77]}],
  march: [{...STAND, h: [70, 42], h2: [52, 50], a2: [68, 73]}, {...STAND, h: [52, 50], h2: [70, 42], a: [68, 73]}],
  run: [{p: [58, 52], t: 82, h: [72, 40], h2: [48, 46], a: [76, 84], a2: [30, 74], f2: [-2, 6]}, {p: [58, 52], t: 82, h: [48, 46], h2: [72, 40], a: [30, 74], a2: [76, 84], f: [-2, 6], f2: [7, 1]}],
  walk: [{p: [58, 55], t: 87, h: [68, 50], h2: [50, 53], a: [70, 90], a2: [46, 90], f2: [6, 2]}, {p: [58, 55], t: 87, h: [50, 53], h2: [68, 50], a: [46, 90], a2: [70, 90]}],
  carry: [{p: [58, 55], h: [59, 55], a: [68, 90], a2: [48, 90]}, {p: [58, 55], h: [59, 55], a: [48, 90], a2: [68, 90]}, '', 1],
  birddog: [HANDS_KNEES, {...HANDS_KNEES, h2: [100, 57], a2: [12, 59]}],
  prone: [{p: [50, 88], s: [76, 87], h: [102, 90], a: [13, 90], f: [-6, 0], n: 5}, {p: [50, 88], s: [75, 81], h: [100, 72], a: [14, 81], f: [-6, -2], n: 8}],
  swim: [{p: [50, 88], s: [75, 83], h: [101, 76], h2: [101, 88], a: [13, 90], a2: [14, 81], f: [-6, -1], n: 8}, {p: [50, 88], s: [75, 83], h: [101, 88], h2: [101, 76], a: [14, 81], a2: [13, 90], f: [-6, -1], n: 8}],
  cobra: [{p: [46, 88], s: [70, 80], h: [73, 90], a: [9, 90], f: [-5, 0], n: 25, eb: -1}, {p: [46, 88], s: [66, 70], h: [71, 90], a: [9, 90], f: [-5, 0], n: 35, eb: -1}],
  deadbug: [{...LYING, h: [34, 61], a: [77, 70]}, {...LYING, h: [34, 61], h2: [8, 82], a: [77, 70], a2: [95, 86]}],
  toetap: [{...LYING, h: [58, 89.5], a: [77, 70]}, {...LYING, h: [58, 89.5], a: [77, 70], a2: [76, 90]}],
  heelslide: [{...LYING}, {...LYING, a2: [95, 90]}],
  scissors: [{...LYING, s: [34, 82], h: [56, 84], n: 25, a: [66, 51], a2: [94, 80], f: [2, -5]}, {...LYING, s: [34, 82], h: [56, 84], n: 25, a: [94, 80], a2: [66, 51], f: [2, -5]}],
  knees: [{...LYING, s: [34, 82], h: [56, 80], n: 25, a: [66, 74], a2: [94, 78], f: [5, -3]}, {...LYING, s: [34, 82], h: [56, 80], n: 25, a: [94, 78], a2: [66, 74], f: [5, -3]}],
  rollup: [{...LYING, p: [54, 88], s: [28, 87], a: [91, 90], h: [4, 82], f: [2, -6]}, {p: [54, 88], t: 60, h: [88, 76], a: [91, 90], f: [2, -6]}],
  crunch: [{p: [44, 72], t: 78, a: [30, 90], h: [58, 38], f: [-6, 1]}, {p: [44, 72], t: 25, a: [30, 90], h: [80, 72], f: [-6, 1]}, '<path d="M84 4v10"/>'],
  hollow: [{...LYING, s: [34, 80], h: [10, 70], a: [93, 76], f: [6, -2], n: 20}],
  hundred: [{...LYING, s: [34, 80], h: [60, 82], a: [90, 68], f: [6, -4], n: 28}, {...LYING, s: [34, 80], h: [59, 72], a: [90, 68], f: [6, -4], n: 28}],
  lying: [{s: [32, 84], p: [58, 86], h: [46, 90], a: [95, 90], a2: [95, 87], f: [3, -5]}, {s: [32, 84], p: [58, 86], h: [46, 90], a: [95, 90], a2: [88, 64], f: [3, -5]}],
  lowlunge: [{p: [54, 70], t: 88, h: [72, 74], a: [76, 91], a2: [20, 90], f2: [-6, 1], kb2: -1}],
  deep: [{p: [48, 80], t: 72, h: [68, 62], a: [62, 91]}],
  fold: [{p: [40, 88], h: [62, 74], a: [77, 90], f: [1, -7]}, {p: [40, 88], t: 34, h: [77, 80], a: [77, 90], f: [1, -7]}],
  rolldown: [{...STAND, h: [60, 53]}, {p: [52, 56], t: -48, h: [72, 88], a: [58, 91]}],
  chairstand: [{p: [44, 68], t: 74, h: [58, 58], a: [60, 91]}, {...STAND, h: [66, 40]}, '<path d="M28 42v50M28 72h20v20"/>'],
  punch: [{...SIT, h: [72, 40], h2: [56, 44]}, {...SIT, h: [56, 44], h2: [72, 40]}, chair],
  seatmarch: [{...SIT, h: [44, 66], a2: [66, 77]}, {...SIT, h: [44, 66], a: [66, 77]}, chair],
  lean: [{...SIT, t: 82, h: [58, 48]}, {...SIT, t: 108, h: [50, 50]}, seat]
};
const DRAWN = {
  squat: 'Bodyweight squat', goblet: 'Goblet squat', back: 'Barbell back squat,Paused squat,Smith machine squat', thruster: 'Dumbbell squat to press', jump: 'Jump squat,Squat jumps', hinge: 'Dumbbell Romanian deadlift,Dumbbell deadlift,Barbell deadlift', goodback: 'Back extension,Back extension with glute squeeze',
  lunge: 'Reverse lunge', lungew: 'Dumbbell reverse lunge', split: 'Dumbbell split squat', bulgar: 'Bulgarian split squat', step: 'Dumbbell step-ups,Step-ups on a stair', pushup: 'Push-ups', wallpush: 'Wall push-ups', plank: 'Plank', side: 'Side plank', pike: 'Pike push-ups', dog: 'Downward dog', plankpike: 'Plank to pike', climb: 'Mountain climbers',
  bridge: 'Glute bridge,Shoulder bridge', bridge1: 'Single-leg glute bridge', bridgem: 'Bridge march', thrust: 'Hip thrust', press: 'Shoulder press machine,Seated dumbbell shoulder press,Light overhead press', pressup: 'Barbell overhead press,Standing dumbbell press', bench: 'Barbell bench press,Dumbbell bench press', floor: 'Dumbbell floor press', incline: 'Incline dumbbell press,Smith machine incline press', chest: 'Chest press machine', fly: 'Pec deck,Chest fly machine',
  row: 'Seated cable row,Row machine', bentrow: 'Barbell row,Bent-over dumbbell row', pulldown: 'Lat pulldown,Close-grip pulldown', curl: 'Dumbbell curl,Hammer curl,Light dumbbell curl', pushdown: 'Triceps rope pushdown', overtri: 'Overhead triceps extension', pullapart: 'Face pull,Band or towel pull-apart', lateral: 'Lateral raise', sideleg: 'Side leg raise with support', calf: 'Calf raise,Heel raises', calfsit: 'Seated calf raise', legext: 'Leg extension,Seated knee extension', legcurl: 'Leg curl machine', legpress: 'Leg press', kickback: 'Cable kickback',
  balance: 'Single-leg stand', run: 'Run intervals,Treadmill runs', walk: 'Brisk walk,Incline treadmill walk', carry: 'Farmer carry', birddog: 'Bird dog', prone: 'Superman', swim: 'Swimming', cobra: 'Cobra,Swan', deadbug: 'Dead bug', toetap: 'Toe taps', heelslide: 'Heel slides', scissors: 'Leg scissors', knees: 'Single-leg stretch', rollup: 'Roll-up', crunch: 'Cable crunch', hollow: 'Hollow hold', hundred: 'The hundred', lying: 'Side leg lifts', lowlunge: 'Low lunge', deep: 'Deep squat hold', fold: 'Seated forward fold', rolldown: 'Standing roll-down', chairstand: 'Chair stand', punch: 'Seated punches', seatmarch: 'Seated march', lean: 'Seated lean back'
};
const FIG_OF = {'Band row, seated': 'rowband', 'Standing leg lift, to the side': 'sideleg'}; for (const [k, names] of Object.entries(DRAWN)) for (const x of MOVELIST) if ((',' + names + ',').includes(`,${x.name},`)) FIG_OF[x.name] = k;
function figure(name, kind = FIG_OF[name]) {
  if (!kind) return ''; const [A, B, still = '', load] = FIG[kind], a = bones(A), b = B && bones(B), n = v => +v.toFixed(1), pts = l => l.map(p => p.map(n).join(',')).join(' '), slow = B && !stillness.matches;
  const tw = (at, x, y) => slow ? `<animate attributeName="${at}" values="${x};${y};${y};${x};${x}" keyTimes="0;.4;.5;.9;1" calcMode="spline" keySplines=".4 0 .4 1;0 0 1 1;.4 0 .4 1;0 0 1 1" dur="${['run', 'climb', 'swim', 'punch'].includes(kind) ? 1.1 : ['walk', 'march', 'carry', 'jump', 'hundred'].includes(kind) ? 1.6 : 3}s" repeatCount="indefinite"/>` : '';
  const line = (k, c) => `<polyline class="${c}" points="${pts(a[k])}">${b ? tw('points', pts(a[k]), pts(b[k])) : ''}</polyline>`, dot = (f, r, c) => { const p = f(a), q = b && f(b); return `<circle class="${c}" cx="${n(p[0])}" cy="${n(p[1])}" r="${r}">${b ? tw('cx', n(p[0]), n(q[0])) + tw('cy', n(p[1]), n(q[1])) : ''}</circle>`; };
  const ghost = b && !slow ? `<g class="ghost">${['leg', 'body', 'arm'].map(k => `<polyline points="${pts(b[k])}"/>`).join('')}<circle cx="${n(b.head[0])}" cy="${n(b.head[1])}" r="6.5"/></g>` : ''; // no motion wanted: show the second pose faintly
  return `<svg class="fig" viewBox="0 -8 114 104" role="img" aria-label="Figure showing ${esc(name.toLowerCase())}"><path class="ground" d="M2 93.500h110"/><g class="prop">${still}</g>${ghost}${line('arm2', 'far')}${line('leg2', 'far')}${line('leg', '')}${line('body', 'torso')}${dot(o => o.head, 6.5, 'skull')}${load ? dot(o => kind === 'thrust' ? [o.body[0][0], o.body[0][1] - 5] : o.arm2[2], load === 2 ? 6 : 4, 'load') + dot(o => kind === 'thrust' ? [o.body[0][0], o.body[0][1] - 5] : o.arm[2], load === 2 ? 6 : 4, 'load') : ''}${line('arm', '')}</svg>`;
}
return {figure, FIG, FIG_OF, DRAWN};
})();
/* The exercise list is long, so a figure is only drawn when you open its row. */
$('#sheet').addEventListener('toggle', e => { const d = e.target.querySelector?.('[data-fig]'); if (d && e.target.open && !d.firstChild) d.innerHTML = figure(d.dataset.fig); }, true);
