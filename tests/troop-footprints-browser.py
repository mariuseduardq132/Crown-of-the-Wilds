"""Real non-pilot battlefield march, ground marks, no idle/flying traces, expiry."""
from pathlib import Path
import http.server, threading, functools, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':768},service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/')
 p.evaluate('''()=>{session='Story';faction=0;seed=12;route=[0,...Array.from({length:24},(_,j)=>campaignEnemy(j,0))];battle(0,-1,false,true);endCampaignGuide(false);run=false;quality.value='High';fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));draw()}''')
 p.wait_for_function('ground&&keeps.naturalWidth&&sheet.naturalWidth')
 actual=p.evaluate('''()=>{run=true;levy(0);const a=guideHome(),target=nodes.find(v=>v.o>1&&!v.castle&&!v.tower);marchUnits(team.filter(u=>u.o===1),target);for(let n=0;n<100;n++){tick(.05);if(n%5===0)draw()}const result={pilot:pilot(),tracks:tracks.length,kinds:[...new Set(tracks.map(q=>q.kind))],cap:tracks.length};run=false;draw();return result;}''')
 print(actual,flush=True);assert not actual['pilot'] and actual['tracks']>0 and actual['kinds']==['boot'],actual
 p.evaluate('''()=>{const q=tracks[tracks.length-1];view.z=2.5;view.x=clamp(q.x-320/2.5,0,640-640/2.5);view.y=clamp(q.y-166/2.5,0,332-332/2.5);draw()}''')
 if os.environ.get('FOOTPRINT_PROOF'):p.screenshot(path=os.environ['FOOTPRINT_PROOF'])
 proof=p.evaluate("""()=>{const q=tracks[tracks.length-1],copy=tracks.slice();const g=document.createElement('canvas');g.width=96;g.height=96;const before=g.getContext('2d');const sx=(q.x-view.x)*view.z*map.width/640,sy=(q.y-view.y)*view.z*map.width/640;const box=[Math.max(0,sx-48),Math.max(0,sy-48),96,96];draw();before.drawImage(map,...box,0,0,96,96);const base=before.getImageData(0,0,96,96).data;tracks.length=0;draw();before.drawImage(map,...box,0,0,96,96);const other=before.getImageData(0,0,96,96).data;tracks.push(...copy);return {changed:base.reduce((n,x,i)=>n+(x!==other[i]),0),boot:footprintKind({guard:true,i:7,skin:18,role:0,nation:0}),claw:footprintKind({guard:true,i:8,skin:26,role:2,nation:2}),hoof:footprintKind({guard:true,i:7,skin:20,role:2,nation:0}),flying:footprintKind({i:6}),engine:footprintKind({engine:true})};}""");print('render proof',proof,flush=True);assert proof['changed']>0 and proof['boot']=='boot' and proof['claw']=='claw' and proof['hoof']=='hoof' and proof['flying'] is None and proof['engine'] is None,proof
 result=p.evaluate('''()=>{let q=tracks[tracks.length-1],before=tracks.length;for(const u of team)u.moving=false;run=true;for(let i=0;i<20;i++)draw();const idle=tracks.length;time+=5;draw();run=false;return {before,idle,expired:tracks.length}}''');assert result['before']==result['idle'] and result['expired']==0,result
 assert not errors,errors;print('PASS all-map march footprints, motion-free redraw, expiry',result,flush=True);b.close()
