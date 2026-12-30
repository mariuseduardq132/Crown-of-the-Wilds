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
 assert not t.is_visible('#dock')
 t.click('#radarToggle');assert t.is_visible('#mini');t.click('#radarToggle')
 for target,dest in [('back','world'),('leaveBattle','home')]:
  if target=='leaveBattle':t.click('.pin.active')
  t.keyboard.press('Escape')
  t.wait_for_selector('#leaveBattle')
  assert t.is_visible('#back')
  t.click('#'+target);t.wait_for_selector('#'+dest+':visible')
 assert not errors,errors
 print('PASS: collapsed HUD, minimap, back to map, main menu')
