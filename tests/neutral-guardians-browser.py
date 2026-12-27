"""Actual game render, local isolated mixed encounter and saved state."""
import os, http.server, threading, json, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
receipt=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=ROOT))
out=os.environ.get('GUARDIAN_SCREENSHOTS')
if out:Path(out).mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 kw={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 browser=pw.chromium.launch(**kw)
 for width,height,touch in [(1366,768,False),(844,390,True)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block')
  page=ctx.new_page();page.set_default_timeout(120000);errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=receipt['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  page.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(receipt['code'])+");for(let f=0;f<8;f++)localStorage.setItem('wilds.quest'+f,'24')")
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  page.wait_for_function('expansion.owned()')
  page.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}')
  page.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  print('fixture ready',width,flush=True)
  data=page.evaluate("""()=>{seed=12;session='Story';faction=0;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];battle(16);run=false;return {wolves:state.wolves?.pack.length,golem:!!state.guardian}}""")
  assert data=={'wolves':8,'golem':True},data
  page.wait_for_function('()=>ground&&hosts.naturalWidth&&recruitTurns.every(x=>x.naturalWidth)')
  page.evaluate("""()=>{fog.checked=false;const g=state.wolves;view.z=2.8;view.x=clamp(g.x-640/view.z/2,0,640-640/view.z);view.y=clamp(g.y-332/view.z/2,0,332-332/view.z);draw()}""")
  if out:page.screenshot(path=str(Path(out)/f'wolves-{width}.png'))
  result=page.evaluate("""()=>{const before=JSON.parse(JSON.stringify(capture())),w=state.wolves,g=state.guardian;
   if(!validWolves(w)||!validGuardian(g))throw Error('invalid encounter')
   g.slamAt=time+.58;g.nextStrike=time+3.78;
   const pending=JSON.parse(JSON.stringify(capture()));
   const bad=structuredClone(pending);bad.state.wolves.pack.pop();let rejects=false;try{validateSave(bad)}catch{rejects=true}
   restore(pending);run=false;
   const result={rejects,wolves:validWolves(state.wolves),golem:state.guardian.slamAt===pending.state.guardian.slamAt,homes:JSON.stringify(state.wolves.pack)===JSON.stringify(before.state.wolves.pack)};
   return result}""")
  assert all(result.values()),result
  assert not errors,errors
  print('PASS',width,'mixed actual render, saved wolf homes and pending slam restored, malformed pack rejected',flush=True)
  ctx.close()
 browser.close()
server.shutdown()
