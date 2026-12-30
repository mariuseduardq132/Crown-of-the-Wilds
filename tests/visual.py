from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
from pathlib import Path
import http.server,threading,os
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.HTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(viewport=dict(width=1440,height=900))
 errors=[]
 t.on('pageerror',lambda e:print(e) or errors.append(str(e)))
 t.goto(url);start_campaign(t);t.locator('.flag').first.click();t.click('.active')
 t.add_script_tag(path='tests/base-fixture.js')
 t.wait_for_function('hamlets.naturalWidth&&keeps.naturalWidth&&ground')
 t.evaluate("session='Sandbox';fog.checked=false;custom={rich:1,land:0,count:1,house:0};battle(0);draw()")
 t.locator('#game').screenshot(path='/tmp/newmap.png')
 for i in range(8):
  t.evaluate("""i=>{faction=i;showWorld();battle(2);fixtureBase('Mage Tower');draw()}""",i)
  assert t.evaluate('nodes.every(a=>a.place)&&architecture(nodes[sel])===faction')
 t.evaluate("faction=3;showWorld();battle(6);draw()")
 t.locator('#game').screenshot(path='/tmp/newlate.png')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:has-text("Build")')
 t.locator('#game').screenshot(path='/tmp/construction.png')
 t.set_viewport_size(dict(width=390,height=844))
 t.click('#tabs button:has-text("Recruit")')
 t.screenshot(path='/tmp/newmobile.png',full_page=True)
 print('8 nations',errors);assert not errors
