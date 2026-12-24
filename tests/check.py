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
 for mobile in [False,True]:
  t=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1440,height=900),has_touch=mobile)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
  t.set_default_timeout(12000)
  t.set_default_navigation_timeout(60000)
  try:
   t.goto(url)
   def touch(q):
    l=t.locator(q).first
    l.tap() if mobile else l.click()
   touch('nav button:has-text("War Table")')
   touch('#choices button')
   t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
   touch('#shop button')
   touch('[data-action=a9]');touch('#manageBtn')
   for page in ['Orders','City','Research','Forge','Envoys','Army']:
    touch('#pages button:has-text("'+page+'")')
   touch('#book form button')
   touch('[data-action=a9]');touch('#back');touch('#start');touch('.flag');touch('.active')
   t.wait_for_timeout(450)
   t.screenshot(path='/tmp/alpha5'+str(mobile)+'.png')
   if not mobile:
    for name in ['simulation','regions','roundtrip','advanced','outcomes']:
     print(name,t.evaluate(Path('tests/'+name+'.js').read_text()))
   if not mobile:
    t.evaluate("session='Story';faction=0;showWorld();battle(0);showBook('Saves')")
    with t.expect_download() as grab: touch("#choices button:has-text('Export')")
    t.set_input_files("#uploadSave",grab.value.path())
    t.wait_for_function("!book.open")
   print('mobile',mobile,'errors',errors[:3])
   assert not errors
  finally:
   print(errors[:3]);t.close()
