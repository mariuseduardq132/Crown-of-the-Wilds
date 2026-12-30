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
 const fort=nodes.find(a=>a.o===2&&a.castle)
 const archer=enlist(nodes[0],1,1)
 Object.assign(archer,{x:fort.x-60,y:fort.y,inside:-1})
 field=[archer]
 const initial=fort.n
 strike(archer,fort);rebuild(.05)
 check(fort.n<initial,'full range damage')
 const times=[]
 for(const [castle,tower] of [[false,false],[false,true],[true,false]]){
 Object.assign(fort,{castle,tower,cap:castle?48:tower?32:24,ruin:false,o:2,n:castle?48:tower?32:24})
 let ticks=0
 while(!fort.ruin&&ticks<200){fort.pressure=10;fort.attacker=1;rebuild(.05);ticks++}
 times.push(ticks*.05)
 }
 check(times[0]<times[1]&&times[1]<times[2]&&times[2]<9,'siege tempo')
 faction=0;showWorld(0);battle(2)
 const base=nodes.find(a=>a.o===2&&a.castle)
 state.foe=900
 raiseCompany(base,enemy,0)
 state.nextRaid=0;commander()
 const goal=team.find(u=>u.dest)?.dest
 check(goal&&goal.o===1,'raid')
 check(paths[nodes.indexOf(base)][nodes.indexOf(goal)].p.every(p=>!nodes.includes(p)||p===goal||p.o===2),'front line')
 return times
 }"""))
 t.wait_for_timeout(650)
 t.locator('#map').screenshot(path='/tmp/fronts.png')
 assert not errors,errors
