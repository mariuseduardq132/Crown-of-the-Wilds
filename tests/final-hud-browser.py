"""Actual terminal battle UI, using disposable ownership transitions as QA fixtures."""
from pathlib import Path
import http.server,threading,functools,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 engine=os.environ.get('ENGINE','chromium');opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if engine=='chromium' and os.environ.get('CHROMIUM_PATH') else {}
 b=getattr(pw,engine).launch(**opts)
 for W,H,mobile in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('()=>typeof battle==="function"&&typeof tick==="function"')
  r=p.evaluate('''()=>{session='Story';faction=0;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];battle(2);run=false;ai=9999;const all=nodes.length,last=nodes.find(a=>a.o>1);for(const a of nodes)if(a!==last){a.o=1;a.ruin=false};ui();const before=[objective.textContent,clockBar.textContent];last.o=1;last.ruin=false;tick(.05);return {all,before,after:[objective.textContent,clockBar.textContent],end,victory}}''')
  assert r['end'] and r['victory'] and f"{r['all']-1}/{r['all']}" in r['before'][0] and f"{r['all']}/{r['all']}" in r['after'][0] and 'Earned' in r['after'][1],r
  z=p.evaluate('''()=>{battle(2);run=false;ai=9999;const all=nodes.length;ui();const before=[objective.textContent,clockBar.textContent];for(const a of nodes){a.o=2;a.ruin=false};team=[];tick(.05);return {all,before,after:[objective.textContent,clockBar.textContent],end,victory}}''')
  assert z['end'] and not z['victory'] and f"0/{z['all']}" in z['after'][0] and 'Earned 0' in z['after'][1],z
  assert not err,err;print('PASS',W,H,r['before'],r['after'],z['after'],flush=True);ctx.close()
 b.close()
