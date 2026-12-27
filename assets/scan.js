/* The chest at the top of the page: a real CT scan that opens where the cursor is. Plain WebGL, no library.
   art/scan.py makes its two files. One unit is half the height of the piece of scan, and y goes up.
   When you scroll on, the dots leave the body and become the line that the pen goes on with. */
'use strict';
{
const $ = id => document.getElementById(id), root = $('top'), hold = root.querySelector('.hold'), cv = $('scan'), slot = $('slot'), dial = $('dial'), tag = $('tag'), told = $('told');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => 1 - (1 - clamp(t)) ** 3, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const LOW = 186, HIGH = 392, ALL = 543, PITCH = .4, LIFT = .5; // the slices of the scan that are used, and how many it has
const SPOT = [-.728, -.243, -.291, .062]; // made up: x, y, z and size. Not in the scan, painted over it
const sliceOf = y => Math.round(LOW + (y + 1) / 2 * (HIGH - LOW)), heightOf = s => (s - LOW) / (HIGH - LOW) * 2 - 1;

const TURN = `uniform vec4 turn; uniform vec4 place; // sin and cos of the turn and of the tilt; centre and scale in px, and the size of a dot
  vec3 turned(vec3 v) { v = vec3(v.x*turn.y + v.z*turn.x, v.y, v.z*turn.y - v.x*turn.x); return vec3(v.x, v.y*turn.w - v.z*turn.z, v.z*turn.w + v.y*turn.z); }
  float near(vec3 v) { return 1./(1. - v.z*.16); }`;
const DOTS = [`precision highp float; attribute vec3 p, n; attribute vec3 m; ${TURN}
  uniform vec2 size; uniform vec4 cut; uniform vec3 mouse; uniform vec4 line; uniform vec3 go; varying vec4 ink; // cut: height, how open, which half, time
  void main() {
    float d = p.y - cut.x, up = step(0., d); vec3 q = p; q.y += up*cut.y*${LIFT.toFixed(2)};
    vec3 v = turned(q), f = turned(n); float k = near(v); vec2 s = place.xy + vec2(v.x, -v.y)*place.z*k;
    vec2 away = s - mouse.xy; float push = mouse.z*exp(-dot(away, away)/(place.z*place.z*.05)); s += away/(length(away) + 1.)*push*place.z*.10;
    float a = m.y*6.283, in_ = smoothstep(m.z*.45, m.z*.45 + .55, go.x); vec2 noise = place.xy + vec2(cos(a), sin(a)*.8)*place.z*(1.1 + 1.5*m.z); s = mix(noise, s, 1. - pow(1. - in_, 3.));
    float late = clamp(p.y*.42 + .5, 0., 1.)*.52 + m.z*.16, out_ = smoothstep(late, late + .32, go.y), w = clamp(late/.68 + (m.y - .5)*.5, 0., 1.); w = mix(w, m.y, .55)*(line.y + 90.) - 90.; // the body empties from below, and what leaves first is nearest to the paper
    vec2 end = vec2(line.x + (sin(w*.031) + sin(w*.083 + 1.)*.7 + sin(w*.21)*.35 + sin(w*.47)*.2)*line.w*smoothstep(0., 110., w), line.z - w);
    s = mix(s, end, out_) + vec2(0., sin(out_*3.1416)*place.z*.35*(m.x - .6));
    float front = smoothstep(-.35, .75, f.z), rim = 1. - abs(f.z), edge = exp(-d*d*900.)*cut.y*(1. - up), ghost = mix(1., .34, up*cut.y);
    float deep = mix(.22, 1., smoothstep(-.75, .45, v.z)); vec3 bone = vec3(.95, .93, 1.), lung = vec3(.62, .50, .87), heart = vec3(.80, .38, .88); vec3 c = m.x < .5 ? bone : m.x < 1.5 ? lung : heart;
    float light = (m.x < .5 ? .10 + .85*front : m.x < 1.5 ? .05 + .34*front + .30*rim*rim : .10 + .62*front)*ghost*deep;
    c = mix(c, vec3(1.), max(edge, push*.6)); light = max(light, max(edge*.9, push*.55*ghost)); c = mix(c, vec3(.86, .81, .97), out_); light = mix(light, .9, out_)*smoothstep(0., .25, in_)*mix(1., smoothstep(go.z, go.z + 90., s.y), out_); // the top of the line comes out of the dark, below the links
    ink = vec4(c*light, light); gl_PointSize = place.w*k*(m.x < .5 ? 1. : m.x < 1.5 ? .92 : 1.)*(1. + push*.7 + edge*.35);
    gl_Position = up == cut.z ? vec4(s.x/size.x*2. - 1., 1. - s.y/size.y*2., 0., 1.) : vec4(9., 9., 9., 1.);
  }`, `precision mediump float; varying vec4 ink; void main() { gl_FragColor = ink*smoothstep(.5, .34, length(gl_PointCoord - .5)); }`];
const PLANE = [`precision highp float; attribute vec2 p; ${TURN} uniform vec2 size; uniform vec4 cut; varying vec2 at;
  void main() { at = p; vec3 v = turned(vec3(p.x*1.2, cut.x, p.y*.872)); float w = 1./near(v); vec2 s = place.xy + vec2(v.x, -v.y)*place.z/w; gl_Position = vec4(vec2(s.x/size.x*2. - 1., 1. - s.y/size.y*2.)*w, 0., w); }`,
  `precision highp float; varying vec2 at; uniform sampler2D film; uniform vec4 cut; uniform vec4 spot; uniform float found;
  vec2 tile(float i) { vec2 t = clamp((at + 1.)/2., vec2(.004, .006), vec2(.996, .994)); return texture2D(film, (vec2(mod(i, 8.), floor(i/8.)) + t)/vec2(8., 7.)).ra; }
  void main() {
    float s = clamp((cut.x + 1.)/2., 0., 1.)*55., i = floor(s); vec2 two = mix(tile(i), tile(min(i + 1., 55.)), s - i); float g = two.x, body = smoothstep(.35, .65, two.y);
    vec3 here = vec3(at.x*1.2, cut.x, at.y*.872); float r = distance(here, spot.xyz), flat_ = distance(here.xz, spot.xz), wide = abs(cut.x - spot.y) < spot.w ? 1. : 0.;
    g = max(g, .80*smoothstep(spot.w, spot.w*.72, r + .006*sin(here.x*160.)*sin(here.z*140.)));
    vec3 c = mix(vec3(.06, .035, .16), vec3(.38, .28, .66), smoothstep(0., .56, g)); c = mix(c, vec3(.72, .64, .95), smoothstep(.54, .74, g)); c = mix(c, vec3(1.), smoothstep(.74, .93, g)); c = mix(c, vec3(.90, .86, 1.), (1. - smoothstep(.6, 1., two.y))*.8);
    float ring = found*wide*smoothstep(.016, .008, abs(flat_ - spot.w*1.9)); c = mix(c, vec3(1., .27, .22), ring);
    float a = max(body, ring)*cut.y; gl_FragColor = vec4(c*a, a);
  }`];

let gl, dots, plane, count = 0, W = 0, H = 0, dpr = 1, place = [0, 0, 1], line = [0, 0, 0, 0], fade = 0, foot = 0, shown = 0, asked = false, last = 0, born = 0, awake = 0;
let cut = .95, goal = .12, open = 0, yaw = -.35, aim = -.18, push = 0, at = [0, 0], hand = false, over = false, found = 0, ringed = 0, drag = null;

function program([v, f]) {
  const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
}
function unpack(buf) { // 6 bytes a dot: x, y, z in 12 bits, then the normal in 6 + 6
  const head = new DataView(buf), sizes = [0, 2, 4].map(i => head.getUint16(i, true)), b = new Uint8Array(buf, 6); count = sizes[0] + sizes[1] + sizes[2]; if (buf.byteLength !== 6 + 6 * count) throw Error('not the scan'); const out = new Float32Array(count * 9); let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0, o = 0, k = 0; i < count; i++, o += 9) {
    const j = i * 6, q = [b[j] | (b[j + 1] & 15) << 8, b[j + 1] >> 4 | b[j + 2] << 4, b[j + 3] | (b[j + 4] & 15) << 8].map(v => (v / 4095 * 2 - 1) * 1.25); let x = (b[j + 4] >> 4 | (b[j + 5] & 3) << 4) / 63 * 2 - 1, y = (b[j + 5] >> 2) / 63 * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
    const l = Math.hypot(x, y, z); while (i >= sizes.slice(0, k + 1).reduce((s, v) => s + v, 0)) k++; out.set([...q, x / l, y / l, z / l, k, chance(), chance()], o);
  }
  return out;
}
function fit() {
  const r = cv.getBoundingClientRect(), s = slot.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const unit = Math.min(s.height / 2.5, s.width / 2.2); place = [s.left - r.left + s.width / 2, s.top - r.top + s.height / 2 + unit * .24, unit];
  const p = $('strip').getBoundingClientRect(); line = [p.left - r.left + (+$('strip').dataset.start || p.width / 2), H * 1.05, 0, Math.min(p.width * 1.9, H) * .035]; const free = Math.max(...[...hold.querySelectorAll('.who>span,.ways a,.one .row>span')].map(e => e.getBoundingClientRect().right)) - r.left < line[0] - line[3] * 2.6; // on a phone the line stands beside the words, so it comes from the top edge
  fade = free ? -90 : Math.max(s.top - r.top, H * .13); foot = root.offsetTop + root.offsetHeight; ask();
}
const ask = () => { if (!asked && gl && born) { asked = true; requestAnimationFrame(frame); } };
function frame(now) {
  asked = false; if (!gl || scrollY > foot) return; const dt = Math.min(now - last, 60); last = now; const slow = ms => (still ? 1 : 1 - Math.exp(-dt / ms)), t = now - born;
  const room = root.offsetHeight - hold.offsetHeight, edge = $('strip').getBoundingClientRect().top - cv.getBoundingClientRect().top, leave = still ? 0 : room > 40 ? clamp(scrollY / (room - H * .34)) : clamp((scrollY - H * .15) / (H * .7)), go = still ? 1 : clamp(t / 1700);
  if (!hand && !still) goal = .95 - .83 * smooth((t - 1300) / 1500); const shut = leave > .02 || go < .7;
  cut += (goal - cut) * slow(hand ? 70 : 40); open += ((shut ? 0 : 1) - open) * slow(shut ? 90 : 220); yaw += (aim - yaw) * slow(260); push += ((over && !shut && !still ? 1 : 0) - push) * slow(160); ringed += ((found ? 1 : 0) - ringed) * slow(120);
  line[2] = edge; draw(go, leave); // the line hangs from the edge of the paper and moves with it. It goes on 90 px under the paper: a phone scrolls the paper a little before this drawing
  hold.style.setProperty('--go', leave.toFixed(3)); const n = sliceOf(cut); if (n !== shown) tag.firstElementChild.textContent = shown = n; if (document.activeElement !== dial || !awake) dial.value = n;
  const busy = Math.abs(goal - cut) > .0006 || Math.abs((shut ? 0 : 1) - open) > .004 || Math.abs(aim - yaw) > .001 || Math.abs((over && !shut && !still ? 1 : 0) - push) > .004 || Math.abs((found ? 1 : 0) - ringed) > .01 || go < 1 || (!hand && t < 3000 && !still);
  if (busy) ask();
}
function draw(go, leave) {
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const mouse = [at[0], at[1], push];
  const set = ({ p, u }, half) => { gl.useProgram(p); gl.uniform4f(u.turn, Math.sin(yaw), Math.cos(yaw), Math.sin(PITCH), Math.cos(PITCH)); gl.uniform4f(u.place, ...place, clamp(place[2] * .0125, 1.7, 3.6) * dpr); gl.uniform2f(u.size, W, H); gl.uniform4f(u.cut, cut, open, half, 0); };
  const half = up => { set(dots, up); gl.uniform3f(dots.u.mouse, ...mouse); gl.uniform4f(dots.u.line, ...line); gl.uniform3f(dots.u.go, go, leave, fade); gl.bindBuffer(gl.ARRAY_BUFFER, dots.buf); for (const [n, s, o] of [['p', 3, 0], ['n', 3, 12], ['m', 3, 24]]) { const a = gl.getAttribLocation(dots.p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 36, o); } gl.drawArrays(gl.POINTS, 0, count); };
  half(0); // below the cut, then the slice, then what is lifted off
  if (open > .01) { set(plane, 0); gl.uniform4f(plane.u.spot, ...SPOT); gl.uniform1f(plane.u.found, ringed); gl.bindBuffer(gl.ARRAY_BUFFER, plane.buf); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); const a = gl.getAttribLocation(plane.p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(a); }
  half(1);
}

