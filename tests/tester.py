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
 t=b.new_page(service_workers='block',viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 import sys
 receipt=Path(sys.argv[1]).read_text().strip()
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.set_default_timeout(12000)
 t.evaluate("localStorage.setItem('wilds.quest0','2')")
 t.click('nav [data-action=a1]')
 t.click('#profileAccess')
 t.fill('#expansionDialog textarea',receipt)
 t.click('#expansionDialog form:first-of-type button')
 t.wait_for_function('expansion.testing()')
 start_campaign(t)
 assert t.evaluate("""()=>{
 for(faction=0;faction<8;faction++){
 for(let i=0;i<7;i++)if(!licensed(faction,i))return false
 for(let i=0;i<6;i++)if(!decree(i))return false
 for(let i=0;i<2;i++){
 showWorld(i)
 if(chapter!==i||atlas.querySelectorAll('.pin:enabled').length!==12)return false
 }
 }
 faction=7;showWorld(1);return true
 }""")
 t.locator('.pin').last.click()
 t.wait_for_function('level===23&&ground&&!game.hidden&&!game.classList.contains("loadingLand")')
 t.evaluate('finish(true)')
 assert t.evaluate("localStorage.getItem('wilds.quest0')==='2'&&!localStorage.getItem('wilds.quest7')&&localStorage.getItem('wilds.test.wilds.quest7')==='24'")
 t.reload()
 t.wait_for_function('expansion.testing()')
 t.click('nav [data-action=a1]')
 t.click('#profileAccess')
 t.wait_for_function("!expansion.testing()&&progress[0]===2")
 assert t.evaluate('!expansion.owned()&&progress[7]===0')
 assert not errors,errors
 print('PASS 192 mission pins, all recruits and decrees, last battle, save isolation and test toggle')
