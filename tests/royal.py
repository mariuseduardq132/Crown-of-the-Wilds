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
 def shot(n):t.screenshot(path='/tmp/crown-'+n+'.png')
 shot('world')
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&art[0].naturalWidth&&keeps.naturalWidth')
 shot('battle')
 t.keyboard.press('Escape')
 assert t.is_visible('#options') and t.is_visible('#battleMenu')
 shot('settings')
 t.click('#manageBtn');assert t.is_visible('#book')
 t.keyboard.press('Escape');t.click('[data-action=a9]');t.click('#back')
 t.click('.pin.active')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:text-is("Recruit")');t.click('#shop button:has-text("Goblin")')
 t.keyboard.press('Escape');assert t.is_visible('#options');t.keyboard.press('Escape')
 t.set_viewport_size(dict(width=390,height=844));shot('mobile')
 assert t.evaluate("""()=>{
 const check=(b,k)=>{if(!b)throw Error(k)}
 check(team.length===9&&stock.length===2&&gold.children.length===2,'recruit')
 const d=JSON.parse(JSON.stringify(capture()));d.version=6;d.stock=[105,1,2,34,4,5];restore(d)
 check(stock.join()==='105,34'&&team.length===9,'old save')
 const tower=nodes.find(a=>a.tower);tower.o=1;tower.ruin=false;tower.rebuilding=false
 const m=incomeRate(1);tower.tower=false;check(Math.abs(m-incomeRate(1)-1)<1e-6,'tower');tower.tower=true
 const prev=stock[1];tick(.05);check(Math.abs(stock[1]-prev-m*.05)<.00001,'production')
 check(pay([40,8]),'cost');charge([40,8]);check(stock[1]<27,'charge')
 restore(JSON.parse(JSON.stringify(capture())));check(stock.length===2,'restore')
 return true
 }""")
 assert not errors,errors
 print('PASS')
