"""Actual browser verification of pre-order terrain-only movement and accessibility."""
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
  ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='no-preference');p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('()=>typeof battle==="function"');p.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');p.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&stoneBridge.naturalWidth&&keeps.naturalWidth')
  data=p.evaluate('''()=>{let randomSeed=39319;Math.random=()=>((randomSeed=randomSeed*16807%2147483647)/2147483647);session='Skirmish';faction=0;custom={land:0,count:1,rich:1,house:0};route=Array(25).fill(0);battle(0);run=false;paused=false;fog.checked=false;quality.value='High';document.documentElement.classList.add('stillMenus');ground=groundBase=null;refreshLands();view.z=2.2;let x=floatingLogPose(terrainAmbientTime(),region.flow).x;aim(x-640/view.z/2,waterY(x)-332/view.z/2);cameraTarget=null;draw();return {time,clock:terrainAmbientTime(),puddles:terrainPuddles().filter(p=>terrainRainAt(p.x,p.y)).length,log:floatingLogPose(terrainAmbientTime(),region.flow)}}''');assert data['puddles']>0,data
  p.wait_for_function('()=>terrainAmbientTime()>1.1');p.locator('#game article').screenshot(path=str(out/f'{W}-water-1.png'))
  before=p.evaluate('()=>({game:time,clock:terrainAmbientTime(),log:floatingLogPose(terrainAmbientTime(),region.flow)})');p.wait_for_function('t=>terrainAmbientTime()>t+1.5',arg=before['clock']);after=p.evaluate('()=>({game:time,clock:terrainAmbientTime(),log:floatingLogPose(terrainAmbientTime(),region.flow)})');assert before['game']==after['game']==0 and abs(after['log']['x']-before['log']['x'])>6
  p.locator('#game article').screenshot(path=str(out/f'{W}-water-2.png'))
  p.evaluate('paused=true');frozen=p.evaluate('terrainAmbientTime()');p.wait_for_timeout(350);assert p.evaluate('terrainAmbientTime()')==frozen;p.evaluate('paused=false')
  p.evaluate("menuMotion.value='system';menuMotion.dispatchEvent(new Event('change'))");p.emulate_media(reduced_motion='reduce');p.wait_for_function('()=>!terrainMotion()');assert p.evaluate('terrainAmbientTime()')==0
  p.emulate_media(reduced_motion='no-preference');p.evaluate("quality.value='Low';quality.dispatchEvent(new Event('change'))");assert p.evaluate('!terrainMotion()&&terrainAmbientTime()===0')
  p.evaluate("quality.value='Medium';quality.dispatchEvent(new Event('change'));view.z=2.8;draw()");p.wait_for_function('()=>{draw();return !!detailTile}',polling=100,timeout=20000);assert p.evaluate('terrainMotion()&&nativeSoilFrames.size<=8&&bridgeDeckVariants.size<=8')
  p.evaluate('time=90');assert p.evaluate('!terrainRainAt(150,100)');print('PASS',W,data,'animated clock',before['clock'],after['clock'],flush=True);ctx.close()
 assert not errors,errors;b.close()
