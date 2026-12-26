"""Print /cv/ to assets/Christian-Dorado-CV.pdf. Run it after changing cv.html, with the site served.
usage: python3 checks/cv.py [http://127.0.0.1:4000]"""
import sys
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4000'
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(); page.goto(base + '/cv/', wait_until='networkidle')
    page.evaluate("document.title = 'Christian Dorado, CV'")
    page.pdf(path='assets/Christian-Dorado-CV.pdf', prefer_css_page_size=True, print_background=True, tagged=True); b.close()
