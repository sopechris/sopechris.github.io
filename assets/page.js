/* The page: scrolling feeds the paper, the pen draws, one signal fails, and the page times how long that takes to be noticed.
   The recording never leaves the browser. */
'use strict';
{
const $ = id => document.getElementById(id), { STEP, HOUR, INK, clamp, smooth, lerp } = Paper;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const strip = $('strip'), armCv = $('arm'), ax = armCv.getContext('2d'), dotCv = $('dots'), dc = dotCv.getContext('2d');
const TILE = 900, born = performance.now(), clock = () => performance.now() - born;
const secs = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s}\u00a0s` : `${Math.floor(s / 60)}\u00a0min\u00a0${s % 60}\u00a0s`; };
const mmss = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let P, W = 0, vh = 0, PEN = 0, O = 0, dpr = 1, tiles = [], left = 0, far = 0, shape = '';
let lastY = 0, lastT = 0, speed = 0, moved = 0, asked = false, chapter = -1, stops = [], lastDots = NaN;
let tFail = null, tDet = null, tKnown = null, tCaught = null; // ms since the page opened
const waits = [...strip.querySelectorAll('.wait')], hours = waits.map(e => { const [h, m] = e.firstElementChild.textContent.split(' h '); return +h + m / 60; }); // "3 h 56" is 3.93
const log = []; // how fast the visitor was scrolling, for the last chart

/* ---------- the height of the screen ---------- */
/* A phone can keep the units of its other side: an iPhone gave 390 px for 100lvh on a screen 739 px high. Then they are measured here */
function units() {
  if (visualViewport?.scale > 1.01) return; const e = document.createElement('i'), s = document.documentElement.style; e.style.cssText = 'position:fixed;height:100lvh'; document.body.append(e); const tall = e.offsetHeight, h = innerHeight; e.remove();
  if (h > tall + 2 || h < tall - 170) { s.setProperty('--sv', h / 100 + 'px'); s.setProperty('--lv', (h + 90) / 100 + 'px'); } else { s.removeProperty('--sv'); s.removeProperty('--lv'); } // the bars of the browser take 90 px at most
}
units();

/* ---------- paper ---------- */
const onTiles = (y0, y1, draw) => { for (let k = Math.max(0, Math.floor((y0 - 20) / TILE)); k < tiles.length && k * TILE < y1 + 20; k++) { const c = tiles[k].getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, -k * TILE * dpr); draw(c); } };
const canvas = (cv, w, h) => { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; };

function layout() {
  units(); const old = P, h = id => $(id).offsetHeight; W = strip.clientWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  P = Paper.make(W, { hero: h('start'), noise: h('noise'), sensor: h('sensor'), stream: h('stream'), model: h('model') }, hours);
  if (old) { for (let g = 0; g < P.N; g++) P.amp[g] = old.amp[Math.round(g * (old.N - 1) / (P.N - 1))]; far = Math.floor(far / old.at.end * P.at.end / STEP) * STEP; }
  PEN = Math.round(Math.max(Math.min(vh * .775, vh - 120), Math.min(320, vh - 78))); /* a phone on its side can be 280 px high */ O = $('story').offsetTop; /* the paper starts below the scan */ left = strip.getBoundingClientRect().left;
  strip.dataset.start = P.solo(0); dispatchEvent(new Event('paper')); // where the dots of the scan have to arrive
  tiles.forEach(c => c.remove()); tiles = [];
  for (let k = 0; k * TILE < P.at.end; k++) { const c = document.createElement('canvas'); canvas(c, W, Math.min(TILE, P.at.end - k * TILE)); c.style.top = k * TILE + 'px'; strip.insertBefore(c, dotCv); tiles.push(c); }
  const a = P.at; onTiles(a.slices, a.spread0, c => P.ghosts(c, a.slices, a.spread0));
  if (far) onTiles(0, far, c => P.draw(c, 0, far));
  if (tKnown !== null) onTiles(a.fail, a.end, c => P.thread(c, a.fail, a.end));
  canvas(dotCv, W, a.dots1 - a.dots0 + 32); dotCv.style.top = a.dots0 - 16 + 'px'; lastDots = NaN;
  canvas(armCv, innerWidth - left + 24, 64); armCv.style.left = left - 24 + 'px'; armCv.style.top = '-5px'; $('clock').style.top = $('count').style.top = PEN + 40 + 'px';
  $('ring').textContent = `slice ${P.flagged.i + 1} of ${P.slices.length}`; pin(); place(); chapter = -1; if (tKnown !== null) chart(); ask();
}
/* On a small phone a text can be taller than the screen: then it stops when its last line is in view, not its first */
function pin() { for (const t of document.querySelectorAll('.scene .txt')) { t.style.top = ''; const tall = t.offsetHeight - parseFloat(getComputedStyle(t).paddingBottom), top = parseFloat(getComputedStyle(t).top); if (top && tall > vh - top - 12) t.style.top = vh - tall - 18 + 'px'; } }
/* Notes on the paper: where they sit and when the pen reaches them */
const notes = {};
function place() {
  const a = P.at, s = P.small, tight = matchMedia('(max-width:1099px)').matches, set = (k, x, y, on, right) => { const e = strip.querySelector(`[data-k=${k}]`); e.style.top = y + 'px'; e.style.left = right ? 'auto' : x + 'px'; e.style.right = right ? W - x + 'px' : 'auto'; notes[k] = { e, on: on ?? y + e.offsetHeight - 14 }; }; // a text shows once the arm is below it
  set('axisx', P.first + 18, a.dots0 - 56); set('axisy', P.first + 18, a.dots0 - 32); set('cloud', 12, a.dots1 + 26);
  /* The pump. Texts start beside the tube, and the block falls on a line of the paper: from there, a big square is a night of eight hours */
  const x = P.side + P.reach, up = s ? 8 : 11, names = matchMedia('(min-width:1280px)').matches; strip.style.backgroundPositionY = a.blocked % 100 + 'px'; $('nights').style.top = a.blocked + 'px';
  set('blocked', x, a.blocked + (s ? 3 : 5), a.blocked); set('real', W * .54, a.tube + 8); set('never', x, a.last + (s ? 13 : 16));
  for (const [k, h] of [['night1', 0], ['night2', 24]]) { const y = a.blocked + h * HOUR + (h ? (s ? 3 : 10) : s ? 80 : names ? 10 : 50); set(k, s ? x : names ? 12 : W - 8, y, undefined, !s && !names); } // the nights stand on the free side: the pumps' names take the right one
  waits.forEach((e, i) => { const w = P.waits[i]; e.style.left = x + 'px'; e.style.top = w.text - up + 'px'; notes[`wait${i}`] = { e, on: Math.max(w.y, w.text) }; });
  Object.assign($('houston').style, { top: a.dry + 24 + 'px', height: a.late - a.dry + 46 + 'px' }); set('city', x, a.dry + 32);
  set('early', x, 0, a.early); notes.early.e.style.top = a.early + up - notes.early.e.offsetHeight + 'px'; // two lines on a phone: they end beside the dot
  set('late', x, a.late - up); set('gain', x, s ? (a.early + a.late) / 2 - 12 : a.late - up + notes.late.e.offsetHeight + 3, s ? a.late : undefined);
  set('drawn2', 12, a.spread0 - 4, a.spread0); const f = P.flagged; set('flag', -44, f.y - 60, f.y + f.h / 2, true);
  const st = P.top.stream; Object.assign($('lanes').style, { top: a.lanes - st + 'px', height: P.top.model - a.lanes + 'px' }); $('here').style.top = a.fail - st - (tight ? 8 : 12) + 'px';
}

function advance(to, hard) {
  to = to >= P.at.end ? P.at.end : Math.floor(to / STEP) * STEP; if (to <= far) return;
  const g0 = Math.round(far / STEP), y0 = far; let v = P.amp[g0]; for (let g = g0 + 1; g <= Math.ceil(to / STEP) && g < P.N; g++) P.amp[g] = v += (hard - v) * .12;
  far = to; onTiles(y0, far, c => P.draw(c, y0, far));
}

/* ---------- one frame, only when something moves ---------- */
const ask = () => { if (!asked && P) { /* a reloaded page can scroll before its fonts are here */ asked = true; requestAnimationFrame(frame); } };
function frame(now) {
  asked = false; const y = scrollY - O, dt = clamp(now - lastT, 8, 100), v = Math.abs(y - lastY) / dt, a = P.at; lastT = now; lastY = y;
  speed += (v - speed) * (1 - Math.exp(-dt / 90));
  const pen = y + PEN; if (far && pen < 0 && tFail === null && !still) { onTiles(0, far, c => c.clearRect(-50, -20, W + 100, far + 60)); far = 0; lastDots = NaN; } // back in the dark, the recording starts again, so the pen always arrives with its line
  const fresh = far === 0;
  if (speed > .02 && (!log.length || clock() - log.at(-1)[0] > 60)) log.push([clock(), speed]);
  advance(pen, fresh || pen - far > vh * 1.5 ? 1 : clamp(.5 + speed * .32, .5, 2.1));
  if (tFail === null && pen >= a.fail) { tFail = clock(); broken = true; }
  if (tKnown === null && pen >= a.end) confess();
  const d = clamp(pen, a.dots0 - 20, a.dots1 + 340); if (d !== lastDots) { lastDots = d; dc.setTransform(dpr, 0, 0, dpr, 0, 0); dc.clearRect(0, 0, W, dotCv.height); dc.translate(0, 16 - a.dots0); P.dots(dc, still ? 1e6 : pen, still ? 1e6 : far); }
  for (const k in notes) notes[k].e.classList.toggle('on', far >= notes[k].on);
  drawArm(pen, now); index(pen, y); readout(pen); later(y);
  if (y !== shape) { shape = y; moved = now; } if (!still && now - moved < 5000 && pen > -24 && pen < a.end + 200) ask(); // the pen trembles a little, while it can be seen
}
function drawArm(pen, now) {
  const a = P.at, off = smooth((pen - a.end) / 170) * (armCv.width / dpr + 40); const up = far - pen > 70; armCv.style.opacity = pen < -24 ? 0 : up ? .16 : 1; armCv.style.transform = `translateY(${PEN}px)`; // it shows when the edge of the paper gets to it
  ax.setTransform(dpr, 0, 0, dpr, 0, 0); ax.clearRect(0, 0, armCv.width, 64); if (still || pen > a.end + 170) return;
  const shake = Math.sin(now * .031) * Math.sin(now * .0173) * 1.8 * clamp(1 - (now - moved - 3500) / 1500), rest = pen >= far ? far : pen, xs = P.pens(Math.min(rest, a.end)), h = P.head(pen); if (h !== null) xs.push(h);
  const half = xs.length > 2 ? clamp(P.W / xs.length * .36, 1.4, 8) : P.small ? 7 : 9, tall = xs.length > 2 ? 12 + half : 20;
  ax.translate(24 + off, 2); ax.fillStyle = INK.ink; ax.strokeStyle = INK.ink; ax.lineWidth = P.small ? 8 : 10; ax.lineCap = 'round';
  ax.beginPath(); ax.moveTo(Math.min(...xs) - (P.small ? 8 : 14), 25); ax.lineTo(armCv.width / dpr + 40, 25); ax.stroke();
  ax.beginPath(); for (const x of xs) { ax.moveTo(x + shake, 0); ax.lineTo(x + half, tall); ax.lineTo(x + half, 22); ax.lineTo(x - half, 22); ax.lineTo(x - half, tall); ax.closePath(); } ax.fill();
}
/* A live counter under the arm: molecules, hours without an alarm, sensors, slices */
function readout(pen) {
  const a = P.at, e = $('count'); let t = '';
  if (pen > a.dots0 && pen < a.dots1 + 60) t = `${Math.round(175 * clamp((pen - a.dots0) / (a.dots1 - a.dots0)))}${P.small ? '\u00a0/\u00a0175' : ' of 175 molecules'}`;
  else if (pen > a.blocked && pen < a.dry) { const mute = P.waits.filter(w => pen < w.y).length; t = `hour ${Math.floor((pen - a.blocked) / HOUR)}${P.small ? '' : `, ${mute ? `${mute} of ${P.waits.length}` : 'one run'} still silent`}`; }
  else if (pen > a.split - 60 && pen < a.band0) { const n = P.pens(Math.max(pen, a.split - 1)).length; t = `${n} sensor${n > 1 ? 's' : ''}`; }
  else if (pen > a.slices && pen < a.spread0) { const n = P.slices.filter(s => pen > s.y - s.h / 2).length; t = `${P.small ? '' : 'slice '}${Math.max(1, n)} of ${P.slices.length}`; }
  if (far - pen > 70) t = ''; if (t && e.textContent !== t) e.textContent = t; e.classList.toggle('on', !!t); $('clock').style.opacity = far - pen > 70 || tKnown !== null || pen < 40 || (P.W < 380 && t) ? 0 : 1;
}
/* The needle on the scale plate says where you are */
const items = [...document.querySelectorAll('#plate a')];
function index(pen, y) {
  const t = P.top, from = [0, t.sensor, t.stream, t.model, t.end, $('work').offsetTop - O], bottom = document.documentElement.scrollHeight - O - vh + PEN, i = Math.max(0, from.findLastIndex(v => pen >= v));
  if (i !== chapter) { chapter = i; items.forEach((e, k) => (k === i ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'))); stops = items.map(e => [e.offsetLeft, e.offsetWidth]); }
  const f = clamp((pen - from[i]) / ((from[i + 1] ?? bottom) - from[i])); $('needle').style.transform = `translateX(${stops[i][0] + f * stops[i][1]}px)`;
}

/* Short answers appear on a strip at the bottom, never on top of the text */
let toastT; const tell = text => { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600); };

/* ---------- the failure ---------- */
let broken = false; const read = Paper.reading(Date.now() % 1e6), notices = Paper.detector(); for (let i = 0; i < 160; i++) notices(read(false));
let quiet = 0; const watch = setInterval(() => { if (broken) quiet++; if (notices(read(broken)) && broken) { tDet = quiet * .05; clearInterval(watch); $('det').textContent = tDet.toFixed(1); if (tKnown !== null) chart(); } }, 50);

function confess() {
  tKnown = clock(); $('alert').classList.add('on'); $('here').hidden = false; $('stream').classList.add('known'); const gapMs = tKnown - tFail, a = P.at;
  if (tCaught === null) { $('said').textContent = gapMs < 3000 ? 'This page’s signal failed a moment ago.' : `This page’s signal failed ${secs(gapMs)} ago.`; $('here').querySelector('span').textContent = `You found out ${secs(gapMs)} later.`; }
  chart(); let y = a.end; if (still) return onTiles(a.fail, a.end, c => P.thread(c, a.fail, a.end));
  const t0 = performance.now(), climb = now => { const to = lerp(a.end, a.fail, smooth((now - t0) / 900)); onTiles(to, y, c => P.thread(c, to, y)); y = to; if (y > a.fail) requestAnimationFrame(climb); }; requestAnimationFrame(climb);
}
$('lanes').addEventListener('click', e => {
  const r = strip.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, a = P.at; if (y > far) return;
  const near = Math.abs(P.centre(P.failLane, y) - x) <= (e.pointerType === 'touch' ? 14 : 8);
  if (tFail !== null && near && y > a.fail - 14) { if (tCaught === null && tKnown === null) { tCaught = clock() - tFail; $('said').textContent = `You caught this page’s signal failing, in ${secs(tCaught)}.`; $('how').firstChild.textContent = 'A small detector running in your browser took '; $('here').querySelector('span').textContent = `You saw it in ${secs(tCaught)}.`; } tell(`You caught it in ${secs(tCaught ?? tKnown - tFail)}. The detector took ${(tDet ?? 1.3).toFixed(1)}\u00a0s.`); onTiles(a.fail, far, c => P.thread(c, a.fail, Math.min(a.fail + 1, far))); }
  else tell(tFail === null ? 'All fine so far.' : 'That one is fine.');
});

/* ---------- the visit, as one last strip ---------- */
function chart() {
  const svg = $('visit'), w = svg.clientWidth, H = svg.clientHeight, end = tKnown, X = t => clamp(t / end) * w, mid = H / 2 + 6, amp = 30, n = Math.max(40, Math.floor(w / 3)), bins = new Float32Array(n + 1), r = Paper.wander(n + 1, 5, .3, .75);
  for (const [t, v] of log) { const b = Math.min(n, Math.round(t / end * n)); bins[b] = Math.max(bins[b], Math.min(1, .25 + v * .35)); }
  const pts = Array.from({ length: n + 1 }, (_, i) => [i / n * w, mid + clamp(r[i], -1.45, 1.45) * amp * Math.max(bins[i], bins[i - 1] * .6 || 0, bins[i + 1] * .6 || 0)]), xf = X(tFail), xd = X(tFail + (tDet ?? 1.3) * 1000), xk = tCaught === null ? w : X(tFail + tCaught);
  const path = p => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(''), early = xf < w * .45;
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  svg.innerHTML = `<rect x="0" y="${mid - 48}" width="${w}" height="96" fill="none" stroke="#D6CFEA"/><rect x="${xf}" y="${mid - 48}" width="${Math.max(2, xk - xf)}" height="96" fill="#FBE3DF"/>
    <path d="${path(pts.filter(p => p[0] <= xf + 3))}" fill="none" stroke="${INK.trace}" stroke-width="2.6" stroke-linejoin="round"/><path d="${path(pts.filter(p => p[0] >= xf - 3))}" fill="none" stroke="${INK.alarm}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M${xf} ${mid - 62}V${mid + 48}M${xk - 1} ${mid - 84}V${mid + 48}" stroke="${INK.alarm}" stroke-width="3"/><path d="M${xd} ${mid - 48}V${mid + 54}" stroke="${INK.ink}" stroke-width="3"/>
    <text class="r" x="${early ? xf + 9 : xf - 9}" y="${mid - 57}" text-anchor="${early ? 'start' : 'end'}">The signal failed</text>
    <text class="r" x="${xk - 10}" y="${mid - 78}" text-anchor="end">You ${tCaught === null ? 'found out' : 'saw it'}, ${secs(tCaught ?? tKnown - tFail)} later</text>
    <text x="${early ? xd + 9 : xd - 9}" y="${mid + 72}" text-anchor="${early ? 'start' : 'end'}">The detector noticed, ${(tDet ?? 1.3).toFixed(1)} s later</text><text class="n" x="0" y="${H - 4}">You arrived</text>`;
  for (const t of svg.querySelectorAll('text')) { const b = t.getBBox(), over = b.x + b.width - w; if (b.x < 0 || over > 0) t.setAttribute('x', +t.getAttribute('x') - (b.x < 0 ? b.x : over)); } // never off the edge
}

/* ---------- the rematch ---------- */
const game = $('game'), gc = game.getContext('2d'); let play = null, G = { w: 0, h: 0 };
function fresh(count) { G = { w: game.clientWidth, h: game.clientHeight, count, step: 5, keep: Math.ceil(game.clientWidth / 5) + 3 }; canvas(game, G.w, G.h); G.sets = Array.from({ length: count }, (_, j) => { const next = Paper.reading(900 + j * 37 + Math.floor(Math.random() * 1e5)), wolf = Paper.detector(); const vals = []; for (let i = 0; i < Math.max(170, G.keep); i++) { const v = next(false); wolf(v); vals.push(v); } return { next, wolf, vals: vals.slice(-G.keep), dead: false }; }); }
function show(shift = 0) {
  const { w, h, count, sets, step } = G, gapY = h / count, amp = Math.min(46, gapY * .46); gc.setTransform(dpr, 0, 0, dpr, 0, 0); gc.clearRect(0, 0, w, h); gc.lineJoin = 'round'; gc.lineWidth = count > 1 ? 1.4 : 3;
  if (count > 1 && G.pick !== undefined) { gc.fillStyle = '#DCD0F5'; gc.fillRect(0, gapY * G.pick - 2, w, gapY + 4); } // the line that the keyboard is on
  sets.forEach((s, j) => { const y = gapY * (j + .5), red = play?.over && s.dead; gc.strokeStyle = red ? INK.alarm : INK.pens[Paper.inkOf(j)]; gc.lineWidth = red ? 4 : count > 1 ? 1.4 : 3; gc.beginPath(); s.vals.forEach((v, i) => { const x = w - (s.vals.length - 1 - i) * step - shift + step; i ? gc.lineTo(x, y + v * amp) : gc.moveTo(x, y + v * amp); }); gc.stroke(); });
}
function start(count, keys) {
  fresh(count); if (keys) { G.pick = Math.floor(count / 2); game.focus(); } play = { count, tick: 0, failAt: 50 + Math.floor(Math.random() * 90), who: Math.floor(Math.random() * (count * .8) + count * .1), det: null, t0: performance.now(), over: false }; say((count > 1 ? 'Watching all of them. One will stop.' : 'Watching. It will stop.') + (keys ? count > 1 ? ' Choose it with the arrows and press Space.' : ' Press Space when it does.' : ''));
  for (const b of [$('one'), $('many')]) b.disabled = false; loop();
}
const say = t => { $('score').textContent = t; };
function loop() {
  const p = play; requestAnimationFrame(function run(now) {
    if (play !== p) return; const due = (now - p.t0) / 50; while (p.tick < due) { p.tick++; if (p.tick === p.failAt) G.sets[p.who].dead = true; for (const s of G.sets) { const v = s.next(s.dead); s.vals.push(v); if (s.vals.length > G.keep) s.vals.shift(); if (s.wolf(v) && s.dead && p.det === null) p.det = (p.tick - p.failAt) * .05; } }
    if (!p.over && p.tick > p.failAt + 400) finish(null); show((due % 1) * G.step - G.step); if (!p.over || p.tick < p.end + 6) requestAnimationFrame(run);
  });
}
function finish(sec) {
  const p = play; p.over = true; p.end = p.tick; const d = (p.det ?? 1.3).toFixed(1), you = sec === null ? null : sec.toFixed(1);
  if (p.count === 1) say(you === null ? `It stopped 20 s ago. The detector took ${d} s. Try again?` : `You: ${you} s. The detector: ${d} s. Now try ${$('many').dataset.n}.`);
  else say(you === null ? `It stopped 20 s ago. The detector took ${d} s, watching all ${p.count}.` : `You: ${you} s. The detector: ${d} s, watching all ${p.count}.`);
}
function tap(j, slack) {
  const p = play, dead = p.tick >= p.failAt;
  if (dead && Math.abs(j - p.who) <= slack) finish((performance.now() - p.t0) / 1000 - p.failAt * .05); else say(dead ? 'That one is still moving. Keep looking.' : 'Nothing has failed yet.');
}
game.addEventListener('pointerdown', e => { if (!play || play.over) return; const n = play.count, y = e.clientY - game.getBoundingClientRect().top; tap(clamp(Math.floor(y / G.h * n), 0, n - 1), n > 1 ? Math.ceil((e.pointerType === 'touch' ? 14 : 7) / (G.h / n)) : 0); });
game.addEventListener('keydown', e => {
  const move = { ArrowUp: -1, ArrowDown: 1 }[e.key], press = e.key === ' ' || e.key === 'Enter'; if (!press && !(move && G.count > 1 && play && !play.over)) return; e.preventDefault();
  if (move) G.pick = clamp((G.pick ?? Math.floor(G.count / 2)) + move, 0, G.count - 1); else if (e.repeat) return; else if (!play || play.over) start(play?.count ?? 1, true); else tap(G.pick ?? 0, 0);
});
const lots = matchMedia('(max-width:699px)').matches ? 24 : 64; $('many').dataset.n = lots; $('many').textContent = `Watch ${lots} signals`; $('one').onclick = e => start(1, !e.detail); $('many').onclick = e => start(lots, !e.detail); // a click with no detail comes from the keyboard

/* ---------- the main buttons lean towards the mouse ---------- */
if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) for (const b of document.querySelectorAll('.btn.main')) {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), [x, y = 0] = getComputedStyle(b).translate.split(' ').map(v => parseFloat(v) || 0), lean = (at, size, most) => (clamp(at / size - .5, -.5, .5) * most).toFixed(1); b.style.translate = `${lean(e.clientX - r.left + x, r.width, 12)}px ${lean(e.clientY - r.top + y, r.height, 8)}px`; });
  b.addEventListener('pointerleave', () => { b.style.translate = ''; });
}

/* ---------- drawings, the head and the signature ---------- */
Drawings.fill(document);
const inside = Drawings.head($('head')), strokes = Drawings.sign($('sign')), sizes = strokes.map(p => p.getTotalLength()), whole = sizes.reduce((s, v) => s + v, 0); let signed = still;
if (!still) { inside.style.strokeDasharray = 1; inside.style.strokeDashoffset = 1; strokes.forEach((p, i) => { p.style.strokeDasharray = sizes[i] + 1; p.style.strokeDashoffset = sizes[i] + 1; }); }
// each stamp gets its postmark when you reach it
const post = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { post.unobserve(e.target); const li = e.target.closest('li'); setTimeout(() => e.target.querySelector('.mark').classList.add('hit'), li ? 250 + 170 * [...li.parentNode.children].indexOf(li) : 350); } }, { threshold: .55 });
for (const e of document.querySelectorAll('.stamp')) post.observe(e);
function write(t0) {
  requestAnimationFrame(function run(now) {
    let run_ = clamp((now - t0) / 2800) * whole, tip = null; strokes.forEach((p, i) => { const q = clamp(run_ / sizes[i]); p.style.strokeDashoffset = (1 - q) * (sizes[i] + 1); if (run_ > 0 && q < 1) tip = p.getPointAtLength(run_); run_ -= sizes[i]; });
    const nib = $('nib'); if (tip) nib.setAttribute('transform', `translate(${tip.x} ${tip.y})`); nib.setAttribute('opacity', tip ? 1 : 0); if (now - t0 < 2800) requestAnimationFrame(run); // the first frame can carry a time from before t0
  });
}
let dark = true; function later(y) { // what happens after the recording ends
  if (document.body.classList.toggle('before', y < -70) !== dark) { dark = !dark; document.querySelector('meta[name=theme-color]').content = dark ? '#22164A' : '#FFFFFF'; } // the phone's own bar takes the colour of what is under it
  document.body.classList.toggle('after', y > P.at.end + 40); if (still) return;
  const h = $('head').getBoundingClientRect(); if (h.top < vh && h.bottom > 0) inside.style.strokeDashoffset = 1 - clamp((vh * .92 - h.top) / (vh * .55 + h.height * .3));
  if (!signed && $('sign').getBoundingClientRect().bottom < vh - 8) { signed = true; write(performance.now()); }
}

/* ---------- the visit counter ---------- */
/* With no counter service in _config.yml, each browser counts its own visits, once the visitor says yes to the notice. With one, the number is everybody's. */
function count(n) {
  const digits = String(n).padStart(4, '0');
  for (const e of document.querySelectorAll('.odo')) {
    e.innerHTML = `<span aria-hidden="true">${[...digits].map(() => '<i><b>0\n1\n2\n3\n4\n5\n6\n7\n8\n9</b></i>').join('')}</span><em class="sr">${n}</em>`;
    const roll = () => e.querySelectorAll('i b').forEach((b, i) => { b.style.transform = `translateY(-${digits[i] * 10}%)`; });
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); setTimeout(roll, still ? 0 : 500); } }).observe(e);
  }
}
function visits() {
  const e = document.querySelector('.odo'); if (!e) return; // the counter gave no answer before, and the row is gone
  const code = e.dataset.code;
  if (!code) { let n = 1; try { if (localStorage.getItem('notice') === 'yes') { n = (+localStorage.getItem('visits') || 0) + 1; localStorage.setItem('visits', n); } } catch { /* private window: this is visit 1 */ } return count(n); }
  fetch(`https://${code}.goatcounter.com/counter/TOTAL.json`).then(r => r.json()).then(d => count(+d.count.replace(/\D/g, ''))).catch(() => e.parentNode.remove()); // no answer, no row
}

