"""Run from project root. Set ENGINE, CHROMIUM_PATH and SHOTS as needed."""
from playwright.sync_api import sync_playwright
import os
import http.server
import threading

class LocalGame(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),LocalGame)
threading.Thread(target=server.serve_forever,daemon=True).start()

with sync_playwright() as pw:
    engine = os.getenv('ENGINE','chromium')
    browser = getattr(pw,engine).launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine=='chromium' and 'CHROMIUM_PATH' in os.environ else {}))
    for w,h in [(320,568),(375,812),(390,844),(430,932),(900,1440)]:
        touch = w < 900
        page = browser.new_page(is_mobile=touch,has_touch=touch,service_workers='block')
        page.set_default_timeout(4000)
        for x,y in ([(w,h),(h,w)] if touch else [(h,w)]):
            page.set_viewport_size(dict(width=x,height=y))
            page.goto(f'http://127.0.0.1:{server.server_port}/')
            button = page.locator('[data-action="a1"]')
            button.tap() if touch else button.click()
            page.wait_for_timeout(450)
            if engine=='chromium' and w==390:
                session=page.context.new_cdp_session(page)
                for i in range(16):
                    a,d=280-i*11,300
                    a,d=(390-a,d) if x<y else (d,a)
                    session.send('Input.dispatchTouchEvent',dict(type='touchStart' if not i else 'touchMove',touchPoints=[dict(x=a,y=d)]))
                    page.wait_for_timeout(18)
                session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
                page.wait_for_timeout(450)
                assert page.evaluate('options.firstElementChild.scrollTop>80 && !options.scrollTop && !scrollX && !scrollY')
                session.detach()
            if touch:
                page.add_style_tag(content='body #options[open]{'+('--st:44px;--sb:24px' if y>x else '--sl:44px;--sr:24px;--sb:20px')+'}')
            page.evaluate('(options.querySelector(".settingsBody")||options).scrollTop=92')
            if os.getenv('SHOTS'):
                page.screenshot(path=f"{os.environ['SHOTS']}/{x}.png")
            assert page.evaluate("""()=>{
                const r=options.getBoundingClientRect(),s=options.querySelector('.settingsBody')
                return options.scrollTop===0 && s && s.scrollWidth<=s.clientWidth+1 &&
                r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
                document.documentElement.scrollWidth<=innerWidth+1
            }"""),x
            for el in page.locator('#options :is(input,button,select):visible').all():
                el.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
                assert el.evaluate("""e=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""),(x,el.get_attribute('id'))
            page.select_option('#quality','Low')
            if touch:
                page.tap('[data-action="a6"]')
                assert not page.locator('#options').is_visible()
                button.tap()
                page.tap('#profileAccess')
                page.wait_for_selector('#expansionDialog[open]')
            else:
                page.focus('#volume')
                page.keyboard.press('ArrowRight')
                page.keyboard.press('Escape')
            assert not page.locator('#options').is_visible()
            print('PASS',x,y)
        page.close()
    browser.close()
server.shutdown()
server.server_close()
