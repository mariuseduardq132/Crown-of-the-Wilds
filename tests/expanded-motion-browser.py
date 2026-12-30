"""Actual game render of continuous ordinary-gait, multi-legged scorpion and named tails."""
import base64,functools,http.server,os,threading,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
out=Path(os.environ['MOTION_PROOF']) if os.environ.get('MOTION_PROOF') else None
if out:out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'");p.evaluate("()=>{for(let r=0;r<8;r++)loadLand(r);faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value='High';battle(0);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));}");p.wait_for_function('()=>marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&recruitTurns.every(x=>x.naturalWidth)&&wildsSpecialists.naturalWidth&&woodland.naturalWidth&&keeps.naturalWidth')
  info=p.evaluate('''()=>{const a=nodes.find(x=>x.o===1&&x.castle),sc=enlist(a,2,2),lev=enlist(a,5,0),glass=enlist(a,2,2),reg=Array.from({length:8},(_,n)=>enlist(a,n,0));Object.assign(lev,{boss:true,title:'Leviathan'});Object.assign(glass,{boss:true,title:'Glass Fang'});const actors=[sc,lev,glass,...reg];for(let i=0;i<actors.length;i++){const u=actors[i];Object.assign(u,{x:180+(i%4)*44,y:130+Math.floor(i/4)*34,heading:'east',face:1,inside:-1,pace:1,gait:0,aimTime:-100,lastAttack:-100,hit:0});}view.z=1.5;aim(100,50);cameraTarget=null;draw();return {ids:actors.map(u=>u.id),before:actors.map(u=>[u.hp,u.max,u.x,u.y,u.skin]),scorpion:!!scorpionVisual(sc),lev:bossVisual(lev).id,glass:bossVisual(glass).id}}''');assert info['scorpion'] and info['lev']==5 and info['glass']==2,info
  result=p.evaluate('''ids=>{const list=ids.map(id=>team.find(u=>u.id===id)),tailFrames=[],all=new Set(),motion=troopMotionBudget('High',list.length,1.5,false);for(let i=0;i<16;i++){for(const u of list){u.gait=i*Math.PI/8;u.pace=1}draw();const ratio=map.width/640*view.z,crop=document.createElement('canvas'),x=Math.max(0,Math.floor((160-view.x)*ratio)),y=Math.max(0,Math.floor((96-view.y)*ratio));crop.width=Math.min(map.width-x,Math.ceil(180*ratio));crop.height=Math.min(map.height-y,Math.ceil(118*ratio));crop.getContext('2d').drawImage(map,x,y,crop.width,crop.height,0,0,crop.width,crop.height);const hash=crop.toDataURL();all.add(hash);tailFrames.push(hash)}const checks=[];for(const u of list.slice(0,3)){const d=bossVisual(u)||scorpionVisual(u);const im=miniature(u,152,classOf(u),hasWildsArt(u)),r=bossRigPlan(d.id,1),frames=new Set(),region=new Set();for(let i=0;i<16;i++){const frame=bossAnimFrame(im,d,1,['walk',i,.95]);frames.add(frame.toDataURL());const pad=frame.bossPad,ctx=frame.getContext('2d'),[cx,cy,rx,ry]=r.tail,x=Math.floor(Math.max(0,cx-rx)*152)+pad,y=Math.floor(Math.max(0,cy-ry)*152)+pad,w=Math.max(1,Math.floor(rx*2*152)),h=Math.max(1,Math.floor(ry*2*152)),dta=ctx.getImageData(x,y,w,h).data;let hash=2166136261;for(const v of dta)hash=Math.imul(hash^v,16777619);region.add(hash)}checks.push({title:u.title,frames:frames.size,tail:region.size})}return {checks,distinct:all.size,frames:tailFrames,motion,bytes:bossAnimBytes,after:list.map(u=>[u.hp,u.max,u.x,u.y,u.skin])}}''',info['ids'])
  assert all(q['frames']>=14 and q['tail']>=8 for q in result['checks']),result['checks'];assert result['distinct']>=12 and result['after']==info['before'] and result['bytes']<=12*1024*1024,result;assert result['motion']['head'] and result['motion']['layers'];assert not errors,errors
  if out and W==1366:
   for i,frame in enumerate(result.pop('frames')):(out/f'frame-{i}.png').write_bytes(base64.b64decode(frame.split(',',1)[1]))
  else:result.pop('frames')
  print('PASS',W,result,flush=True);p.close()
 b.close()
