"""Start Game and local player naming through actual browser controls."""
import json, os, http.server, threading, functools
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/'
shots=Path(os.environ.get('SHOTS','/tmp/start-profile-evidence'));shots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 engine=os.environ.get('ENGINE','chromium');kwargs={}
 if engine=='chromium' and 'CHROMIUM_PATH' in os.environ:kwargs={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage']}
 browser=getattr(pw,engine).launch(**kwargs);errors=[]
 for W,H in [(1366,768),(852,393),(390,844),(320,568)]:
  mobile=W!=1366
  ctx=browser.new_context(viewport={'width':W,'height':H},is_mobile=mobile,has_touch=mobile)
  p=ctx.new_page();p.set_default_timeout(8000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  def press(selector):
   button=p.locator(selector)
   button.tap() if mobile else button.click()
  def read():return p.evaluate('JSON.parse(localStorage.getItem("wilds.playerProfile"))')
  def snap(label):p.screenshot(path=str(shots/f'{W}-{label}.png'))
  p.goto(url);p.wait_for_selector('#start');p.wait_for_timeout(400);snap('launch')
  assert not p.is_visible('#playerWelcome') and not read()['welcomed']
  press('[data-action=a3]');p.wait_for_selector('#book[open]');p.keyboard.press('Escape')
  p.wait_for_selector('#book',state='hidden')
  assert not read()['welcomed']
  press('[data-action=a1]');p.wait_for_selector('#options[open]')
  if mobile:p.select_option('#gameLanguage','ro')
  press('[data-action=a6]')
  button=p.locator('#start');r=button.bounding_box()
  if mobile:
   for _ in range(2):p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
  else:button.dblclick()
  p.wait_for_selector('#playerWelcome[open]');p.wait_for_timeout(300);snap('name')
  assert p.is_hidden('#firstNameError')
  assert p.locator('dialog[open]').count()==1 and p.is_hidden('#campaigns')
  assert ('Alege' if mobile else 'Choose') in p.inner_text('#playerWelcome')
  p.fill('#firstPlayerName','   \u200b');press('#playerChooseName')
  assert p.is_visible('#firstNameError') and p.is_visible('#playerWelcome') and not read()['welcomed']
  press('#playerNameBack');assert p.is_visible('#start') and p.is_hidden('#campaigns')
  press('#start');p.keyboard.press('Escape')
  assert p.is_hidden('#playerWelcome') and not read()['welcomed']
  p.reload();assert p.is_hidden('#playerWelcome')
  press('#start');p.fill('#firstPlayerName','  Érou Test  ')
  if mobile:press('#playerChooseName')
  else:p.press('#firstPlayerName','Enter')
  p.wait_for_selector('.flag');assert read()['name']=='Érou Test' and read()['welcomed']
  snap('campaign');p.reload();press('#start');p.wait_for_selector('.flag')
  press('[data-action=a15]');press('[data-action=a1]')
  p.fill('#playerName','Renamed');press('#playerNameSave');press('[data-action=a6]')
  assert read()['name']=='Renamed'
  p.reload();press('#start');p.wait_for_selector('.flag')
  assert p.is_hidden('#playerWelcome') and read()['name']=='Renamed'
  print('PASS',W,'launch, saves, double, invalid, Back, Escape, confirm, reload, rename',flush=True)
  # Unload the previous game before seeding. Its pagehide handler saves
  # the in-memory profile, which would otherwise overwrite the fixture.
  def trace(stage):
   print(W,stage,p.evaluate("()=>[location.origin,Math.round(performance.now()),localStorage.getItem('wilds.playerProfile')]"),flush=True)
  def seed(raw):
   p.goto(url+'css/main.css')
   p.evaluate("""raw=>{localStorage.setItem('wilds.playerProfile',raw);localStorage.setItem('wilds.quest0','3')}""",raw)
   trace('seed')
   p.goto(url);p.wait_for_selector('#start');trace('boot')
   assert p.is_hidden('#playerWelcome')
  seed(json.dumps(dict(name='Legacy',ms=13250)))
  press('#start');trace('start');p.wait_for_selector('.flag')
  assert read()['name']=='Legacy' and read()['ms']==13250
  trace('before reset')
  for name,accepted in [('Player-4102',False),('Player-4102',True),('Ștefan',True)]:
   saved=dict(version=1,name=name,ms=124000,welcomed=accepted)
   seed(json.dumps(saved,ensure_ascii=False))
   assert read()==saved
   press('[data-action=a1]');p.wait_for_selector('#options[open]')
   assert p.input_value('#playerName')==name and p.is_hidden('#playerWelcome')
   press('[data-action=a6]');press('[data-action=a3]');p.wait_for_selector('#book[open]')
   assert read()==saved and p.is_hidden('#playerWelcome')
   p.keyboard.press('Escape');p.wait_for_selector('#book',state='hidden')
   p.wait_for_timeout(1000);trace('menu');assert read()==saved
   press('#start');trace('start')
   assert p.is_visible('#playerWelcome')== (not accepted)
   assert p.is_visible('#campaigns')==accepted and read()==saved
   if not accepted:
    press('#playerNameBack');assert read()==saved
    p.reload();assert p.is_hidden('#playerWelcome')
    press('#start');press('#playerSkipName');p.wait_for_selector('.flag')
    saved['welcomed']=True
   p.reload();press('#start');p.wait_for_selector('.flag')
   trace('before reset')
   assert read()==saved and p.is_hidden('#playerWelcome')
   assert p.evaluate("localStorage.getItem('wilds.quest0')")=='3'
  seed('{')
  press('#start');p.wait_for_selector('#playerWelcome[open]')
  press('#playerSkipName');p.wait_for_selector('.flag')
  assert read()['welcomed'] and read()['name'].startswith('Player-')
  assert p.evaluate("localStorage.getItem('wilds.quest0')")=='3'
  print('PASS',W,'legacy, corrupt, skip, quest unchanged',flush=True)
  ctx.close()
 assert not errors,errors
 browser.close()
