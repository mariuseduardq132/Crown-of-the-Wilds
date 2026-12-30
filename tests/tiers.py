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
 t.wait_for_function('()=>siegeAtlas.naturalWidth')
 print(t.evaluate("""()=>{
 const check=(v,k)=>{if(!v)throw Error(k)}
 const art=new Set()
 for(let n=0;n<8;n++){
 faction=n;showWorld(0);battle(0)
 for(const kind of ['castle','village','tower']){
 const a=nodes[0];sel=0;team=[];stock[0]=2000
 Object.assign(a,{castle:kind==='castle',tower:kind==='tower',tier:1})
 const s=enlist(a,n,0);enter(s,a)
 const base=s.atk
 levy(2);levy(3);check(team.length===1,'early unlock')
 check(buyTier(a,stock,0)&&s.atk===base,'tier two')
 levy(2);levy(3);check(team.length===6&&team[1].trainingTier===2,'elite')
 check(buyTier(a,stock,0)&&!buyTier(a,stock,0),'tier limit')
 levy(3);check(team.length===8&&team[1].trainingTier===2&&team[7].engine&&classOf(team[7])===6,'engine')
 const cart=team[7],atk=cart.atk
 enter(cart,a);check(cart.atk===atk&&!selected,'stacked')
 art.add(miniature(cart).toDataURL())
 const target=nodes.find(v=>v.o===2)
 Object.assign(cart,{inside:-1,x:target.x+(target.x>320?-68:68),y:target.y,cd:0})
 field=[cart];besiege(cart,target,.05)
 check(target.pressure>0,'siege')
 }
 }
 check(art.size===8,'sprites')
 faction=0;showWorld(0);battle(0);stock[0]=1600
 sel=0;openMarket(nodes[0]);dirty=true;ui()
 return art.size
 }"""))
 t.click('#upgradeSite')
 t.click('#shop button:has-text("Knight")')
 t.click('#upgradeSite')
 t.click('#shop button:has-text("Catapult")')
 assert t.evaluate('()=>nodes[0].tier===3&&team.some(v=>v.engine)&&!selected')
 t.locator('#market').screenshot(path='/tmp/market36.png')
 t.click('#stationed button:last-child')
 t.wait_for_selector('#squadCard:visible')
 assert t.locator('#squadCard').bounding_box()['height']<100
 t.locator('#squadCard').screenshot(path='/tmp/card36.png')
 assert t.evaluate("""()=>{const save=JSON.parse(JSON.stringify(capture()));restore(save);return nodes[0].tier===3&&team.some(u=>u.engine&&u.trainingTier===3)}""")
 assert not errors,errors
 print('PASS')
