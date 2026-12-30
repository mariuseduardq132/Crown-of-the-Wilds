"""Actual flowing campaign field: lake visual, authored roads and cached motion."""
import base64, functools, http.server, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('GAME_ROOT',Path(__file__).resolve().parents[1]))
out=Path(os.environ.get('LAKE_SCREENSHOTS','/tmp/river-lake-evidence'));out.mkdir(parents=True,exist_ok=True)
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
  p.evaluate("()=>{menuMotion.value='off';menuMotion.dispatchEvent(new Event('change'));faction=2;session='Story';route=[2,...Array.from({length:24},(_,n)=>campaignEnemy(n,2))];quality.value='High';battle(3);run=false;paused=true;fog.checked=false;}")
  p.wait_for_function('()=>ground&&hamlets.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
  data=p.evaluate('''()=>{const x=180,y=waterY(x);view.z=3.0;aim(x-640/view.z/2,y-332/view.z/2);cameraTarget=null;ambientTime=0;const state=()=>JSON.stringify({lanes:lanes.map(l=>l.map(p=>[p.x,p.y])),paths:paths.map(row=>row.map(q=>[q.d,q.p.map(p=>[p.x,p.y])])),crossings,lots:lots.map(p=>[p.x,p.y,p.slot,nodes.indexOf(p.a)]),nodes:nodes.map(n=>[n.x,n.y,n.n,n.o]),road:lanes.flat().map(p=>[blocked[indexAt(p)],inStream(p.x,p.y),onRoadAt(p.x,p.y)])});const before=state(),cached=ground,images={};for(const q of ['Low','Medium','High']){quality.value=q;draw();images[q]=map.toDataURL();}const dryRoad=lanes.flat().filter(p=>Math.abs(p.x-x)<45&&!crossings.some(q=>Math.abs(q.x-p.x)<11)).every(p=>!inStream(p.x,p.y));return {level,pool:region.pool,height:lakeWidth(x),dryRoad,stable:before===state(),cache:cached===ground,geometry:before,images}}''')
  for q,img in data.pop('images').items():(out/f'{W}-{q}.png').write_bytes(base64.b64decode(img.split(',',1)[1]))
  (out/f'{W}-geometry.json').write_text(data.pop('geometry'))
  print(W,data,flush=True)
  assert data['stable'] and data['cache'] and data['dryRoad'],data
  if not os.environ.get('BASELINE_LAKE'):assert data['height']>=9 and data['pool']['x']==180,data
  if not os.environ.get('BASELINE_LAKE') and p.evaluate("typeof lakeFishPose==='function'"):
   fish=p.evaluate('''()=>{const phases=[.33,.62,1.18,1.85],frames=[];let calls=0;const old=lakeFishArt;try{lakeFishArt=function(...a){calls++;return old(...a)};draw();const off=calls;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));const t=Array.from({length:2800},(_,i)=>i*.025).find(t=>{const p=lakeFishPose(t);return p&&p.t<.025});if(t==null)throw Error('No safe fish event');const origin=t-lakeFishPose(t).t;for(const f of phases){ambientTime=origin+f;const pose=lakeFishPose(ambientTime);draw();frames.push({pose,image:map.toDataURL()})}return {off,calls,frames}}finally{lakeFishArt=old}}''')
   assert fish['off']==0 and fish['calls']>=4,fish['calls']
   for i,frame in enumerate(fish['frames']):
    assert frame['pose'],frame
    (out/f'{W}-fish-{i}.png').write_bytes(base64.b64decode(frame['image'].split(',',1)[1]))
   print('FISH',W,[v['pose'] for v in fish['frames']],flush=True)
  assert not errors,errors;ctx.close()
 browser.close()
