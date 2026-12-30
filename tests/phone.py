from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1]/'mobile-dist')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 ctx=b.new_context(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True)
 t=ctx.new_page()
 t.set_default_timeout(30000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 def snap(n):
  t.wait_for_timeout(580)
  t.screenshot(path='/tmp/mob'+str(n)+'.png')
 snap(0)
 t.tap('nav [data-action=a1]')
 snap(1)
 t.evaluate('options.close()')
 start_campaign(t, touch=True);snap(2)
 t.locator('.flag').first.tap();snap(3)
 t.tap('.pin.active');t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth',timeout=20000);snap(4)
 r=t.locator('#map').bounding_box()
 x,y=t.evaluate('()=>{const a=nodes[state.origin];return [(a.x-view.x)*view.z/640,(a.y-view.y)*view.z/332]}')
 t.touchscreen.tap(r['x']+(1-y)*r['width'],r['y']+x*r['height'])
 snap(7)
 assert t.is_visible('#market')
 t.locator('#shop button:enabled').first.tap()
 assert t.evaluate('team.some(u=>u.o===1)')
 t.evaluate('closeMarket()')
 t.tap('#radarToggle');snap(5)
 t.set_viewport_size(dict(width=800,height=360));snap(6)
 assert not errors,errors
 t.evaluate('screenOf(home)')
 t.emulate_media(reduced_motion='reduce')
 t.set_viewport_size(dict(width=667,height=300))
 t.reload()
 t.wait_for_selector('#start')
 assert not t.locator('.wyrm').count()
 assert t.evaluate("Array.from(document.querySelectorAll('nav button')).every(b=>b.getBoundingClientRect().bottom<=innerHeight)")
 assert not errors,errors
 print('PASS portrait recruitment, rotation, compact menu and reduced motion')
