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
 start_campaign(t);t.locator('.flag').first.click()
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.wait_for_function('()=>hamlets.naturalWidth')
 t.evaluate('()=>{for(let r=0;r<8;r++)loadLand(r)}')
 t.wait_for_function('()=>art.every(img=>img.naturalWidth)&&terrainTwo.naturalWidth')
 for i in [2,0,1,3,4,5,6,7]:
  t.evaluate("""i=>{
   faction=i;showWorld(0);battle(0)
   const a=nodes[sel]
   view.z=3;aim(a.x-107,a.y-46);sel=null;draw()
   if(!yardFrames.has(i)||!keepFrame(keeps,i,true,false).shadow)throw Error('missing frame')
  }""",i)
  t.locator('#map').screenshot(path=f'/tmp/realm21-{i}.png')
 assert not errors,errors
 print('PASS: zoom 3, eight campaigns')
