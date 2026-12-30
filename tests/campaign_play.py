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
 import subprocess,json
 data=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs']))
 config=dict(publicKey=data['publicKey'],checkout='https://example.invalid')
 t.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(config),content_type='application/javascript'))
 t.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(data['code'])+");localStorage.setItem('wilds.quest0','24')")
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.wait_for_function('expansion.owned()')
 start_campaign(t);t.locator('.flag').first.click()
 retry=os.getenv('RETRY')
 missions=[int(n)-1 for n in retry.split(',')] if retry else range(24)
 for j in missions:
  print(j+1,t.evaluate("""([j,retry])=>{
   if(j>=12&&chapter===0)showWorld(1)
   battle(j)
   if(game.hidden||level!==j)throw Error('entry '+j)
   let target=null,peak=0,stalled=0
   const positions=new Map()
   for(let round=0;round<120&&!end;round++){
    const bases=nodes.filter(a=>a.o===1&&operational(a))
    const near=b=>Math.min(...bases.map(a=>dist(a,b)))
    if(!target||target.o===1)target=nodes.filter(a=>a.o!==1).sort((a,b)=>near(a)-near(b))[0]
    if(target&&bases.length){
     const a=bases.sort((a,b)=>dist(a,target)-dist(b,target))[0]
     sel=nodes.indexOf(a)
     if(retry&&stock[0]>=300&&emptySlot(a)&&!built(a,0)){
      charge(plotCosts[0]);placeBuilding(a,0,emptySlot(a))
     }
     if(retry&&stock[0]>520)buyTier(a,stock,0)
     if(stock[0]>=220&&emptySlot(a)&&squadCount()>=squadLimit()){
      charge(plotCosts[5]);placeBuilding(a,5,emptySlot(a))
     }
     for(let k=0;k<4&&squadCount()<squadLimit();k++){
      if(retry&&a.tier>=2&&stock[0]>=180)levy(2)
      else if(retry&&a.castle&&stock[0]>=120)levy(1)
      else if(a.tower)recruit(5)
      else levy(a.castle&&k%2?1:0)
     }
     const army=team.filter(u=>u.o===1&&u.hp>0&&!nodes[u.inside]?.rebuilding&&u.dest!==target)
     marchUnits(army,target)
    }
    for(let i=0;i<60&&!end;i++)tick(.05)
    peak=Math.max(peak,owned().length)
    for(const u of team){
     const last=positions.get(u.id)
     if(!u.path.length||sheltered(u)||!last||dist(last,u)>3||u.lastAttack>time-5)
      positions.set(u.id,{x:u.x,y:u.y,t:time})
     else if(time-last.t>15&&crossings.some(p=>dist(u,p)<15))stalled++
    }
   }
   const result=[end?victory?'win':'loss':'timeout',Math.round(time),peak,nodes.length,stalled]
   exitBattle(true)
   if(!game.hidden||world.hidden)throw Error('exit '+j)
   return result
  }""",[j,bool(retry)]),flush=True)
 assert not errors,errors
