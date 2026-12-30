from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
from pathlib import Path
import http.server,threading,os
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.HTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium')
 errors=[]
 t=b.new_page(has_touch=True,viewport=dict(width=1440,height=900))
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url);start_campaign(t);t.locator('.flag').first.click();t.click('.active');t.wait_for_timeout(600)
 t.wait_for_function('nationals.naturalWidth && ground')
 t.evaluate('for(let i=0;i<8;i++)loadLand(i)');t.wait_for_function('art.every(a=>a.naturalWidth)&&terrainTwo.naturalWidth')
 print(t.evaluate(Path('tests/nations.js').read_text()))
 print(t.evaluate(Path('tests/defence.js').read_text()))
 t.add_script_tag(path='tests/base-fixture.js')
 print(t.evaluate(Path('tests/siege.js').read_text()))
 print(t.evaluate(Path('tests/squads.js').read_text()))
 print(t.evaluate(Path('tests/legions.js').read_text()))
 print(t.evaluate(Path('tests/combat.js').read_text()))
 t.evaluate("init();recruit(1);paused=true;draw()")
 t.locator('#game').screenshot(path='/tmp/army.png')
 t.evaluate("init();fog.checked=false;recruit(3);dispatchClick(nodes[2]);for(let i=0;i<900;i++)tick(.05);recruit(1);dispatchClick({x:243,y:65});for(let i=0;i<260;i++)tick(.05);draw();run=false")
 t.locator('#game').screenshot(path='/tmp/columns.png')
 for width,height in [(1440,900),(390,844),(844,390),(1280,720)]:
  t.set_viewport_size(dict(width=width,height=height))
  t.evaluate("init();fog.checked=false;draw()")
  def click(q):
   obj=t.locator(q).first
   if width==390:obj.tap()
   else:obj.click()
  def point(expr):
   loc=t.locator('#map')
   loc.scroll_into_view_if_needed()
   x,y=t.evaluate('p=>[p.x,p.y]',t.evaluate(expr))
   r=loc.bounding_box()
   pos=dict(x=r['width']*x/640,y=r['height']*y/332)
   if width==390:loc.tap(position=pos)
   else:loc.click(position=pos)
  t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
  click('#tabs button:text-is("Recruit")')
  click('#shop button:has-text("Goblin")')
  assert t.evaluate('team.length==16&&selection().length==16')
  point('nodes[2]')
  assert t.evaluate('()=>{for(let i=0;i<900;i++)tick(.05);return defenders(nodes[2]).length}')==16
  point('bannerPoint(nodes[2])')
  assert t.evaluate('selection().length')==16
  point('nodes[0]')
  assert t.evaluate('()=>{for(let i=0;i<900;i++)tick(.05);draw();return defenders(nodes[0]).length}')==16
  assert t.evaluate('defenders(nodes[2]).length')==0
  print(width,'OK')
 assert not errors,errors
