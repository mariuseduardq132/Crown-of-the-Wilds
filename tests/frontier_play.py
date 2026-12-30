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
 const results=[]
 for(const n of [5,6,8,10,11]){
  battle(n);paused=true
  const sides=[...new Set(nodes.map(a=>a.o))]
  if(sides.length!==(n===6||n===10?2:n===11?8:3))throw Error('nations '+sides)
  // Eliminated courts can lose all soldiers before the last tick.
  const armies=new Set()
  for(let i=0;i<1650&&!end;i++){
   tick(.05)
   for(const u of team)if(!u.boss&&u.o>1)armies.add(u.o)
  }
  results.push([n+1,sides.length,armies.size,nodes.map(a=>a.o),team.length])
  if(armies.size<sides.length-1)throw Error('AI inactive '+JSON.stringify(results))
 }
 return results
 }"""))
 t.wait_for_function('()=>ground&&pendingArt.length===0')
 assert not errors,errors
 assert t.evaluate("""()=>{
  battle(8);paused=true
  for(let n=0;n<8;n++){
   const dragon=spawn(nodes[0],6)
   trainSpecialist(dragon,n)
   if(badgeRole(dragon)!==9||badgeRole({i:6,engine:true,nation:n})!==6)return false
  }
  team=[]
  const a=nodes[3],u=enlist(nodes[1],architecture(nodes[1]),0),v=enlist(nodes[2],architecture(nodes[2]),0)
  field=team
  for(const s of field)Object.assign(s,{x:a.x+5,y:a.y})
  ruin(a,v);rebuild(3)
  if(!a.ruin||!a.contested)return false
  u.hp=0;rebuild(3)
  if(a.o!==v.o||!a.rebuilding)return false
  time=4
  const w=enlist(nodes[1],architecture(nodes[1]),0)
  Object.assign(w,{x:a.x+11,y:a.y});v.hp=0
  strike(w,a)
  for(let i=0;i<100;i++){time+=.05;rebuild(.05)}
  return a.o===w.o&&a.rebuilding
 }""")
 print('PASS dragon seals, contested capture and recapture during repairs')
 assert not errors,errors
