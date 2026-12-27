"""Actual conquest occupation/render/save roundtrip. Disposable local game only."""
from pathlib import Path
import http.server, threading, functools, os, json, tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('CONQUEST_SCREENSHOTS',str(Path(tempfile.gettempdir())/'conquest-evidence')));out.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 engine=os.environ.get('ENGINE','chromium');options={}
 if engine=='chromium' and os.environ.get('CHROMIUM_PATH'):options={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 b=getattr(pw,engine).launch(**options);errors=[]
 for W,H,mobile in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce');p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('()=>typeof battle==="function"');p.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');p.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&stoneBridge.naturalWidth&&keeps.naturalWidth')
  setup='''f=>{let randomSeed=39319+f;Math.random=()=>((randomSeed=randomSeed*16807%2147483647)/2147483647);seed=12;session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];quality.value='High';const j=Array.from({length:12},(_,i)=>i).find(i=>!landmark(i,f).realms.includes(f));if(j==null)throw Error('No foreign terrain');battle(j);run=false;fog.checked=false;time=0;ground=groundBase=fadingGround=null;refreshLands();const a=nodes.find(a=>a.o>1&&a.castle),i=nodes.indexOf(a);if(!a)throw Error('No target');view.z=1.65;aim(a.x-640/view.z/2,a.y-332/view.z/2);cameraTarget=null;draw();return {j,i,base:subduedBiomeAt(),visual:nodes.map(visualBiomeOf),owners:nodes.map(architecture),roads:lanes.map(l=>l.map(p=>[p.x,p.y])),geometry:nodes.map(n=>[n.x,n.y,n.castle,n.tower]),districts:Array.from(districts)}}'''
  for f in ([1,2] if not mobile else [1]):
   r=p.evaluate(setup,f);assert r['base']!=f and len(set(r['visual']))>=2 and r['visual'][r['i']]!=f,r
   p.locator('#game article').screenshot(path=str(out/f'{W}-{f}-before.png'))
   sink=p.evaluate('''i=>{const a=nodes[i],u=spawn(nodes.find(n=>n.o===1),0,100);Object.assign(u,{x:a.x,y:a.y,inside:-1,home:null,dest:null});field=[u];time=20;ruin(a,{o:1});draw();if(a.conqueredBiome!==visualBiomeOf(a))throw Error('Siege lost material');time=23;rebuild(3);if(a.o!==1||a.conqueredBiome!==faction)throw Error('occupation not completed');draw();if(!fadingGround)throw Error('No visual transition');return {visual:nodes.map(visualBiomeOf),previous:previousVisualBiomeAt(a.x,a.y),progress:conquestVisualProgress(),districts:Array.from(districts),roads:lanes.map(l=>l.map(p=>[p.x,p.y])),geometry:nodes.map(n=>[n.x,n.y,n.castle,n.tower])}}''',r['i']);expected=r['visual'][:];expected[r['i']]=f;assert sink['visual']==expected and sink['previous']==r['visual'][r['i']] and sink['progress']==0 and all(sink[k]==r[k] for k in ['districts','roads','geometry'])
   p.evaluate('time=24.2;draw()');assert .45<p.evaluate('conquestVisualProgress()')<.55;p.locator('#game article').screenshot(path=str(out/f'{W}-{f}-during.png'))
   p.evaluate('time=25.5;draw()');assert not p.evaluate('!!fadingGround');p.locator('#game article').screenshot(path=str(out/f'{W}-{f}-after.png'))
   saved=p.evaluate('JSON.parse(JSON.stringify(capture()))');assert saved['nodes'][r['i']]['conqueredBiome']==f
   p.evaluate('d=>{restore(d);run=false;draw()}',saved);assert p.evaluate('nodes.map(visualBiomeOf)')==expected
   old=json.loads(json.dumps(saved));old['nodes'][r['i']].pop('conqueredBiome');p.evaluate('d=>{restore(d);run=false;draw()}',old);assert p.evaluate('nodes.map(visualBiomeOf)')==expected
   p.evaluate('d=>{restore(d);run=false;draw()}',saved);re=p.evaluate('''i=>{const a=nodes[i],src=nodes.find(n=>n.o>1),u=spawn(src,0,100);Object.assign(u,{x:a.x,y:a.y,inside:-1,home:null,dest:null,banner:architecture(src)});field=[u];time=30;ruin(a,{o:u.o});rebuild(3);draw();return {id:a.conqueredBiome,expected:architecture(src),visual:nodes.map(visualBiomeOf)}}''',r['i']);assert re['id']==re['expected'];expected[r['i']]=re['expected'];assert re['visual']==expected
   print('PASS',W,f,r['j']+1,'natural',r['base'],'captured',f,'recaptured',re['id'],'save+old save, district/road invariants',flush=True)
  ctx.close()
 assert not errors,errors;b.close()
