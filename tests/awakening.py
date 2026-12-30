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
 errors=[]
 for width,height in [(1280,720),(852,393),(393,852)]:
  t=b.new_page(viewport=dict(width=width,height=height),has_touch=width!=1280,is_mobile=width!=1280)
  t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
  t.set_default_timeout(16000)
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  if width!=1280:t.evaluate("gameLocale.value='ro'")
  start_campaign(t);t.locator('.flag').first.click()
  t.wait_for_selector('#awakening img')
  t.click('#awakening img')
  assert t.evaluate("document.querySelector('#awakening p').textContent.length>80")
  t.screenshot(path='/workspace/attachments/Book-%s.png'%width)
  t.click('#awakening img');t.wait_for_timeout(900)
  assert t.evaluate("document.querySelector('#awakening small').textContent.includes('2 / 6')")
  t.click('#awakening .omit')
  t.click('#storyBtn')
  t.keyboard.press('Escape')
  assert t.is_visible('#world')
  if width==1280:
   t.evaluate("menuMotion.value='off';wildChronicle.replay()")
   for _ in range(5):t.click("#awakening .advance")
   assert t.inner_text("#awakening .advance")=="BEGIN CAMPAIGN"
   t.click("#awakening .advance")
   t.evaluate("""()=>{
    menuMotion.value='off'
    const tap=()=>document.querySelector('#awakening .advance').click()
    for(const n of [3,7,11,12]){
     progress[0]=n-1;showWorld();battle(n-1)
     if(n===12&&!team.some(u=>u.title==='Varkhul'))throw Error('boss')
     finish(true);go.click()
     if(document.querySelector('#awakening').hidden)throw Error('missing '+n)
     tap();tap()
     if(world.hidden)throw Error('return')
    }
   }""")
  print('PASS',width,flush=True)
  t.close()
 assert not errors,errors
