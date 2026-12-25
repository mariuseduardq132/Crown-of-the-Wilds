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
 t=b.new_page(viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.click('#start');t.locator('.flag').first.click()
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.wait_for_function('()=>nationals.naturalWidth&&sheet.naturalWidth&&marchArt.every(i=>i.naturalWidth)')
 print(t.evaluate("""()=>{
 const results=[]
 for(const n of [6,8,10,11]){
  battle(n);paused=true
  const sides=[...new Set(nodes.map(a=>a.o))]
  if(sides.length!==(n===6?2:n===11?8:3))throw Error('nations '+sides)
  for(let i=0;i<1650&&!end;i++)tick(.05)
  const armies=new Set(team.filter(u=>!u.boss).map(u=>u.o))
  results.push([n+1,sides.length,armies.size,nodes.map(a=>a.o),team.length])
  if(armies.size<sides.length-1)throw Error('AI inactive '+JSON.stringify(results))
 }
 return results
 }"""))
 t.wait_for_function('()=>ground&&pendingArt.length===0')
 assert not errors,errors
