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
 print(t.evaluate("""()=>{
 const check=(v,k)=>{if(!v)throw Error(k)}
 for(const side of [1,2]){
  battle(0);ai=1e7;paused=true;fog.checked=false;team=[];resetArmy()
  const a=nodes.find(v=>v.o===side&&v.castle),idx=nodes.indexOf(a)
  const squads=[]
  for(let n=0;n<3;n++){
   const group=Array.from({length:5},()=>enlist(a,side===1?0:1,1))
   organise(group)
   group.forEach((v,i)=>{enter(v,a);v.assigned=true})
   squads.push(group)
  }
  const first=squads[0]
  deploy(first.slice(0,1),a)
  drawBadges()
  check(badges.length===3&&new Set(badges.map(b=>b.unit.squad)).size===3,'duplicate badge')
  if(side===1){
   house(a,first[1].squad)
   check(selection().length===5,'partial selection')
   const dest=nodes.find(v=>v.o!==side)
   sendFormation(dest,dest)
   check(first.every(v=>!sheltered(v)&&v.dest===dest),'split order')
  }
  for(const u of team){
   enter(u,a)
   Object.assign(u,{inside:-1,x:a.x+(a.x>320?-30:30),y:a.y,dest:null})
  }
  Object.assign(a,{rebuilding:true,repair:.999,n:a.cap-.001,pressure:0,hitAt:null})
  first[0].x=a.x
  first[0].dest=a
  for(let i=0;i<80;i++){
   tick(.05)
   for(const g of squads){
    const count=g.filter(sheltered).length
    check(count===0||count===g.length,'split at gate '+side+' '+i)
   }
  }
  check(!a.rebuilding&&defenders(a).length===15,'outside '+side+' '+defenders(a).length)
  drawBadges()
  check(badges.length===3&&badges.every(b=>b.site===idx)&&new Set(badges.map(b=>b.y)).size===1,'alignment')
  check(new Set(badges.map(b=>b.x)).size===3,'overlap')
 }
 return 'PASS mixed gate selection, deployment, reconstruction and aligned badges'
 }"""))
 assert not errors,errors
