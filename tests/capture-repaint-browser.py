"""A live fort capture retains the old ground while painting one expensive stage per draw."""
from pathlib import Path
import functools,http.server,threading,os,json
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
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'");p.evaluate("()=>{for(let r=0;r<4;r++)loadLand(r);faction=0;session='Story';route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];quality.value='High';battle(4);run=false;paused=true;fog.checked=false;}");p.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth&&hamlets.naturalWidth')
  r=p.evaluate('''()=>{time=25;draw();c.getImageData(0,0,1,1);const a=nodes.find(x=>x.o>1&&x.castle);if(!a)throw Error('castle missing');const geom=()=>[lanes.map(l=>l.map(p=>[p.x,p.y])),crossings,lots.map(p=>[p.x,p.y]),Array.from(blocked),livestockPlan].map(JSON.stringify);const shape=geom(),oldGround=ground;ruin(a,{o:1});draw();const breachNoBake=ground===oldGround;Object.assign(a,{o:1,ruin:false,rebuilding:true,repair:0,n:1,conqueredBiome:faction});const prev=ground;run=true;paused=false;const timings=[];let swaps=0,steps=0;let current=ground;for(let i=0;i<8;i++){const t=performance.now();draw();c.getImageData(0,0,1,1);timings.push(performance.now()-t);if(ground!==current){swaps++;current=ground;if(!steps)steps=i+1}}
   const oldRetained=prev!==ground&&fadingGround===prev,differences=geom().map((v,i)=>v===shape[i]),unchanged=differences.every(Boolean),live=ground.toDataURL();run=false;paused=true;landKey='';const t=performance.now();draw();c.getImageData(0,0,1,1);const sync=performance.now()-t;const identical=live===ground.toDataURL();return {breachNoBake,swaps,steps,timings,sync,oldRetained,unchanged,identical,differences}}''')
  print(W,json.dumps(r),flush=True);assert r['breachNoBake'] and r['swaps']==1 and r['steps']>=4 and r['oldRetained'] and r['unchanged'] and r['identical'],r;assert not errors,errors;p.close()
 b.close()
