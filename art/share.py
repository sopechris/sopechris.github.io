"""Make the picture that shows when somebody shares a link (assets/share.jpg), and the icons for browsers without SVG.
usage: python3 art/share.py, with the site served at http://127.0.0.1:4000. needs: pip install playwright pillow"""
import io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parent.parent; dst = root / 'assets'
LOOK = '''.ways,.probe,.lead,.fine,#notice,#strip,#arm{display:none!important}.hold{height:630px!important;padding:44px 60px 40px!important;cursor:none}#top{height:630px!important}
  .who{font-size:24px!important}.who b{font-size:32px!important}.who img{width:70px!important;height:77px!important}.say{font-size:92px!important}.one{margin-top:52px!important}.two{margin-bottom:0!important}#slot{grid-area:1/2/4/3!important;margin:10px 0 24px!important}
  .hold::after{content:"CT scan: TotalSegmentator, CC BY 4.0";position:absolute;left:60px;bottom:36px;font:400 17px/1 B612;color:#C9BFE3}'''
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=metal', '--enable-gpu']); page = b.new_page(viewport={'width': 1200, 'height': 630}, device_scale_factor=2)
    page.goto('http://127.0.0.1:4000/'); page.add_style_tag(content=LOOK); page.wait_for_function("document.getElementById('top').className === 'live'"); page.wait_for_timeout(4000)
    Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((1200, 630), Image.LANCZOS).save(dst / 'share.jpg', quality=84, optimize=True, progressive=True)
    svg = (dst / 'icon.svg').read_text(); icon = b.new_page(viewport={'width': 180, 'height': 180}, device_scale_factor=1)
    def draw(size, art): icon.set_viewport_size({'width': size, 'height': size}); icon.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{size}px;height:{size}px}}</style>{art}'); return Image.open(io.BytesIO(icon.screenshot(omit_background=True)))
    draw(180, svg.replace('rx="7"', '')).convert('RGB').quantize(64).save(dst / 'apple-touch-icon.png', optimize=True) # a phone rounds the corners by itself
    draw(48, svg).save(root / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)]); b.close()
for f in (dst / 'share.jpg', dst / 'apple-touch-icon.png', root / 'favicon.ico'): print(f.name, f.stat().st_size // 1024, 'KB')
