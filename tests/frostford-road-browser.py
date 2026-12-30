"""Marked Dawn mission 5 Frostford road and repeated group return; no user save accessed."""
import http.server, threading, os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
out=os.environ.get('ROAD_SCREENSHOTS')
if out:Path(out).mkdir(parents=True,exist_ok=True)
setup="""()=>{seed=12;session='Story';faction=0;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];battle(4);run=false;paused=false;fog.checked=false;team=[];resetArmy();view={x:0,y:0,z:1};const a=movementTarget({x:93.4,y:130.9}),b=movementTarget({x:185.5,y:206.3});
 const home=nodes.find(n=>n.o===1);const list=Array.from({length:9},()=>spawn(home,1));organise(list);
 // Begin from the exact nearby road point using an actual full squad.
 for(const u of list)Object.assign(u,{x:a.x,y:a.y,inside:-1,home:null,dest:null});window.qaRoad={a,b,list};
 draw();return {a,b}}"""
advance="""()=>{run=false;let stray=0,roadStray=0,steps=0;for(;steps<2400&&formations.size;steps++){
 field=qaRoad.list.filter(u=>!sheltered(u)&&u.hp>0);
 for(const u of field){u.safeX=u.x;u.safeY=u.y}
 time+=.05;regroup();updateRanks(.05);for(const u of field)soldierStep(u,.05);separate(.05);
 if(field.some(u=>blocked[indexAt(u)]||inStream(u.x,u.y)))stray++;
 if(field.some(u=>!onRoadAt(u.x,u.y)))roadStray++;
 }draw();return {steps,stray,arrived:qaRoad.list.length,roadStray,formations:formations.size,positions:qaRoad.list.map(u=>({x:u.x,y:u.y}))}}"""
with sync_playwright() as pw:
 kw={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 browser=pw.chromium.launch(**kw)
 baseline_file=os.environ.get('ROAD_QA_BASELINE_NAVIGATION')
 cases=([(True,1366,768,False)] if baseline_file else [])+[(False,1366,768,False),(False,844,390,True)]
 for baseline,width,height,touch in cases:
  ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();p.set_default_timeout(120000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  if baseline:
   blob=Path(baseline_file).read_bytes()
   p.route('**/js/navigation.js',lambda r:r.fulfill(body=blob,content_type='application/javascript'))
  p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('()=>typeof battle==="function"')
  p.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');p.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  points=p.evaluate(setup)
  p.wait_for_function('()=>badges.length>0&&ground')
  def point(q):
   return p.evaluate("""q=>{const r=map.getBoundingClientRect();return {x:r.left+(q.x-view.x)*view.z*r.width/640,y:r.top+(q.y-view.y)*view.z*r.height/332}}""",q)
  def click(q):
   v=point(q)
   if touch:p.touchscreen.tap(v['x'],v['y'])
   else:p.mouse.click(v['x'],v['y'])
  for direction,target in enumerate((points['b'],points['a'])):
   p.evaluate('draw()')
   badge=p.evaluate('()=>{const b=badges.find(b=>qaRoad.list.includes(b.unit));return {x:b.x,y:b.y}}')
   click(badge)
   assert p.evaluate('selection().length')==9,(baseline,width,direction,badge)
   dest=point(target)
   if not touch:
    p.mouse.move(dest['x'],dest['y']);p.evaluate('draw()')
    if out:p.screenshot(path=str(Path(out)/f'{"before" if baseline else "after"}-{direction}.png'))
   click(target)
   length=p.evaluate('()=>{run=false;const f=[...formations.values()][0];if(!f)throw Error("No road formation");return f.track.at(-1).s}')
   result=p.evaluate(advance)
   print('route',baseline,width,direction,round(length,3),result,flush=True)
   assert result['arrived']==9 and result['formations']==0 and result['stray']==0 and result['roadStray']==0,result
   if baseline:assert length>200,length
   else:assert length<165,length
  assert not errors,errors;ctx.close()
 browser.close()
server.shutdown()
