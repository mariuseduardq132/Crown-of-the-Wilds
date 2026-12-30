"""Exercise the normal battle entry and real 1× livestock layer in all eight biomes."""
import functools, http.server, os, threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**opts)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=1,has_touch=touch,is_mobile=touch,service_workers='block',reduced_motion='no-preference')
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script("localStorage.setItem('wilds.quest0','3')")
  page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function("typeof battle==='function'")
  start_campaign(page);page.locator('.flag').filter(has_text='Kingdom of Dawn').click();page.locator('#march').click()
  page.wait_for_function("()=>!game.hidden && faction===0 && level===3 && !!dawnSheepPrototype && dawnSheepFrames.size>0 && realmCowFrames.size>0",timeout=30000)
  page.evaluate("()=>{for(let r=0;r<8;r++)loadLand(r);menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));quality.value='High';run=false;paused=true;fog.checked=false;sel=null;inspectedSite=null;}")
  page.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth&&hamlets.naturalWidth')
  found=set()
  for n in range(8):
   info=page.evaluate('''n=>{seed=12;session='Story';faction=n;progress[n]=6;route=[n,...Array.from({length:24},(_,j)=>campaignEnemy(j,n))];if(n<4)battle(2,-1,false,true);else{level=2;enemy=route[3];colors[1]=tones[n];colors[2]=tones[enemy];screenOf(game);init()}run=false;paused=true;fog.checked=false;quality.value='High';refreshLands();ambientTime=0;view.z=1;aim(0,0);cameraTarget=null;const plan=JSON.stringify(livestockPlan),seed0=seed;draw();ambientTime=2.4;draw();ambientTime=5;draw();return {species:livestockPlan.map(v=>[v.realm,v.species]),count:livestockPlan.length,walkers:livestockPlan.filter(p=>livestockWalkers.has(p)).length,cache:dawnSheepFrames.size+realmCowFrames.size,unchanged:plan===JSON.stringify(livestockPlan)&&seed0===seed,zoom:view.z}}''',n)
   found.update(tuple(p) for p in info['species']);assert info['count']<=24 and info['walkers']>0 and info['unchanged'] and info['zoom']==1 and info['cache']<=208,info
   if len(found)==16:break
  assert found=={(n,s) for n in range(8) for s in ('sheep','cow')},found
  assert not errors,errors;print('PASS livestock',W,'all eight sheep/cow palettes, live 1x, stable visual plan and bounded cache',flush=True);ctx.close()
 b.close()
server.shutdown()
