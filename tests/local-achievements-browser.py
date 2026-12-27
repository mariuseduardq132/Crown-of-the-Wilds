"""Local achievement QA: genuine game render + pointer, real deterministic battle win.
The disposable fixture controls a local game clock to display a dragon; uses the
normal render and pointer dispatch, no fabricated achievement or game result.
"""
import os,http.server,threading,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/'
shots=Path(os.environ.get('SHOTS','/tmp/achievement-evidence'));shots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 engine=os.environ.get('ENGINE','chromium');kwargs={}
 if engine=='chromium' and os.environ.get('CHROMIUM_PATH'):kwargs={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage']}
 b=getattr(pw,engine).launch(**kwargs);errors=[]
 for W,H,mobile in [(1366,768,False),(852,393,True),(393,852,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='no-preference');p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url)
  p.wait_for_function('()=>typeof rememberDragonPaint==="function"')
  if p.locator('#playerWelcome').is_visible():p.locator('#playerSkipName').click()
  p.locator('#start').click();p.locator('.flag').first.click()
  if p.locator('#awakening').is_visible():p.locator('#awakening .omit').click()
  p.locator('.pin.active').click()
  if p.locator('#awakening').is_visible():p.locator('#awakening .omit').click()
  p.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
  if p.locator('#lesson').is_visible():p.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
  p.evaluate("""()=>{quality.value='High';run=false;paused=false;selectUnits([]);sel=null;view.z=1;aim(0,0);cameraTarget=null;ambientTime=23+level%7*3+6.5;draw()}""")
  p.wait_for_function('()=>skyDrake.naturalWidth>0');p.evaluate('()=>{ambientTime=23+level%7*3+6.5;draw()}');p.wait_for_function('()=>paintedDragonFrames.length>0')
  target_js="""()=>{function free(p){return !siteAt(p)&&!lotAt(p)&&!badgeAt(p)&&!(typeof guardianHit==='function'&&guardianHit(p))}const f=paintedDragonFrames.at(-1),r=map.getBoundingClientRect();const projects=(u,v)=>{const w={x:f.anchorX+f.dir*(f.dx+u*f.w),y:f.anchorY+f.dy+v*f.h},x=(w.x-view.x)*view.z/640,y=(w.y-view.y)*view.z/332;return [w,matchMedia('(pointer:coarse) and (orientation:portrait)').matches?{x:r.x+(1-y)*r.width,y:r.y+x*r.height}:{x:r.x+x*r.width,y:r.y+y*r.height}]};let hit=null,miss=null;for(let i=2;i<30;i++)for(let j=2;j<30;j++){const [w,q]=projects((i+.5)/32,(j+.5)/32);if(!free(w))continue;if(!hit&&f.mask[j*32+i]>=180&&i>8&&i<24&&j>8&&j<24)hit=q;if(!miss&&f.mask[j*32+i]===0)miss=q}return {hit,miss}}"""
  # Hold the last genuinely rendered frame to reproduce a slow software
  # renderer. The player's tap must hit the visible pose, even past 180ms.
  p.evaluate('()=>{cancelAnimationFrame(loopFrame);loopFrame=0;ambientTime=23+level%7*3+6.5;draw()}')
  target=p.evaluate(target_js)
  assert target['hit'] and target['miss'],target
  # Negative tap in transparent frame corner, then ordinary drag on desktop.
  def tap(point):
   if mobile:p.touchscreen.tap(point['x'],point['y'])
   else:p.mouse.click(point['x'],point['y'])
  tap(target['miss']);assert p.evaluate('!localAchievements.has("dragon-spotter")')
  if not mobile:
   q=target['hit'];p.mouse.move(q['x'],q['y']);p.mouse.down();p.mouse.move(q['x']+60,q['y']+12);p.mouse.up();assert p.evaluate('!localAchievements.has("dragon-spotter")')
  # A newer frame without the dragon must invalidate the old silhouette.
  p.evaluate('()=>{ambientTime=0;draw()}');assert p.evaluate('paintedDragonFrames.length===0')
  tap(target['hit']);assert p.evaluate('!localAchievements.has("dragon-spotter")')
  p.evaluate('()=>{selectUnits([]);sel=null;ambientTime=23+level%7*3+6.5;draw()}')
  target=p.evaluate(target_js);assert target['hit'],target
  p.wait_for_function('()=>performance.now()-paintedDragonFrames.at(-1).at>250')
  tap(target['hit']);assert p.evaluate('localAchievements.has("dragon-spotter")'),target
  # Cosmetic achievement only: no money, stars, or payment grants.
  assert p.evaluate('JSON.parse(localStorage.getItem(localAchievementKey)).filter(id=>id==="dragon-spotter").length===1')
  if not mobile:
   # Use the actual game's deterministic scripted play helper: real recruitment,
   # road travel, combat, capture, and finish() with no victory flag or time spoof.
   result=p.evaluate('''()=>{const random=Math.random;let value=32;Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);
    try{seed=12;session='Story';faction=0;route=[faction,...Array.from({length:24},(_,n)=>campaignEnemy(n,faction))];difficulty.selectedIndex=1;battle(0,-1,false,true);if(typeof campaignGuide!=='undefined'&&campaignGuide)endCampaignGuide();run=false;let target=null;
    for(let round=0;round<180&&!end;round++){
     const bases=nodes.filter(a=>a.o===1&&operational(a));const distance=(a,b)=>paths[nodes.indexOf(a)][nodes.indexOf(b)].d,near=b=>Math.min(...bases.map(a=>distance(a,b)));
     if(!target||target.o===1){const gates=[...new Set(bases.flatMap(a=>paths[nodes.indexOf(a)].map(p=>p.p.find(v=>nodes.includes(v)&&v.o!==1))).filter(Boolean))];target=gates.sort((a,b)=>near(a)-near(b))[0]}
     if(target&&bases.length){const a=bases.sort((a,b)=>distance(a,target)-distance(b,target))[0];sel=nodes.indexOf(a);
      if(stock[0]>=300&&emptySlot(a)&&!built(a,0)){charge(plotCosts[0]);placeBuilding(a,0,emptySlot(a))}
      if(stock[0]>=520&&a.tier<3)buyTier(a,stock,0)
      if(stock[0]>=220&&emptySlot(a)&&squadCount()>=squadLimit()){charge(plotCosts[5]);placeBuilding(a,5,emptySlot(a))}
      for(let k=0;k<4&&squadCount()<squadLimit();k++){if(a.tier>=2&&stock[0]>=180)levy(2);else if(a.castle&&stock[0]>=120&&k%2)levy(1);else if(a.tower)recruit(5);else levy(0)}
      const army=team.filter(u=>u.o===1&&u.hp>0&&!nodes[u.inside]?.rebuilding&&u.dest!==target);marchUnits(army,target)
     }
     for(let i=0;i<60&&!end;i++)tick(.05)
    }
    run=false;draw();return {won:end&&victory,time,deadline:state.deadline,earned:localAchievements.has('swift-victory')};}finally{Math.random=random}}''')
   assert result['won'] and result['time']<=result['deadline'] and result['earned'],result
   print('Swift Victory actual normal game:',result,flush=True)
  p.reload();assert p.evaluate('localAchievements.has("dragon-spotter")');p.locator('[data-action=a1]').click();p.locator('#localAchievements').scroll_into_view_if_needed();p.screenshot(path=str(shots/f'achievements-{W}x{H}.png'))
  print('PASS dragon silhouette pointer',W,H,flush=True);ctx.close()
 assert not errors,errors;b.close()
srv.shutdown()
