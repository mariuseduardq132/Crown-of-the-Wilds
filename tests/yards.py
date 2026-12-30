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
 t=b.new_page(viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.add_script_tag(path='tests/base-fixture.js')
 start_campaign(t);t.locator('.flag').first.click()
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.evaluate('()=>{faction=1;showWorld(0);battle(0);fixtureBase("Mage Tower");draw()}')
 t.wait_for_function('()=>art[1].naturalWidth&&hamlets.naturalWidth&&yardFrames.has(1)')
 t.locator('#map').screenshot(path='/tmp/ice20.png')
 assert t.evaluate("""()=>{
 const saved=ground,a=nodes[sel]
 if(!a.tower||lots.filter(q=>q.a===a).length!==2)return false
 draw()
 if(ground!==saved)return false
 a.o=2;draw()
 return ground!==saved&&yardFrame(1)===yardFrame(1)
 }""")
 assert not errors,errors
 print('PASS: ice tower, two plots, terrain cache and ownership change')
