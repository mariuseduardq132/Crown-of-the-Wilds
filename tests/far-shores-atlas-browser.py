"""Optional real Chromium/WebKit QA of annotated Far Shores atlas.
Run: python tests/far-shores-atlas-browser.py chromium|webkit
ATLAS_QA_SCREENSHOTS sets a directory for actual browser atlas screenshots.
All license/progress data is isolated to disposable browser contexts.
"""
import http.server,json,os,sys,subprocess,threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
url='http://127.0.0.1:%s/'%s.server_port
starts=[[368,213],[1086,158],[362,552],[957,522]]
output=os.environ.get('ATLAS_QA_SCREENSHOTS')
if output:Path(output).mkdir(parents=True,exist_ok=True)
data=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=ROOT))
with sync_playwright() as pw:
 b=getattr(pw,engine).launch()
 for width,height,touch in [(1366,768,False),(852,393,True),(393,852,True)]:
  context=b.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch)
  t=context.new_page();t.set_default_timeout(60000);errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=data['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  t.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(data['code'])+")")
  t.goto(url);t.wait_for_function('expansion.owned()')
  start_campaign(t);t.locator('#continents button').nth(1).click()
  for f,(x,y) in enumerate(starts,4):
   if f>4:t.locator('#world .bar button').first.click()
   t.locator('.flag').nth(f-4).click()
   start=t.locator('#atlas .pin.active')
   assert abs(float(start.evaluate("el=>parseFloat(el.style.left)"))*1352/100-x)<.02
   assert abs(float(start.evaluate("el=>parseFloat(el.style.top)"))*762/100-y)<.02
   for done in [0,4,11,12,13,24]:
    t.evaluate("([f,n])=>{faction=f;progress[f]=n;menuMotion.value='off';showWorld()}",[f,done])
    t.wait_for_function("([f,n])=>atlasLayer?.f===f&&atlasLayer.count===Math.min(12,n)&&atlasLayer.surface.isConnected",arg=[f,done])
    assert t.locator('#atlas .pin').count()==12
    assert t.locator('.campaignTrails g').count()==min(done,11)
    assert t.locator('.campaignTrails').get_attribute('viewBox')=='0 0 1352 762'
    assert t.evaluate("()=>{const frame=atlas.getBoundingClientRect();return [...atlas.querySelectorAll('.shoreNorth:not([hidden])')].every(b=>b.getBoundingClientRect().top>=frame.top-2)&&[...atlas.querySelectorAll('.shoreEast:not([hidden])')].every(b=>b.getBoundingClientRect().right<=frame.right+2)}")
    if done==11:
     t.locator('.pin.active').click();assert t.evaluate('level===11')
     t.evaluate('finish(true);go.click()')
     t.locator('.pin.active').click();assert t.evaluate('level===12')
     t.evaluate('finish(true);go.click()')
     assert t.evaluate('progress[faction]===13')
    if done==4 and output:t.locator('#atlas').screenshot(path=str(Path(output)/f'far-shores-{engine}-{width}-{f}.png'))
   # Test the production discovery trigger from an actual new victory;
   # animation should be skippable, and reduced motion remains static.
   t.evaluate("()=>{progress[faction]=3;menuMotion.value='on';showWorld();battle(3);finish(true);go.click()}")
   assert t.evaluate("progress[faction]===4")
   assert t.locator('#atlasFrame').evaluate("el=>el.classList.contains('enlarged')")
   t.locator('#atlasFrame').dispatch_event('pointerdown')
   assert not t.locator('#atlasFrame').evaluate("el=>el.classList.contains('enlarged')")
   t.evaluate("()=>{progress[faction]=3;menuMotion.value='off';showWorld();battle(3);finish(true);go.click()}")
   assert not t.locator('#atlasFrame').evaluate("el=>el.classList.contains('enlarged')")
   # Return to a fresh unstarted route so the subsequent faction's active start is visible.
   t.evaluate('progress[faction]=0')
  assert not errors,errors
  print('PASS',engine,width,height,'4 starts, chapter IDs, edge controls, discovery, reduced motion',flush=True)
  context.close()
 b.close()
s.shutdown()
