from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
from pathlib import Path
import threading,http.server,os
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e: print(e) or errors.append(str(e)))
 t.on('console',lambda m:print(m.text) if m.type=='error' else None)
 t.set_default_timeout(60000);t.goto('http://127.0.0.1:%s/'%s.server_port)
 print('scripts',t.evaluate('document.scripts.length'))
 files=[str(p) for p in Path('assets').rglob('*') if p.is_file()]
 bad=t.evaluate("""files=>Promise.all(files.map(src=>new Promise(resolve=>{
 const audio=src.endsWith('mp3'),a=audio?new Audio():new Image()
 a.onerror=()=>resolve(src)
 a.onloadedmetadata=a.onload=()=>resolve(null)
 a.src=src
 })))""",files)
 assert not any(bad),bad
 print('assets OK')
 start_campaign(t);t.locator('.flag').first.click();t.click('#courtBtn');t.click('#court form button');t.click('.active')
 t.wait_for_function('ground&&keeps.naturalWidth')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:text-is("Recruit")');t.click('#shop button:has-text("Goblin")')
 assert t.evaluate('team.length===16')
 assert not t.locator("#manageBtn").count()
 t.add_script_tag(path='tests/base-fixture.js')
 print(t.evaluate(Path('tests/siege.js').read_text()))
 assert not errors,errors
 print('local OK')
