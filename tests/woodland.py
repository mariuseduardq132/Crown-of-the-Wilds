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
 for i in range(8):
  result=t.evaluate("""i=>{
   faction=i;showWorld(0);battle(0);draw()
   const trees=roadsideWoods()
   for(const p of trees){
    if(lanes.some(l=>l.some(v=>dist(v,p)<ROAD/2+3+p.w*.48)))throw Error('road overlap')
    if(lots.some(q=>dist(q,p)<p.w*.5+13))throw Error('plot overlap')
   }
   const groups=new Set(trees.filter(p=>p.cluster).map(p=>p.cluster))
   const a=nodes.find(a=>a.o===2)
   a.o=1;refreshLands()
   if(roadsideWoods().some((p,k)=>p.x!==trees[k].x||p.y!==trees[k].y||p.biome!==landAt(p.x,p.y+p.w*.33)))throw Error('capture drift')
   return [trees.length,groups.size]
  }""",i)
  print(i,result,flush=True)
  assert result[1]>0
 assert not errors,errors
