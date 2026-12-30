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
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 start_campaign(t)
 for f,side,foe,name in [(0,0,1,'The Frozen Threat'),(1,1,0,'The Northern Invasion'),(2,3,3,'Shadows in the Sand'),(3,2,2,'The Desert Revenge')]:
  t.evaluate("""([f,i])=>{
    menuMotion.value='off';faction=f
    progress[f]=wildOrders[f].indexOf(sideParents[i])
    showWorld()
    if(!atlas.querySelectorAll('.sidePin')[i].hidden)throw Error('early')
    progress[f]++;showWorld()
    window.beforeDuel=[progress[f],JSON.stringify(medals[f])]
  }""",[f,side])
  pin=t.locator('.sidePin').nth(side)
  assert pin.is_visible() and name in pin.get_attribute('title')
  pin.click()
  t.wait_for_function('ground && rivalArt.naturalWidth && region.clearings?.length && !pendingArt.length',timeout=20000)
  print(name,t.evaluate("""([f,foe,name])=>{
   if(faction!==f||enemy!==foe||state.realms||nodes.some(a=>![1,2].includes(a.o)||architecture(a)!==(a.o===1?f:foe)))throw Error('wrong sides')
   if(nodes.filter(a=>a.o===1).length<=nodes.length/2||paths.some(row=>row.some(r=>!isFinite(r.d))))throw Error('layout')
   if(!game.querySelector('strong').textContent.includes(name))throw Error('title')
   return [region.clearings.length,nodes.map(architecture)]
  }""",[f,foe,name]),flush=True)
  t.wait_for_timeout(500)
  t.screenshot(path='/workspace/attachments/Rivalry-'+str(f)+'.png')
  t.evaluate("""i=>{
   finish(true);go.click()
   if(!sideScores(faction)[i]||progress[faction]!==beforeDuel[0]||JSON.stringify(medals[faction])!==beforeDuel[1])throw Error('progress')
  }""",side)
 assert not errors,errors
