"""Disposable, local actual game finale/atlas/saves/epilogue checks. Screenshots are actual game render."""
from pathlib import Path
import http.server, threading, functools, os, json, tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('ROYAL_SCREENSHOTS',str(Path(tempfile.gettempdir())/'royal-night')));out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts);errors=[]
 for W,H,mobile in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('()=>typeof battle==="function"');p.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');p.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  cases=[(0,11,3,2),(1,11,3,1),(2,11,3,1),(3,9,0,1),(3,10,1,2),(3,11,2,2)] if not mobile else [(3,10,1,2)]
  for f,j,n,count in cases:
   data=p.evaluate('''([f,j])=>{seed=12;session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];quality.value='High';battle(j);run=false;fog.checked=false;draw();return {owner:nodes.map(a=>[a.o,architecture(a)]),forts:nodes.filter(a=>a.o===1&&a.castle).length,enemyForts:nodes.filter(a=>a.o>1&&a.castle).length,boss:team.some(u=>u.boss),pending:state.royal.status,enemy}}''',[f,j]);assert data['pending']==0 and not data['boss'] and data['enemy']==n and data['forts']==data['enemyForts']==1 and sum(a[0]==1 for a in data['owner'])==count,data;assert all(a[1]==(f if a[0]==1 else n) for a in data['owner'])
   p.locator('#game article').screenshot(path=str(out/f'{W}-{f}-{j}-start.png'))
   info=p.evaluate('''()=>{const last=nodes.find(a=>!a.castle&&a.o>1),home=nodes.find(a=>a.o===1&&a.castle),pending=capture();restore(JSON.parse(JSON.stringify(pending)));run=false;if(state.royal.status!==0)throw Error('pending save');const survivor=nodes[nodes.indexOf(last)]||nodes.find(a=>!a.castle&&a.o>1);for(const a of nodes.filter(v=>v.o>1&&v!==survivor)){const u=spawn(nodes.find(x=>x.o===1),1,100);Object.assign(u,{x:a.x,y:a.y,inside:-1,home:null,dest:null});team=[u];field=[u];ruin(a,{o:1});time+=3;rebuild(3)}team=[];field=[];royalFinaleTick();const boss=team.find(u=>u.royalBoss);if(!boss||nodes[state.royal.anchor]!==survivor||royalVictoryAllowed())throw Error('boss did not defend last village');const active=JSON.parse(JSON.stringify(capture()));restore(active);run=false;royalFinaleTick();if(team.filter(u=>u.royalBoss).length!==1)throw Error('duplicate');const u=team.find(v=>v.royalBoss);time=u.ability;royalFinaleTick();time+=0.5;view.z=2.2;aim(u.x-640/view.z/2,u.y-332/view.z/2);cameraTarget=null;fog.checked=false;draw();ui();return {title:u.title,hp:u.max,nation:u.nation,skin:u.skin,anchor:state.royal.anchor,cast:u.royalCast,at:time,objective:document.getElementById("bossHealthName").textContent}}''');assert info['nation']==n and info['hp']>=100 and info['cast']>info['at'] and info['title'] in info['objective'],info
   p.locator('#game article').screenshot(path=str(out/f'{W}-{f}-{j}-boss.png'))
   gone=p.evaluate('''()=>{const u=team.find(v=>v.royalBoss);u.hp=0;royalFinaleTick();if(!royalVictoryAllowed())throw Error('gate did not open');const stateSaved=JSON.parse(JSON.stringify(capture()));restore(stateSaved);run=false;royalFinaleTick();return {phase:state.royal.status,gate:royalVictoryAllowed()}}''');assert gone=={'phase':2,'gate':True},gone
   print('FINAL',W,f,j+1,info,flush=True)
  if not mobile:
   for f in range(4):
    p.evaluate("f=>{faction=f;session='Story';progress[f]=0;campaignStore.setItem('wilds.intro.'+f,'');showWorld()}",f)
    assert p.locator('#awakening').is_hidden() and p.locator('#world').is_visible()
    p.locator('.pin.active').click();assert p.locator('#awakening').is_visible() and p.locator('#game').is_hidden()
    assert p.locator('#awakening small').inner_text()=='PROLOGUE'
    p.locator('#awakening .omit').click();assert p.locator('#game').is_visible() and p.evaluate('level===0')
   # Ordinary intermediate victories return to the atlas, not an epilogue.
   p.evaluate("()=>{faction=3;progress[3]=9;session='Story';route=[3,...Array.from({length:24},(_,n)=>campaignEnemy(n,3))];battle(9);state.royal.status=2;finish(true);go.click()}")
   assert p.locator('#awakening').is_hidden() and p.locator('#world').is_visible()
   for f in range(4):
    p.evaluate("f=>{faction=f;session='Story';progress[f]=11;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];campaignStore.setItem('wilds.epilogue.'+f,'');battle(11);state.royal.status=2;finish(true);go.click()}",f)
    assert p.locator('#awakening').is_visible();p.locator('#awakening').screenshot(path=str(out/f'epilogue-{f}.png'));p.locator('#awakening .omit').click();assert p.evaluate("f=>campaignStore.getItem('wilds.epilogue.'+f)==='1'",f)
    assert p.locator('#world').is_visible()
    p.evaluate("()=>wildChronicle.epilogue(()=>{})");assert not p.locator('#awakening').is_visible()
    print('INTRO+EPILOGUE',f,flush=True)
   for f in range(4):
    p.evaluate("f=>{faction=f;progress[f]=11;showWorld()}",f)
    a=p.evaluate('''()=>{const pins=campaignPins(faction,0);return {first:pins[0],last:pins[11],final3:pins.slice(9,12)}}''')
    assert a['last']==([100*574/732,100*315/400] if f<3 else [100*156/732,100*331/400]),a
    if f==3:assert a['final3']==[[100*178/732,100*125/400],[100*625/732,100*104/400],[100*156/732,100*331/400]],a
    p.locator('#world').screenshot(path=str(out/f'atlas-{f}.png'));print('ATLAS',f,a,flush=True)
  ctx.close()
 assert not errors,errors;b.close()
