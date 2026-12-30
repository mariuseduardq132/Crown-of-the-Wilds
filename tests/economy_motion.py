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
 const keep=nodes[0],fort=nodes.find(a=>a.o===2&&a.castle)
 for(const a of [keep,fort]){
 check(yieldAt(a,0)===3&&yieldAt(a,1)===1,'keep production')
 a.plots=[0,3,-1]
 check(yieldAt(a,0)===5&&yieldAt(a,1)===3,'plots')
 a.extra.push(0)
 check(priceAt(0,true,a)===80,'discount')
 a.extra.pop();a.plots.fill(-1)
 }
 for(let role=0;role<3;role++){
 keep.tier=fort.tier=role===2?2:1
 const price=[100,120,180][role]
 team=[];sel=0;stock[0]=state.foe=price-1
 levy(role);raiseCompany(fort,enemy,role)
 check(!team.length,'insufficient funds')
 stock[0]=state.foe=price
 levy(role);raiseCompany(fort,enemy,role)
 check(!stock[0]&&!state.foe&&team.length===2*realmCaps[role],'full squad')
 }
 team=[];selectUnits([]);stock=[0,0];ai=Infinity
 const rates=stock.map((_,i)=>incomeRate(i))
 for(let i=0;i<800;i++)tick(.05)
 check(stock.every((n,i)=>Math.abs(n-rates[i]*40)<.001),'40 seconds income')
 const a=enlist(keep,0,1),b=enlist(fort,0,0)
 Object.assign(a,{x:80,y:70,cd:.16})
 Object.assign(b,{x:111,y:70,cd:0})
 field=team;regroup()
 readyStrike(a,b);draw()
 check(a.aimTime===time&&a.lastAttack==null,'windup')
 a.cd=0;readyStrike(a,b);draw()
 check(fx.some(f=>f.arrow)&&b.hp<b.max,'arrow')
 a.safeX=a.x;a.safeY=a.y;b.safeX=b.x;b.safeY=b.y
 a.x+=.7;separate(.05)
 const phase=a.gait
 check(a.pace>0&&Number.isFinite(phase),'stride')
 a.safeX=a.x;a.safeY=a.y;separate(.05)
 check(a.gait===phase,'stationary feet')
 draw()
 team=[];view={x:140,y:32,z:3};fog.checked=false
 for(let i=0;i<5;i++){
  const u=enlist(keep,0,i%3),v=enlist(fort,1,2)
  Object.assign(u,{x:180+i*30,y:97})
  Object.assign(v,{x:u.x+14,y:u.y})
 }
 field=team;draw()
 check(badges.length===10&&badges.every(b=>team.every(u=>dist(b,{x:u.x,y:u.y-4})>13)),'badge over fighter')
 return [rates,stock,drawn]
 }"""))
 assert not errors,errors
