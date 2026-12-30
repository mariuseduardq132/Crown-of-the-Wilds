"""Visual QA for a real surveyed branch, static ground cache and geometry invariants."""
import base64, functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('GAME_ROOT',Path(__file__).resolve().parents[1]))
out=Path(os.environ.get('TRIBUTARY_SCREENSHOTS','/tmp/tributary-source-evidence'));out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 args={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
 browser=pw.chromium.launch(**args)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  ctx=browser.new_context(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  p.evaluate("()=>{menuMotion.value='off';menuMotion.dispatchEvent(new Event('change'));faction=0;session='Story';route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];quality.value='High';battle(3);run=false;paused=true;fog.checked=false;}")
  p.wait_for_function('()=>ground&&hamlets.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
  data=p.evaluate('''()=>{let b=null;for(let n=3;n<14;n++){if(n!==3){battle(n);run=false;paused=true;fog.checked=false;}b=tributaryPlan.find(v=>v.side===1);if(b)break;}if(!b)throw Error('No branch');const a=b.points[0],z=b.points.at(-1);view.z=2.65;aim(0,194.72885189416274);cameraTarget=null;ambientTime=0;const state=()=>JSON.stringify({tributaryPlan,lanes,water:region.flow,crossings,nodes:nodes.map(n=>[n.x,n.y,n.n,n.o])});const before=state(),images={};let noBake=true,offCalls=0,onCalls=0;const old=tributaryCurrents;try{tributaryCurrents=function(...args){offCalls++;return old(...args)};for(const q of ['Low','Medium','High']){quality.value=q;const cached=ground;draw();draw();noBake=noBake&&cached===ground;images[q]=map.toDataURL();}menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));tributaryCurrents=function(...args){onCalls++;return old(...args)};draw();}finally{tributaryCurrents=old}return {level,side:b.side,mouth:b.mouth,source:a,plan:JSON.stringify(tributaryPlan),relief:typeof tributaryReliefClear==='function'?b.points.every(p=>tributaryReliefClear(p)):false,geometry:before===state(),offCalls,onCalls,noBake,view:{...view},images}}''')
  for q,img in data.pop('images').items():(out/f'{W}-{q}.png').write_bytes(base64.b64decode(img.split(',',1)[1]))
  (out/f'{W}-geometry.json').write_text(data.pop('plan'))
  print(W,data,flush=True)
  if not os.environ.get('BASELINE_RELIEF'):assert data['relief'] and data['source']['y']<285 and data['mouth']==36,data
  assert data['geometry'] and data['offCalls']==0 and data['onCalls']==1 and data['noBake'],data
  assert not errors,errors;ctx.close()
 browser.close()
