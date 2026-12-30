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
 const fort=nodes.find(a=>a.o===2&&a.castle),sites=nodes.filter(a=>a.o===2)
 const levy=()=>raiseCompany(fort,enemy,0)
 state.foe=3000
 check(squadLimit(2)===4&&squadCount(2)===0,'initial')
 const before=state.foe
 rivalIncome(1)
 check(Math.abs(state.foe-before-sites.reduce((n,a)=>n+yieldAt(a,0),0))<.001,'production')
 for(let j=0;j<4;j++)check(levy().length===9,'full squad')
 const gold=state.foe
 check(!levy().length&&state.foe===gold,'blocked at four')
 state.foe=99;developRealm()
 check(squadLimit(2)===4&&state.foe===99,'insufficient funds')
 state.foe=gold;developRealm()
 check(state.foe===gold-100&&squadLimit(2)===5&&squadLimit()===4,'house')
 const house=sites.find(a=>built(a,5)),lot=lots.find(p=>p.a===house&&house.plots[p.slot]===5)
 check(!lotAt(lot),'enemy plot protected')
 check(levy().length===9&&!levy().length,'fifth')
 house.o=1
 check(squadLimit(2)===4&&squadCount(2)===5&&!levy().length&&team.length===45,'lost house')
 house.o=2
 for(let j=0;j<12;j++)developRealm()
 check(sites.every(a=>a.plots.length===parcelCount(a)),'plots')
 check([0,3,5].every(i=>sites.some(a=>built(a,i)))&&fort.tier===1&&sites.every(a=>a.plots.every(i=>[-1,0,3,5].includes(i))),'industry')
 check(built(house,5)>0,'house not replaced')
 time=2;draw()
 return sites.map(a=>[a.place,a.plots])
 }"""))
 t.locator('#map').screenshot(path='/tmp/foe22.png')
 print(t.evaluate("""()=>{
 init()
 for(let j=0;j<240;j++){
 time++;rivalIncome(1)
 if(time>=ai)strategy()
 if(squadCount(2)>squadLimit(2))throw Error('cap exceeded')
 }
 if(squadLimit(2)<5)throw Error('no AI house')
 return [squadCount(2),squadLimit(2),state.foe]
 }"""))
 assert not errors,errors
 print('PASS: enemy economy, construction, squad cap and commander')
 print(t.evaluate("""()=>{
 session='Custom Battle';custom.count=2;init()
 const [a,b]=nodes.filter(a=>a.command)
 a.wallet=2000;b.wallet=2000
 const buy=x=>raiseCompany(x,x.realm,0,true,x,'wallet')
 for(const x of [a,b]){
 for(let i=0;i<4;i++)if(!buy(x).length)throw Error('shared cap')
 if(buy(x).length||x.plots.length!==3)throw Error('custom cap')
 }
 const current=b.wallet
 developRealm(a.realm,a,'wallet')
 if(current!==b.wallet||!buy(a).length||buy(b).length)throw Error('shared wallet or house')
 return 'PASS: custom kingdoms have separate budgets and limits'
 }"""))
 assert not errors,errors
