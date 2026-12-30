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
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(viewport=dict(width=1440,height=900))
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(url+'index.html')
 t.add_script_tag(path='tests/base-fixture.js')
 start_campaign(t);t.locator('.flag').first.click();t.click('.active')
 t.wait_for_timeout(650)
 t.evaluate("fixtureBase('Mage Tower')")
 assert t.locator('#shop button:has-text("Mage")').count()==1
 assert t.locator('#shop button:has-text("Goblin")').count()==0
 t.evaluate("fixtureBase('Village')")
 assert t.locator('#shop button:has-text("Mage")').count()==0
 t.evaluate("fixtureBase('Castle')")
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:text-is("Recruit")')
 t.click('#shop button:has-text("Goblin")');t.click('#shop button:has-text("Goblin")')
 assert t.evaluate('team.length===32&&selection().length===16')
 def box(x1,y1,x2,y2):
  r=t.locator('#map').bounding_box()
  def move(x,y):
   t.mouse.move(r['x']+x*r['width']/640,r['y']+y*r['height']/332,steps=4)
  move(x1,y1);t.mouse.down(button='right');move(x2,y2);t.mouse.up(button='right')
 box(1,1,638,330)
 assert t.evaluate('selection().length===32')
 x,y=t.evaluate('[team[0].x,team[0].y-3]');box(x-3,y-3,x+3,y+3)
 assert t.evaluate('selection().length>0&&selection().length<32')
 print('partial',t.evaluate('selection().length'))
 t.evaluate("session='Sandbox';battle(0);fog.checked=false;recruit(1);dispatchClick(nodes[1]);for(let i=0;i<410;i++)tick(.05);run=false;draw()")
 t.locator('#game').screenshot(path='/tmp/attack.png')
 t.evaluate("init();fixtureBase('Mage Tower');draw()")
 t.locator('#game').screenshot(path='/tmp/magic.png')
 print(errors);assert not errors

 t.evaluate("init();fog.checked=false;recruit(3);team[0].hp=0;tick(.05);selectUnits([]);run=false;draw()")
 def tapWorld(expr):
  x,y=t.evaluate(expr)
  r=t.locator('#map').bounding_box()
  t.mouse.click(r['x']+x*r['width']/640,r['y']+y*r['height']/332)
 tapWorld('[badges[0].x,badges[0].y]')
 assert t.evaluate('selection().length===5')
 t.evaluate("init();recruit(3);selectUnits([]);draw()")
 tapWorld('[team[2].x,team[2].y-3]')
 assert t.evaluate('selection().length===6')
 t.evaluate("dispatchClick(nodes[2]);for(let i=0;i<600;i++)tick(.05);recruit(5);dispatchClick(nodes[2]);for(let i=0;i<600;i++)tick(.05);run=false;draw()")
 tapWorld('[nodes[2].x,nodes[2].y]')
 assert t.evaluate('!selected&&sel===2')
 t.locator('#stationed button').first.click()
 assert t.evaluate('selection().length===6')
 tapWorld('badges.filter(b=>b.site===2).map(b=>[b.x,b.y])[1]')
 assert t.evaluate('selection().length===5')
 box(120,147,293,267)
 assert t.evaluate('selection().length===11')
 t.locator('#game').screenshot(path='/tmp/mixed.png')
 tapWorld('[300,205]')
 assert t.evaluate('team.every(v=>v.inside===-1)')
 t.evaluate("init();fog.checked=false;recruit(3);dispatchClick(nodes[2]);for(let i=0;i<600;i++)tick(.05);run=false;draw()")
 t.evaluate("selectUnits([]);sel=0;recruit(3);selected.hp=0;tick(.05);dispatchClick({x:215,y:77});for(let i=0;i<250;i++)tick(.05);draw();run=false")
 t.locator('#game').screenshot(path='/tmp/garrison.png')
 print('mouse selection: portrait, soldier, mixed garrison passed')
 assert not errors,errors
