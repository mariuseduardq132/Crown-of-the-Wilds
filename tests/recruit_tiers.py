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
 for(const side of [2,1]){
 init();team=[];ai=9000
 const a=nodes.find(v=>v.o===side&&v.castle)
 sel=nodes.indexOf(a);stock[0]=state.foe=4000
 const recruitOne=()=>{
 const i=team.length
 if(side===1)levy(0);else raiseCompany(a,enemy,0)
 return team[i]
 }
 const first=recruitOne(),original=first.atk
 first.hp=first.max*.4
 improveSite(a)
 check(first.atk===original&&first.hp===first.max*.4,'retroactive upgrade')
 const second=recruitOne()
 improveSite(a)
 const third=recruitOne()
 for(const [i,u] of [first,second,third].entries()){
 enter(u,a)
 check(u.trainingTier===i+1&&Math.abs(u.atk-original*(1+i*.12))<.001,'return '+i)
 }
 team.splice(team.indexOf(second)+1,1)
 for(let tick=0;tick<260;tick++)recoverGarrisons(.05)
 const replacement=team.at(-1)
 check(replacement.squad===second.squad&&replacement.trainingTier===2&&replacement.atk===second.atk,'replacement')
 }
 const group=team.filter(u=>u.o===1)
 selectUnits(group);ui();draw()
 check(squadCard.textContent.includes('I–III'),'mixed')
 check(new Set([1,2,3].map(k=>seal(0,0,k).toDataURL())).size===3,'tier seals')
 check(badges.filter(b=>b.site===sel).every(b=>badgeAt(b)===b),'badge targeting')
 const save=JSON.parse(JSON.stringify(capture()));restore(save)
 check(new Set(team.map(u=>u.trainingTier)).size===3,'restore')
 draw()
 return 'PASS recruitment, re-entry, replacements and restore'
 }"""))
 t.locator('#map').screenshot(path='/tmp/recruit37.png')
 assert not errors,errors
