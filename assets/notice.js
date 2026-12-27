/* The notice at the bottom of the screen, and the button on the privacy page that deletes what this browser keeps */
'use strict';
{
const box = document.getElementById('notice'), forget = document.getElementById('forget');
const keep = f => { try { return f(localStorage); } catch { return null; } }; // a private window can refuse
if (keep(s => s.getItem('notice')) !== 'yes') keep(s => s.removeItem('visits')); // an earlier version of the site counted without asking
if (box && !keep(s => s.getItem('notice'))) box.hidden = false;
box?.addEventListener('click', e => {
  const say = e.target.dataset.say; if (!say) return;
  keep(s => { s.setItem('notice', say); if (say === 'no') s.removeItem('visits'); }); box.hidden = true; dispatchEvent(new Event('answered'));
});
forget?.addEventListener('click', () => { keep(s => { s.removeItem('visits'); s.removeItem('notice'); }); document.getElementById('forgot').textContent = 'Deleted.'; box.hidden = false; });
}
