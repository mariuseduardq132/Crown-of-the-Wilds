"""Exercise actual local UI and rendered seals; no player data leaves fixture browser."""
import os, http.server, threading, functools, time, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/'
shots=Path(os.environ.get('SHOTS','/tmp/ui-profile-evidence'));shots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 engine=os.environ.get('ENGINE','chromium');kwargs={}
 if engine=='chromium' and 'CHROMIUM_PATH' in os.environ:kwargs={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage']}
 browser=getattr(pw,engine).launch(**kwargs);errors=[]
 for W,H,mobile in [(1366,768,False),(852,393,True),(393,852,True)]:
  ctx=browser.new_context(viewport={'width':W,'height':H},is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='reduce');p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url)
  p.wait_for_function('()=>typeof playerProfile!=="undefined"&&typeof troopSeal==="function"')
  assert p.locator('#playerWelcome').is_visible();assert p.evaluate('/^Player-\\d{4}$/.test(playerProfile.name) && playerProfile.ms===0')
  p.locator('#playerChooseName').click();p.wait_for_selector('#options[open]');p.locator('#playerName').fill('Erou de Test');p.locator('#playerNameSave').click();assert p.evaluate('playerProfile.name==="Erou de Test" && playerProfile.welcomed && playerWelcome.hidden')
  p.screenshot(path=str(shots/f'settings-{W}x{H}.png'))
  p.locator('[data-action=a6]').click();p.reload();assert p.evaluate('playerProfile.name==="Erou de Test"&&playerWelcome.hidden')
  p.locator('#start').click();p.locator('.flag').first.click()
  if p.locator('#awakening').is_visible():p.locator('#awakening .omit').click()
  p.locator('.pin.active').click()
  if p.locator('#awakening').is_visible():p.locator('#awakening .omit').click()
  p.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
  if p.locator('#lesson').is_visible():p.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
  p.evaluate("""()=>{session='Story';const a=nodes.find(a=>a.castle&&a.o===1);a.tier=3;stock[0]=999;run=false;sel=nodes.indexOf(a);openMarket(a);dirty=true;ui()}""")
  # In-play validates a canonical icon for an actual enlisted unit, not just a synthetic fixture.
  native=p.locator('#shop button[data-kind=native][data-role="0"]');guildCard=p.locator('#shop button[data-kind=guild][data-role="1"]')
  native_icon=native.locator('canvas.recruitSeal').evaluate('(c)=>c.toDataURL()');guild_icon=guildCard.locator('canvas.recruitSeal').evaluate('(c)=>c.toDataURL()')
  p.screenshot(path=str(shots/f'recruit-{W}x{H}.png'));native.click();guildCard.click()
  assert p.evaluate("""()=>[team.find(u=>u.o===1&&u.guard&&u.role===0),team.find(u=>u.o===1&&!u.guard&&u.i===1)].map(u=>troopSeal(u).toDataURL())""")==[native_icon,guild_icon]
  # Time accrues from real foreground animation frames, independently of battle rate.
  before=p.evaluate('playerProfile.ms');p.wait_for_timeout(1450);one=p.evaluate('playerProfile.ms')-before
  assert 700<=one<=2000,(W,H,one)
  p.locator('#pause').click();paused_value=p.evaluate('playerProfile.ms');p.wait_for_timeout(1150);assert p.evaluate('playerProfile.ms')-paused_value<170
  p.locator('#pause').click();p.evaluate('rate=4');before=p.evaluate('playerProfile.ms');p.wait_for_timeout(1300);fast=p.evaluate('playerProfile.ms')-before;assert 600<=fast<=2050,(W,H,fast)
  p.locator('[data-action=a9]').click();value=p.evaluate('playerProfile.ms');p.wait_for_timeout(1050);assert p.evaluate('playerProfile.ms')==value
  p.locator('[data-action=a6]').click();p.evaluate('game.inert=true');value=p.evaluate('playerProfile.ms');p.wait_for_timeout(900);assert p.evaluate('playerProfile.ms')==value;p.evaluate('game.inert=false')
  p.locator('#pause').click();p.evaluate('persistPlayerProfile()');value=p.evaluate('playerProfile.ms');p.reload();assert p.evaluate('playerProfile.ms')==value
  # Test unique artwork rather than colored backgrounds: normalize actual seal canvas
  # down to 20 px, monochrome thresholded gold marks and compare each raster.
  if W==1366:
   info=p.evaluate("""()=>{session='Story';const items=[];for(let n=0;n<8;n++){for(let r=0;r<(n<4?5:4);r++)items.push([recruitBadgeUnit(n,r,2,true),n,realmTroopTitle(n,r,2)]);for(let i of [1,3,4,5,6])items.push([recruitBadgeUnit(n,i,2,false),n,recruitsByRealm[n][i]])}for(let h=1;h<=5;h++)for(let r=0;r<3;r++)items.push([recruitBadgeUnit(0,r,2,true,h),0,houseUnits[h][r]]);const keys=[],mono=[];const small=document.createElement('canvas');small.width=small.height=20;const g=small.getContext('2d',{willReadFrequently:true});for(const [u,n] of items){const icon=troopSeal(u,n);g.clearRect(0,0,20,20);g.drawImage(icon,0,0,20,20);const d=g.getImageData(0,0,20,20).data;let key='';for(let y=3;y<15;y++)for(let x=3;x<17;x++){let q=4*(y*20+x);key+=d[q]>165&&d[q+1]>145&&d[q+2]>100?'1':'0'}mono.push(key);keys.push(troopBadgeIdentity(u,n).key)}const board=document.createElement('div');board.id='sealInspection';board.style.cssText='position:absolute;left:0;right:0;top:0;overflow:visible;z-index:9999;background:#241912;color:#ffe8b1;padding:20px;display:grid;grid-template-columns:repeat(11,1fr);gap:8px;font:12px system-ui';for(const [u,n,label] of items){const cell=document.createElement('div');cell.style.cssText='text-align:center;min-height:84px;border:1px solid #75502b;border-radius:6px;display:grid;justify-items:center;padding:3px';const canvas=document.createElement('canvas');canvas.width=canvas.height=52;canvas.getContext('2d').drawImage(troopSeal(u,n),0,0,52,52);const name=document.createElement('span');name.textContent=label;cell.append(canvas,name);board.append(cell)}document.documentElement.style.overflow='visible';document.body.style.overflow='visible';document.body.append(board);return {total:items.length,keys:new Set(keys).size,mono:new Set(mono).size,duplicate:mono.map((m,i)=>[i,mono.indexOf(m)]).filter(([a,b])=>a!==b)}}""")
   print('SEALS',info,flush=True)
   p.locator('#sealInspection').screenshot(path=str(shots/'seal-grid.png'))
   assert info['keys']==info['total'] and info['mono']==info['total'],info
  print('PASS',W,H,'foreground playtime',one,'fast',fast,flush=True);ctx.close()
 assert not errors,errors;browser.close()
srv.shutdown()
