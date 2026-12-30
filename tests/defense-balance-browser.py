"""Eight deterministic actual first-defense plays, with and without a defending company."""
import os,http.server,threading,functools
from pathlib import Path
root=Path(__file__).resolve().parents[1]
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {};b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':768},service_workers='block');p.goto(f'http://127.0.0.1:{s.server_port}/');results=p.evaluate('''()=>{let out=[];for(let f=0;f<4;f++)for(let defend of [false,true]){let value=73+f;const old=Math.random;Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);seed=12;faction=f;difficulty.selectedIndex=1;startDefenseChallenge();run=false;let count=0,min=48,dispatch=null;for(let n=0;n<2450&&!end;n++){const a=nodes[state.origin];if(defend&&n%30===0&&stock[0]>=100&&a.o===1){const before=team.length;sel=state.origin;levy(0);count+=team.length>before?1:0;const units=team.filter(u=>u.o===1&&u.hp>0);if(units.length){const foe=team.filter(v=>v.o>1&&!sheltered(v)&&v.hp>0).sort((x,y)=>dist(a,x)-dist(a,y))[0];if(foe&&dist(a,foe)<75){const near=paths[state.origin][nodes.indexOf(nodes.filter(q=>q.o>1).sort((x,y)=>dist(a,x)-dist(a,y))[0])].p;const q=near.find(v=>dist(v,a)>24);if(q) marchUnits(units.filter(u=>sheltered(u)),{...q,roadStop:true})}}}tick(.05);min=Math.min(min,a.n);if(dispatch===null&&team.some(u=>u.o>1&&u.dest===a&&!sheltered(u)))dispatch=Math.round(time)}out.push({f,defend,result:end?victory?'win':'loss':'timeout',time:Math.round(time),min:Math.round(min),recruits:count,dispatch});run=false;Math.random=old}return out}''');print(results,flush=True)
 for r in results:assert (r['result']=='win' and r['time']==120 if r['defend'] else r['result']=='loss' and r['time']<120) and r['dispatch'] is not None,r
 b.close()
