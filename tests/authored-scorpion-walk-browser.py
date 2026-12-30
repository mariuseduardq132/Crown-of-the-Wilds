"""Private actual runtime test: one unobstructed standard golden scorpion walking in all four directions on the normal map."""
import base64,functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
out=Path(os.environ.get('MOTION_PROOF','/tmp/authored-standard-scorpion-proof'));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'");p.evaluate("()=>{for(let r=0;r<8;r++)loadLand(r);faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value='High';battle(0);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));}")
  p.wait_for_function('()=>authoredAtlasReady("ordinary-scorpion-walk")&&authoredAtlasReady("ordinary-scorpion-front-walk")&&authoredAtlasReady("ordinary-scorpion-rear-walk")&&marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  data=p.evaluate('''()=>{const a=nodes.find(x=>x.o===1&&x.castle),u=enlist(a,2,2);Object.assign(u,{boss:false,x:224,y:164,heading:'east',face:1,inside:-1,pace:1,gait:0,aimTime:-100,lastAttack:-100,hit:0});for(const other of team)if(other!==u){other.x=620;other.y=340}view.z=1;aim(0,0);cameraTarget=null;draw();const before=[u.hp,u.max,u.x,u.y,u.skin],cells={},frames={};let facing='';const original=authoredScorpionWalk;authoredScorpionWalk=(...args)=>{const index=original(...args);if(args[0]===u&&index!==null)(cells[facing]??=new Set()).add(index);return index};for(facing of ['east','west','north','south']){frames[facing]=[];u.heading=facing;u.face=facing==='west'?-1:1;for(let i=0;i<8;i++){u.gait=i*Math.PI/4;u.pace=1;draw();const ratio=map.width/640*view.z,crop=document.createElement('canvas'),x=Math.floor((u.x-view.x-44)*ratio),y=Math.floor((u.y-view.y-57)*ratio);crop.width=Math.ceil(88*ratio);crop.height=Math.ceil(88*ratio);crop.getContext('2d').drawImage(map,x,y,crop.width,crop.height,0,0,crop.width,crop.height);frames[facing].push(crop.toDataURL());}}authoredScorpionWalk=original;return {before,after:[u.hp,u.max,u.x,u.y,u.skin],cells:Object.fromEntries(Object.entries(cells).map(([k,v])=>[k,[...v]])),frames,full:map.toDataURL()}}'''.replace('view.z=1;aim(0,0)', 'view.z=2.5;aim(100,100)' if os.environ.get('PROOF_ZOOM')=='close' else 'view.z=1;aim(0,0)'))
  assert data['before']==data['after']
  for k,frames in data['frames'].items():
   assert len(data['cells'][k])==8 and len(set(frames))>=7,(k,data['cells'],len(set(frames)))
  assert not errors,errors
  if W==1366:
   for direction,frames in data['frames'].items():
    for i,fr in enumerate(frames):(out/f'{direction}-{i}.png').write_bytes(base64.b64decode(fr.split(',',1)[1]))
   (out/'normal-map.png').write_bytes(base64.b64decode(data['full'].split(',',1)[1]))
  print('PASS',W,'authored cells',data['cells'],'distinct',{k:len(set(v)) for k,v in data['frames'].items()},'same state',data['before']==data['after'],flush=True)
  p.close()
 b.close()
