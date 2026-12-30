"""Full mobile release migration, real optional missions and saved-game controls."""
import http.server, threading, subprocess, re, json, os, sys
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
old='9ce0da2570154e63f8e1dba04bf316638ecdbad8'
def git_file(name):return subprocess.check_output(['git','show',old+':'+name],cwd=ROOT)
def manifest(blob):return json.loads(re.search(rb',hashes=(\{.+?\});',blob.splitlines()[0]).group(1))
old_worker=git_file('sw.js')
new_worker=(ROOT/'sw.js').read_bytes()
old_hash=manifest(old_worker);new_hash=manifest(new_worker)
# Only changed files need to be sourced from git; all unchanged current bytes are identical.
old_files={'sw.js':old_worker}
for name,digest in old_hash.items():
 if digest!=new_hash.get(name):old_files[name]=git_file(name)
new_version=json.loads((ROOT/'package.json').read_text())['version']
stage='old';requests=[]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
 def do_GET(self):
  path=self.path.split('?')[0].lstrip('/') or 'index.html'
  requests.append((stage,path))
  if stage=='old' and path in old_files:
   data=old_files[path]
   self.send_response(200);self.send_header('Content-Type',self.guess_type(path));self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
  return super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
engine=sys.argv[1]
with sync_playwright() as pw:
 b=getattr(pw,engine).launch()
 ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
 t=ctx.new_page();errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)))
 t.goto(url,wait_until='domcontentloaded')
 t.wait_for_function("() => navigator.serviceWorker.controller && document.body.innerText.includes('Offline ready')",timeout=120000)
 assert '0.33.31' in t.locator('#home').inner_text()
 t.evaluate("localStorage.setItem('save-test','kept')")
 stage='new';requests.clear()
 t.locator('#home small[role=button]').click()
 try:
  t.wait_for_function("v=>document.body.innerText.includes('Offline ready · v'+v)",arg=new_version,timeout=120000)
 except:
  print('status',t.locator('#home small[role=button]').inner_text(),flush=True)
  print('requested',requests,flush=True)
  raise
 assert t.evaluate("localStorage.getItem('save-test')")=='kept'
 asset_gets={p for s,p in requests if p.startswith('assets/')}
 assert not {p for p in asset_gets if old_hash.get(p)==new_hash.get(p)},asset_gets
 assert {'assets/models/units/hosts-front.webp','assets/models/units/hosts-rear.webp'}.isdisjoint(asset_gets),asset_gets
 ctx.set_offline(True)
 t.reload(wait_until='domcontentloaded')
 assert new_version in t.locator('#home').inner_text()
 start_campaign(t)
 assert t.locator('.flag:disabled').count()==3
 assert t.locator('.campaignLockIcon').count()==3
 for predecessor,requirement in enumerate(['Complete 6 Human levels','Complete 6 Ice Elf levels','Complete 6 Scorpion levels']):
  t.evaluate("i=>{progress[i]=5;selectRealm()}",predecessor)
  assert t.locator('.flag').nth(predecessor+1).is_disabled()
  hint=t.locator('.flag').nth(predecessor+1).locator('.campaignLockHint').inner_text()
  assert requirement in hint and '5/6' in hint
  t.evaluate("i=>{progress[i]=6;campaignStore.setItem('wilds.quest'+i,6);selectRealm()}",predecessor)
  assert not t.locator('.flag').nth(predecessor+1).is_disabled()
  assert t.locator('.flag:disabled').count()==2-predecessor
 t.reload(wait_until='domcontentloaded');start_campaign(t)
 assert t.locator('.flag:disabled').count()==0
 # A former Human-12 unlock does not grandfather unused factions, but
 # genuinely started later campaigns retain access with their progress.
 t.evaluate("()=>{progress[0]=12;progress[1]=progress[2]=progress[3]=0;selectRealm()}")
 assert not t.locator('.flag').nth(1).is_disabled() and t.locator('.flag').nth(2).is_disabled() and t.locator('.flag').nth(3).is_disabled()
 t.evaluate("()=>{progress[2]=1;selectRealm()}")
 assert not t.locator('.flag').nth(2).is_disabled() and t.locator('.flag').nth(3).is_disabled()
 t.evaluate("()=>{for(let i=0;i<4;i++){progress[i]=0;campaignStore.setItem('wilds.quest'+i,0)}selectRealm()}")
 t.locator('.flag').first.click()

 if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
 t.locator('.pin.active').tap()
 if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
 if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
 t.wait_for_selector('#map')
 t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
 print('PASS',engine,'full release migration, saved marker and offline campaign launch',flush=True)
 assert t.locator('#magic .ability-meter').count()==1
 t.locator('#magic').tap()
 assert t.locator('#magic').get_attribute('aria-pressed')=='true'
 t.evaluate('()=>{pointer={x:nodes[sel].x,y:nodes[sel].y};draw() }')
 t.locator('#magic').tap()
 assert t.locator('#magic').get_attribute('aria-pressed')=='false'
 assert t.evaluate("()=>{stock[1]=25;const p=nodes.find(a=>a.o===1);cast(p);return wave.radius===48&&stock[1]===7&&Math.abs(readyAt-time-22)<1e-6}")
 t.evaluate('()=>spellUI()')
 assert t.locator('#magic').is_disabled()
 print('PASS',engine,'ability target preview and original 18 mana / 22 sec cooldown',flush=True)

 # Run all optional battles using real production code; do not mutate any user data.
 result=t.evaluate("""()=>{let total=0;session='Story';
 for(let n=0;n<4;n++){faction=n;route=[n,...Array.from({length:24},(_,j)=>campaignEnemy(j,n))];
 for(let i=0;i<4;i++){battle(sideLevels[i],i);run=false;let save=JSON.parse(JSON.stringify(capture())),positions=JSON.stringify(nodes.map(({x,y})=>[x,y]));restore(save);
 if(sideMission!==i||enemy!==save.enemy||level!==save.level||positions!==JSON.stringify(nodes.map(({x,y})=>[x,y])))throw Error('optional mission '+n+':'+i);total++}}return total}""")
 assert result==16
 t.locator('[data-action="a9"]').tap();t.locator('#battleSaves').tap()
 t.get_by_role('button',name='Save I',exact=True).tap()
 assert t.evaluate("JSON.parse(campaignStore.getItem(keyOf('I'))).sideMission===3")
 assert t.get_by_role('button',name='Export JSON',exact=True).is_visible()
 t.get_by_role('button',name=re.compile(r'^Load I ·')).tap()
 assert t.evaluate('sideMission===3&&level===sideLevels[3]')
 assert not errors,errors
 print('PASS',engine,'16 real optional mission roundtrips and in-battle save controls',flush=True)
 b.close()
