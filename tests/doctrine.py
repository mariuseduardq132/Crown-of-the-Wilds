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
 t=b.new_page(viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.click('#start');t.locator('.flag').first.click()
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.keyboard.press('Escape');t.click('#manageBtn')
 assert not t.locator('#pages button:has-text("Envoys")').count()
 t.click('#pages button:has-text("Field Guide")')
 assert t.locator('.fieldGuide canvas').count()==8
 t.locator('#book').screenshot(path='/tmp/guide23.png')
 t.click('#pages button:has-text("Research")')
 t.click('#choices button:has-text("Oak guard")')
 assert t.evaluate("state.training[0]===1")
 t.keyboard.press('Escape')
 print(t.evaluate("""()=>{
 const check=(v,k)=>{if(!v)throw Error(k)}
 for(let n=0;n<8;n++){
 faction=n;showWorld();battle(0);levy(0);draw()
 for(let j=0;j<4;j++){
 chooseStance()
 check(team.every(u=>u.stance===(j+1)%4),'formation')
 }
 const a=team[0];experience(a,12);state.training={[classOf(a)]:2}
 const d=JSON.parse(JSON.stringify(capture()));restore(d)
 check(team[0].veterancy===1&&state.training[classOf(a)]===2,'restore')
 time=90;check(seasonIndex()===1,'summer')
 time=270;check(seasonSpeed()===.92,'winter')
 }
 faction=0;showWorld();battle(0);visited.fill(true);resolveOrder()
 check(state.orderWon&&state.morale===90,'bonus')
 resolveOrder();check(state.morale===90,'double bonus')
 return 'PASS: guide, research, seasons, orders, eight military rosters and saves'
 }"""),flush=True)
 assert not errors,errors
 print(t.evaluate(Path('tests/legions.js').read_text()),flush=True)
