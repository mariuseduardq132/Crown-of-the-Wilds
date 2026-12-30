"""Exercise actual Canvas material integration; isolated browser profiles only."""
import http.server,os,sys,threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
out=os.environ.get('PROCEDURAL_SCREENSHOTS')
if out:Path(out).mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 args={}
 if engine=='chromium' and os.environ.get('PROCEDURAL_CHROMIUM_PATH'):args['executable_path']=os.environ['PROCEDURAL_CHROMIUM_PATH']
 browser=getattr(pw,engine).launch(**args)
 for width,height,touch in [(1366,768,False),(852,393,True)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,device_scale_factor=2 if touch else 1)
  t=ctx.new_page();t.set_default_timeout(60000);errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(f'http://127.0.0.1:{s.server_port}/');start_campaign(t);t.locator('.flag').first.click()
  if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
  t.locator('.pin.active').click()
  if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
  if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
  t.wait_for_function('()=>ground&&keeps.naturalWidth&&art[0].naturalWidth')
  # Select a representative real river mission in the disposable test game.
  a=t.evaluate("""()=>{faction=0;session='Story';const mission=Array.from({length:24},(_,i)=>i).find(i=>i>=2&&regionAt(i,0).flow);if(mission===undefined)throw Error('No river mission');battle(mission);run=false;time=3;draw();return {high:quality.value,river:region.flow,core:proceduralSceneCache.size,water:!!proceduralWaterPlan,world:ground.width}}""")
  t.wait_for_function('()=>ground&&proceduralSceneCache.size>0&&(!region.flow||proceduralWaterPlan)')
  print('initial',engine,width,a,flush=True)
  assert a['high']=='High' and a['core']>0
  assert a['river'] and a['water'],'representative river mission must use water sequence'
  # Reuse prepared frames, not per-frame ImageData. Both pixels and normal map exist.
  sample=t.evaluate("""()=>{const a=WildsTextures.generateTerrainTexture('grass',{resolution:32}),b=WildsSurfaceArt.generateLiquidTexture('water',0,{resolution:32}); const before=WildsSurfaceArt.surfaceCacheInfo();for(let i=0;i<16;i++){time=3+i/32;draw()};const after=WildsSurfaceArt.surfaceCacheInfo();return {native:a.albedo instanceof ImageData&&b.normalMap instanceof ImageData,cache:before.bytes===after.bytes&&before.canvases===after.canvases,frames:proceduralWaterPlan.frames.length,paths:!!proceduralWaterGeometry}}""")
  assert sample['native'] and sample['cache'] and sample['frames']==12 and sample['paths'],sample
  if out:t.locator('#game').screenshot(path=str(Path(out)/f'{engine}-{width}-high.png'))
  t.evaluate("window.qaGround=ground;options.showModal()")
  frame=t.locator('#options');t.wait_for_function("document.querySelector('#options').classList.contains('proceduralPanel')")
  a=t.evaluate("""()=>{const s=getComputedStyle(document.querySelector('#options'),'::before');return [s.borderImageSource.startsWith('url('),s.pointerEvents]}""")
  assert a==[True,'none'],a
  if out:frame.screenshot(path=str(Path(out)/f'{engine}-{width}-panel.png'))
  t.locator('#quality').select_option('Medium');assert t.evaluate('ground===window.qaGround')
  t.locator('#quality').select_option('Low');assert t.evaluate('ground===window.qaGround')
  frame.locator('[data-action="a6"]').click()
  t.wait_for_function('ground && ground!==window.qaGround')
  assert t.evaluate("quality.value==='Low' && !proceduralHigh()")
  if out:t.locator('#game').screenshot(path=str(Path(out)/f'{engine}-{width}-low.png'))
  t.evaluate('options.showModal()');t.locator('#quality').select_option('High');frame.locator('[data-action="a6"]').click()
  t.wait_for_function("ground && quality.value==='High'")
  t.emulate_media(reduced_motion='reduce');t.evaluate('draw()')
  assert not errors,errors
  print('PASS',engine,width,height,'prepared materials/frames, native normal, clipping, quality coalescing, panel input, reduced motion',flush=True)
  ctx.close()
 browser.close()
s.shutdown()
