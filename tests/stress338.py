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
 t=b.new_page(viewport=dict(width=852,height=393),is_mobile=True,has_touch=True)
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 start_campaign(t);t.locator('.flag').first.click()
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 c=t.context.new_cdp_session(t)
 c.send('Emulation.setCPUThrottlingRate',{'rate':4})
 print(t.evaluate("""()=>{
 speed.click()
 window.bench={t:performance.now(),frames:[],rounds:0}
 function fill(){
  run=true
  const mine=nodes.find(a=>a.o===1),foe=nodes.find(a=>a.o===2)
  if(!mine||!foe)return
  for(const a of [mine,foe]){
   const target=a===mine?foe:mine
   for(let j=team.filter(u=>u.o===a.o).length;j<60;j++){
    const u=enlist(a,a.o===1?faction:enemy,j%3)
    u.dest=target;u.path=astar(u,target)
   }
  }
 }
 fill()
 setInterval(()=>{if(end){battle(0);bench.rounds++}fill()},2000)
 function frame(t){if(t>bench.t)bench.frames.push(t-bench.t);bench.t=t;requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
 return [rate,team.length,run]
 }"""),flush=True)
 for i in range(15):
  t.wait_for_timeout(60000)
  print(i+1,t.evaluate("""()=>{
   const a=bench.frames.splice(0).sort((a,b)=>a-b)
   return [time,team.length,bench.rounds,Math.round(a.length*10000/a.reduce((a,b)=>a+b,0))/10,a[Math.floor(.95*a.length)],a.filter(n=>n>100).length]
  }"""),flush=True)
 assert not errors,errors
