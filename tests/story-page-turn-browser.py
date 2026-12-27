"""Optional Chromium/WebKit story-page visual/lifecycle QA, no publishing.
Run: python tests/story-page-turn-browser.py webkit
Set STORY_QA_SCREENSHOTS to an output directory for stable transition frames.
"""
from pathlib import Path
import http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args): super().__init__(*args, directory=str(ROOT))
    def log_message(self,*args): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1',0), Server)
threading.Thread(target=server.serve_forever, daemon=True).start()
engine = sys.argv[1] if len(sys.argv)>1 else 'webkit'
output = os.environ.get('STORY_QA_SCREENSHOTS')
if output: Path(output).mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = getattr(pw,engine).launch()
    for width,height,touch in [(1280,720,False),(852,393,True),(393,852,True)]:
        context=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:%s/'%server.server_port)
        page.evaluate("menuMotion.value='on'")
        page.click('#start')
        page.locator('.flag').first.click()
        page.evaluate('wildChronicle.open(0,showWorld,true)')
        page.wait_for_selector('#awakening:not([hidden]) .scene img')
        page.locator('#awakening .scene img').first.click()
        assert page.locator('#awakening .folio > article p').inner_text()
        old=page.locator('#awakening .folio > .scene img').get_attribute('src')
        page.locator('#awakening .scene img').first.click()
        page.wait_for_selector('#awakening .leaf-back img')
        assert page.locator('#awakening .folio > .scene img').get_attribute('src')==old
        assert page.locator('#awakening .leaf-back img').get_attribute('src').endswith('/1.webp')
        # Freeze real Web Animation at three points, inspect both faces.
        for time in [160,320,480]:
            page.evaluate("""ms=>{const a=document.querySelector('#awakening .leaf').getAnimations()[0];a.pause();a.currentTime=ms}""",time)
            if output: page.locator('#awakening').screenshot(path=str(Path(output)/f'{engine}-{width}-{time}.png'))
            assert page.locator('#awakening .leaf').count()==1
        # Multiple quick taps do not create extra leaves or skip pages.
        page.evaluate("""()=>{const el=document.querySelector('#awakening .folio > .scene img');el.click();el.click();el.click()}""")
        assert page.locator('#awakening .leaf').count()==1
        assert '2 / 6' in page.locator('#awakening .folio > article small').inner_text()
        page.evaluate("document.querySelector('#awakening .leaf').getAnimations()[0].finish()")
        page.wait_for_function("()=>!document.querySelector('#awakening .leaf')")
        assert page.locator('#awakening .folio > .scene img').get_attribute('src').endswith('/1.webp')
        assert '2 / 6' in page.locator('#awakening .folio > article small').inner_text()
        # Skip while the next leaf is moving; no ghost overlay after replay.
        page.locator('#awakening .folio > .scene img').click()
        page.locator('#awakening .folio > .scene img').click()
        page.wait_for_selector('#awakening .leaf')
        page.locator('#awakening .omit').click()
        assert page.locator('#awakening').is_hidden()
        assert page.locator('#awakening .leaf').count()==0
        assert page.locator('#world').is_visible()
        page.click('#storyBtn')
        assert page.locator('#awakening .folio > .scene img').get_attribute('src').endswith('/0.webp')
        page.keyboard.press('Escape')
        page.evaluate("menuMotion.value='off';wildChronicle.replay()")
        page.locator('#awakening .advance').click()
        assert page.locator('#awakening .leaf').count()==0
        assert page.locator('#awakening .folio > .scene img').get_attribute('src').endswith('/1.webp')
        assert page.locator('#awakening .folio > article p').inner_text()
        assert not errors, errors
        print('PASS',engine,width,height,'two-sided page, exact illustration handoff, rapid tap, Skip, reduced motion',flush=True)
        context.close()
    browser.close()
server.shutdown()
