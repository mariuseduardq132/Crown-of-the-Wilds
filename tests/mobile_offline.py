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
 ctx=b.new_context(viewport=dict(width=402,height=874),has_touch=True,is_mobile=True)
 t=ctx.new_page()
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.wait_for_function('()=>navigator.serviceWorker.controller&&document.body.innerText.includes("Offline ready")')
 ctx.set_offline(True)
 t.reload()
 start_campaign(t, touch=True);t.locator('.flag').first.tap()
 t.screenshot(path='/tmp/phone29.png')
 t.set_viewport_size(dict(width=874,height=402))
 t.tap('.pin.active')
 t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
 t.screenshot(path='/tmp/play29.png')
 t.evaluate('()=>{selectPlot(lots.find(p=>p.a.o===1))}')
 t.screenshot(path='/tmp/plot29.png')
 assert t.locator('#shop button').count()==3
 t.tap('#shop button:has-text("Mine")')
 assert t.evaluate('owned().some(a=>built(a,0))')
 assert not errors,errors
 print('PASS offline start, campaign and mine')
 t.evaluate('()=>{closeMarket();run=false}')
 client=ctx.new_cdp_session(t)
 def touch(kind,points):
  client.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
 touch('Start',[(310,210),(490,210)])
 touch('Move',[(230,210),(590,210)])
 touch('End',[])
 t.wait_for_function('()=>view.z>1.3')
 touch('Start',[(290,200)])
 t.wait_for_function('()=>drag?.box')
 touch('Move',[(500,280)])
 touch('End',[])
 assert not errors,errors
 print('PASS pinch zoom and hold-to-select')
