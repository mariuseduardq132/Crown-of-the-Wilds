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
 for castle,tower in [(True,False),(False,False),(False,True)]:
  result=t.evaluate("""([castle,tower])=>{
    const a=nodes[3]
    team=[]
    Object.assign(a,{castle,tower,o:2})
    const left=enlist(nodes[0],0,0), right=enlist(a,0,2)
    ruin(a,left)
    for(const [u,offset] of [[left,-25],[right,25]]){
      Object.assign(u,{x:a.x+offset,y:a.y,dest:a,assaultSince:-10,cd:0})
    }
    for(let i=0;i<80;i++)tick(.05)
    const fought=[left.lastAttack!=null,right.lastAttack!=null]
    for(let i=0;i<540&&a.ruin;i++)tick(.05)
    return [fought,a.o,team.length]
  }""",[castle,tower])
  print(castle,tower,result,flush=True)
  assert result[0]==[True,True] and result[1]!=0 and result[2]==1
 assert t.evaluate("""()=>{
  const units=[0,2].map(role=>enlist(nodes[0],0,role))
  const [a,b]=units.map(u=>seal(badgeRole(u),0).toDataURL())
  return a!==b && classOf(units[0])===classOf(units[1]) && seal(8,0)!==seal(0,1)
 }""")
 assert not errors,errors
 print('PASS breach combat, occupation and distinct insignia')
 assert t.evaluate("""()=>{
  team=[]
  const a=nodes[3]
  Object.assign(a,{castle:true,tower:false,o:2,ruin:false,rebuilding:false,n:48,cap:48})
  const sword=enlist(nodes[0],0,0),bow=enlist(nodes[0],0,1),mage=spawn(nodes[0],5)
  const foe=enlist(a,0,2)
  for(const [u,x] of [[sword,13],[bow,23],[mage,24],[foe,0]]){
   Object.assign(u,{x:a.x+x,y:a.y,cd:0,path:[]})
  }
  field=team;regroup()
  for(const u of [bow,mage]){
   const start=u.x
   fight(u,foe,.05)
   if(u.x<=start||u.lastAttack!==time||u.range<49)return false
   u.x=a.x-49;u.cd=0;u.dest=a
   besiege(u,a,.05)
   if(!a.pressure||u.x!==a.x-49)return false
   a.pressure=0
   ruin(a,u)
   besiege(u,a,.05)
   if(u.x<=a.x-49)return false
   a.ruin=false;a.o=2
  }
  return true
 }""")
 print('PASS ranged fire, screen, siege distance and advance after breach')
 assert t.evaluate("""()=>{
  team=[]
  const a=nodes[0], infantry=enlist(a,0,0), bow=enlist(a,0,1), mage=spawn(a,5)
  const point={x:a.x+84,y:a.y}
  marchUnits([bow,mage,infantry],point)
  field=team
  for(let i=0;i<42;i++){
   for(const u of field){u.safeX=u.x;u.safeY=u.y}
   time+=.05;updateRanks(.05)
   for(const u of field)soldierStep(u,.05)
   separate(.05)
  }
  const f=formations.get(infantry.company)
  const front=u=>(u.x-f.x)*Math.cos(f.angle)+(u.y-f.y)*Math.sin(f.angle)
  return [bow,mage].every(u=>front(u)<front(infantry)-10)
 }""")
 assert not errors,errors
 print('PASS mixed formation')
