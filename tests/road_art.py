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
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.wait_for_function('()=>nationals.naturalWidth&&sheet.naturalWidth&&marchArt.every(i=>i.naturalWidth)')
 for n in (0,4,8,11):
  t.evaluate("n=>{battle(n);paused=true;fog.checked=false;loop.still=false}",n)
  t.wait_for_function('()=>ground&&pendingArt.length===0')
  print(n,t.evaluate("""()=>{
  draw()
  const counts=nodes.filter(a=>a.castle).length
  if(counts>(state.realms&&Object.keys(state.realms).length===2?3:2))throw Error('castle cap')
  return [counts,nodes.length,links.length]
  }"""),flush=True)
  t.locator('#map').screenshot(path=f'/tmp/routes{n}.jpg')
 assert not errors,errors
 print(t.evaluate("""()=>{
  for(const n of [0,8,11]){
   battle(n);paused=true
   const snapshot=JSON.parse(JSON.stringify(capture()))
   const expected=nodes.map(a=>[a.o,a.x,a.y])
   restore(snapshot)
   if(JSON.stringify(expected)!==JSON.stringify(nodes.map(a=>[a.o,a.x,a.y])))throw Error('restore '+n)
   if(!lanes.every(l=>l.start===4&&l.end===68))throw Error('spur')
  }
  return 'PASS saved positions and realms'
 }"""))
 assert not errors,errors
