"""All four starting campaigns: protect animal sprite and walking corridor from baked cliff rim."""
from pathlib import Path
import http.server, threading, functools, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':768},service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.evaluate('()=>{for(let r=0;r<8;r++)loadLand(r)}');p.wait_for_function('art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&crags.naturalWidth')
 reports=p.evaluate('''()=>{let reports=[];for(let f=0;f<4;f++){seed=12;session='Story';faction=f;progress[f]=0;route=[f,...Array.from({length:24},(_,j)=>campaignEnemy(j,f))];battle(0,-1,false,true);run=false;refreshLands();draw();const bad=livestockPlan.filter(p=>p.x<58||p.x>582||!tributaryReliefClear(p,12)||livestockWalkers.has(p)&&[-3,3].some(dx=>!tributaryReliefClear({x:p.x+dx,y:p.y},12)||p.x+dx<58||p.x+dx>582));reports.push({f,animals:livestockPlan.length,walkers:livestockWalkers.size,bad:bad.map(p=>[Math.round(p.x),Math.round(p.y),p.species])});}return reports;}''')
 print(reports,flush=True)
 for r in reports:assert r['animals']>=6 and r['walkers']>0 and not r['bad'],r
 if os.environ.get('RELIEF_PROOF'):p.screenshot(path=os.environ['RELIEF_PROOF'])
 assert not errors,errors;b.close()