/* ---------- start ---------- */
/* the last sheet: what this visit looked like */
const report = () => { const spot = $('top').dataset.found; if (spot) { $('r-spot').hidden = false; $('r-spot').lastElementChild.textContent = secs(spot * 1000); } $('r-n').textContent = P.n; $('r-det').textContent = `${(tDet ?? 1.3).toFixed(1)}\u00a0s`; if (tKnown === null) return; $('r-how').textContent = tCaught === null ? 'You found out in' : 'You saw it in'; $('r-you').textContent = secs(tCaught ?? tKnown - tFail); };
const tickClock = () => { const t = clock(); $('r-time').textContent = mmss(t); if (tKnown !== null) report(); $('clock').textContent = mmss(t) + (P && !P.small && t < 25000 ? ' on this page' : ''); }; 
function begin() {
  lastT = performance.now(); layout(); lastY = scrollY - O; requestAnimationFrame(() => document.documentElement.classList.add('set'));
  visits(); if (still) { advance(P.at.end, 1); document.body.classList.add('still'); } tickClock(); setInterval(tickClock, 1000); fresh(lots); show(); ask();
}
addEventListener('scroll', ask, { passive: true }); addEventListener('answered', visits); // the notice at the bottom
let size = [innerWidth, innerHeight], wait; addEventListener('resize', () => { if (innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 170 && innerHeight >= PEN + 78 && $('story').offsetTop === O) return; /* only the bars of a phone moved */ clearTimeout(wait); wait = setTimeout(() => { size = [innerWidth, innerHeight]; layout(); if (!play) { fresh(lots); show(); } }, 120); });
(document.fonts?.ready ?? Promise.resolve()).then(begin);
}
