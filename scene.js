'use strict';
/* The mountain scene. Drawn once by the graphics chip in small strips, then kept as a still picture,
   so it costs nothing while you use the app. Only the soft mist moves. */
const SKY = { // [sun height, sun color, high sky, horizon by the sun, horizon away from it, fill light, stars]
  night: [.75, [.10, .14, .26], [.006, .012, .035], [.03, .055, .12], [.02, .04, .09], [.018, .028, .06], 1],
  sunrise: [.085, [2.3, .86, .34], [.05, .10, .30], [1.75, .62, .22], [.42, .26, .40], [.10, .12, .23], .08],
  day: [.8, [1.15, 1.08, .98], [.02, .13, .46], [.24, .50, .80], [.17, .41, .74], [.12, .18, .28], 0],
  gold: [.2, [2.6, 1.45, .55], [.04, .17, .42], [1.6, .92, .34], [.42, .42, .46], [.10, .13, .21], 0],
  dusk: [.045, [.75, .28, .32], [.018, .03, .15], [.85, .27, .30], [.17, .10, .30], [.04, .06, .14], .4]
};
/* The sky follows your day: sunrise at wake-up, gold at gym time, night at lights out. */
function skyNow() {
  const {wake, bed, at, sat} = S.setup, day = today().getDay(), from = m => mod(m - wake);
  const end = from(bed) || 1440, gym = day === 0 ? 600 : from(day === 6 ? sat : at), keys = [[-50, 'night'], [0, 'sunrise'], [75, 'sunrise']];
  if (gym > 300) keys.push([190, 'day'], [gym - 130, 'day']);
  keys.push([Math.max(gym - 25, 150), 'gold'], [Math.max(gym + 85, 200), 'gold']);
  if (gym <= 300 && end > 700) keys.push([gym + 220, 'day'], [end - 330, 'day']);
  keys.push([end - 130, 'dusk'], [end - 15, 'night'], [1390, 'night']);
  let now = from(nowMin()); if (now > 1390) now -= 1440;
  const k = keys.filter((x, i) => !i || x[0] > Math.max(...keys.slice(0, i).map(y => y[0])));
  const i = Math.max(1, k.findIndex(x => x[0] >= now)), [t0, a] = k[i - 1], [t1, b] = k[i];
  const f = Math.round(Math.min(1, Math.max(0, (now - t0) / (t1 - t0))) * 20) / 20;
  return {id: a === b ? a : `${a}-${b}-${f}`, v: blendSky(a, b, a === b ? 0 : f)};
}
const mix = (a, b, f) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], f)) : a + (b - a) * f;
const blendSky = (a, b, f) => mix(SKY[a], SKY[b], f);

