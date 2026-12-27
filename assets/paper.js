/* What the pen draws, in paper coordinates: x across the strip, y down from the top of the story.
   There is no DOM in here, so the same code draws the live page and its stills. */
'use strict';
const Paper = (() => {
  const STEP = 4, TAU = Math.PI * 2;
  const HOUR = 12.5; // px of paper per hour while a pump is blocked: one big square of the paper is a night of eight hours
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
  // Sensor noise: a value that wanders but is always pulled back to its baseline.
  const wander = (n, seed, pull, kick) => { const r = rng(seed), out = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) out[i] = v += -pull * v + kick * normal(r); return out; };

  /* Heights for texts that would overlap: moved apart by the least that gives each one its line */
  function spaced(ys, line) {
    const groups = []; // [where the group starts, how many texts it holds]
    ys.forEach((y, i) => {
      groups.push([y - i * line, 1]);
      while (groups.length > 1 && groups.at(-2)[0] > groups.at(-1)[0]) { const [b, m] = groups.pop(), [a, n] = groups.pop(); groups.push([(a * n + b * m) / (n + m), n + m]); }
    });
    return groups.flatMap(([y, n]) => Array(n).fill(y)).map((y, i) => y + i * line);
  }

  const INK = { paper: '#FFFFFF', ink: '#1B1336', trace: '#5B2A9D', ghost: '#C9BFE3', alarm: '#D8261C',
    pens: ['#5B2A9D', '#B14FC5', '#9A7BD6', '#1B1336'], pump: ['#C2570C', '#FFE7D8', '#FFC08F'], film: ['#5B2A9D', '#EFE8FD', '#C6B3EC'] }; // line, body, filling
  const inkOf = j => (j ^ (j >> 2) ^ (j >> 4)) & 3; // a recorder with four inks: neighbours never share one

  /* W: width of the strip. H: height of each scene, as laid out by the page. hours: when each blocked pump raised its alarm, shortest first. */
  function make(W, H, hours, C = INK) {
    const n = W >= 380 ? 64 : W >= 190 ? 32 : 16, levels = Math.log2(n), small = W < 190, LV = 52;
    const top = { noise: H.hero }; top.sensor = top.noise + H.noise; top.stream = top.sensor + H.sensor; top.model = top.stream + H.stream; top.end = top.model + H.model;
    const zero = top.sensor + 396, last = zero + HOUR * hours.at(-1), dry = last + 48; // the tube blocks, the slowest pump warns, and the empty tube goes on a little more
    const at = {
      dots0: top.noise + 150, dots1: top.noise + 790,
      pump: top.sensor + 130, tube: top.sensor + 292, blocked: zero, last, dry, early: dry + 96, late: dry + 96 + 3.7 * HOUR,
      split: top.stream + 30, lanes: top.stream + 30 + levels * LV, fail: top.stream + 690,
      band0: top.model + 40, band1: top.model + 200, slices: top.model + 236, spread0: top.end - 210, spread1: top.end - 60, end: top.end,
    };
    const N = Math.ceil(top.end / STEP) + 3, failLane = Math.round(n * .64);
    const big = wander(N, 23, .13, .42), fine = wander(N, 7, .3, .3), jit = Array.from({ length: n }, (_, j) => wander(N, 40 + j, .28, .5));
    const amp = new Float32Array(N).fill(1); // how hard the visitor was scrolling when each line was drawn

    /* 175 molecules: first scattered, then sorted by measured activity, with a sample correlation of exactly .75 */
    const cloud = (() => {
      const K = 175, rho = .75, r = rng(31), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
      const z = Array.from({ length: K }, (_, k) => (k + .5) / K * 2 - 1); let e = z.map(() => { let v; do v = normal(r); while (Math.abs(v) > 1.75); return v; });
      const m = e.reduce((s, v) => s + v, 0) / K; e = e.map(v => v - m); const b = dot(e, z) / dot(z, z); e = e.map((v, i) => v - b * z[i]);
      const nz = Math.sqrt(dot(z, z)), ne = Math.sqrt(dot(e, e)), s = Math.sqrt(K) * .19 * W, half = .47 * W;
      return { K, y: z.map(v => lerp(at.dots0, at.dots1, (v + 1) / 2)), x1: z.map((v, i) => W / 2 + clamp((v / nz * rho + e[i] / ne * Math.sqrt(1 - rho * rho)) * s, -half, half)), x0: z.map(() => W * (.05 + .9 * r())), slope: rho / nz * s };
    })();

    const pump = small ? { w: W * .8, h: W * .72 } : { w: Math.min(210, W * .62), h: Math.min(158, W * .47) };
    pump.x = (W - pump.w) / 2; pump.y = at.pump; at.tube = at.pump + pump.h;
    const side = W * (small ? .2 : .22), reach = small ? 12 : W < 300 ? 20 : 30, tubeX = y => lerp(W / 2, side, smooth((y - at.tube) / (at.blocked - at.tube)));
    const waits = spaced(hours.map(h => zero + h * HOUR), small ? 17 : 22).map((text, i) => ({ y: zero + hours[i] * HOUR, text }));
    const ring = y => waits.reduce((m, w) => Math.max(m, 1 - Math.abs(y - w.y) / 6), 0); // the pen jumps at each alarm

    /* The single pen, before the stream splits */
    function solo(y) {
      const g = clamp(Math.round(y / STEP), 0, N - 1), a = amp[g], hum = fine[g] * W * .024 * (.55 + .45 * a);
      if (y <= at.dots0) { const q = smooth((y - at.dots0 + 140) / 76); return lerp(W * (.5 + clamp(big[g] * .236 * a, -.473, .473)), W / 2 - cloud.slope, q) + hum * q * smooth((at.dots0 - y) / 24); } // it ends where the line through the dots begins
      if (y < at.dots1) return cloud.x0[clamp(Math.floor((y - at.dots0) / (at.dots1 - at.dots0) * cloud.K), 0, cloud.K - 1)];
      if (y < at.pump) return lerp(W / 2 + cloud.slope, W / 2, smooth((y - at.dots1 - 20) / (at.pump - at.dots1 - 60))) + hum * smooth((at.pump - y) / 40);
      if (y < at.tube) return W / 2 + pump.w * .47 * Math.sin((y - at.pump) * .2);
      if (y < at.dry) return tubeX(y) + W * .06 * ring(y);
      return lerp(side, W / 2, smooth((y - at.late - 60) / (at.split - at.late - 84))) + hum * smooth((y - at.dry) / 30) * smooth((Math.abs(y - at.early - 23) - 30) / 30) * smooth((at.split - y) / 40);
    }
    const inked = y => (y <= at.dots0 || (y >= at.dots1 && y < at.pump) || y >= at.dry); // where the pen leaves a line

    /* Many lanes: a tree that doubles, a wide spread, a narrow band beside the slices, and wide again */
    const spreadX = j => W * (.03 + .94 * (j + .5) / n), bandX = j => W * (.70 + .28 * (j + .5) / n);
    const branch = (j, lv) => { const size = n >> lv; return W * (.03 + .94 * (Math.floor(j / size) + .5) * size / n); };
    const level = y => clamp(Math.floor((y - at.split) / LV), 0, levels - 1);
    const lead = (j, y) => (y < at.lanes ? j - j % (n >> (level(y) + 1)) : j); // lanes still travelling together share one line
    function centre(j, y) {
      if (y < at.lanes) { const u = (y - at.split) / LV, l = level(y); return lerp(branch(j, l), branch(j, l + 1), smooth(u - l)); }
      return lerp(lerp(spreadX(j), bandX(j), smooth((y - at.band0) / (at.band1 - at.band0))), spreadX(j), smooth((y - at.spread0) / (at.spread1 - at.spread0)));
    }
    const gap = y => (y < at.lanes ? Math.min(30, W * .94 / (2 << level(y))) : lerp(lerp(.94, .28, smooth((y - at.band0) / (at.band1 - at.band0))), .94, smooth((y - at.spread0) / (at.spread1 - at.spread0))) * W / n);
    function lane(j, y) {
      const c = centre(j, y); if (j === failLane && y >= at.fail) return c; // it goes flat and nothing says so
      const g = clamp(Math.round(y / STEP), 0, N - 1); return c + jit[lead(j, y)][g] * gap(y) * .42 * (.7 + .3 * amp[g]) * smooth((y - at.split) / 60);
    }
    const laneInk = y => (y < at.lanes ? lerp(3, 1.4, (level(y) + 1) / levels) : 1.4) * (n === 64 ? 1 : 1.25);

    /* Everything the pen leaves on the paper between y0 and y1 */
    function draw(ctx, y0, y1) {
      const cuts = [y0]; if (y0 < top.sensor && y1 > top.sensor) cuts.push(top.sensor); if (y0 < at.last + 12 && y1 > at.last + 12) cuts.push(at.last + 12); for (let l = 0; l <= levels; l++) { const y = at.split + l * LV; if (y > y0 && y < y1) cuts.push(y); } cuts.push(y1);
      ctx.lineJoin = ctx.lineCap = 'round';
      for (let i = 1; i < cuts.length; i++) trace(ctx, cuts[i - 1], cuts[i]);
      art(ctx, y0, y1);
    }
    function trace(ctx, y0, y1) {
      const g0 = Math.max(0, Math.floor(y0 / STEP)), g1 = Math.min(N - 1, Math.ceil(y1 / STEP));
      if (y0 < at.split) {
        ctx.strokeStyle = y0 < top.sensor ? C.trace : C.pump[0];
        ctx.lineWidth = small ? 2.4 : 3; ctx.beginPath(); let on = false;
        for (let g = g0; g <= g1; g++) { const y = g * STEP; if (!inked(y) || y > at.split + STEP) { on = false; continue; } const x = solo(y); on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; }
        ctx.stroke();
        const a = Math.max(y0, at.blocked), b = Math.min(y1, at.dry), d = small ? 4 : 6; // past the block the tube goes on, empty, until the slowest pump has warned
        if (b > a) { ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = small ? 1.6 : 2; ctx.lineCap = 'butt'; if (a >= at.last + 12) { ctx.setLineDash([4, 5]); ctx.lineDashOffset = a; } ctx.beginPath(); for (const x of [side - d, side + d]) { ctx.moveTo(x, a); ctx.lineTo(x, b); } ctx.stroke(); ctx.restore(); }
      }
      if (y1 > at.split) {
        const s = Math.max(g0, Math.floor(at.split / STEP)), mid = (y0 + y1) / 2; ctx.lineWidth = laneInk(mid);
        for (let j = 0; j < n; j++) { if (lead(j, mid) !== j) continue; ctx.strokeStyle = C.pens[inkOf(j * (64 / n))]; ctx.beginPath(); for (let g = s; g <= g1; g++) { const y = Math.min(g * STEP, at.end), x = lane(j, y); g === s ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
      }
    }

    /* Drawings the pen prints on the way, line by line */
    const slices = (() => {
      const cols = small ? 1 : 2, count = small ? 8 : 12, rows = count / cols, cw = (small ? .62 : .315) * W, room = at.spread0 - at.slices - 20, rh = Math.min(room / rows, small ? 84 : 128);
      return Array.from({ length: count }, (_, i) => { const w = Math.min(cw * .84, rh * 1.5); return { i, k: i / (count - 1), x: W * .02 + cw * (i % cols + .5), y: at.slices + rh * (Math.floor(i / cols) + .5), w, h: w * .66 }; });
    })();
    const flagged = slices[small ? 3 : 4];
    function art(ctx, y0, y1) {
      const hit = (a, b) => y1 > a && y0 < b;
      const print = (a, b, fn) => { if (!hit(a, b)) return; ctx.save(); ctx.beginPath(); ctx.rect(-60, y0, W + 120, y1 - y0); ctx.clip(); fn(); ctx.restore(); };
      print(pump.y - 4, at.blocked + 14, () => drawPump(ctx));
      for (const w of waits) print(Math.min(w.y, w.text) - 7, Math.max(w.y, w.text) + 7, () => alarm(ctx, w));
      print(at.early - 12, at.late + 12, () => { ctx.strokeStyle = C.pump[0]; ctx.lineWidth = small ? 5 : 7; ctx.beginPath(); ctx.moveTo(side, at.early); ctx.lineTo(side, at.late); ctx.stroke(); mark(ctx, side, at.early, true); mark(ctx, side, at.late, false); });
      for (const s of slices) print(s.y - s.h / 2 - 4, s.y + s.h / 2 + 4, () => drawSlice(ctx, s));
      print(flagged.y - flagged.h, flagged.y + flagged.h, () => { ctx.strokeStyle = C.ink; ctx.lineWidth = small ? 2.4 : 3; ctx.beginPath(); const p = spot(flagged); ctx.arc(p.x, p.y, small ? 8 : 15, 0, TAU); ctx.stroke(); });
    }
    function alarm(ctx, w) { ctx.strokeStyle = ctx.fillStyle = C.ink; ctx.lineWidth = small ? 1.6 : 2; ctx.beginPath(); ctx.moveTo(side, w.y); ctx.lineTo(side + reach * .47, w.y); ctx.lineTo(side + reach - (small ? 3 : 4), w.text); ctx.stroke(); ctx.beginPath(); ctx.arc(side, w.y, small ? 4.4 : 6, 0, TAU); ctx.fill(); }
    function mark(ctx, x, y, solid) { ctx.beginPath(); ctx.arc(x, y, small ? 6 : 9, 0, TAU); ctx.fillStyle = solid ? C.pump[0] : C.paper; ctx.fill(); ctx.strokeStyle = C.pump[0]; ctx.lineWidth = 3; ctx.stroke(); }
    function box(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
    function drawPump(ctx) {
      const { x, y, w, h } = pump, u = w / 210, r = fine;
      ctx.strokeStyle = C.pump[0]; ctx.lineWidth = small ? 2 : 2.6;
      // the tube, and the insulin as far as it gets
      const line = (d, a, b) => { ctx.beginPath(); for (let t = a; t <= b; t += 4) { const X = tubeX(t) + d; t === a ? ctx.moveTo(X, t) : ctx.lineTo(X, t); } ctx.stroke(); };
      ctx.save(); ctx.lineWidth = small ? 5 : 8; ctx.strokeStyle = C.pump[2]; line(0, at.tube, at.blocked); ctx.restore();
      line(small ? -4 : -6, at.tube, at.blocked); line(small ? 4 : 6, at.tube, at.blocked);
      const k = tubeX(at.blocked), q = small ? 6 : 10; ctx.lineWidth = small ? 3 : 4; ctx.strokeStyle = C.ink; ctx.beginPath(); ctx.moveTo(k - q, at.blocked - q); ctx.lineTo(k + q, at.blocked + q); ctx.moveTo(k + q, at.blocked - q); ctx.lineTo(k - q, at.blocked + q); ctx.stroke();
      // the body
      ctx.strokeStyle = C.pump[0]; ctx.lineWidth = small ? 2 : 2.6; box(ctx, x, y, w, h, 26 * u); ctx.fillStyle = C.pump[1]; ctx.fill(); ctx.stroke();
      box(ctx, x + 20 * u, y + 22 * u, 104 * u, 66 * u, 7 * u); ctx.fillStyle = C.paper; ctx.fill(); ctx.stroke();
      ctx.lineWidth = small ? 1.4 : 2; ctx.beginPath(); for (let i = 0; i < 24; i++) { const X = x + (28 + i * 3.8) * u, Y = y + (55 + r[i + 60] * 15) * u; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
      for (const i of [0, 1, 2]) { ctx.beginPath(); ctx.arc(x + (34 + i * 38) * u, y + 119 * u, 9.5 * u, 0, TAU); ctx.fillStyle = C.paper; ctx.fill(); ctx.stroke(); }
      box(ctx, x + 146 * u, y + 22 * u, 42 * u, 110 * u, 9 * u); ctx.fillStyle = C.paper; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = C.pump[2]; ctx.fillRect(x + 146 * u, y + 66 * u, 42 * u, 70 * u); ctx.restore();
      ctx.lineWidth = small ? 1.6 : 2.4; box(ctx, x + 146 * u, y + 22 * u, 42 * u, 110 * u, 9 * u); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 146 * u, y + 66 * u); ctx.lineTo(x + 188 * u, y + 66 * u); ctx.moveTo(x + 167 * u, y + 66 * u); ctx.lineTo(x + 167 * u, y + 22 * u); ctx.stroke();
    }
    const spot = s => ({ x: s.x + s.w * .235, y: s.y - s.h * .02 });
    /* One axial slice of the real CT in ct.js: body wall, lungs and the bone that is dense enough to show */
    const poly = (ctx, a, s, f) => { const u = s.w / 1000, x = s.x, y = s.y; ctx.beginPath(); for (let n = 0; n < a.length; n += 2) n ? ctx.lineTo(x + a[n] * u, y + a[n + 1] * u) : ctx.moveTo(x + a[n] * u, y + a[n + 1] * u); ctx.closePath(); if (f) { ctx.fillStyle = f; ctx.fill(); } ctx.stroke(); };
    function drawSlice(ctx, s) {
      const cut = CT.slices[s.i % CT.slices.length];
      ctx.strokeStyle = C.film[0]; ctx.lineWidth = small ? 1.5 : 2.1; ctx.lineJoin = 'round';
      poly(ctx, cut.body, s, C.film[1]);
      ctx.lineWidth = small ? 1.1 : 1.6; for (const l of cut.lung) poly(ctx, l, s, C.paper);
      ctx.lineWidth = small ? .9 : 1.3; for (const b of cut.bone) poly(ctx, b, s, C.film[2]);
      if (Math.abs(s.i - flagged.i) <= 1) { const p = spot(flagged), q = s.i === flagged.i ? 1 : .55; ctx.beginPath(); ctx.ellipse(p.x - flagged.x + s.x, p.y - flagged.y + s.y, (small ? 2.6 : 5.5) * q, (small ? 2.2 : 4.5) * q, 0, 0, TAU); ctx.fillStyle = C.ink; ctx.fill(); }
    }
    function ghosts(ctx, y0, y1) { // where the slices still to come will land
      ctx.strokeStyle = C.film[2]; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); for (const s of slices) if (y1 > s.y - s.h && y0 < s.y + s.h) poly(ctx, CT.slices[s.i % CT.slices.length].body, s, null); ctx.setLineDash([]);

    }
    /* The molecules are printed as noise and settle into order as the paper moves away from the pen */
    function dots(ctx, pen, far = pen) {
      const r = small ? 2.4 : 4.4, settled = y => smooth((pen - y - 50) / 250);
      const y1 = Math.min(at.dots1, pen - 190); if (y1 > at.dots0) { ctx.strokeStyle = C.trace; ctx.lineWidth = small ? 2.4 : 3; ctx.lineCap = 'round'; const X = y => W / 2 + cloud.slope * ((y - at.dots0) / (at.dots1 - at.dots0) * 2 - 1); ctx.beginPath(); ctx.moveTo(X(at.dots0), at.dots0); ctx.lineTo(X(y1), y1); ctx.stroke(); }
      for (let k = 0; k < cloud.K; k++) { const y = cloud.y[k]; if (y > far) break; const q = settled(y); ctx.beginPath(); ctx.arc(lerp(cloud.x0[k], cloud.x1[k], q), y, r, 0, TAU); ctx.fillStyle = C.trace; ctx.globalAlpha = lerp(1, .62, q); ctx.fill(); } ctx.globalAlpha = 1;
    }
    /* The lane that failed, once the page has confessed */
    function thread(ctx, y0, y1) {
      const a = Math.max(y0, at.fail), b = Math.min(y1, at.end); if (b <= a) return; ctx.strokeStyle = C.alarm; ctx.lineWidth = small ? 3 : 4.5; ctx.lineCap = 'butt'; ctx.beginPath(); for (let y = a; y < b + STEP; y += STEP) { const Y = Math.min(y, b), X = centre(failLane, Y); y === a ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); } ctx.stroke();
      if (y0 <= at.fail + 20) { ctx.lineWidth = small ? 3 : 4; ctx.beginPath(); ctx.arc(centre(failLane, at.fail), at.fail, small ? 9 : 14, 0, TAU); ctx.stroke(); }
    }
    const pens = y => { if (y < at.split) return [solo(y)]; const Y = Math.min(y, at.end), out = []; for (let j = 0; j < n; j++) if (lead(j, Y) === j) out.push(lane(j, Y)); return out; };
    const nearest = (x, y) => { let best = 0, d = 1e9; for (let j = 0; j < n; j++) { const e = Math.abs(centre(j, y) - x); if (e < d) { d = e; best = j; } } return best; };
    /* A second head prints the slices */
    const head = y => { const s = slices.find(s => Math.abs(y - s.y) < s.h / 2 + 3); return s ? W * (small ? .33 : .335) + W * (small ? .24 : .29) * Math.sin(y * .22) : null; };
    return { W, H, n, small, head, top, at, amp, N, failLane, pump, side, reach, waits, flagged, slices, spot, first: W / 2 - cloud.slope, draw, dots, ghosts, thread, pens, solo, lane, centre, nearest, INK: C };
  }

  /* A textbook detector: is the signal still moving as much as it usually does?
     Feed it one reading every 50 ms; it answers true once the last 1.5 s are far too quiet. */
  function detector(win = 30, ratio = .32) {
    const buf = []; let usual = 0, seen = 0;
    return v => {
      buf.push(v); if (buf.length > win) buf.shift(); if (buf.length < win) return false;
      const m = buf.reduce((s, x) => s + x, 0) / win, sd = Math.sqrt(buf.reduce((s, x) => s + (x - m) ** 2, 0) / win);
      if (seen < 80) { usual += (sd - usual) / ++seen; return false; }
      if (sd < ratio * usual) return true; usual += (sd - usual) * .01; return false;
    };
  }
  /* The reading it watches: the same kind of noise, 20 readings a second */
  function reading(seed) { const r = rng(seed); let v = 0; return broken => (broken ? v : (v += -.28 * v + .5 * normal(r))); }

  return { STEP, HOUR, INK, inkOf, make, detector, reading, clamp, smooth, lerp, rng, normal, wander };
})();
if (typeof module !== 'undefined') module.exports = Paper;
