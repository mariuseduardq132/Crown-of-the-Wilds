"""Dawn first-mission tutorial uses the real Story level; optional, no map/economy override."""
from pathlib import Path
import http.server,threading,functools,os,tempfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
out=Path(os.environ.get('GUIDE_SCREENSHOTS',str(Path(tempfile.gettempdir())/'guide-night')));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts)
 for W,H,mobile in [(1366,768,False),(852,393,True),(393,852,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');assert p.locator('#training').is_hidden()
  p.locator('#start').click();p.locator('.flag').first.click();assert p.locator('#awakening').is_hidden()
  p.locator('.pin.active').click();assert p.locator('#awakening').is_visible();p.locator('#awakening .omit').click()
  p.wait_for_function('()=>ground&&keeps.naturalWidth');assert p.locator('#lesson').is_visible();assert p.evaluate('campaignGuide&&session==="Story"&&faction===0&&level===0&&isFinite(ai)')
  before=p.evaluate('''()=>({geometry:nodes.map(a=>[a.x,a.y,a.castle,a.tower,a.o]),roads:lanes.map(l=>l.map(p=>[p.x,p.y])),stock:stock.slice(),origin:state.origin})''');assert p.locator('#lesson h3').inner_text()=='Prepare your castle'
  p.locator('#game article').screenshot(path=str(out/f'{W}-{H}-guide.png'))
  # The actual build/recruit handlers remain usable in Story and advance guide.
  p.evaluate('''()=>{const a=guideHome();sel=nodes.indexOf(a);openMarket(a,'Build');mode='Build';dirty=true;ui()}''');p.locator('#shop button').filter(has_text='House').click();assert p.evaluate('built(guideHome(),5)===1')
  p.evaluate('''()=>{const a=guideHome();sel=nodes.indexOf(a);openMarket(a);mode='Recruit';dirty=true;ui()}''');p.locator('#shop button[data-kind="native"][data-role="0"]').click();assert p.evaluate('team.some(u=>u.o===1)')
  p.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click();assert p.locator('#lesson').is_hidden() and p.locator('#game').is_visible()
  assert p.evaluate("campaignStore.getItem('wilds.dawn.guide')==='1'&&!campaignGuide&&session==='Story'&&level===0")
  p.evaluate('''()=>{battle(0);run=false;draw()}''');assert p.locator('#lesson').is_hidden()
  after=p.evaluate('''()=>({geometry:nodes.map(a=>[a.x,a.y,a.castle,a.tower,a.o]),roads:lanes.map(l=>l.map(p=>[p.x,p.y])),stock:stock.slice(),origin:state.origin})''');assert before==after
  p.evaluate('''()=>{faction=1;session='Story';progress[1]=0;route=[1,...Array.from({length:24},(_,n)=>campaignEnemy(n,1))];battle(0,-1,false,true)}''');assert p.locator('#lesson').is_hidden()
  assert not err,err;print('PASS',W,H,'first Story guide, real purchase, skip and same map/state on replay',flush=True);ctx.close()
 b.close()
