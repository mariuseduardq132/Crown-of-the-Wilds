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
 t.wait_for_function('()=>nationals.naturalWidth&&sheet.naturalWidth&&marchArt.every(i=>i.naturalWidth)')
 print(t.evaluate("""()=>{
 paused=true;fog.checked=false;team=[];view={x:0,y:0,z:1}
 const g=Array.from({length:6},()=>enlist(nodes[0],0,0))
 organise(g)
 const rival=enlist(nodes[1],1,1)
 let last,max=0
 for(let i=0;i<180;i++){
  time+=1/60
  g.forEach((v,j)=>Object.assign(v,{x:200+i*.35+(j%3)*7,y:140+(j===0?-14:Math.floor(j/3)*8)}))
  if(i===90)g[0].hp=0
  Object.assign(rival,{x:271-i*.35,y:140})
  drawBadges()
  const b=badges.find(b=>b.unit.squad===g[1].squad)
  if(!b||badgeAt(b)!==b||b.y>=140)throw Error('anchor or hit target')
  if(last)max=Math.max(max,dist(b,last))
  last=b
 }
 const center=g.slice(1).reduce((s,u)=>s+u.x,0)/5
 if(max>2.1||Math.abs(last.x-center)>0.1)throw Error('drift '+JSON.stringify([max,last.x]))
 return ['max displacement at 60 Hz',max]
 }"""))
 assert not errors,errors
