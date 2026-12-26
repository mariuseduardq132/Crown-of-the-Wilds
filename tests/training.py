from pathlib import Path
import http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 touch=bool(os.getenv('TOUCH'))
 t=b.new_page(has_touch=touch,is_mobile=touch,viewport=dict(width=int(os.getenv('WIDTH','1366')),height=int(os.getenv('HEIGHT','768'))))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 def point():
  t.wait_for_function('()=>guidePoint()!=null')
  x,y=t.evaluate("""()=>{const p=guidePoint(),r=map.getBoundingClientRect();return [r.left+p.x*r.width/640,r.top+p.y*r.height/332]}""")
  (t.touchscreen.tap if touch else t.mouse.click)(x,y)
 def step(i):
  print(t.evaluate('[lessonStep,lesson.querySelector("h3").textContent]'),flush=True)
  assert t.evaluate('lessonStep')==i
 t.wait_for_timeout(650)
 t.screenshot(path='/tmp/tutorial-menu.png')
 original=t.evaluate('JSON.stringify(progress)')
 t.click('#training')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth')
 step(0)
 assert t.evaluate('nodes.filter(a=>a.tower).every(a=>a.o===1&&architecture(a)===faction)')
 t.screenshot(path='/tmp/tutorial-start.png')
 point();step(1)
 t.click('#shop button:has-text("House")');step(2)
 point();step(3)
 t.click('#shop button:has-text("Swordsman")');step(4)
 point();step(5)
 assert not t.locator('#stanceBtn').count()
 point()
 assert t.evaluate('team.every(u=>u.dest===nodes[3])')
 step(6)
 t.click('#speed')
 t.evaluate('()=>{for(let i=0;i<1800&&run;i++)tick(.05)}')
 step(9)
 assert t.evaluate("nodes.filter(a=>a.tower).every(a=>a.n===a.cap&&a.o===1)")
 assert t.evaluate('nodes[3].o===1&&!nodes[3].rebuilding&&defenders(nodes[3]).length===9')
 t.screenshot(path='/tmp/tutorial-end.png')
 t.click('#graduate');t.wait_for_selector('.flag')
 assert original==t.evaluate('JSON.stringify(progress)')
 t.evaluate('screenOf(home)')
 t.click('#training');point();t.keyboard.press('Escape');t.click('#reset');step(0)
 t.click('.lessonTop button[aria-label="Exit tutorial"]')
 assert t.is_visible('#start')
 assert not errors,errors
 print('PASS guided lesson, capture, restart, exit, campaign isolation')
