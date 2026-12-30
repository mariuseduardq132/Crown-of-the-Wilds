"""Language control remains visible at the top; real EN/RO round trip and persistence."""
from pathlib import Path
import http.server, threading, functools, os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts)
 for W,H,mobile in [(1366,768,False),(852,393,True),(393,852,True)]:
  p=b.new_page(viewport={'width':W,'height':H},has_touch=mobile,is_mobile=mobile,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.click('nav [data-action="a1"]')
  assert p.locator('#gameLanguage').is_visible();assert p.evaluate('document.querySelector(".settingsBody").children[1].contains(gameLocale)'), 'language not near top'
  p.locator('#gameLanguage').select_option('ro');assert p.locator('#start').inner_text()=='Începe jocul';assert p.evaluate("localStorage.getItem('wilds.lang')==='ro'&&document.documentElement.lang==='ro'&&difficulty.value==='Normal'")
  if os.environ.get('LANG_PROOF') and not mobile:p.locator('#options').screenshot(path=os.environ['LANG_PROOF'])
  p.reload();assert p.evaluate("gameLocale.value==='ro'&&document.documentElement.lang==='ro'");start_campaign(p);p.locator('.flag').first.click();p.locator('.pin.active').click()
  if p.locator('#awakening').is_visible():p.locator('#awakening .omit').click()
  p.wait_for_function('ground&&keeps.naturalWidth');assert 'Recrutează prima trupă'==p.locator('#lesson h3').inner_text();assert 'Inamic +' in p.locator('#objective').inner_text()
  p.evaluate('''()=>{openMarket(nodes[state.origin]);dirty=true;ui()}''')
  assert 'Gărzi' in p.locator('#shop button[data-kind="native"][data-role="0"]').inner_text()
  p.locator('[data-action="a9"]').click();p.locator('#gameLanguage').select_option('en');assert p.evaluate("localStorage.getItem('wilds.lang')==='en'&&document.documentElement.lang==='en'")
  assert p.locator('#lesson h3').inner_text() in ('Recruit your first squad','Choose your first squad'),p.locator('#lesson h3').inner_text();assert 'Foe +' in p.locator('#objective').inner_text();assert 'Guards' in p.locator('#shop button[data-kind="native"][data-role="0"]').inner_text();assert p.locator('#difficulty option[value="Normal"]').inner_text()=='Normal'
  assert not errors,errors;p.close();print('PASS',W,H,'language setting, persisted reload, guide, recruit and HUD both languages',flush=True)
 b.close()
