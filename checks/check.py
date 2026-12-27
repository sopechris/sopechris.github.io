"""Open the built site in a real browser and look for what breaks: texts that overlap or leave the
screen, script errors, dead internal links, a page that is empty without motion, and alarms drawn at the wrong hour.

usage: bundle exec jekyll serve, and in another terminal: python3 checks/check.py [address] [--quick]
needs: pip install playwright && playwright install chromium"""
import pathlib, re, sys
from urllib.parse import urljoin, urldefrag
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith('--')]
BASE = (args[0] if args else 'http://127.0.0.1:4000').rstrip('/')
QUICK = '--quick' in sys.argv
SIZES = [(1440, 900), (390, 844)] if QUICK else [(1920, 1080), (1440, 900), (1366, 657), (1280, 720), (1185, 657), (820, 1100), (390, 844), (390, 664), (360, 640), (750, 280)] # the last one is an iPhone on its side, with Safari's bars

# Every line of visible text as a box. Two boxes of different blocks must not touch.
OVERLAPS = '''() => {
  const visible = e => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .5) return false; } return true; };
  const plate = document.getElementById('plate'), under = plate ? plate.getBoundingClientRect().bottom : 0, strip = document.getElementById('strip')?.getBoundingClientRect();
  const lines = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hits = [];
  while (walk.nextNode()) {
    const n = walk.currentNode, e = n.parentElement; if (!n.textContent.trim() || e.closest('script,style,noscript,.sr,.odo,#plate,#bar,#sign') || !visible(e)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const size = parseFloat(getComputedStyle(e).fontSize);
    for (const b of r.getClientRects()) { if (b.width < 3 || b.height < 3 || b.bottom < under + 2 || b.top > innerHeight - 2) continue; const cut = Math.max(0, (b.height - size * 1.02) / 2);
      lines.push({ t: n.textContent.trim().slice(0, 34), e, o: e.closest('.lab,#clock,#count,#here,#gap,#toast,.txt,h1,h2,h3,p,li,a,td,th,text') || e, l: b.left, r: b.right, a: b.top + cut, b: b.bottom - cut }); }
  }
  lines.forEach((A, i) => { for (const B of lines.slice(i + 1)) { if (A.o === B.o || A.o.contains(B.o) || B.o.contains(A.o)) continue;
    if (Math.min(A.r, B.r) - Math.max(A.l, B.l) > 3 && Math.min(A.b, B.b) - Math.max(A.a, B.a) > 2) hits.push(A.t + ' | ' + B.t); } });
  for (const A of lines) {
    if (A.r > innerWidth + 1 || A.l < -1) hits.push(A.t + ' | off the side');
    if (strip && A.e.closest('.scene') && !A.e.closest('#strip,#clock,#count') && A.r > strip.left - 6 && A.a < strip.bottom) hits.push(A.t + ' | touches the paper');
    const s = A.e.closest('section[id],header[id]'); if (!s || A.e.closest('.lab,.langs,.tight')) continue; const q = s.getBoundingClientRect(); if (A.a < q.top + 16 || A.b > q.bottom - 10) hits.push(A.t + ' | at the edge of ' + s.id);
  }
  return hits; }'''

# In the pump scene the paper runs at 12.5 px an hour. Ink above and below the height where each alarm belongs.
HOURS = '''hours => {
  const strip = document.getElementById('strip'), W = strip.clientWidth, x = W * (W < 190 ? .2 : .22), zero = document.getElementById('nights').offsetTop, tiles = [...strip.querySelectorAll('canvas:not(#dots)')], cache = [];
  const ink = y => { const k = Math.floor(y / 900), c = tiles[k], s = c.width / c.clientWidth, d = cache[k] ??= c.getContext('2d').getImageData(0, 0, c.width, c.height).data, i = (Math.floor((y - k * 900) * s) * c.width + Math.floor(x * s)) * 4; return d[i + 3] > 150 && d[i] < 90; };
  const reach = (y, step) => { let n = 0; while (ink(y + n) && Math.abs(n) < 40) n += step; return Math.abs(n); }; return hours.map(h => [reach(zero + h * 12.5, -.25), reach(zero + h * 12.5, .25)]); }'''

bad = []
def fail(where, what):
    if (where, what) not in bad: bad.append((where, what)); print('  FAIL', where, what)

