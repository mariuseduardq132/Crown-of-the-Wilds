"""Private actual runtime test: one unobstructed Leviathan using its fantasy gesture in the normal map."""
import base64,functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
out=Path(os.environ.get('MOTION_PROOF','/tmp/authored-leviathan-cast-proof'));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'");p.evaluate("()=>{for(let r=0;r<8;r++)loadLand(r);faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value='High';battle(0);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));}")
  p.wait_for_function('()=>authoredAtlasReady("leviathan-cast")&&authoredAtlasReady("leviathan-walk")&&marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  data=p.evaluate('''()=>{const a=nodes.find(x=>x.o===1&&x.castle),u=enlist(a,5,0);Object.assign(u,{boss:true,title:'Leviathan',x:224,y:164,heading:'east',face:1,inside:-1,pace:1,gait:0,aimTime:-100,lastAttack:-100,hit:0});for(const other of team)if(other!==u){other.x=620;other.y=340}view.z=1;aim(0,0);cameraTarget=null;draw();const before=[u.hp,u.max,u.x,u.y,u.skin],cells=[],frames=[],west=[],done=new Set();const original=authoredBossCast;authoredBossCast=(...args)=>{const index=original(...args);if(index!==null)done.add(index);return index};for(let facing of ['east','west']){u.heading=facing;u.face=facing==='east'?1:-1;for(let i=0;i<8;i++){u.pace=0;u.gait=0;const role=classOf(u);if(i<4){u.lastAttack=-100;u.aimTime=time;u.cd=(role===1?.32:.2)*[.73,.50,.30,.05][i]}else{u.aimTime=-100;u.cd=0;u.lastAttack=time-(u.engine?.48:role===1?.21:.34)*[0,.36,.55,.72][i-4]}draw();const ratio=map.width/640*view.z,crop=document.createElement('canvas'),x=Math.floor((u.x-view.x-44)*ratio),y=Math.floor((u.y-view.y-57)*ratio);crop.width=Math.ceil(88*ratio);crop.height=Math.ceil(88*ratio);crop.getContext('2d').drawImage(map,x,y,crop.width,crop.height,0,0,crop.width,crop.height);(facing==='east'?frames:west).push(crop.toDataURL());}}authoredBossCast=original;return {before,after:[u.hp,u.max,u.x,u.y,u.skin],cells:[...done],frames,west,full:map.toDataURL()}}''')
  assert data['before']==data['after'] and len(data['cells'])==8 and len(set(data['frames']))>=7 and len(set(data['west']))>=7,(data['cells'],len(set(data['frames'])),len(set(data['west'])))
  assert not errors,errors
  if W==1366:
   for direction,frames in [('east',data['frames']),('west',data['west'])]:
    for i,fr in enumerate(frames):(out/f'{direction}-{i}.png').write_bytes(base64.b64decode(fr.split(',',1)[1]))
   (out/'normal-map.png').write_bytes(base64.b64decode(data['full'].split(',',1)[1]))
  print('PASS',W,'authored cells',data['cells'],'east',len(set(data['frames'])),'west',len(set(data['west'])),'same state',data['before']==data['after'],flush=True)
  p.close()
 b.close()
