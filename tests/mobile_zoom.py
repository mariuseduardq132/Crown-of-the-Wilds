from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 errors=[]
 for width,height in [(852,393),(393,852)]:
  t=b.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True)
  t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  start_campaign(t);t.locator('.flag').first.click()
  if t.is_visible('#awakening'):t.click('#awakening .omit')
  client=t.context.new_cdp_session(t)
  def pinch(selector,start,end):
   r=t.locator(selector).bounding_box()
   x=r['x']+r['width']/2;y=r['y']+r['height']/2
   def event(kind,d):
    client.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x+i*d,y=y,id=i+1) for i in [-1,1]] if d else []))
   event('touchStart',start)
   for i in range(1,6):event('touchMove',start+(end-start)*i/5)
   event('touchEnd',0)
   t.wait_for_timeout(500)
  pinch('#atlasFrame',40,56)
  assert t.evaluate("visualViewport.scale===1 && atlas.parentElement.classList.contains('enlarged')")
  t.locator('.pin.active').tap(timeout=5000)
  t.wait_for_selector('#map')
  assert t.evaluate("view.z===1 && visualViewport.scale===1 && !atlas.style.transform")
  pinch('#map',40,80)
  t.wait_for_function("view.z>1.5",timeout=5000)
  pinch('#map',90,25)
  t.wait_for_function("view.z===1 && visualViewport.scale===1",timeout=5000)
  t.keyboard.press("Escape")
  assert t.locator("#battleMenu button").count()==4 and t.is_visible("#battleMenu") and t.is_visible("#battleSaves")
  t.keyboard.press("Escape")
  assert not t.locator("#cityBook,#manageBtn").count()
  print('PASS',width,height,flush=True)
  t.close()
 assert not errors,errors
