from pathlib import Path
import http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(viewport=dict(width=int(os.getenv('WIDTH','1366')),height=int(os.getenv('HEIGHT','768'))))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.click('#training')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth')
 for side in [1,2]:
  for role in [0,1,2]:
   outcome=t.evaluate("""([side,role])=>{
    team=[];selectUnits([])
    const a=nodes[side===1?0:3]
    Object.assign(a,{o:side,ruin:false,rebuilding:false,pressure:0,tier:role===2?2:1,castle:true,tower:false})
    const count=role===0?9:5
    if(side===1){sel=0;stock[0]=500;levy(role)}
    else raiseCompany(a,0,role,true,{foe:500})
    if(team.length!==count)return 'recruitment'
    Object.assign(a,{castle:role===0,tower:role===2})
    const first=team[0], size=first.squad
    team.splice(-2)
    if(side===1)selectUnits(team)
    first.hp=first.max*.2
    const rest=n=>{for(let i=0;i<n*20;i++)recoverGarrisons(.05)}
    rest(10)
    if(Math.abs(first.hp/first.max-.4)>.001||team.length!==count-2)return 'healing'
    a.rebuilding=true;rest(14);a.rebuilding=false
    if(team.length!==count-2||Math.abs(first.hp/first.max-.4)>.001)return 'rebuilding'
    rest(11)
    if(team.length!==count-2)return 'early'
    rest(2)
    if(team.length!==count-1)return 'first replacement'
    rest(50)
    if(team.length!==count||team.some(v=>v.squad!==size||v.hp!==v.max||!sheltered(v)))return 'full strength'
    if(side===1&&selection().length!==count)return 'selection'
    if(side===2&&!readyCompanies(a).length)return 'AI readiness'
    team=[];rest(15)
    return team.length===0
   }""",[side,role])
   print(side,role,outcome,flush=True)
   assert outcome is True
 assert t.evaluate("""()=>{
  for(const a of nodes)for(const side of [1,2]){
    a.o=side;a.tier=1
    if(Math.abs(yieldAt(a,0)-(a.castle?3:a.tower?1:2))>1e-6)return false
    if(Math.abs(yieldAt(a,1)-(a.castle?1:a.tower?2:0))>1e-6)return false
  }
  return true
 }""")
 assert not errors,errors
 print('PASS player and AI recovery, squad sizes, gold and mana')
