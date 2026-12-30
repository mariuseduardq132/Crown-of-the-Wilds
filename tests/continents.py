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
 import subprocess,json
 data=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs']))
 config=dict(publicKey=data['publicKey'],checkout='https://example.invalid')
 t.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(config),content_type='application/javascript'))
 t.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(data['code'])+");localStorage.setItem('wilds.quest0','24')")
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.wait_for_function('expansion.owned()')
 start_campaign(t);t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 for f in [4,0,1,2,3,5,6,7]:
  t.evaluate("f=>{faction=f;progress[f]=11;showWorld()}",f)
  assert t.locator('#chapters button').count()==(4 if f<4 else 3)
  t.click('.pin.active')
  assert t.evaluate("level===11")
  t.evaluate("finish(true);go.click();document.querySelector('#awakening:not([hidden]) .omit')?.click()")
  assert t.evaluate("progress[faction]===12 && !atlas.querySelector('.campaignTrails .locked')")
  t.click('.pin.active')
  assert t.evaluate("level===12")
  t.evaluate("finish(true);go.click();document.querySelector('#awakening:not([hidden]) .omit')?.click()")
  t.click('#journalBtn')
  t.locator('.record').first.click()
  assert t.evaluate("level===0 && !game.hidden")
  t.evaluate("finish(true);go.click();document.querySelector('#awakening:not([hidden]) .omit')?.click()")
  assert t.evaluate("progress[faction]===13")
  for chapter in range(2):
   wild=f<4
   t.evaluate("""([f,ch])=>{
    faction=f;progress[f]=ch?24:12;menuMotion.value='off';showWorld()
   }""",[f,chapter])
   t.wait_for_function('atlasLayer?.count===12')
   if chapter==0:t.evaluate('window.firstSurface=atlasLayer.surface')
   else:assert t.evaluate('firstSurface===atlasLayer.surface')
   assert t.locator('.pin').count()==(16 if wild else 12)
   assert t.locator('.campaignTrails g').count()==(15 if wild else 11)
   assert t.evaluate("atlas.classList.contains('distant')")== (not wild)
   if wild and chapter:
    assert t.evaluate("""()=>{
     const prev=JSON.stringify(medals[faction])
     for(let i=0;i<4;i++){
      atlas.querySelectorAll('.sidePin')[i].click()
      if(game.hidden||sideMission!==i||paths.some(row=>row.some(r=>!isFinite(r.d))))throw Error('side '+i)
      tick(.05);finish(true);go.click()
      if(!atlasLayer.claimed[12+i]||!sideScores(faction)[i]||progress[faction]!==24||JSON.stringify(medals[faction])!==prev)throw Error('side score '+i)
     }
     return atlasLayer.claimed.every(Boolean)
    }""")
   if f in (0,4):t.locator('#atlas').screenshot(path='/tmp/atlas-%s-%s.png'%(f,chapter))
   print('PASS',f,chapter,flush=True)
 assert not errors,errors
