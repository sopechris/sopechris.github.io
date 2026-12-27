/* From page to page. The browser animates the change (see @view-transition in style.css); this says in which direction,
   and which title goes with the visitor. It runs before the first paint, so it stays small. A browser without it just changes the page */
'use strict';
{
  const at = u => u ? new URL(u, location).pathname : '', front = location.pathname === '/';
  const title = other => front ? [...document.querySelectorAll('.sheet article')].find(a => a.querySelector('a').pathname === at(other))?.querySelector('h3') : at(other) === '/' ? document.querySelector('article>h1') : null;
  const carry = (move, other) => {
    const t = title(other), r = t?.getBoundingClientRect(); if (!r || r.bottom < 0 || r.top > innerHeight) return; // only what the visitor can see
    t.style.viewTransitionName = 'title'; const drop = () => { t.style.viewTransitionName = ''; }; move.finished.then(drop, drop);
  };
  addEventListener('pageswap', e => { if (e.viewTransition) carry(e.viewTransition, e.activation?.entry?.url); });
  addEventListener('pagereveal', e => {
    if (!e.viewTransition) return; const a = self.navigation?.activation, from = a?.from;
    const back = a?.navigationType === 'traverse' && from ? from.index > a.entry.index : front;
    e.viewTransition.types?.add(back ? 'back' : 'on'); carry(e.viewTransition, from?.url);
  });
}
