"""Mounted route, pause and in-battle save check using the local game entry point."""
from pathlib import Path
import http.server, threading, functools, os, json, tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('ROYAL_SCREENSHOTS',str(Path(tempfile.gettempdir())/'royal-night')));out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=getattr(pw,os.environ.get("ENGINE","chromium")).launch(**opts);errors=[]
 for W,H,mobile in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('()=>typeof battle==="function"');p.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');p.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  for nation in [0,2,3]:
   result=p.evaluate("""f=>{
    seed=12;session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))]
    quality.value=['Low','Medium','High'][[0,2,3].indexOf(f)]
    battle(0,-1,false,true);run=false;fog.checked=false
    const source=nodes[state.origin],target=nodes.find(a=>a!==source&&a.o===1)
    source.tier=2
    const group=Array.from({length:5},()=>enlist(source,f,2))
    organise(group);for(const u of group)enter(u,source)
    marchUnits(group,target)
    for(let i=0;i<500;i++){
     field=team.filter(u=>!sheltered(u)&&u.hp>0)
     for(const u of field){u.safeX=u.x;u.safeY=u.y}
     time+=.05;regroup();updateRanks(.05)
     for(const u of field)soldierStep(u,.05)
     separate(.05)
     const rider=group.find(u=>rideFactor(u)>1.5)
     if(!rider)continue
     const id=rider.id,ready=rider.dashReady
     restore(JSON.parse(JSON.stringify(capture())));run=false
     const restored=team.find(u=>u.id===id)
     const peak=rideFactor(restored)
     draw();pause.click()
     return [peak,rideFactor(restored),paused,ready===restored.dashReady]
    }
   }""",nation)
   print(W,nation,result,flush=True)
   assert result==[1.55,1,True,True],result
  ctx.close()
 assert not errors,errors
 b.close()
