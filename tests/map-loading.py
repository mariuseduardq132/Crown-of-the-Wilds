from pathlib import Path
import os,threading,http.server
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page()
 t.set_default_timeout(90000)
 errors=[];blocked=[]
 t.on('pageerror',lambda e: errors.append(str(e)))
 t.route('**/terrain/forest.webp',lambda r: blocked.append(r))
 t.goto('http://127.0.0.1:%s/'%s.server_port,wait_until='domcontentloaded')
 t.evaluate("""()=>{session='Sandbox';faction=0;custom={rich:1,land:0,count:1,house:0};route=Array(15).fill(1);battle(0);paused=true;draw()}""")
 def check():
  assert t.evaluate("""()=>{const p=ctx.getImageData(0,0,map.width,map.height).data;for(let i=0;i<p.length;i+=4*79)if(!p[i+3]||p[i]+p[i+1]+p[i+2]<5)return false;return true}"""),'empty map pixels'
 check()
 t.wait_for_function('()=>art[1].naturalWidth&&keeps.naturalWidth')
 t.evaluate('()=>{window.initialGround=ground}')
 assert blocked
 for r in blocked:r.continue_()
 t.wait_for_function('()=>ground&&art[0].naturalWidth&&ground!==window.initialGround')
 check()
 t.route('**/terrain/shores.webp',lambda r:r.abort())
 t.evaluate('()=>{faction=6;battle(1);draw()}')
 t.wait_for_function('()=>terrainTwo.complete&&ground')
 check()
 assert not errors,errors
 print('PASS: delayed terrain, pause, level switch, missing atlas')
