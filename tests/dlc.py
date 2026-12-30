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
 import subprocess,tempfile,shutil
 with tempfile.TemporaryDirectory() as tmp:
  root=Path(tmp)/'test'
  (root/'js').mkdir(parents=True)
  (root/'build').mkdir()
  tool=shutil.copy('build/license.cjs',root/'build')
  def run(action,*args):
   return subprocess.check_output(['node',tool,action,tmp+'/key',*args],text=True).strip()
  run('init')
  checkout='https://buy.stripe.com/7sYcN57U6aiB0FzfKubfO00'
  assert checkout in Path('js/expansion-config.js').read_text()
  run('configure',checkout)
  receipt=run('issue')
  t.route('**/expansion-config.js',lambda route:route.fulfill(path=root/'js/expansion-config.js',content_type='application/javascript'))
  t.set_default_timeout(5000)
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  start_campaign(t)
  t.click('[data-action=a18]')
  assert t.is_visible('#expansionDialog')
  t.context.route('https://buy.stripe.com/**',lambda r:r.fulfill(body='Offline checkout test'))
  with t.context.expect_page() as popup:
   t.get_by_text('Buy The Far Shores · Stripe').click()
  popup.value.wait_for_url(checkout)
  popup.value.close()
  assert not t.evaluate('expansion.owned()')
  t.click('#expansionDialog form:last-child button')
  t.locator('.flag').first.click()
  t.evaluate("progress[0]=12;showWorld()")
  t.click('#march')
  assert t.is_visible('#expansionDialog')
  t.fill('#expansionDialog textarea',receipt.replace(receipt[3], 'z'))
  t.click('#expansionDialog form:first-of-type button')
  t.wait_for_selector('#expansionDialog output:not(:empty)')
  t.fill('#expansionDialog textarea',receipt)
  t.click('#expansionDialog form:first-of-type button')
  t.wait_for_function('chapter===1')
  t.reload()
  t.wait_for_function('expansion.owned()')
  start_campaign(t)
  t.click('[data-action=a18]')
  assert t.evaluate('pageRealm===1')
  t.locator('.flag').first.click()
  t.locator('.pin.active').click()
  assert t.evaluate('faction===4&&level===0&&!game.hidden')
  assert t.locator('#baseKind,#baseSlot,#fieldTools select').count()==0
  assert t.locator('#fieldTools #radarToggle,#fieldTools #magic,#fieldTools #musterBtn').count()==3
  assert not errors,errors
  print('DLC OK')
