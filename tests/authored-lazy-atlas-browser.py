"""Actual loading contract: title screen has no authored atlases, only visible actor families warm."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  assert p.evaluate('authoredAtlasPool.size')==0
  p.evaluate("()=>{faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value='High';battle(0);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));}")
  p.wait_for_function('()=>marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  data=p.evaluate("""()=>{const a=nodes.find(x=>x.o===1&&x.castle),u=enlist(a,5,0);Object.assign(u,{boss:true,title:'Leviathan',x:224,y:164,heading:'east',face:1,inside:-1,pace:1,gait:0,aimTime:-100,lastAttack:-100,hit:0});for(const other of team)if(other!==u){other.x=620;other.y=340}view.z=1;aim(0,0);cameraTarget=null;draw();return {keys:[...authoredAtlasPool.keys()],bytes:authoredAtlasPool.size*authoredAtlasCost,budget:authoredAtlasBudget}}""")
  # Live scene may already contain the standard guard, but no other Leviathan direction.
  assert 'leviathan-walk' in data['keys'] and 'leviathan-cast' in data['keys'] and not any(x in data['keys'] for x in ['leviathan-front-walk','leviathan-rear-walk','glass-fang-walk']),data
  p.wait_for_function('authoredAtlasReady("leviathan-walk")&&authoredAtlasReady("leviathan-cast")')
  assert data['bytes']<=data['budget'] and not errors,(data,errors)
  print('PASS',W,'start 0',data,flush=True)
  p.close()
 b.close()
