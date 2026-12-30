"""Fresh profiles: first mission tutorial in each base realm, and passive AI dispatch."""
from pathlib import Path
import http.server, threading, functools, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':768},service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/')
 actual=p.evaluate('''()=>{let out=[];for(let f=0;f<4;f++)for(let d=0;d<2;d++){seed=12;session='Story';faction=f;progress[f]=0;route=[f,...Array.from({length:24},(_,j)=>campaignEnemy(j,f))];difficulty.selectedIndex=d;battle(0,-1,false,true);const info={f,d,run,guide:campaignGuide,step:lesson.hidden?'':lesson.querySelector('h3').textContent,tip:lesson.hidden?'':lesson.querySelector('p').textContent,stock:stock[0]};let dispatch=null,hit=null;for(let n=0;n<2400&&!end;n++){tick(.05);if(dispatch===null&&team.some(u=>u.o>1&&u.dest?.o===1&&!sheltered(u)))dispatch=Math.round(time);if(hit===null&&nodes.some(a=>a.o===1&&a.n<a.cap-.1))hit=Math.round(time);if(hit!==null)break;}info.dispatch=dispatch;info.hit=hit;info.team=team.length;out.push(info);run=false;}return out;}''')
 print(actual,flush=True)
 for x in actual:
  assert x['run'] and x['guide'] and x['step']=='Recruit your first squad' and '100' in x['tip'] and x['stock']==100,x
  assert x['dispatch'] is not None and 35<=x['dispatch']<=(78 if x['d']==0 else 60),x
  assert x['hit'] is not None and x['hit']<=120,x
 p.evaluate("""()=>{gameLocale.value='ro';gameLocale.dispatchEvent(new Event('change'));faction=3;progress[3]=0;session='Story';route=[3,...Array.from({length:24},(_,j)=>campaignEnemy(j,3))];battle(0,-1,false,true);run=false;draw()}""")
 assert p.locator('#lesson h3').inner_text()=='Recrutează prima trupă'
 assert 'Cucerește toate așezările inamice' in p.locator('#lesson p').inner_text()
 if os.environ.get('ONBOARDING_PROOF'):p.screenshot(path=os.environ['ONBOARDING_PROOF'])
 assert not errors,errors;b.close()
