"""Real image requests and multi-actor render at the decoded atlas capacity."""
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
  p.evaluate("""()=>{faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value='High';battle(0);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));
    const a=nodes.find(x=>x.o===1&&x.castle);window.testScorps=[enlist(a,2,2),enlist(a,2,2)];for(const [i,u] of testScorps.entries())Object.assign(u,{boss:false,x:224+i*43,y:164,heading:i?'south':'north',face:1,inside:-1,pace:1,gait:0,aimTime:-100,lastAttack:-100,hit:0});for(const other of team)if(!testScorps.includes(other)){other.x=620;other.y=340}
    view.z=1;aim(0,0);cameraTarget=null;authoredAtlasPool.clear();for(const n of [...authoredAtlasNames].filter(n=>!n.startsWith('ordinary-scorpion-front')&&!n.startsWith('ordinary-scorpion-rear')&&!n.startsWith('elf-lancer-')&&!n.startsWith('glass-fang-front')&&!n.startsWith('glass-fang-rear')))authoredAtlas(n);
  }""")
  p.wait_for_function('()=>authoredAtlasPool.size===10&&[...authoredAtlasPool.values()].every(e=>e.image.naturalWidth===912)&&marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  data=p.evaluate("""()=>{const before=testScorps.map(u=>[u.hp,u.max,u.x,u.y,u.skin]),original=authoredScorpionWalk;let calls=0,hits=0;authoredScorpionWalk=(...args)=>{const index=original(...args);if(testScorps.includes(args[0])){calls++;if(index!==null)hits++}return index};draw();const blocked={calls,hits,keys:[...authoredAtlasPool.keys()],bytes:authoredAtlasPool.size*authoredAtlasCost};window.capacityBefore=before;authoredScorpionWalk=original;
  // Simulate elapsed inactivity of two real, decoded, non-visible sheets; active ones retain current timestamps.
  const now=Date.now();for(const entry of authoredAtlasPool.values())entry.used=now;authoredAtlasPool.get('human-swordsman-front-walk').used=now-10000;authoredAtlasPool.get('human-swordsman-rear-walk').used=now-9000;draw();
  return {blocked,keys:[...authoredAtlasPool.keys()],bytes:authoredAtlasPool.size*authoredAtlasCost,budget:authoredAtlasBudget};}""")
  assert data['blocked']['calls']>=2 and data['blocked']['hits']==0 and len(data['blocked']['keys'])==10,data
  assert 'ordinary-scorpion-front-walk' in data['keys'] and 'ordinary-scorpion-rear-walk' in data['keys'] and 'human-swordsman-front-walk' not in data['keys'] and 'human-swordsman-rear-walk' not in data['keys'],data
  p.wait_for_function('()=>authoredAtlasReady("ordinary-scorpion-front-walk")&&authoredAtlasReady("ordinary-scorpion-rear-walk")')
  final=p.evaluate("""()=>{const original=authoredScorpionWalk,frames=[new Set(),new Set()];authoredScorpionWalk=(...args)=>{const index=original(...args),i=testScorps.indexOf(args[0]);if(i!==-1&&index!==null)frames[i].add(index);return index};for(let i=0;i<8;i++){for(const u of testScorps)u.gait=i*Math.PI/4;draw()}authoredScorpionWalk=original;return {frames:frames.map(x=>[...x]),same:JSON.stringify(capacityBefore)===JSON.stringify(testScorps.map(u=>[u.hp,u.max,u.x,u.y,u.skin])),size:authoredAtlasPool.size,bytes:authoredAtlasPool.size*authoredAtlasCost}}""")
  assert final['same'] and all(len(f)==8 for f in final['frames']) and final['size']==10 and final['bytes']<=data['budget'] and not errors,(data,final,errors)
  print('PASS',W,'full pool fallback calls',data['blocked']['calls'],'stale evictions and new real decoded sheets',final,flush=True)
  p.close()
 b.close()
