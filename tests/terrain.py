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
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium')
 errors=[]
 t=b.new_page(has_touch=True,viewport=dict(width=1440,height=900))
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url);start_campaign(t);t.locator('.flag').first.click();t.click('.active');t.wait_for_timeout(600)
 t.wait_for_function('nationals.naturalWidth && ground')
 t.wait_for_function('woodland.naturalWidth&&keeps.naturalWidth&&hamlets.naturalWidth')
 problems=t.evaluate("""()=>{
 const problems=[]
 for(faction=0;faction<8;faction++){
 showWorld()
 for(let j=0;j<14;j++){
 battle(j)
 for(const lane of lanes)for(const p of lane){
 if(blocked[indexAt(p)]){problems.push([faction,j,p.x,p.y]);break}
 }
 if(nodes.some(a=>Math.abs(a.y-waterY(a.x))<22))problems.push(['water',faction,j])
 if(!crossings.length)problems.push(['bridges',faction,j])
 }
 }
 faction=0;return problems.slice(0,20)
 }""")
 assert not problems,problems
 for f,j in [(0,0),(2,4),(3,7),(4,9),(5,5),(6,2),(7,1),(1,3)]:
  t.evaluate(f"faction={f};showWorld();battle({j});run=false;draw()")
  t.wait_for_function('ground&&aprons.size===nodes.length')
  assert t.evaluate('grove.every(p=>p.biome===landAt(p.x,p.y+p.w*.33))')
  t.locator('#game').screenshot(path=f'/tmp/world13-{f}.png')
  if f in [0,1]:
   t.evaluate('zoomBy(2.5,nodes[sel].x,nodes[sel].y);draw()')
   t.locator('#map').screenshot(path=f'/tmp/zoom13-{f}.png')
  print(f,'OK')
 print(errors);assert not errors
