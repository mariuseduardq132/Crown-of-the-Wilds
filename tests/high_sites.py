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
 t.wait_for_function('()=>highSites.every(i=>i.naturalWidth)&&hamlets.naturalWidth')
 print(t.evaluate("""()=>{
 const samples=new Set(),proof=document.createElement('canvas')
 proof.width=768;proof.height=288
 const g=proof.getContext('2d')
 g.fillStyle='#504b33';g.fillRect(0,0,768,288)
 for(let n=0;n<8;n++)for(let k=0;k<3;k++){
 const args=[k===2?keeps:hamlets,n,k===2,k===1]
 const frame=keepFrame(...args,3)
 if(!frame.shadow||frame===keepFrame(...args,1))throw Error('wrong tier')
 g.drawImage(frame,n*96,k*96,96,96)
 samples.add(frame.toDataURL())
 }
 if(samples.size!==24)throw Error('missing art')
 window.proof=proof.toDataURL()
 for(const a of nodes)a.tier=3
 draw()
 return 'PASS 24 unique tier III sites'
 }"""))
 import base64
 Path('/tmp/proof39.png').write_bytes(base64.b64decode(t.evaluate('proof').split(',')[1]))
 t.locator('#map').screenshot(path='/tmp/high39.png')
 assert not errors,errors
