"""Optional real Chromium/WebKit audit: keyboard, Romanian labels, star HUD.
Run: python tests/audit-ui-browser.py chromium|webkit
Set AUDIT_UI_SCREENSHOTS to save actual browser frames. Uses disposable profile.
"""
import http.server,os,sys,threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
out=os.environ.get('AUDIT_UI_SCREENSHOTS')
if out:Path(out).mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if engine=='chromium' and os.environ.get('CHROMIUM_PATH') else {}
 b=getattr(pw,engine).launch(**opts)
 for width,height,touch in [(1366,768,False),(852,393,True)]:
  context=b.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch)
  t=context.new_page();t.set_default_timeout(60000);errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  start_campaign(t);t.locator('.flag').first.click()
  if t.is_visible('#awakening'):t.click('#awakening .omit')
  t.locator('.pin.active').click()
  if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
  if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
  t.wait_for_function('()=>ground&&keeps.naturalWidth&&art[0].naturalWidth')
  assert 'Up to 3★' in t.locator('#clockBar').inner_text()
  if out:t.locator('#game').screenshot(path=str(Path(out)/f'{engine}-{width}-potential.png'))
  x,y=t.evaluate("""()=>{const a=nodes.find(a=>a.o===1&&a.castle),r=map.getBoundingClientRect();return [r.x+(a.x-view.x)*view.z*r.width/640,r.y+(a.y-9-view.y)*view.z*r.height/332]}""")
  t.mouse.click(x,y)
  t.wait_for_selector('#market:visible')
  for mode in ['Build','Recruit']:
   t.locator('#market #tabs button[data-mode="'+mode+'"]').focus()
   t.keyboard.press('Space')
   assert t.evaluate('mode')==mode
   assert not t.evaluate('paused')
  t.locator('#market [aria-label="Close recruitment"]').click()
  t.locator('#pause').focus();t.keyboard.press('Space');assert t.evaluate('paused')
  t.keyboard.press('Space');assert not t.evaluate('paused')
  t.evaluate('document.activeElement.blur()');t.keyboard.press('Space');assert t.evaluate('paused')
  t.keyboard.press('Space');assert not t.evaluate('paused')
  t.locator('#clockBar').focus();t.keyboard.press('Space')
  assert t.locator('#options').is_visible()
  assert 'Win for 1★' in t.locator('#missionName').inner_text()
  assert 'Time limit' in t.locator('#missionName').inner_text()
  t.locator('#gameLanguage').select_option('ro')
  t.wait_for_function("()=>document.querySelector('#difficulty option[value=Normal]').textContent==='Normală'")
  assert t.locator('#difficulty option[value=Expert]').inner_text()=='Expertă'
  assert t.locator('#pause').get_attribute('title')=='Pauză (Spațiu)'
  assert t.locator('#speed').get_attribute('title')=='Viteza luptei'
  assert 'Până la 3★' in t.locator('#clockBar').inner_text()
  assert 'Limită de timp' in t.locator('#missionName').inner_text()
  if out:t.locator('#options').screenshot(path=str(Path(out)/f'{engine}-{width}-criteria-ro.png'))
  t.click('#battleSaves')
  t.get_by_role('button',name='Salvează I',exact=True).click()
  t.wait_for_function("()=>document.querySelector('#logline').textContent==='Salvat.'")
  assert t.evaluate("!!campaignStore.getItem('wilds.v5.I')")
  t.evaluate("""()=>{const set=campaignStore.setItem;campaignStore.setItem=()=>{throw Error('test quota')};saveGame('II');campaignStore.setItem=set}""")
  t.wait_for_function("()=>document.querySelector('#logline').textContent.includes('stocare')")
  t.locator('#uploadSave').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'not json'})
  t.wait_for_function("()=>document.querySelector('#logline').textContent==='Salvare nevalidă sau incompatibilă.'")
  t.evaluate('book.close();options.showModal()')
  t.locator('#gameLanguage').select_option('en')
  t.wait_for_function("()=>document.querySelector('#difficulty option[value=Normal]').textContent==='Normal'")
  assert t.locator('#pause').get_attribute('title')=='Pause (Space)'
  assert t.evaluate("!!campaignStore.getItem('wilds.v5.I')")
  t.evaluate('options.close();time=state.deadline+1;state.villageLost=true;ui()')
  assert 'Up to 1★' in t.locator('#clockBar').inner_text()
  t.evaluate('finish(true);ui()')
  assert 'Earned 1★' in t.locator('#clockBar').inner_text()
  assert 'Earned' in t.locator('#veil').inner_text()
  assert t.evaluate('medals[faction].scores[level]===1')
  assert not errors,errors
  print('PASS',engine,width,height,'native Space, RO/EN dynamic labels, save status and potential/earned stars',flush=True)
  context.close()
 b.close()
s.shutdown()
