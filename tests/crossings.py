from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
from pathlib import Path
import http.server,threading,os
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.HTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium')
 errors=[]
 t=b.new_page(has_touch=True,viewport=dict(width=1440,height=900))
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url);start_campaign(t);t.locator('.flag').first.click();t.click('.active');t.wait_for_timeout(600)
 t.wait_for_function('nationals.naturalWidth && ground')
 t.wait_for_function('woodland.naturalWidth&&keeps.naturalWidth&&hamlets.naturalWidth')
 t.wait_for_function('terrainTwo.naturalWidth||art[1].naturalWidth')
 assert t.evaluate("!tabs.innerText.includes('Evolution')")
 t.locator('#game').screenshot(path='/tmp/realm13.png')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:text-is("Recruit")')
 t.click('#shop button:has-text("Goblin")')
 t.evaluate('run=false;selectUnits(team);draw()')
 dest=t.evaluate('[nodes[2].x,nodes[2].y]')
 r=t.locator('#map').bounding_box()
 t.mouse.click(r['x']+r['width']*dest[0]/640,r['y']+r['height']*dest[1]/332)
 assert t.evaluate("""()=>{
 run=false
 if(team.length!==16||!team.every(u=>u.dest===nodes[2]))return false
 for(let j=0;j<800;j++){
 tick(.05)
 if(field.some(u=>blocked[indexAt(u)]))return false
 if(field.some(u=>Math.abs(u.y-waterY(u.x))<2)){
 const p=field.find(u=>Math.abs(u.y-waterY(u.x))<2)
 zoomBy(1.7,p.x,p.y);draw();return true
 }
 }
 return false
 }""")
 t.locator('#game').screenshot(path='/tmp/bridge13.png')
 assert t.evaluate("""()=>{
 const save=JSON.parse(JSON.stringify(capture()));delete save.roads
 save.team[0].x=16;save.team[0].y=waterY(16)
 restore(save)
 if(blocked[indexAt(team[0])])return false
 for(let j=0;j<1100;j++)tick(.05)
 return defenders(nodes[2]).length===16
 }""")
 t.evaluate("session='Sandbox';battle(0);run=false;fog.checked=false;draw()")
 assert t.evaluate("""()=>{
 const a=nodes[0],b=nodes[2],goal=nodes[1]
 for(const site of [a,b])for(let i=0;i<8;i++)enter(spawn(site,1),site)
 marchUnits(team,goal)
 const starts=[...formations.values()]
 return starts.length===2&&starts.some(f=>!dist(f,a))&&starts.some(f=>!dist(f,b))
 }""")
 t.evaluate("session='Story';faction=3;showWorld();battle(9);run=false;draw()")
 t.wait_for_function('ground&&aprons.size===nodes.length')
 t.locator('#game').screenshot(path='/tmp/violet13.png')
 assert not errors,errors
 print('Bridge, legacy save, multiple garrisons and Violet Legion OK')
