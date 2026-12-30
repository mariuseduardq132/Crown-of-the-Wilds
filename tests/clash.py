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
 for(const side of [1,2])for(const kind of ['castle','tower','village']){
 init();ai=Infinity;team=[]
 const home=nodes.find(a=>a.o===side&&a.castle),other=nodes.find(a=>a.o!==side)
 home.castle=kind==='castle';home.tower=kind==='tower'
 const guards=Array.from({length:6},()=>enlist(home,0,0))
 for(const u of guards)enter(u,home)
 const bow=enlist(other,1,1)
 Object.assign(bow,{x:home.x+(side===1?60:-60),y:home.y,dest:home,cd:0})
 tick(.05)
 check(guards.every(u=>u.post===nodes.indexOf(home)&&!sheltered(u)),'sortie '+kind+' '+side)
 for(let i=0;i<200&&bow.hp>0;i++)tick(.05)
 check(bow.hp<=0,'intercept '+kind)
 for(let i=0;i<250;i++)tick(.05)
 check(guards.filter(u=>u.hp>0).every(sheltered),'return '+kind)
 }
 init();team=[];ai=Infinity
 const armies=[1,2].map(side=>Array.from({length:9},(_,i)=>{
 const u=enlist(nodes.find(a=>a.o===side),0,0)
 Object.assign(u,{x:219+(side===1?-1:1)*(7.8+Math.floor(i/3)*8),y:40+i%3*8,cd:0})
 return u
 }))
 tick(.05)
 check(!armies.flat().some(u=>u.lastAttack===time),'early strike '+JSON.stringify(team.filter(u=>u.lastAttack===time).map(u=>[u.x,u.y,u.range,u.o,u.aimX,u.aimY])))
 let contact=0
 for(let i=0;i<60;i++){
 tick(.05)
 for(const u of team)if(u.lastAttack===time&&Math.hypot(u.aimX,u.aimY)>.9)contact++
 }
 check(contact>=6,'contact')
 init();ai=Infinity;team=[]
 const a=nodes[0],u=enlist(a,0,0)
 a.n=10;enter(u,a);rebuild(.5)
 check(a.n>10&&a.n<14,'gradual repair')
 const n=a.n
 a.hitAt=time;rebuild(.5);check(a.n===n,'under attack')
 u.inside=-1;time+=5;rebuild(.5);check(a.n===n,'empty')
 enter(u,a);for(let i=0;i<600;i++)rebuild(.05)
 check(a.n===a.cap,'restored')
 return 'PASS six sorties, return and melee contact '+contact
 }"""))
 assert not errors,errors
