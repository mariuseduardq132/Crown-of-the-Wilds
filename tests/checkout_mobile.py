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
 ctx=b.new_context(service_workers='block',viewport=dict(width=393,height=852),is_mobile=True,has_touch=True)
 t=ctx.new_page()
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 import subprocess,json
 data=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs']))
 host='http://127.0.0.1:%s/'%s.server_port
 ctx.route('**/success?*',lambda r:r.fulfill(body=data['page'],content_type='text/html'))
 def claim(r):
  assert r.request.post_data_json=={'id':data['id']}
  r.fulfill(json={'code':data['code']})
 ctx.route('**/claim',claim)
 url=host+'success?session_id='+data['id']
 for attempt in range(2):
  page=ctx.new_page()
  page.goto(url)
  page.wait_for_selector('section:visible')
  assert page.input_value('textarea')==data['code']
  page.close()
 config=dict(publicKey=data['publicKey'],checkout='https://example.invalid')
 t.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(config),content_type='application/javascript'))
 t.goto(host)
 t.tap('nav [data-action=a1]')
 t.tap('#profileAccess')
 t.fill('#expansionDialog textarea',data['code'])
 t.tap('#expansionDialog form:first-of-type button')
 t.wait_for_function('expansion.owned()&&!expansion.testing()')
 t.reload()
 t.wait_for_function('expansion.owned()&&!expansion.testing()')
 # Reinstall on an empty browser profile using the previously issued code.
 t.evaluate("localStorage.removeItem('wilds.chapter2.receipt')")
 t.reload()
 t.tap('nav [data-action=a1]')
 t.tap('#profileAccess')
 assert not t.evaluate('expansion.owned()')
 t.fill('#expansionDialog textarea',data['code'])
 t.tap('#expansionDialog form:first-of-type button')
 t.wait_for_function('expansion.owned()&&!expansion.testing()')
 assert not errors,errors
 print('PASS local webhook fixtures, simulated claim on reopen and persisted mobile DLC')
