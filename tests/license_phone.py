from pathlib import Path
import http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1]/'mobile-dist')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 ctx=b.new_context(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True)
 t=ctx.new_page()
 t.set_default_timeout(30000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 def snap(n):
  t.wait_for_timeout(580)
  t.screenshot(path='/tmp/mob'+str(n)+'.png')
 snap(0)
 t.tap('nav [data-action=a1]')
 t.tap('#profileAccess')
 t.wait_for_timeout(500)
 print(t.locator('#expansionDialog textarea').bounding_box(),flush=True)
 assert t.locator('#expansionDialog textarea').evaluate('e=>{let b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth}')
 import sys
 t.set_input_files('#expansionDialog input[type=file]',str(Path(sys.argv[1]).resolve()))
 t.wait_for_selector('#expansionDialog output:not(:empty)')
 t.tap('#expansionDialog form:first-of-type button')
 t.wait_for_function('expansion.testing()')
 assert not errors,errors
 print('PASS mobile activation')
