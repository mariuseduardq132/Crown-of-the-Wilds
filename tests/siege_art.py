from pathlib import Path
import http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(service_workers='block',viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e.stack,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.click('#training')
 t.wait_for_function('ground && realmPlots.naturalWidth')
 t.wait_for_function('siegeStages.naturalWidth && hamlets.naturalWidth && keeps.naturalWidth')
 t.evaluate("""()=>{
 const preview=document.createElement('canvas')
 preview.id='siegePreview';preview.width=1280;preview.height=840
 preview.style='position:fixed;inset:0;z-index:50000;width:1024px;height:672px'
 document.body.append(preview)
 const original=c,clock=time
 c=preview.getContext('2d')
 for(const [row,a] of [nodes[0],nodes[3],nodes.find(v=>v.tower)].entries()){
  for(const [column,repair] of [-1,0,.63,1].entries()){
   const site={...a,o:repair<=0?0:1,culture:0,breachedAt:0,occupation:.8,ruin:repair<=0,rebuilding:repair>0&&repair<1,repair,n:Math.max(0,repair)*a.cap}
   time=repair<0?.35:2
   c.save();c.translate(column*320,row*280);c.beginPath();c.rect(0,0,320,280);c.clip()
   c.drawImage(ground,(a.x-40)*3,(a.y-51)*3,240,210,0,0,320,280)
   c.scale(4,4);c.translate(40-a.x,51-a.y)
   drawSettlement(site,nodes.indexOf(a));c.restore()
  }
 }
 c=original;time=clock
 }""")
 t.locator('#siegePreview').screenshot(path='/workspace/attachments/Siege.png')
 assert not errors,errors
