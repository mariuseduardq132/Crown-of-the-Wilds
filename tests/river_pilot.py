"""Run from the repo with python3 tests/river_pilot.py before (then after).
Requires Playwright and /usr/bin/chromium. Outputs stay in /tmp/crown-pilot.
"""
import sys,base64,subprocess,tempfile
version=sys.argv[1]
assert version in ('before','after')
from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
dest=Path('/tmp/crown-pilot')
dest.mkdir(exist_ok=True)
baseline=tempfile.TemporaryDirectory()
for f in Path('js').glob('*.js'):
 (Path(baseline.name)/f.name).write_bytes(subprocess.check_output(['git','show',('1765017' if version=='before' else '8f0b000')+':'+str(f)]))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def translate_path(self,path):
  p=super().translate_path(path)
  return p.replace(str(Path.cwd())+"/js/",baseline.name+"/")
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for phone in [False,True]:
  name=version+('-mobile' if phone else '-desktop')
  t=b.new_page(viewport=dict(width=852,height=393) if phone else dict(width=1440,height=900),device_scale_factor=3 if phone else 1,is_mobile=phone,has_touch=phone)
  t.set_default_timeout(60000)
  errors=[]
  t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  start_campaign(t);t.locator('.flag').first.click()
  t.click('.pin.active')
  t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
  t.wait_for_function('()=>nationals.naturalWidth&&sheet.naturalWidth&&marchArt.every(i=>i.naturalWidth)')
  t.evaluate('()=>{let seedTest=1234;Math.random=()=>((seedTest=seedTest*16807%2147483647)/2147483647);battle(4);paused=true;fog.checked=false}')
  t.wait_for_function('()=>ground&&pendingArt.length===0')
  t.evaluate("""()=>{sel=null; window.sample=document.createElement('canvas'); sample.width=1280;sample.height=664;
  window.snap=()=>{sample.getContext('2d').drawImage(map,0,0,1280,664);return sample.toDataURL('image/jpeg',.91).split(',')[1]}
  window.troops=(i,j,n)=>{let a=nodes[i],g=Array.from({length:9},()=>enlist(a,n,0));organise(g);for(let u of g)enter(u,a);marchUnits(g,nodes[j])}
  troops(0,1,0);troops(7,3,0);troops(3,7,enemy);run=false;paused=false;window.zoomTo=z=>{view={x:z===1?0:36,y:z===1?0:122,z};draw()}}""")
  print(name,t.evaluate('()=>[[...art,terrainTwo,stoneBridge,woodland,crags].map(i=>[i.src.split("/").pop(),i.naturalWidth,i.naturalHeight]),map.clientWidth,enemy]'),flush=True)
  for z in [1,3]:
   t.evaluate('z=>zoomTo(z)',z)
   t.wait_for_timeout(500)
   t.locator('#map').screenshot(path=dest/f'{name}-{z}.png',timeout=15000)
  if not phone:
   out=dest/(version+'frames');out.mkdir(exist_ok=True)
   t.evaluate('()=>{paused=true;window.log=[]}')
   for i in range(216):
    frame=t.evaluate("""i=>{paused=false;run=true;tick(1/24);if(i===120)view={x:170,y:62,z:3};draw();log.push(team.map(u=>[u.x,u.y,u.hp,u.lastAttack]));paused=true;run=false;return snap()}""",i)
    (out/f'{i:03}.jpg').write_bytes(base64.b64decode(frame))
   trace=t.evaluate('JSON.stringify(log)')
   (dest/(version+'.json')).write_text(trace)
   if version=='after':
    assert trace==(dest/'before.json').read_text(), 'simulation trace changed'
  for z in [1,3]:
   t.evaluate("z=>zoomTo(z)",z)
   t.wait_for_timeout(450)
   print(name,z,t.evaluate("""async()=>{let stamps=[];paused=true;loop.still=true;for(let i=0;i<42;i++){stamps.push(await new Promise(requestAnimationFrame));paused=false;run=true;tick(1/30);draw();run=false;paused=true}paused=false;return [ground.width,ground.height,map.width,typeof detailTile!=="undefined"&&!!detailTile,36000/(stamps[41]-stamps[5])]}"""),flush=True)
  if version=='after':
   t.emulate_media(reduced_motion='reduce')
   assert t.evaluate("""()=>{draw();return !pilotMotion()&&!tracks.length&&
    map.width<=(touchPlots.matches?1600:2240)&&foreground.length>0}""")
   t.emulate_media(reduced_motion='no-preference')
   assert t.evaluate("""async()=>{paused=true;const start=time;await new Promise(r=>setTimeout(r,150));return time===start}""")
  assert not errors,errors
  t.close()
