"""Real campaign lake at ordinary zoom and detail zoom; same authored geometry."""
import base64, functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('GAME_ROOT',Path(__file__).resolve().parents[1]))
out=Path(os.environ.get('LAKE_NATURAL_SCREENSHOTS','/tmp/lake-natural'));out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 args={'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 if os.environ.get('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
 browser=pw.chromium.launch(**args)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  ctx=browser.new_context(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  p.evaluate("()=>{menuMotion.value='off';menuMotion.dispatchEvent(new Event('change'));faction=2;session='Story';route=[2,...Array.from({length:24},(_,n)=>campaignEnemy(n,2))];quality.value='High';battle(3);run=false;paused=true;fog.checked=false;sel=null;inspectedSite=null;}")
  p.wait_for_function('()=>ground&&hamlets.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
  result=p.evaluate('''()=>{const x=180,y=waterY(x),pose=()=>JSON.stringify({pool:region.pool,lanes:lanes.map(l=>l.map(p=>[p.x,p.y])),paths:paths.map(r=>r.map(q=>[q.d,q.p.map(p=>[p.x,p.y])])),crossings,lots:lots.map(p=>[p.x,p.y,p.slot,nodes.indexOf(p.a)]),nodes:nodes.map(n=>[n.x,n.y,n.n,n.o]),road:Array.from(pavement),collision:Array.from(blocked),branch:tributaryPlan});const before=pose(),cached=ground,images={};ambientTime=0;view.z=1;aim(0,0);cameraTarget=null;draw();images.normal=map.toDataURL();view.z=3;aim(x-640/view.z/2,y-332/view.z/2);cameraTarget=null;draw();images.detail=map.toDataURL();let plantCount=null,lilies=null,off=null,on=null;if(typeof lakeLittoralPlan==='function'){const plan=lakeLittoralPlan(region.pool,(x,y,r)=>!onRoadAt(x,y)&&!onRoadAt(x-r,y)&&!onRoadAt(x+r,y)&&!tributaryNear({x,y},r+2)&&nodes.every(p=>dist(p,{x,y})>34+r)&&lots.every(p=>dist(p,{x,y})>20+r));plantCount=plan.length;lilies=plan.filter(p=>p.lily).length;let strokes=0;const old=c.stroke;try{c.stroke=function(...a){strokes++;return old.call(this,...a)};lakeSurfaceRipples(14);off=strokes;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));lakeSurfaceRipples(14);on=strokes-off}finally{c.stroke=old}}return {geometry:before,unchanged:before===pose(),cache:cached===ground,plantCount,lilies,off,on,images}}''')
  for k,img in result.pop('images').items():(out/f'{W}-{k}.png').write_bytes(base64.b64decode(img.split(',',1)[1]))
  (out/f'{W}-geometry.json').write_text(result.pop('geometry'))
  print(W,result,flush=True)
  assert result['unchanged'] and result['cache'],result
  if not os.environ.get('BASELINE_LAKE'):assert result['plantCount']>0 and result['off']==0 and result['on']>0,result
  assert not errors,errors;ctx.close()
 browser.close()