with sync_playwright() as p:
    browser = p.chromium.launch()
    def visit(path, size, asks=False, **more):
        phone = size[0] < 700
        page = browser.new_context(viewport={'width': size[0], 'height': size[1]}, is_mobile=phone, has_touch=phone, **more).new_page(); where = f'{path} {size[0]}x{size[1]}'
        page.route(re.compile(r'https://\w+\.goatcounter\.com/'), lambda r: r.fulfill(json={'count': '1 234'}, headers={'access-control-allow-origin': '*'})) # the check is not a visit
        if not asks: page.add_init_script("localStorage.setItem('notice', 'no')") # the notice covers what is under it, so it has its own test
        page.on('pageerror', lambda e: fail(where, f'script error: {e}')); page.on('console', lambda m: fail(where, f'console: {m.text}') if m.type == 'error' else None)
        page.on('requestfailed', lambda r: fail(where, f'did not load: {r.url}')); page.goto(BASE + path, wait_until='networkidle'); return page, where

    # 1. every internal link leads somewhere
    seen, todo = {}, ['/', '/404.html']
    while todo:
        path = todo.pop(); page, where = visit(path, (1280, 720)); seen[path] = set(page.evaluate('[...document.querySelectorAll("[id]")].map(e => e.id)'))
        for href in page.evaluate('[...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href"))'):
            url, frag = urldefrag(urljoin(BASE + path, href))
            if not url.startswith(BASE): continue
            to = url[len(BASE):] or '/'
            if to.endswith(('.pdf', '.xml')):
                if page.request.get(url).status != 200: fail(where, f'dead link {href}')
            elif to not in seen and to not in todo:
                if page.request.get(url).status != 200: fail(where, f'dead link {href}')
                else: todo.append(to)
        page.context.close()
    print(len(seen), 'pages:', *sorted(seen))

    # 2. nothing overlaps, at any size, going down and coming back up
    for size in SIZES:
        for path in sorted(seen):
            page, where = visit(path, size); page.wait_for_timeout(1900 if path == '/' else 200); end = page.evaluate('document.documentElement.scrollHeight')
            if path == '/': page.evaluate("scrollTo({top: document.getElementById('story').offsetTop, behavior: 'instant'})"); page.wait_for_timeout(120) # the pen comes in with the paper, below the scan
            if path == '/' and page.evaluate("document.getElementById('arm').getBoundingClientRect().top + 32 > innerHeight"): fail(where, 'the pen is below the screen')
            step = 40 if path == '/' else 300; downs = list(range(0, end - size[1] + step, step)); ups = list(range(end - size[1], 0, -60)) if path == '/' else []
            for y in downs + ups:
                page.evaluate(f'scrollTo({{top: {y}, behavior: "instant"}})'); page.wait_for_timeout(40)
                for hit in page.evaluate(OVERLAPS): fail(where, hit)
            if page.evaluate('document.documentElement.scrollWidth > innerWidth'): fail(where, 'scrolls sideways')
            page.context.close()
        print('looked at', *size)

    # 3. without motion the drawing is there from the start
    page, where = visit('/', (1440, 900), reduced_motion='reduce'); page.wait_for_timeout(600)
    if not page.evaluate('''() => { const c = [...document.querySelectorAll('#strip > canvas:not(#dots)')].at(-1), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return d.some((v, i) => i % 4 === 3 && v > 0); }'''): fail(where, 'reduced motion: the last sheet of paper is blank')
    if page.evaluate('''getComputedStyle(document.querySelector('#alert .in')).opacity''') != '1': fail(where, 'reduced motion: the alert is hidden')

    # 4. every alarm in the pump scene is drawn at the hour that the data file gives
    times = re.findall(r'median: "(\d+) h (\d+)"', (pathlib.Path(__file__).parent.parent / '_data/occlusion.yml').read_text()); hours = [int(h) + int(m) / 60 for h, m in times]
    for size in SIZES:
        page, where = visit('/', size, reduced_motion='reduce'); page.wait_for_timeout(600); shown = page.evaluate("[...document.querySelectorAll('.wait b')].map(e => e.textContent)")
        if shown != [f'{h} h {m}' for h, m in times]: fail(where, f'the paper does not show the times in the data: {shown}')
        for i, (up, down) in enumerate(page.evaluate(HOURS, hours)):
            crowd = any(abs(hours[i] - h) < 1.5 for j, h in enumerate(hours) if j != i) # two dots that touch have no middle of their own
            if not (up and down) or (not crowd and abs(up - down) > 1.5): fail(where, f'the alarm of {shown[i]} is not at its hour')
        page.context.close()

    # 5. the notice fits, its buttons are big enough for a finger, and it goes away. Before the answer, nothing is kept
    for size in SIZES:
        page, where = visit('/privacy/', size, asks=True); page.wait_for_timeout(450); box, small = page.evaluate('''[(b => [b.left, b.top, innerWidth - b.right, innerHeight - b.bottom])(document.getElementById('notice').getBoundingClientRect()), [...document.querySelectorAll('#notice button')].some(b => b.offsetWidth < 44 || b.offsetHeight < 44)]''')
        if min(box) < 0 or small: fail(where, f'the notice does not fit, or its buttons are small: {box}')
        if page.evaluate('localStorage.length'): fail(where, 'something is kept before the visitor answers')
        page.click('#notice button >> nth=-1'); page.wait_for_timeout(450) # it slides out
        if page.is_visible('#notice'): fail(where, 'the notice does not go away')
        page.context.close()
    browser.close()
print('all good' if not bad else f'{len(bad)} problems'); sys.exit(bool(bad))
