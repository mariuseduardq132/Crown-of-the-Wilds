"""Actual Story human infantry, complete walking frames in all four facings and side-facing fantasy action."""
import base64,functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
out=Path(os.environ.get('MOTION_PROOF','/tmp/authored-human-swordsman-proof'));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  p.evaluate("()=>{seed=12;faction=0;session='Story';route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];quality.value='High';battle(4,-1,false,true);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));}")
  p.wait_for_function('()=>authoredAtlasReady("human-swordsman-walk")&&authoredAtlasReady("human-swordsman-action")&&authoredAtlasReady("human-swordsman-front-walk")&&authoredAtlasReady("human-swordsman-rear-walk")&&marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  data=p.evaluate('''()=>{const a=nodes.find(x=>x.o===1&&x.castle),u=enlist(a,0,0);Object.assign(u,{x:224,y:164,heading:'east',face:1,inside:-1,pace:1,gait:0,aimTime:-100,lastAttack:-100,hit:0});for(const other of team)if(other!==u){other.x=620;other.y=340}view.z=1;aim(0,0);cameraTarget=null;draw();const before=[u.hp,u.max,u.x,u.y,u.skin,u.nation,u.role],frames={},cells={},original=authoredHumanPose;let current='';authoredHumanPose=(...args)=>{const index=original(...args);if(args[0]===u&&index!==null)(cells[current]??=new Set()).add(index.cell);return index};for(const kind of ['walk','action'])for(const facing of (kind==='walk'?['east','west','north','south']:['east','west'])){current=kind+'-'+facing;frames[current]=[];u.heading=facing;u.face=facing==='west'?-1:1;for(let i=0;i<8;i++){if(kind==='walk'){u.pace=1;u.gait=i*Math.PI/4;u.aimTime=-100;u.lastAttack=-100;u.cd=0;}else{u.pace=0;u.gait=0;const role=classOf(u);if(i<4){u.lastAttack=-100;u.aimTime=time;u.cd=(role===1?.32:.2)*[.73,.50,.30,.05][i]}else{u.aimTime=-100;u.cd=0;u.lastAttack=time-(u.engine?.48:role===1?.21:.34)*[0,.36,.55,.72][i-4]}}draw();const ratio=map.width/640*view.z,crop=document.createElement('canvas'),x=Math.floor((u.x-view.x-44)*ratio),y=Math.floor((u.y-view.y-57)*ratio);crop.width=Math.ceil(88*ratio);crop.height=Math.ceil(88*ratio);crop.getContext('2d').drawImage(map,x,y,crop.width,crop.height,0,0,crop.width,crop.height);frames[current].push(crop.toDataURL());}}authoredHumanPose=original;return {before,after:[u.hp,u.max,u.x,u.y,u.skin,u.nation,u.role],cells:Object.fromEntries(Object.entries(cells).map(([k,v])=>[k,[...v]])),frames,native:authoredHumanSwordsman(u),full:map.toDataURL()}}'''.replace('view.z=1;aim(0,0)', 'view.z=2.5;aim(100,100)' if os.environ.get('PROOF_ZOOM')=='close' else 'view.z=1;aim(0,0)'))
  assert data['native'] and data['before']==data['after'],(data['native'],data['before'],data['after'])
  for k,frames in data['frames'].items():
   assert len(data['cells'][k])==8 and len(set(frames))>=7,(k,data['cells'],len(set(frames)))
  assert not errors,errors
  if W==1366:
   for direction,frames in data['frames'].items():
    for i,fr in enumerate(frames):(out/f'{direction}-{i}.png').write_bytes(base64.b64decode(fr.split(',',1)[1]))
   (out/'normal-map.png').write_bytes(base64.b64decode(data['full'].split(',',1)[1]))
  print('PASS',W,data['cells'],'same state',data['before']==data['after'],flush=True)
  p.close()
 b.close()
