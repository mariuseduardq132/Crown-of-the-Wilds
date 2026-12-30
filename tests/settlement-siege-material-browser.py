"""Visual QA: real Frostford siege, other factions, quality presets and render-only state."""
import base64, functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
output=Path(os.environ.get('SIEGE_MATERIAL_SCREENSHOTS','/tmp/siege-material-evidence'))
output.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 args={'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 if os.environ.get('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**args)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  p.evaluate("()=>{menuMotion.value='off';menuMotion.dispatchEvent(new Event('change'));quality.value='High';training.click();run=false;paused=true;fog.checked=false;sel=null;inspectedSite=null;}")
  p.wait_for_function('()=>ground&&hamlets.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
  for n in [1,0,2] if not touch else [1]:
   if n!=1:
    p.evaluate("n=>{if(trainingContext)leaveLesson();faction=n;session='Story';progress[n]=6;route=[n,...Array.from({length:24},(_,j)=>campaignEnemy(j,n))];battle(3);run=false;paused=true;fog.checked=false;sel=null;inspectedSite=null;}",n)
    p.wait_for_function('()=>ground&&hamlets.naturalWidth&&keeps.naturalWidth')
   result=p.evaluate('''n=>{const a=n===1?nodes[3]:nodes.find(v=>architecture(v)===n&&!v.castle&&!v.tower)||nodes.find(v=>architecture(v)===n);if(!a)throw Error('missing site');a.n=a.cap*.53;a.pressure=6;a.hitAt=time-.15;ambientTime=0;view.z=4.2;aim(a.x-640/view.z/2,a.y-332/view.z/2+6);cameraTarget=null;const before=JSON.stringify(nodes.map(({x,y,n,cap,o,pressure,ruin,rebuilding,repair})=>[x,y,n,cap,o,pressure,ruin,rebuilding,repair])),images={};for(const q of ['Low','Medium','High']){quality.value=q;draw();images[q]=map.toDataURL()}return {state:before===JSON.stringify(nodes.map(({x,y,n,cap,o,pressure,ruin,rebuilding,repair})=>[x,y,n,cap,o,pressure,ruin,rebuilding,repair])),name:a.place,architecture:architecture(a),village:!a.castle&&!a.tower,view:{...view},images}}''',n)
   assert result['state'] and result['architecture']==n and result['village'],result['name']
   for q,data in result.pop('images').items():(output/f'{W}-{n}-{q}.png').write_bytes(base64.b64decode(data.split(',',1)[1]))
   print('PASS',W,n,result,flush=True)
  assert not errors,errors;ctx.close()
 b.close()
