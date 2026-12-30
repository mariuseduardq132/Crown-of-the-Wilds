"""Paired Story and Custom AI signal tests through the loaded game."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  for preset in ('Low','High'):
   for mode in ('Story','Custom Battle'):
    results=[]
    for scenario in ('empty','hidden','seen'):
     results.append(p.evaluate("""([mode,preset,scenario])=>{
      faction=0;session=mode;custom={land:0,count:1,house:0,rich:1};route=Array(25).fill(1);quality.value=preset;seed=12;battle(mode==='Story'?4:0);run=false;paused=true;time=40;state.peace=0;state.foe=1000;state.nextRaid=0;fog.checked=true
      team=[];field=[];const home=nodes.find(n=>n.o===1&&n.castle),fort=nodes.find(n=>n.o===2&&n.castle)
      for(const n of nodes.filter(n=>n.o===2))Object.assign(n,{tier:2,musters:1,wallet:1000,raidAt:0})
      const scout=enlist(fort,1,0);Object.assign(scout,{inside:-1,x:scenario==='seen'?home.x+20:fort.x,y:scenario==='seen'?home.y:fort.y})
      for(let i=0;i<3;i++){const u=enlist(home,0,1);Object.assign(u,{inside:-1,x:home.x+i,y:home.y,range:40});if(scenario==='empty')team.splice(team.indexOf(u),1)}
      field=team.slice();seed=12
      const result={counts:[],risk:[],role:[],targets:[]},r=raiseReserve,e=enemyPriority,m=marchUnits
      raiseReserve=(...a)=>{result.counts.push(a[2]);const troops=r(...a);result.role.push(troops[0]?.role);return troops}
      enemyPriority=(...a)=>{const v=e(...a);if(a[1]===home)result.risk.push(v);return v}
      marchUnits=(units,n,...rest)=>{result.targets.push(nodes.indexOf(n));return m(units,n,...rest)}
      try{strategy()}finally{raiseReserve=r;enemyPriority=e;marchUnits=m}
      return result
     }""",[mode,preset,scenario]))
    print(W,preset,mode,results,flush=True)
    empty,hidden,seen=results
    assert hidden==empty, results
    if mode=="Story":
     assert empty["role"]==[1] and seen["role"]==[2], results
    else:
     assert empty["risk"] and not any(empty["risk"]) and max(seen["risk"])>0, results
  assert not errors, errors
  p.close()
 b.close()