const FRAG = `precision highp float;
uniform vec2 res; uniform vec3 sun, sunC, zen, hor, cool, amb; uniform float stars;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
const mat2 R=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=R*p*2.03;a*=.5;}return s;}
float ridge(vec2 p,int oct){float s=0.,a=.55,w=1.;for(int i=0;i<9;i++){if(i>=oct)break;float n=1.-abs(2.*n2(p)-1.);n*=n;s+=n*a*w;w=clamp(n*1.6,0.,1.);p=R*p*2.07;a*=.5;}return s;}
float bump(vec2 p,vec2 c,float h,float r){vec2 d=p-c;float q=length(d)/r;return h*exp(-q*q*.55-q*.35);}
float land(vec2 p,int oct){
  float e=bump(p,vec2(-2.05,7.6),6.3,2.0)+bump(p,vec2(-6.4,12.),5.2,2.6)+bump(p,vec2(4.9,13.),4.6,2.3)+bump(p,vec2(1.,24.),4.6,3.2)+bump(p,vec2(11.,24.),6.2,3.8)+bump(p,vec2(-13.,26.),6.4,4.2)+bump(p,vec2(-4.,38.),6.2,5.);
  return -1.1+e*(.36+.82*ridge(p*.5+3.7,oct));}
float cloud(vec2 p){float d=length(p);return .1+.62*fbm(p*vec2(.42,.6)+7.)*fbm(p*.9+2.)*2.-.012*d*.3;}
vec3 sky(vec3 rd){
  float az=pow(clamp(dot(normalize(rd.xz),normalize(sun.xz))*.5+.5,0.,1.),5.);
  vec3 h=mix(cool,hor,az);
  float y=max(rd.y,0.);
  vec3 c=mix(h,zen,1.-exp(-y*4.2));
  float d=max(dot(rd,sun),0.);
  c+=sunC*(pow(d,900.)*3.+pow(d,60.)*.22+pow(d,9.)*.10)*(1.-stars*.8);
  float w=fbm(vec2(rd.x/(y+.12)*1.3,2.6/(y+.12)));
  c=mix(c,h*1.05+sunC*.10*az,smoothstep(.5,.85,w)*.45*smoothstep(.0,.12,y));
  if(stars>0.){vec2 g=rd.xy/rd.z*150.;vec2 id=floor(g);float s=hash(id);vec2 o=fract(g)-.5-.5*(vec2(hash(id+9.),hash(id+4.))-.5);
    c+=stars*step(.985,s)*smoothstep(.16,.0,length(o))*vec3(.8,.88,1.)*(.25+hash(id+2.))*smoothstep(.02,.25,y);}
  return c;}
void main(){
  vec2 uv=(2.*gl_FragCoord.xy-res)/res.y; uv.y-=.2;
  if(res.x>res.y)uv*=.8;
  vec3 ro=vec3(0.,1.55,0.),rd=normalize(vec3(uv,1.2));
  float t=.6,hit=0.;
  for(int i=0;i<150;i++){vec3 p=ro+rd*t;float d=p.y-max(land(p.xz,5),cloud(p.xz));if(d<.002*t){hit=1.;break;}t+=d*.42+.002*t;if(t>60.||p.y>5.5)break;}
  vec3 bg=sky(rd),c=bg;
  if(hit>.5||(rd.y<0.&&t<60.)){
    vec3 p=ro+rd*t;float h=land(p.xz,9),cl=cloud(p.xz),e=.0045*t+.003;int no=t<9.?9:t<16.?7:5;
    vec3 n=normalize(vec3(land(p.xz-vec2(e,0),no)-land(p.xz+vec2(e,0),no),2.*e,land(p.xz-vec2(0,e),no)-land(p.xz+vec2(0,e),no)));
    float sh=1.;float q=.06;for(int i=0;i<18;i++){vec3 s=p+vec3(0,.02,0)+sun*q;float d=s.y-land(s.xz,4);sh=min(sh,8.*d/q+.4);q+=max(.07,d*.6);if(sh<0.)break;}sh=clamp(sh,0.,1.);
    float snow=smoothstep(.42,.72,n.y+.28*(fbm(p.xz*5.)-.5))*smoothstep(.5,1.5,p.y+.5*fbm(p.xz*2.));
    vec3 alb=mix(vec3(.105,.095,.095)*(.6+.8*fbm(p.xz*9.)),vec3(.80,.84,.92),snow);
    float dif=max(dot(n,sun),0.)*sh;
    vec3 rock=alb*(sunC*dif*1.25+amb*(1.5+n.y)+cool*.34*max(n.y,0.)+hor*.16*max(n.x,0.));
    float ce=.09+.012*t;
    vec3 cn=normalize(vec3(cloud(p.xz-vec2(ce,0))-cloud(p.xz+vec2(ce,0)),ce*1.5,cloud(p.xz-vec2(0,ce))-cloud(p.xz+vec2(0,ce))));
    float wrap=clamp(dot(cn,sun)*.62+.38,0.,1.);
    float hollow=smoothstep(.12,.52,cl);
    vec3 mist=(amb*1.7+cool*.32)*(.45+.65*hollow)+sunC*wrap*wrap*.50*(.35+.65*hollow)*(.45+.55*sh);
    c=mix(rock,mist,smoothstep(.34,-.02,h-cl+.18*(fbm(p.xz*3.)-.5)));
    vec3 far=sky(normalize(vec3(rd.x,.012,rd.z)));
    c=mix(c,far,(1.-exp(-t*t*.0011))*.92);
  }
  c=1.-exp(-c*1.35);
  c=pow(c,vec3(.4545));
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.18);
  c+=(hash(gl_FragCoord.xy)-.5)/200.;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;

let sceneKey = '', sceneJob = 0;
/* Draws one picture into the front canvas. Resolves true if it worked. */
async function paint(v) {
  const job = ++sceneJob, w = innerWidth, h = Math.max(innerHeight, $('#scene').clientHeight), k = Math.min(1.6, devicePixelRatio || 1, Math.sqrt(9e5 / (w * h)));
  const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const gl = cv.getContext('webgl', {preserveDrawingBuffer: true, antialias: false}); if (!gl) return false;
  const pr = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('Scene:', gl.getShaderInfoLog(s)); return false; } }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n), len = Math.hypot(.31, v[0], .95);
  gl.uniform2f(u('res'), cv.width, cv.height); gl.uniform3f(u('sun'), .31 / len, v[0] / len, .95 / len);
  ['sunC', 'zen', 'hor', 'cool', 'amb'].forEach((n, i) => gl.uniform3fv(u(n), v[i + 1])); gl.uniform1f(u('stars'), v[6]);
  gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.SCISSOR_TEST);
  const strips = 14, sh = Math.ceil(cv.height / strips);
  for (let i = 0; i < strips; i++) { gl.scissor(0, i * sh, cv.width, sh); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); await new Promise(r => setTimeout(r, 8)); if (job !== sceneJob) return true; }
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; out.getContext('2d').drawImage(cv, 0, 0);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const box = $('#sky'), old = [...box.children]; box.append(out); out.getBoundingClientRect(); out.className = 'on';
  setTimeout(() => old.forEach(o => o.remove()), 1300);
  return true;
}
const PHOTO = 'daily-moves-photo';
function updateScene(force) {
  if (document.hidden) return;
  const el = $('#scene'), photo = localStorage.getItem(PHOTO), {id, v} = skyNow();
  el.style.setProperty('--mist', `rgb(${mix(v[5], v[3], .35).map(x => Math.round(255 * Math.pow(1 - Math.exp(-x * 1.5), .4545))).join()})`);
  const k = photo ? 'photo' + photo.length : `${id} ${innerWidth}x${Math.round(innerHeight / 150)}`;
  if (k === sceneKey && !force) return; sceneKey = k;
  el.classList.toggle('photo', !!photo); el.style.backgroundImage = photo ? `url(${photo})` : '';
  if (photo) { sceneJob++; $('#sky').replaceChildren(); return; }
  paint(v).then(ok => el.classList.toggle('plain', !ok)).catch(() => el.classList.add('plain'));
}
async function setPhoto(file) {
  try {
    const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    localStorage.setItem(PHOTO, c.toDataURL('image/jpeg', .8)); updateScene(true); render(); toast('Your photo is the background now');
  } catch { toast("Couldn't use that photo. Try another one."); }
}

/* Mist: two soft strips that slide a pixel at a time. Still when a workout is open or motion is off. */
(function mist() {
  const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = H * (.5 + (rnd() - .5) * .45), r = 14 + rnd() * 30, a = .03 + rnd() * .07;
    for (const o of [-W, 0, W]) { g.save(); g.translate(x + o, y); g.scale(2.6, .55); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, `rgba(255,255,255,${a})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
  }
  const layers = [...document.querySelectorAll('.mist')], still = matchMedia('(prefers-reduced-motion:reduce)'); let n = 0;
  layers.forEach(l => { l.style.webkitMaskImage = l.style.maskImage = `url(${c.toDataURL()})`; });
  setInterval(() => { if (document.hidden || still.matches || document.body.classList.contains('lock')) return; n++; layers.forEach((l, i) => { l.style.transform = `translateX(${-(n * (i ? .5 : .3)) % (i ? 900 : 1300)}px)`; }); }, 120);
})();

let resizeT; addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(updateScene, 300); });
document.addEventListener('visibilitychange', () => updateScene());
setInterval(updateScene, 60000);
updateScene();

/* If scrolling is choppy on this phone, swap the blur for solid glass. */
(function watchScroll() {
  let last = 0, slow = 0, seen = 0, on = false;
  const step = t => { if (!on) { last = 0; return; } if (last) { seen++; if (t - last > 34) slow++; } last = t; if (seen >= 90) { if (slow / seen > .35) document.documentElement.classList.add('solid'); seen = slow = 0; } requestAnimationFrame(step); };
  let stop; addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(step); } clearTimeout(stop); stop = setTimeout(() => { on = false; }, 120); }, {passive: true});
})();
