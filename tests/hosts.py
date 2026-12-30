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
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.wait_for_function('()=>hosts.naturalWidth&&nationals.naturalWidth')
 print(t.evaluate("""()=>{
 const check=(v,k)=>{if(!v)throw Error(k)}
 for(let n=0;n<8;n++){
 faction=n
 for(let i=0;i<7;i++){
 const u=spawn(nodes[0],i);specialist(u)
 check(u.title===recruitsByRealm[n][i]&&miniature(u).width===76,'soldier')
 }
 for(let i=0;i<3;i++){const u=enlist(nodes[0],n,i);check(classOf(u)===nativeRoles[n][i],'class')}
 }
 check(team.length===80,'roster')
 faction=0;init();levy(0)
 check(team.every(u=>!u.stance),'stance')
 const u=team[0],v=spawn(nodes[1],4)
 check(combatFactor(u,v)>1,'counter')
 experience(u,12);experience(u,20);experience(u,28)
 check(u.veterancy===3,'elite')
 const healer=enlist(nodes[0],7,1);u.hp=1;field=[u,healer];fieldMedicine(healer);check(u.hp>1,'healing')
 state.training={0:1};check(combatFactor(u,v)>1.3,'training')
 captureBonus(nodes[0],1);check(state.morale===87,'morale')
 zoomBy(2);panCamera(16);check(view.z>1&&view.z<2,'zoom');panCamera(2000);check(view.z===2,'camera')
 init();return 'PASS: roles, roster, formations, healing, XP, research, morale and zoom'
 }"""),flush=True)
 t.evaluate("""()=>{session='Sandbox';init();for(let i=0;i<3;i++)levy(i);recruit(2);draw()}""")
 assert not t.locator('#stanceBtn').count()
 t.evaluate('()=>{dispatchClick({x:250,y:85});draw()}')
 t.locator('#map').screenshot(path='/tmp/hosts23.png')
 t.evaluate("()=>{session='Story';init()}")
 print(t.evaluate(Path('tests/combat.js').read_text()),flush=True)
 assert not errors,errors
 print(t.evaluate("""()=>{
 session='Story';battle(0);difficulty.selectedIndex=1
 state.foe=1200;ai=0;state.nextRaid=1
 for(let i=0;i<500;i++)tick(.05)
 if(!team.some(u=>u.o===2&&u.dest?.o===1))throw Error('AI did not launch raid')
 if(team.some(u=>u.o===2&&u.dest?.o===2&&!u.reinforce))throw Error('friendly siege')
 return 'PASS: live enemy raid'
 }"""))
 assert t.evaluate('()=>{draw();return map.width===640*screenRatio()&&map.height===332*screenRatio()&&map.width>=800&&map.width<=2560}')
 assert not errors,errors