/* ---------- the cursor, the finger and the keys ---------- */
const take = () => { hand = true; awake ||= performance.now(); ask(); };
hold.addEventListener('pointermove', e => {
  if (!born) return; // the scan is still on its way
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (e.pointerType === 'touch') { if (!drag) return; goal = clamp(drag[1] + (x - drag[0]) / W * 2.2, -.93, .93); aim = -.18 + (x - drag[0]) / W * .5; return take(); } // up and down is for scrolling, so a finger goes sideways
  if (performance.now() - born < 1500) return; if (e.target === dial && e.buttons) return; at = [x, y]; over = Math.hypot(x - place[0], (y - place[1]) * .9) < place[2] * 1.35; goal = clamp((place[1] - y) / (Math.cos(PITCH) * place[2]), -.93, .93); aim = (x / W - .5) * -1.1; take();
});
hold.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !e.target.closest('a,button,input')) drag = [e.clientX - cv.getBoundingClientRect().left, cut]; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { drag = null; }); root.addEventListener('pointerleave', () => { over = false; ask(); });
dial.addEventListener('input', () => { goal = heightOf(+dial.value); over = false; take(); });
let wait; const say = on => told.parentNode.classList.toggle('told', on); // the answer takes the place of the question, so nothing moves
const look = () => { if (found || !gl || !born) return; if (Math.abs(cut - SPOT[1]) < SPOT[3] * 1.15) { found = (performance.now() - born) / 1000; root.dataset.found = found.toFixed(1); told.innerHTML = `<b>Found, after ${found < 60 ? found.toFixed(1) + '\u00a0s' : Math.floor(found / 60) + '\u00a0min'}.</b> Scroll to start the recording.`; say(true); } else { told.textContent = 'Not on this slice.'; say(true); clearTimeout(wait); wait = setTimeout(() => { if (!found) say(false); }, 1600); } ask(); };
hold.addEventListener('click', e => { if (!e.target.closest('a,button,input') && !getSelection().toString()) look(); }); $('seen').addEventListener('click', look);

/* ---------- start ---------- */
async function start() {
  gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true }); if (!gl) throw Error('no WebGL');
  const film = new Image(); film.src = cv.dataset.film; const [buf] = await Promise.all([fetch(cv.dataset.dots).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), film.decode()]);
  dots = program(DOTS); plane = program(PLANE); const store = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }; dots.buf = store(unpack(buf)); plane.buf = store(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (still) cut = goal; fit(); born = last = performance.now(); root.classList.add('live'); ask();
  new ResizeObserver(fit).observe(hold); addEventListener('scroll', ask, { passive: true }); addEventListener('paper', fit);
}
const flat = () => { gl = null; hold.style.removeProperty('--go'); root.classList.remove('live'); root.classList.add('flat'); }; // the still picture takes its place
cv.addEventListener('webglcontextlost', flat); start().catch(flat);
}
