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
 paused=true;ai=Infinity;team=[];resetArmy()
 const line=lanes.find(l=>l[0].o===1||l.at(-1).o===1)
 const a=line[0].o===1?line[0]:line.at(-1)
 const g=Array.from({length:36},()=>spawn(a,0))
 organise(g);g.forEach(u=>enter(u,a));selectUnits(g)
 const p={x:3,y:3},mark=orderMark
 if(movePreview(a,p).length||sendFormation(p)||selection().length!==36||orderMark!==mark)throw Error('field order accepted')
 const goal=line[Math.floor(line.length/2)]
 if(!movePreview(a,goal).length)throw Error('no preview')
 dispatchClick(goal)
 if(!g.every(u=>u.dest?.roadStop&&!sheltered(u)))throw Error('dispatch failed')
 for(let i=0;i<500;i++){
  tick(.05)
  for(const u of g)if(!onRoadAt(u.x,u.y)||inStream(u.x,u.y))throw Error('outside '+[i,u.x,u.y])
 }
 if(formations.size||g.some(u=>dist(u,goal)>24))throw Error('stuck '+[formations.size,...g.map(u=>Math.round(dist(u,goal)))])
 drawBadges()
 for(const b of badges)if(b.base&&dist(b,b.base)>15)throw Error('badge drift')
 return ['road stop',g.length,badges.length]
 }"""))
 assert not errors,errors
