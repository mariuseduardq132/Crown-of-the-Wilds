"""Disposable browser material QA with same authored geometry and deterministic seed."""
from pathlib import Path
import http.server,threading,functools,os,tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('NIGHT_SCREENSHOTS',str(Path(tempfile.gettempdir())/'night-terrain-evidence')));out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 kw={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**kw);errors=[]
 for W,H,mobile in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='reduce');p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('()=>typeof battle==="function"');p.evaluate('()=>{for(let r=0;r<8;r++)loadLand(r)}');p.wait_for_function('()=>art.every(img=>img.naturalWidth)&&terrainTwo.naturalWidth&&woodland.naturalWidth&&stoneBridge.naturalWidth&&keeps.naturalWidth')
  for n in ([0,1,2,3,4,5,6,7] if not mobile else [1,5,6]):
   result=p.evaluate('''n=>{let randomSeed=39319+n;Math.random=()=>((randomSeed=randomSeed*16807%2147483647)/2147483647);session='Skirmish';faction=n;custom={land:n,count:1,rich:1,house:0};route=Array(25).fill(n);battle(2);run=false;fog.checked=false;quality.value='High';ground=groundBase=null;refreshLands();const p=crossings.find(p=>p.x>200&&p.x<440)||crossings[0]||{x:320,y:166};view.z=2.6;aim(p.x-640/view.z/2,p.y-332/view.z/2);cameraTarget=null;draw();return {bridge:p,nodes:nodes.length,ground:ground.width,trees:woodPlan?.length,view:{...view}}}''',n)
   p.wait_for_function('()=>{draw();return !!detailTile}',polling=100,timeout=20000);p.locator('#game article').screenshot(path=str(out/f'{W}-{n}.png'));print('PASS',W,n,result,flush=True)
  assert not errors,errors;ctx.close()
 b.close()
