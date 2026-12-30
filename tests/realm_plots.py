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
 t.wait_for_function('()=>realmPlots.naturalWidth===1024')
 print(t.evaluate("""()=>{
 const unique=new Set(),tile=document.createElement('canvas')
 tile.width=tile.height=96
 const g=tile.getContext('2d')
 for(let realm=0;realm<8;realm++){
 for(const id of [0,3,5]){
 g.clearRect(0,0,96,96)
 plotArt(g,{o:2,realm},id,0,0,96)
 if(g.getImageData(48,55,1,1).data[3]<100)throw Error('missing sprite')
 unique.add(tile.toDataURL())
 }}
 if(unique.size!==24)throw Error('duplicate building')
 for(const a of nodes)a.plots=a.plots.map((_,i)=>[0,3,5][i])
 nodes[0].n=22;enter(enlist(nodes[0],0,0),nodes[0])
 rebuild(.05);draw()
 return unique.size
 }"""))
 t.locator('#map').screenshot(path='/tmp/realms34.png')
 assert not errors,errors
