/* The page for an address that does not exist: a pen draws a live signal over the whole screen, and it stops.
   The detector is the one from the front page */
'use strict';
{
  const svg = document.getElementById('flat'), [live, dead] = svg.querySelectorAll('path'), said = document.getElementById('caught');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const next = Paper.reading(Date.now() % 1e6), notices = Paper.detector(), STEP = 5, STOP = 46; for (let i = 0; i < 160; i++) notices(next(false)); // it knows the signal before you arrive
    let v = [], at = 0, found = 0, t0 = 0, w = 0, h = 0; const size = () => { w = svg.clientWidth; h = svg.clientHeight; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); }; size(); addEventListener('resize', size);
    for (let i = 0; i < 24; i++) { const r = next(false); notices(r); v.push(r); } at = v.length;
    const path = (a, b) => v.slice(a, b).map((r, i) => `${i ? 'L' : 'M'}${((a + i) * STEP).toFixed(1)} ${(h / 2 + Math.max(-1.5, Math.min(1.5, r)) * h * .3).toFixed(1)}`).join('');
    requestAnimationFrame(function run(now) {
      t0 ||= now; while (v.length < 24 + (now - t0) / 50) { const r = next(v.length >= STOP); v.push(r); if (!found && notices(r) && v.length > STOP) { found = (v.length - STOP) * .05; said.textContent = `The signal stopped, and my detector noticed in ${found.toFixed(1)}\u00a0s.`; } }
      live.setAttribute('d', path(0, STOP)); dead.setAttribute('d', path(STOP - 1)); if (v.length * STEP < w + 40 || !found) requestAnimationFrame(run);
    });
  }
}
