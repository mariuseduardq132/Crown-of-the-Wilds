from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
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
 start_campaign(t);t.locator('.flag').first.click()
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.set_default_timeout(30000)
 def clickSite(kind):
  p=t.evaluate("""kind=>{let a=nodes.find(a=>siteName(a)===kind&&a.o===1),r=map.getBoundingClientRect();return [r.x+a.x*r.width/640,r.y+(a.y-9)*r.height/332]}""",kind)
  t.mouse.click(*p)
  t.wait_for_selector('#market:visible')
  assert t.evaluate('()=>market.offsetHeight>=shop.offsetHeight+25')
  t.locator('#market').screenshot(path='/tmp/'+kind+'.png')
  t.locator('#market #shop button:enabled').first.click()
  assert t.evaluate('()=>!selected&&!picked.size&&marketSite===nodes[sel]&&defenders(nodes[sel]).length>0')
  t.click('#market [aria-label="Close recruitment"]')
  t.evaluate('()=>selectUnits([])')
 assert t.evaluate("""()=>{
 if(nodes.some(a=>!a.o))return false
 let a=nodes.find(a=>a.tower),u={o:2}
 const hp=a.n
 strike(u,a);besiege(u,a,.05)
 a.pressure=9;a.attacker=2;rebuild(.2)
 return a.n===hp&&!a.pressure&&a.o===2
 }""")
 clickSite('Castle')
 clickSite('Village')
 t.evaluate('()=>{nodes.find(a=>a.tower).o=1;stock[0]=1000}')
 clickSite('Mage Tower')
 assert not errors,errors
 print('PASS: allied siege, campaign ownership and contextual recruitment')
